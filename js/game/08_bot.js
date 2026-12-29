// ===================== bots (practice mode) =====================
const BOT_NAMES = ['Steve', 'Alex', 'Notch', 'Herobrine', 'Jeb', 'Dinnerbone', 'Grumm', 'Sunny'];
const BOT_SKINS = ['', '', 'Notch', '', 'jeb_', 'Dinnerbone', 'Grumm', ''];
function groundBelow(x, y, z, depth) { const W = G.world; for (let i = 0; i <= depth; i++) { const B = BL[W.get(Math.floor(x), Math.floor(y - .5 - i), Math.floor(z))]; if (B.solid) return true; if (B.lava || B.snow) return false; } return false; }
function botUse(b, id, hold) {
  const i = b.inv.findIndex(s => s && s.id === id); if (i < 0) return false; const D = ITEMS[id];
  if (D.group && b.cdLeft(D.group) > 0) return false;
  const prev = b.sel; b.sel = i; const r = b.usePress(); b.sel = prev; return !!r;
}
// ---------- 길찾기 (BFS on the block grid) ----------
// A node = the block cell the feet are in. Moves: walk to a side cell, jump up 1, drop down 1~3, climb a ladder up/down.
// Without it a bot whose target stood on another floor just jumped in place under / above it.
const BP = {
  MAX: 9000, st: null, prev: null, q: null, stamp: 0,
  info: [], // per block id: 1 pass (body fits), 2 low (bottom slab · trapdoor: stand in it), 4 ladder, 8 ground, 16 avoid (lava · powder snow)
  init(W) {
    const n = W.sx * W.sy * W.sz; if (!this.st || this.st.length !== n) { this.st = new Int32Array(n); this.prev = new Int32Array(n); this.stamp = 0; }
    if (!this.q) this.q = new Int32Array(this.MAX);
    if (!this.info.length) for (let i = 0; i < 256; i++) { const B = BL[i]; if (!B) { this.info[i] = 1; continue; } if (B.nav !== undefined) { this.info[i] = B.nav; continue; } let f = 0; const top = B.boxes ? Math.max(...B.boxes.map(x => x[4])) : 1;
      if (!B.solid || B.ladder) f |= 1; else if (B.boxes && top <= .55) f |= 2; else f |= 8; if (B.ladder) f |= 4; if (B.lava || B.snow) f |= 16; this.info[i] = f; }
  },
  f(W, x, y, z) { return W.inB(x, y, z) ? this.info[W.get(x, y, z)] : (y < 0 ? 8 : 1); },
  // feet at (x,y,z): body fits and something holds you up (ground below, a slab you stand in, or a ladder)
  stand(W, x, y, z) {
    if (x < 1 || z < 1 || x >= W.sx - 1 || z >= W.sz - 1 || y < 1 || y >= W.sy - 2) return false;
    const a = this.f(W, x, y, z), h = this.f(W, x, y + 1, z); if (!(a & 3) || !(h & 1) || (a | h) & 16) return false;
    if (a & 6) return true; const g = this.f(W, x, y - 1, z); return !!(g & 8) && !(g & 16);
  },
  free(W, x, y, z) { const a = this.f(W, x, y, z); return (a & 3) && !(a & 16); }, // the body can pass through this cell
  line(a, t) { // can one walk straight from a to t (no gap on the way)?
    const W = G.world; this.init(W); const dx = t.x - a.x, dz = t.z - a.z, L = Math.hypot(dx, dz), Y = Math.floor(Math.min(a.y, t.y) + .01);
    for (let s = .6; s < L - .4; s += .4) { const x = Math.floor(a.x + dx / L * s), z = Math.floor(a.z + dz / L * s); let ok = false; for (let v = -2; v <= 2 && !ok; v++) ok = this.stand(W, x, Y + v, z); if (!ok) return false; } return true;
  },
  hot(W, x, y, z) { for (let d = 0; d < 14 && y - d >= 0; d++) { const a = this.f(W, x, y - d, z); if (a & 16) return true; if (!(a & 1)) return false; } return false; }, // falling down here ends in lava / powder snow
  // path from bot b to near player t: array of [x,y,z] (start first) or null. Goes as close as it can if t can't be reached exactly.
  // jump: also running jumps over a gap of 1-2 blocks (same height, one up or one down), e.g. from the middle of the central pit to its rim
  find(b, t, jump) {
    const W = G.world; this.init(W); const sx = W.sx, sz = W.sz, K = (x, y, z) => (y * sz + z) * sx + x;
    const s0 = [Math.floor(b.x), Math.floor(b.y + .01), Math.floor(b.z)], tx = Math.floor(t.x), ty = Math.floor(t.y + .01), tz = Math.floor(t.z);
    if (!W.inB(...s0)) return null;
    const S = ++this.stamp, st = this.st, prev = this.prev, q = this.q; let qh = 0, qt = 0;
    const k0 = K(...s0); st[k0] = S; prev[k0] = -1; q[qt++] = k0;
    const hOf = (x, y, z) => Math.abs(x - tx) + Math.abs(z - tz) + 2 * Math.abs(y - ty); let best = k0, bh = hOf(...s0), goal = -1;
    const push = (x, y, z, from) => { const k = K(x, y, z); if (st[k] === S || qt >= this.MAX) return; st[k] = S; prev[k] = from; q[qt++] = k; };
    while (qh < qt) {
      const k = q[qh++], x = k % sx, z = ((k / sx) | 0) % sz, y = (k / (sx * sz)) | 0;
      if (Math.abs(x - tx) <= 1 && Math.abs(z - tz) <= 1 && Math.abs(y - ty) <= 1) { goal = k; break; }
      const h = hOf(x, y, z); if (h < bh) { bh = h; best = k; }
      // ladder up / down
      if ((this.f(W, x, y, z) | this.f(W, x, y + 1, z)) & 4 && this.free(W, x, y + 2, z) && this.stand(W, x, y + 1, z)) push(x, y + 1, z, k);
      if (this.f(W, x, y - 1, z) & 4 && this.stand(W, x, y - 1, z)) push(x, y - 1, z, k);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (this.stand(W, nx, y, nz)) { push(nx, y, nz, k); continue; }
        if (this.free(W, x, y + 2, z) && this.stand(W, nx, y + 1, nz)) { push(nx, y + 1, nz, k); continue; } // jump up
        if (!this.free(W, nx, y, nz) || !this.free(W, nx, y + 1, nz)) continue;
        if (jump && this.free(W, x, y + 2, z) && this.free(W, nx, y + 2, nz) && this.f(W, x, y - 1, z) & 8 && !this.hot(W, nx, y, nz)) for (let D = 2; D <= 3; D++) {
          const jx = x + dx * D, jz = z + dz * D; let dy = null; for (const v of [1, 0, -1]) if (this.stand(W, jx, y + v, jz)) { dy = v; break; } if (dy !== null) { if (dy > 0 || (this.free(W, jx, y + 1, jz) && this.free(W, jx, y + 2, jz))) push(jx, y + dy, jz, k); break; }
          if (!this.free(W, jx, y, jz) || !this.free(W, jx, y + 1, jz) || !this.free(W, jx, y + 2, jz) || this.hot(W, jx, y, jz)) break;
        }
        for (let d = 1; d <= 3; d++) { if (this.stand(W, nx, y - d, nz)) { push(nx, y - d, nz, k); break; } if (!this.free(W, nx, y - d, nz)) break; } // drop (no fall damage)
      }
    }
    let e = goal >= 0 ? goal : best; if (e === k0) return null;
    const out = []; for (; e >= 0; e = prev[e]) out.push([e % sx, (e / (sx * sz)) | 0, ((e / sx) | 0) % sz]); return out.reverse();
  },
};
const LADDER_DIR = { 30: [-1, 0], 31: [1, 0], 32: [0, 1], 33: [0, -1] }; // the wall a ladder hangs on (push into it to climb)
// walk the path in ai.path toward the next node; false = no usable path (caller falls back to the old direct chase)
function botFollow(b, I, ai, t) {
  // two bots chasing each other between floors could walk the long way round, pass each other and swap floors again and again
  // (looked like magnets pushing apart). When a mutual chase stops getting closer for 1.5 s, the higher one (same height: the
  // lower id) waits 4 s and lets the other come
  const ta = t.ai, d3 = dist3(b, t);
  if (ta && ta.target === b && ta.path) {
    if (ai.mutId !== t.id || d3 < ai.mutBest - .5) { ai.mutId = t.id; ai.mutBest = d3; ai.mutT = ai.t; }
    if (ai.t - ai.mutT > 30 && (b.y > t.y + .5 || (Math.abs(b.y - t.y) <= .5 && b.id < t.id))) { ai.waitUntil = ai.t + 80; ai.mutT = ai.t; ai.mutBest = d3; }
  } else ai.mutId = null;
  if (ai.waitUntil > ai.t && ta && ta.target === b) { ai.path = null; b.yaw = lerpA(b.yaw, yawTo(t.x - b.x, t.z - b.z), .3); I.f = 0; I.s = 0; I.sprint = false; return true; }
  const moved = ai.goal && Math.abs(Math.floor(t.x) - ai.goal[0]) + Math.abs(Math.floor(t.y + .01) - ai.goal[1]) + Math.abs(Math.floor(t.z) - ai.goal[2]) > 2 && ai.t >= (ai.pathT0 || 0) + 5;
  if (ai.pathT === undefined || ai.t >= ai.pathT || moved || (!ai.path && ai.t >= (ai.pathT0 || 0) + 10)) { // no path found: try again only every 0.5 s
    ai.path = BP.find(b, t, !(ai.noJump > ai.t)); ai.pi = 0; ai.gap = null; ai.pathT0 = ai.t; ai.pathT = ai.t + 20 + randi(0, 6); ai.off = 0; ai.goal = [Math.floor(t.x), Math.floor(t.y + .01), Math.floor(t.z)];
    if (!ai.path) { // can't get any closer: chase someone else for 5 s; nobody else -> stay, watch them and let them come (wandering off looked like being pushed away)
      if (otherPlayers(b, 60).some(q => q !== t && !(ai.bad[q.id] > ai.t))) { ai.bad[t.id] = ai.t + 100; ai.target = null; return false; }
    }
  }
  if (!ai.path) { b.yaw = lerpA(b.yaw, yawTo(t.x - b.x, t.z - b.z), .3); I.f = 0; I.s = 0; I.sprint = false; return true;
  }
  const P = ai.path, cx = Math.floor(b.x), cy = Math.floor(b.y + .01), cz = Math.floor(b.z);
  for (let j = ai.pi; j < Math.min(P.length, ai.pi + 6); j++) if (P[j][0] === cx && P[j][1] === cy && P[j][2] === cz) { ai.pi = j; ai.off = 0; break; }
  // a running jump over a gap: take off at the very edge, keep going until landed. Two misses in a row -> walk around (아래쪽으로 우회) for 15 s
  if (ai.gap) {
    const g = ai.gap; if (b.onGround && ai.t > g.t + 3) { const hit = Math.hypot(g.n[0] + .5 - b.x, g.n[2] + .5 - b.z) < 1.2 && b.y > g.n[1] - .4; ai.gap = null; if (hit) ai.miss = 0; else { ai.miss = (ai.miss || 0) + 1; if (ai.miss >= 2) { ai.noJump = ai.t + 300; ai.miss = 0; } ai.pathT = 0; I.f = 0; return true; } }
    else if (ai.t > g.t + 40) ai.gap = null; else { b.yaw = lerpA(b.yaw, yawTo(g.n[0] + .5 - b.x, g.n[2] + .5 - b.z), .6); I.f = 1; I.s = 0; I.sprint = true; return true; }
  }
  if (++ai.off > 40) { ai.pathT = 0; ai.off = 0; } // fell off the path / stuck: plan again
  const n = P[Math.min(ai.pi + 1, P.length - 1)];
  if (ai.pi >= P.length - 1) { ai.path = null; ai.pathT0 = -99; return false; } // arrived: close enough to fight normally
  const W = G.world, lad = LADDER_DIR[W.get(cx, cy, cz)] || LADDER_DIR[W.get(cx, cy + 1, cz)];
  if (n[0] === cx && n[2] === cz) { // straight up / down a ladder
    if (n[1] > cy && lad) { b.yaw = lerpA(b.yaw, yawTo(lad[0], lad[1]), .6); I.f = 1; } else { const ex = cx + .5 - b.x, ez = cz + .5 - b.z, o = Math.hypot(ex, ez); I.f = 0; if (o > .12) { b.yaw = lerpA(b.yaw, yawTo(ex, ez), .8); I.f = .4; } } // going down: to the middle of the shaft first (at its edge the body stood on the block next to it forever)
    I.sprint = false; return true;
  }
  const gd = Math.max(Math.abs(n[0] - P[ai.pi][0]), Math.abs(n[2] - P[ai.pi][2]));
  if (gd > 1) { // the next node is across a gap
    const p0 = P[ai.pi], ux = Math.sign(n[0] - p0[0]), uz = Math.sign(n[2] - p0[2]), al = (b.x - p0[0] - .5) * ux + (b.z - p0[2] - .5) * uz, side = Math.abs((b.x - p0[0] - .5) * uz) + Math.abs((b.z - p0[2] - .5) * ux), w = yawTo(n[0] + .5 - b.x, n[2] + .5 - b.z);
    b.yaw = lerpA(b.yaw, w, .7); I.s = 0; ai.off = Math.max(0, ai.off - .5); const ok = Math.abs(wrapA(w - b.yaw)) < .25;
    if (!ok && al > .1) { I.f = 0; I.sprint = false; return true; } // turn first, or it walks off the edge
    I.f = 1; I.sprint = ok; if (b.onGround && al > .42) { I.jump = true; ai.gap = { n, t: ai.t }; } return true;
  }
  b.yaw = lerpA(b.yaw, yawTo(n[0] + .5 - b.x, n[2] + .5 - b.z), .5); I.f = 1; I.s = 0;
  const flat = P.slice(ai.pi, ai.pi + 4).every(p => p[1] === cy); I.sprint = flat && !lad && Math.hypot(t.x - b.x, t.z - b.z) > 5; // like the direct chase: no sprinting in close (a sprint hit knocked both bots far apart)
  if (n[1] > cy && (b.onGround || b.hx)) I.jump = true; else if (b.hx && b.onGround && !lad) I.jump = true;
  return true;
}
// 봇 세부 난이도 (봇전 설정에서 봇마다, UI.botL[].lv = [판단 속도, 조준, 공격, 능력 사용]): 1~5단계, 공격 · 능력은 0 = 안 함. 쉬움 = 전부 2 · 보통 = 3 · 어려움 = 4(원래 봇 속도) · 5 = 어려움보다 셈.
// 판단: every 틱마다 한 번 생각(사이에는 마지막 입력 유지) · react 부활 뒤 첫 반응 · tgt 상대를 다시 고르는 간격 · pause 맞고 나서 멈칫하는 동안(hurtTime이 이보다 크면)
// 조준: turn 고개 돌리는 빠르기 · 공격: atk [간격 틱, 확률] · 능력: skill 분의 1 확률로 생각 · 5단계는 쿨타임 25% 짧게(cdk)
const BOT_DT = [
  { name: '판단 속도', min: 1, v: [null, { every: 5, react: 5, tgt: 60, pause: 3 }, { every: 3, react: 3, tgt: 45, pause: 4 }, { every: 2, react: 2, tgt: 30, pause: 4 }, { every: 1, react: 1, tgt: 15, pause: 4 }, { every: 1, react: .3, tgt: 5, pause: 7 }] },
  { name: '조준', min: 1, v: [null, { turn: .07 }, { turn: .12 }, { turn: .2 }, { turn: .3 }, { turn: .5 }] },
  { name: '공격', min: 0, v: [{ atk: null }, { atk: [10, .3] }, { atk: [6, .45] }, { atk: [4, .6] }, { atk: [2, .8] }, { atk: [1, 1] }] },
  { name: '능력 사용', min: 0, v: [{ skill: 0 }, { skill: 6 }, { skill: 3 }, { skill: 2 }, { skill: 1 }, { skill: 1, cdk: .75 }] },
];
const botLevel = lv => Object.assign({}, ...BOT_DT.map((D, i) => D.v[lv[i]]));
const BOT_LV = [2, 3, 4].map(n => botLevel([n, n, n, n])); // UI.botLv 0 쉬움 · 1 보통 · 2 어려움 (봇마다 정한 값 b.L이 없을 때: 개발 도구 테스트)
// 봇전 설정의 봇 하나(UI.botL 항목) → 플레이어: b.L = 난이도, b.cfg = 능력치 { hp 최대 체력(null = 능력 기본), dmg 주는 피해 배수, spd 이동 속도 배수, cdk 쿨타임 배수 } (05_player maxHp · updAttr · setCd, botDmg)
function botApply(b, o) { b.L = botLevel(o.lv); b.cfg = { hp: o.hp || null, dmg: o.dmg || 1, spd: o.spd || 1, cdk: b.L.cdk || 1 }; }
// src.by 가 준 피해에 곱할 배수 (봇이 부른 거미 · 개 · 투사체도 by = 봇)
function botDmg(id, by) { if (!by || by === id || !G.practice) return 1; const b = G.bots.find(q => q.id === by); return b && b.cfg ? b.cfg.dmg : 1; }
function botThink(b) {
  if (DEMO._in) return; // 능력 시범의 상대는 DEMO.direct 가 움직임 (여기서 입력을 지우면 가만히 서 있음)
  const I = b.inp; const L = b.L || BOT_LV[UI.botLv === undefined ? 2 : UI.botLv] || BOT_LV[2];
  const ai0 = b.ai; if (ai0 && ai0.last && b.alive && !b.spectator && UI.botAI !== false && (ai0.t + 1) % L.every !== 0) { ai0.t++; Object.assign(I, ai0.last); if (ai0.foll && ai0.target && ai0.target.alive) { I.jump = false; botFollow(b, I, ai0, ai0.target); ai0.last.f = I.f; ai0.last.s = I.s; ai0.last.sprint = I.sprint; } /* keep walking along the path (looking at the enemy instead walked into walls) */ else if (ai0.target) { const t = ai0.target; b.yaw = lerpA(b.yaw, yawTo(t.x - b.x, t.z - b.z), L.turn * .5); } return; } // between decisions: keep doing the same thing
  I.f = 0; I.s = 0; I.jump = false; I.sprint = false; I.use = false;
  if (!b.alive || b.spectator) return;
  if (UI.botAI === false) { I.sneak = false; return; } // 봇 AI 끄기: training dummies
  const ai = b.ai || (b.ai = { bad: {}, t: 0, target: null, strafe: Math.random() < .5 ? 1 : -1, wander: rand(-3, 3), react: randi(4, 10) * L.react, charge: 0, bow: 0, sneak: false });
  ai.t++;
  try { botDecide(b, I, ai, L); } finally { ai.last = { f: I.f, s: I.s, jump: false, sprint: I.sprint, use: I.use, sneak: I.sneak }; }
}
function botDecide(b, I, ai, L) {
  if (ai.t % L.tgt < L.every || !ai.target || !ai.target.alive || ai.target.spectator || isHid(ai.target)) ai.target = nearestOf(b, otherPlayers(b, 60).filter(q => !(ai.bad[q.id] > ai.t) && !SK.hsUnseen(b, q))); // hsUnseen: 피뢰침으로 위장하고 가만히 있는 사람은 못 알아봄
  const t = ai.target;
  // weapon slot = first non-skill item
  const wi = b.inv.findIndex(s => s && !ITEMS[s.id].use); if (b.drawT === 0 && !ai.sneak) b.sel = wi >= 0 ? wi : 0;
  if (!t) { if (L.skill) jobHook(b, 'idle'); b.yaw += .02; I.f = groundBelow(b.x - Math.sin(b.yaw) * 1.5, b.y, b.z + Math.cos(b.yaw) * 1.5, 4) ? .5 : 0; return; }
  const dx = t.x - b.x, dz = t.z - b.z, dist = Math.hypot(dx, dz), dy = t.y - b.y;
  const wantYaw = yawTo(dx, dz);
  b.pitch = lerp(b.pitch, clamp(-Math.atan2(t.y + t.h * .6 - (b.y + b.eye), dist), -1.4, 1.4), L.turn);
  const reach = b.reach;
  // far away, on another floor or behind a wall: follow a path (stairs · ladders · around walls) instead of running straight at them
  // (a gap in between, like the middle of the central pit and its rim, isn't near: they used to jump on the spot there)
  const near = dist < 3.5 && Math.abs(dy) < 1.2 && !ai.gap && SK.canSee(b, t) && BP.line(b, t); ai.foll = false;
  if (near) { ai.path = null; ai.pathT0 = -99; }
  if (!near && botFollow(b, I, ai, t)) {
    ai.foll = true;
    if (L.atk && dist < reach + .3 && Math.abs(dy) < 2.5 && b.charge() >= .95 && ai.t % L.atk[0] < L.every && Math.random() < L.atk[1] && SK.canSee(b, t)) { b.yaw = wantYaw; b.attack(); }
    if (ai.t < ai.react) return;
  } else {
  if (!ai.target) return;
  b.yaw = lerpA(b.yaw, wantYaw + Math.sin(ai.t * .07) * .05, L.turn);
  // movement
  if (dist > reach * .85) { I.f = 1; I.sprint = dist > 5; } else if (dist < .8) I.f = -.25; else I.f = .15; // only step back when really inside each other (both backing off at 1.3 looked like magnets pushing apart)
  if (ai.t % 60 === 0) ai.strafe *= -1; if (dist < 6) I.s = ai.strafe * .6;
  if (b.hurtTime > L.pause) { I.f = 0; I.s = 0; I.sprint = false; } // knocked back: pause a moment, then come again
  if (b.hx && b.onGround) I.jump = true;
  if (dy > .8 && dist < 3 && b.onGround) I.jump = true;
  // stuck detection: no progress toward the target for 2s -> walk sideways around for a while
  if (ai.t % 120 === 0 || ai.bestD === undefined) ai.bestD = dist;
  if (dist < ai.bestD - .5) { ai.bestD = dist; ai.noProg = 0; } else ai.noProg = (ai.noProg || 0) + 1;
  if (ai.detour > 0) { ai.detour--; I.f = .45; I.s = ai.dside; I.sprint = false; if (ai.detour % 15 === 0 && b.onGround) I.jump = true; }
  else if (ai.noProg > 40 && dist > reach + 1) { ai.detour = randi(30, 60); ai.dside = ai.dside ? -ai.dside : (Math.random() < .5 ? 1 : -1); ai.noProg = 0; }
  // edge safety: check the cell we are heading to
  const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw); const mvx = -sy * I.f - cy * I.s, mvz = cy * I.f - sy * I.s;
  for (const k of [0.8, 1.6]) { if (!groundBelow(b.x + mvx * k, b.y, b.z + mvz * k, 3)) { I.f = I.f > 0 ? 0 : I.f; I.s = -I.s; I.sprint = false; if (ai.detour > 0) ai.dside = -ai.dside; if (!groundBelow(b.x - mvx, b.y, b.z - mvz, 3)) { I.f = 0; I.s = 0; } break; } }
  // attack
  if (L.atk && dist < reach + .3 && Math.abs(dy) < 2.5 && b.charge() >= .95 && ai.t % L.atk[0] < L.every && Math.random() < L.atk[1]) b.attack();
  if (L.atk && b.charge() > .95 && !b.onGround && b.vy < 0 && dist < reach) b.attack();
  if (dist < reach && b.onGround && Math.random() < .02) I.jump = true; // crit jumps
  // shield
  if (b.off && dist < 3.5 && b.charge() < .6 && Math.random() < .5 && !b.held().use) I.use = true;
  if (ai.t < ai.react) return;
  }
  if (!L.skill || (L.skill > 1 && Math.random() > 1 / L.skill)) { if (b.job !== 'mefab3') I.sneak = false; return; } // slower bots think about skills less often
  const r = Math.random();
  const jb = BOT_JOB[b.job]; // 직업별 봇 행동 (js/jobs/<직업>.js)
  if (jb) jb(b, I, ai, t, dist, r, wantYaw);
  else if (MOD.defs[b.job] && MOD.defs[b.job].bot) MOD.fire(b, 'bot', t, dist);
  if (b.job !== 'mefab3') I.sneak = false;
}
