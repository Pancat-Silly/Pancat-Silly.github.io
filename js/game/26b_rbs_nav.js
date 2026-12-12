// ===================== 봇 길찾기 (경찰과 도둑 · 크리스마스 눈싸움) =====================
// 랜덤블록 엔진 월드 위의 BFS. 노드 = 발이 있는 칸(엔진 좌표). 걷기(대각선 포함) · 반 칸/눈/카펫/계단 오르기 · 1칸 점프 · 내려가기(낙하 피해 없음) ·
// 사다리/덩굴 · 물 · 나무 문 열기. 봇의 목적지는 goal(x, y, z) 함수로 주고(예: 금고가 보이는 자리), steer()가 매 틱 길을 따라 걷는다.
// A.nav = { key, path, i, … } (봇 하나의 길). 한 틱에 길 계산은 BUDGET번까지만.
const RNAV = {
  PASS: 0, LOW: 1, BLOCK: 2, TALL: 3, CLIMB: 4, WATER: 5, BAD: 6, DOOR: 7, BUDGET: 3, MAX: 26000,
  inf: [], st: null, prev: null, q: null, stamp: 0, bt: -1, bn: 0,
  // per block id: [kind, top height]
  info(id) {
    let r = this.inf[id]; if (r) return r; const B = BL[id]; let k = this.PASS, h = 0;
    if (id && B && !B.air) {
      if (B.ladder) k = this.CLIMB; else if (B.lava || B.fire) k = this.BAD; else if (B.liquid) k = this.WATER; else if (!B.solid) k = this.PASS;
      else if (B.use === 'door') k = B.open ? this.PASS : /^door\|iron/.test(RB_KEYS[id]) ? this.BLOCK : this.DOOR;
      else if (B.use === 'gate') k = this.DOOR;
      else if (B.use === 'trapdoor') { const p = RB_KEYS[id].split('|'); if (p[3] === '1') k = this.PASS; else if (p[4] === '1') k = this.BLOCK; else { k = this.LOW; h = .1875; } }
      else if (B.conn) { k = B.colH > 1 ? this.TALL : this.BLOCK; }
      else if (B.stair) { if (B.upside) k = this.BLOCK; else { k = this.LOW; h = .75; } }
      else if (B.full) k = this.BLOCK;
      else { const top = Math.max(...B.boxes.map(b => b[4])), bot = Math.min(...B.boxes.map(b => b[1])); if (bot >= .45 || top > .8) k = this.BLOCK; else { k = this.LOW; h = top; } }
      if (B.magma || /^cactus/.test(RB_KEYS[id])) k = this.BAD; // also as ground: stand() refuses it
    }
    return this.inf[id] = [k, h];
  },
  k(x, y, z) { const W = RW.w; return x < 0 || z < 0 || x >= W.sx || z >= W.sz || y < 0 ? 2 : y >= W.sy ? 0 : this.info(W.b[(y * W.sz + z) * W.sx + x])[0]; },
  // the body can be in this cell
  open(x, y, z) { const k = this.k(x, y, z); return k === 0 || k === 4 || k === 5 || k === 7; },
  // feet in (x,y,z): fits (2 high; 3 cells when standing on a stair / slab inside the cell) and something holds you up
  stand(x, y, z) {
    if (y < 1) return false; const k = this.k(x, y, z);
    if (k === 1) { const h = this.info(RW.w.get(x, y, z))[1]; return this.open(x, y + 1, z) && (h <= .2 || this.open(x, y + 2, z)); }
    if (!(k === 0 || k === 4 || k === 5 || k === 7) || !this.open(x, y + 1, z)) return false;
    if (k === 4 || k === 5) return true; return this.k(x, y - 1, z) === 2;
  },
  fh(x, y, z) { const r = this.info(RW.w.get(x, y, z)); return y + (r[0] === 1 ? r[1] : 0); },
  cell(p) { // the node a player is at (edges of blocks: the neighbour cell that really holds it up)
    const x = Math.floor(p.x), z = Math.floor(p.z), y = Math.floor(p.y + .02); if (this.stand(x, y, z)) return [x, y, z];
    for (const [dx, dz] of [[.31, 0], [-.31, 0], [0, .31], [0, -.31], [.31, .31], [-.31, .31], [.31, -.31], [-.31, -.31]]) { const X = Math.floor(p.x + dx), Z = Math.floor(p.z + dz); if (this.stand(X, y, Z)) return [X, y, Z]; }
    for (let d = 1; d < 40 && y - d > 0; d++) { if (this.stand(x, y - d, z)) return [x, y - d, z]; if (!this.open(x, y - d, z)) break; }
    return [x, y, z];
  },
  D4: [[1, 0], [-1, 0], [0, 1], [0, -1]], D8: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  // BFS from cell s. goal(x,y,z) -> true ends it. o.h(x,y,z): lower = better when the goal can't be reached (then path.part = true).
  // o.avoid(x,y,z): cells never entered. o.max: node limit. o.each(x,y,z,depth): visit every node (no goal)
  find(s, goal, o = {}) {
    const W = RW.w, sx = W.sx, sz = W.sz, n = sx * sz * W.sy; if (!this.st || this.st.length !== n) { this.st = new Int32Array(n); this.prev = new Int32Array(n); this.stamp = 0; this.q = new Int32Array(this.MAX + 64); }
    const S = ++this.stamp, st = this.st, prev = this.prev, q = this.q, MAX = Math.min(this.MAX, o.max || this.MAX), K = (x, y, z) => (y * sz + z) * sx + x; let qh = 0, qt = 0;
    if (!W.inB(...s)) return null; const k0 = K(...s); st[k0] = S; prev[k0] = -1; q[qt++] = k0; let best = k0, bh = o.h ? o.h(...s) : 0, end = -1;
    const push = (x, y, z, f, up) => { if (!up && this.k(x, y, z) === 5 && this.k(x, y + 1, z) === 5) return; /* under water: only on the way up */ if (x < 1 || z < 1 || x >= sx - 1 || z >= sz - 1) return; const k = K(x, y, z); if (st[k] === S || qt >= MAX) return; st[k] = S; if (o.avoid && o.avoid(x, y, z)) return; prev[k] = f; q[qt++] = k; };
    while (qh < qt) {
      const k = q[qh++], x = k % sx, z = ((k / sx) | 0) % sz, y = (k / (sx * sz)) | 0;
      if (goal && goal(x, y, z)) { end = k; break; } if (o.h) { const h = o.h(x, y, z); if (h < bh) { bh = h; best = k; } }
      const kc = this.k(x, y, z), f0 = this.fh(x, y, z); let m = 0;
      if (kc === 4 || kc === 5 || this.k(x, y + 1, z) === 4) { if (this.open(x, y + 1, z) && this.stand(x, y + 1, z)) push(x, y + 1, z, k, true); }
      if (this.k(x, y - 1, z) === 4) push(x, y - 1, z, k);
      for (let i = 0; i < 4; i++) {
        const nx = x + this.D4[i][0], nz = z + this.D4[i][1];
        if (this.stand(nx, y, nz) && this.fh(nx, y, nz) - f0 <= 1.2) { if (Math.abs(this.fh(nx, y, nz) - f0) < .3) m |= 1 << i; push(nx, y, nz, k); continue; }
        if (this.open(x, y + 2, z) && this.stand(nx, y + 1, nz) && this.fh(nx, y + 1, nz) - f0 <= 1.2) { push(nx, y + 1, nz, k); continue; } // a step up / jump
        if (!this.open(nx, y, nz) || !this.open(nx, y + 1, nz)) continue;
        for (let d = 1; d < 40 && y - d > 0; d++) { if (this.stand(nx, y - d, nz)) { push(nx, y - d, nz, k); break; } if (!this.open(nx, y - d, nz)) break; } // drop
      }
      for (const [dx, dz] of this.D8) { if (!(m & (dx > 0 ? 1 : 2)) || !(m & (dz > 0 ? 4 : 8))) continue; if (this.k(x + dx, y, z) === 7 || this.k(x, y, z + dz) === 7) continue; if (this.stand(x + dx, y, z + dz) && Math.abs(this.fh(x + dx, y, z + dz) - f0) < .3) push(x + dx, y, z + dz, k); }
    }
    if (end < 0 && !o.h) return null; let e = end >= 0 ? end : best; const P = []; for (; e >= 0; e = prev[e]) P.push([e % sx, (e / (sx * sz)) | 0, ((e / sx) | 0) % sz]); P.reverse(); P.part = end < 0; return P;
  },
  budget() { if (this.bt !== RG.tick) { this.bt = RG.tick; this.bn = 0; } return this.bn++ < this.BUDGET; },
  // walk toward a goal: (re)plans when the key changes, the path is used up or old (o.every ticks). Returns 'go' | 'there' | 'none'
  to(b, I, A, key, goal, o = {}) {
    let N = A.nav; const c = this.cell(b), T = RG.tick; const arrived = goal(...c);
    if (arrived) { A.nav = null; return 'there'; }
    if (!N || N.key !== key || N.lost || T - N.t > (o.every || 60) || (N.i >= N.path.length - 1 && T - N.t > 8)) {
      if (!(N && N.key === key && N.none > T) && this.budget()) {
        const bad = A.badN && A.badN.t > T ? A.badN : null, av = o.avoid; const P = this.find(c, goal, { h: o.h, max: o.max, avoid: bad || av ? (x, y, z) => (bad && x === bad.x && y === bad.y && z === bad.z) || (av && av(x, y, z)) : null });
        N = A.nav = { key, path: P || [c], i: 0, t: T, pt: T, part: !P || P.part, none: !P || P.length < 2 ? T + 30 : 0, sprint: o.sprint !== false };
      } else if (!N || N.key !== key) return 'go'; // waiting for its turn to plan
    }
    if (!N || N.path.length < 2) return 'none'; this.steer(b, I, A); return 'go';
  },
  // one tick of walking along A.nav (also called between the bot's decisions, so slow thinkers still walk straight)
  steer(b, I, A) {
    const N = A.nav; A.nt = RG.tick; if (!N || N.path.length < 2) return; const P = N.path, T = RG.tick, x = Math.floor(b.x), y = Math.floor(b.y + .02), z = Math.floor(b.z);
    for (let j = Math.min(P.length - 1, N.i + 6); j > N.i; j--) if (P[j][0] === x && P[j][2] === z && (P[j][1] === y || (P[j][1] === y - 1 && this.fh(...P[j]) >= b.y - .6) || (!b.onGround && P[j][1] < y && j === N.i + 1) || (P[j][1] === y + 1 && b.onGround))) { N.i = j; N.pt = T; break; }
    if (N.i >= P.length - 1) { const e = P[P.length - 1]; const dx = e[0] + .5 - b.x, dz = e[2] + .5 - b.z; if (Math.hypot(dx, dz) > .25) this.walk(b, I, A, dx, dz, .6); else { I.f = 0; I.s = 0; } I.sprint = false; return; }
    const n = P[N.i + 1], dx = n[0] + .5 - b.x, dz = n[2] + .5 - b.z, hd = Math.hypot(dx, dz), top = this.fh(...n), up = top - b.y;
    if (hd > 2.6 || T - N.pt > 45) { if (T - N.pt > 45) A.badN = { x: n[0], y: n[1], z: n[2], t: T + 100 }; N.lost = true; } // pushed off the path / stuck on this node: plan again (around it)
    I.jump = false;
    if (this.k(n[0], n[1], n[2]) === 7 || this.k(n[0], n[1] + 1, n[2]) === 7) { if (hd < 1.6 && !(A.doorT > T)) { A.doorT = T + 12; RG.useBlock(...RW.mc(n[0], n[1], n[2]), b); } }
    const kc = this.k(x, y, z), k1 = this.k(x, y + 1, z);
    if (n[0] === x && n[2] === z && n[1] !== y) { // straight up / down: ladder, vine, water
      if (n[1] > y) { if (kc === 5 || k1 === 5) { I.f = 0; I.jump = true; return; } const L = this.wall(x, y, z) || this.wall(x, y + 1, z) || [0, 0]; this.walk(b, I, A, L[0] || dx, L[1] || dz, 1); I.jump = true; } else this.walk(b, I, A, dx, dz, hd > .15 ? .4 : 0);
      I.sprint = false; return;
    }
    if (kc === 4 && up > .3) { I.jump = true; }
    if (kc === 5) I.jump = n[1] >= y;
    if (up > .6 && hd < 1.25 && (b.onGround || b.hx)) I.jump = true; else if (b.hx && b.onGround && T - N.pt > 6) I.jump = true;
    this.walk(b, I, A, dx, dz, 1);
    // run when the way ahead is straight enough
    const m = P[Math.min(P.length - 1, N.i + 4)]; const a1 = Math.atan2(dx, dz), a2 = Math.atan2(m[0] + .5 - b.x, m[2] + .5 - b.z); I.sprint = N.sprint && P.length - N.i > 3 && up < .6 && Math.abs(wrapA(a1 - a2)) < .7 && I.f > .6;
  },
  wall(x, y, z) { const B = BL[RW.w.get(x, y, z)]; if (!B || !B.ladder) return null; if (B.dir) return { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[B.dir]; const v = +(RB_KEYS[RW.w.get(x, y, z)].split('|')[1]); return v & 1 ? [0, 1] : v & 2 ? [-1, 0] : v & 4 ? [0, -1] : [1, 0]; },
  // move in world direction (dx, dz); the bot looks where it goes unless A.face (yaw) says otherwise (눈싸움: 던지면서 이동)
  walk(b, I, A, dx, dz, v) {
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; const want = Math.atan2(-dx, dz);
    if (A.face === undefined || A.face === null) { b.yaw = lerpA(b.yaw, want, .55); b.pitch = lerp(b.pitch, 0, .2); }
    const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw); I.f = (-sy * ux + cy * uz) * v; I.s = (-cy * ux - sy * uz) * v;
  },
  // where to run from: the reachable cell (within o.max nodes) that is far from every enemy, out of sight and not just past them
  flee(b, foes, o = {}) {
    const c = this.cell(b); let best = null, bs = -1e9; const F = foes.map(f => ({ x: f.x, y: f.y, z: f.z }));
    const near = (x, y, z) => { for (const f of F) if (Math.hypot(x + .5 - f.x, y - f.y, z + .5 - f.z) < 2.2) return true; return false; };
    let i = 0; const P = this.find(c, (x, y, z) => { if (i++ % 3) return false; let m = 1e9; for (const f of F) m = Math.min(m, Math.hypot(x + .5 - f.x, (y - f.y) * 1.5, z + .5 - f.z)); const s = Math.min(m, 26) - .35 * Math.hypot(x - c[0], z - c[2]) + Math.random() * 2; if (s > bs) { bs = s; best = [x, y, z]; } return false; }, { max: o.max || 1600, h: () => 0, avoid: (x, y, z) => near(x, y, z) || (o.avoid && o.avoid(x, y, z)) });
    return best;
  },
  // cells connected to a start cell (감옥 안): Set of "x,y,z", or null when it's bigger than max
  region(s, max = 900) { const R = new Set(); this.find(this.cell({ x: s[0], y: s[1], z: s[2] }), (x, y, z) => { R.add(x + ',' + y + ',' + z); return R.size > max; }, { max: max + 10 }); return R.size > max ? null : R; },
};
