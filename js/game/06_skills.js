// ===================== skills =====================
const otherPlayers = (p, r) => G.players().filter(t => t.id !== p.id && !t.spectator && t.alive && !isHid(t) && !G.sameTeam(t.id, p.id) && (r === undefined || dist3(t, p) <= r));
// area attacks: enemy players plus enemy spiders / dogs (local or remote)
const otherTargets = (p, r) => G.targets().filter(t => t.id !== p.id && !(t.kind === 'mob' && t.owner === p.id) && !G.sameTeam(t.id, p.id) && (r === undefined || dist3(t, p) <= r));
const nearestOf = (p, list) => { let b = null, bd = 1e9; for (const t of list) { const d = dist3(t, p); if (d < bd) { bd = d; b = t; } } return b; };
const SK = {
  // ---------- generic (직업별 능력은 js/jobs/<직업>.js 가 Object.assign(SK, {...}) 로 넣는다) ----------
  passive(p) {
    if (p.st.dance) SK.danceTick(p);
    if ((p.frogF || p.st.dfB || p.st.dfQ) && p.alive && !p.spectator) SK.dfTick(p); // dude New 낚시 · 크레이트 버프 (Ai가 훔쳐도)
    if (p.job === 'bilcorner') SK.bilTick(p);
    if (p.st.trailUntil > G.tick) SK.trailTick(p);
    if (p.st.droneUp && p.vy <= 0) { p.st.droneUp = false; if (p.st.spinArmed) SK.spinStart(p); }
    if (p.st.spin) SK.spinTick(p);
    if (p.job === 'mefab3' || (p.st.aiSteal && p.st.aiSteal.ids.grab !== undefined)) SK.grabPassive(p); // stolen grab charges too
    if (p.st.aiPiece && G.tick % 10 === 0) { const c = p.st.aiPiece; G.particles('totem', c.x, c.y + .8, c.z, 2); SK.srRing(c.x, c.y + .1, c.z, .7, [.3, .8, 1], 10); }
    if (p.st.grab) SK.grabTick(p);
  },
  envTick(p) {
    const W = G.world, fx = Math.floor(p.x), fy = Math.floor(p.y - 0.5), fz = Math.floor(p.z); const under = W.get(fx, fy, fz);
    if (under === 37 && p.onGround) { p.yaw += 10 * D2R; if (p === G.me) AU.loop('360song', true); p._spin = true; }
    else if (p._spin) { p._spin = false; if (p === G.me) AU.loop('360song', false); }
    const pad = BL[under].pad, P = pad && G.padPos[pad]; // only the 2x2 spawn pads, not every block of that colored concrete in the map
    p.onPad = P && p.onGround && fy === P[1] - 1 && Math.abs(fx - P[0]) <= 1 && Math.abs(fz - P[2]) <= 1 ? pad : null;
  },
  onDeath(p) { if (p === G.me) AU.loop('360song', false); SK.danceEnd(p, false); if (p.job !== 'dude_new') p.frogs = p.frogF = 0; /* Ai가 훔쳐 모은 개구리는 죽으면 사라짐 */ },
  crossbow(p) {
    if (p.count('arrow') < 1) return p.fail('§c화살이 없어요');
    p.take('arrow', 1);
    const eye = { x: p.x, y: p.y + p.eye - .1, z: p.z };
    [-10, 0, 10].forEach((a, i) => { const v = lookVec(p.yaw + a * D2R, p.pitch); G.spawnArrow(p, eye, v, 3.15, { burst: true, noPick: true }); });
    p.addItem('arrow', 1); // tag success -> refund 1
    AU.sfx('bow', p, 1, 1.3); return true;
  },
  shootBow(p, drawT) {
    const f = drawT / 20; const pw = Math.min(1, (f * f + 2 * f) / 3); if (pw < 0.1 || p.count('arrow') < 1) return;
    p.take('arrow', 1); const eye = { x: p.x, y: p.y + p.eye - .1, z: p.z };
    G.spawnArrow(p, eye, lookVec(p.yaw, p.pitch), 3 * pw, { crit: pw >= 1 }); AU.sfx('bow', p, 1, 1 / (0.9 + Math.random() * .4) + pw * .5);
  },
  canSee(a, t) { const e = { x: a.x, y: a.y + a.eye, z: a.z }, c = { x: t.x, y: t.y + t.h * .6, z: t.z }, d = dist3(e, c) || 1; return !G.world.ray(e, { x: (c.x - e.x) / d, y: (c.y - e.y) / d, z: (c.z - e.z) / d }, d); },
  aimTarget(p, max) { const o = { x: p.x, y: p.y + p.eye, z: p.z }, d = lookVec(p.yaw, p.pitch); const wall = G.world.ray(o, d, max, B => B.solid); const lim = wall ? wall.t : max; let best = null, bt = lim;
    for (const t of otherTargets(p, max + 2)) { const hw = t.w / 2 + .1; const h = rayAABB(o, d, { x0: t.x - hw, y0: t.y, z0: t.z - hw, x1: t.x + hw, y1: t.y + t.h, z1: t.z + hw }); if (h !== null && h < bt) { bt = h; best = t; } } return best; },
  srRing(x, y, z, r, col, n, type) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; G.particles(type || 'dust', x + Math.cos(a) * r, y, z + Math.sin(a) * r, 1, col); } },
  srLine(a, b, col, step, type) { const L = dist3(a, b); for (let s = 0; s <= L; s += step) { const k = L ? s / L : 0; G.particles(type || 'dust', a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, 1, col); } },
  // ---------- shared helpers (same behavior as the dev tool's mod API, for jobs ported from dev-tool results) ----------
  // damage t from entity `by`, knocked away from `from` (or the attacker); type 'melee' | 'magic' | 'explosion' | 'fire'
  deal(t, amt, by, type = 'magic', kb = 0, from) {
    if (!t || !t.alive) return; const f = from || by; let dx, dz; if (f) { dx = t.x - f.x; dz = t.z - f.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    G.damage(t, Math.max(0, +amt || 0), { type, by: by ? by.id : undefined, dx, dz, kbx: +kb || 0, nokb: !f, fx: f ? f.x : undefined, fz: f ? f.z : undefined });
  },
  near(p, x, y, z, r) { return otherTargets(p).filter(t => Math.hypot(t.x - x, t.y + t.h / 2 - y, t.z - z) <= r + t.w / 2); }, // enemies around a point
  // explosion at (x, y, z): every enemy in r takes dmg (falloff: less at the edge), knockback kb
  blast(p, x, y, z, r, dmg, kb = 1.2, falloff = true) {
    const hit = SK.near(p, x, y, z, r); for (const t of hit) { const d = Math.hypot(t.x - x, t.z - z), f = falloff ? clamp(1 - d / (r + .5), .35, 1) : 1; SK.deal(t, dmg * f, p, 'explosion', kb, { x, z }); }
    G.fx('explosion', x, y, z); G.sound('explode_', { x, y, z }, 24, 1); return hit;
  },
  effOn(t, name, amp, sec) { if (!t || t.kind === 'mob') return; if (t.local) t.addEff(name, amp, sec); else G.applyFx(t, [[name, amp, sec]]); }, // effect on anyone (remote players too)
  maxHpOf(t) { return !t ? 0 : typeof t.maxHp === 'function' ? t.maxHp() : t.maxHp || 0; },
  addMaxHp(p, n) { if (!p || !p.local) return; p.st.modHp = clamp((p.st.modHp || 0) + (+n || 0), -18, 80); p.hp = Math.min(p.hp, p.maxHp()); }, // this life only (p.st resets on death)
  title(p, a, b) { if (p === G.me) UI.title(a, b || '', { fi: 5, st: 40, fo: 15 }); },
  solid(x, y, z) { return !!BL[G.world.get(Math.floor(x), Math.floor(y), Math.floor(z))].solid; },
  // straight-line teleport up to dist blocks on the ground plane, stopping before walls; returns the distance moved.
  // checks the whole body box (not just the center line) every 0.1 so it can't end half inside a wall and slip through
  blink(p, dist) {
    const d = lookVec(p.yaw, 0), k = SK.blinkDist(p, dist);
    p.x = p.px = p.x + d.x * k; p.py = p.y; p.z = p.pz = p.z + d.z * k; p.vx = p.vy = p.vz = 0; p.fallDist = 0; return k;
  },
  blinkDist(p, dist) { // how far blink can go (no move); also used by the mod API api.blink
    const d = lookVec(p.yaw, 0), hw = p.w / 2, y0 = p.y + .1, y1 = p.y + p.h - .01, bs = [];
    const free = (x, z) => { G.world.boxes(x - hw, y0, z - hw, x + hw, y1, z + hw, bs); for (const o of bs) if (x - hw < o[3] && x + hw > o[0] && y0 < o[4] && y1 > o[1] && z - hw < o[5] && z + hw > o[2]) return false; return true; };
    let k = 0; for (let i = 1, n = Math.floor(dist * 10 + 1e-6); i <= n; i++) { const s = i / 10; if (!free(p.x + d.x * s, p.z + d.z * s)) break; k = s; }
    return k;
  },
  // ---------- effects everyone sees (G.emitAndApply → every client draws the same thing) ----------
  // one-shot: ops ['p', type, x, y, z, n, col] particles · ['l', ax, ay, az, bx, by, bz, col, step, type] line · ['r', x, y, z, r, col, n, type] ring (type = 파티클 종류, 없으면 dust)
  vfx(...ops) { G.emitAndApply({ k: 'jfx', o: ops.map(o => o.map(v => typeof v === 'number' ? r1(v) : v)) }); },
  vfxRun(ops) { for (const o of ops || []) { if (o[0] === 'p') G.particles(o[1], o[2], o[3], o[4], o[5], o[6]); else if (o[0] === 'l') SK.srLine({ x: o[1], y: o[2], z: o[3] }, { x: o[4], y: o[5], z: o[6] }, o[7], o[8] || .4, o[9]); else if (o[0] === 'r') SK.srRing(o[1], o[2], o[3], o[4], o[5], o[6] || 24, o[7]); } },
  np(type, x, y, z, n, col) { SK.vfx(['p', type, x, y, z, n, col]); },
  nl(a, b, col, step) { SK.vfx(['l', a.x, a.y, a.z, b.x, b.y, b.z, col, step]); },
  nr(x, y, z, r, col, n) { SK.vfx(['r', x, y, z, r, col, n]); },
  // 마크식 능력 소리 (사용자 요청, 소리 블록 가락 + 바닐라 효과음): 이름 → [[틱, 소리(PACK_SFX), 반음, 크기], …]. 모두에게 들림. tr = 전체를 옮길 반음
  MCS: {
    dfdig: [[0, 'poof', 0, .4], [2, 'hat', -5, .5]], dffound: [[0, 'nbell', 7, .6], [2, 'nbell', 12, .7]], dfcast: [[0, 'bow', -14, .5]], dfmake: [[0, 'nbit', 0, .5], [2, 'nbell', 5, .6], [4, 'nbell', 12, .6]], // dude New 개구리
    shadow: [[0, 'evoke', 4, .5], [0, 'nbit', 0, .5], [2, 'nbit', -5, .5]], doom: [[0, 'evokeprep', 0, .5], [0, 'bass', 0, .9], [4, 'bass', -3, .9], [8, 'bass', -6, .9]],
    allay: [[0, 'evokeprep', 5, .4], [0, 'nchime', 0, .6], [2, 'nchime', 4, .6], [4, 'nchime', 7, .6], [6, 'nchime', 12, .7]], soulburst: [[0, 'soul', 0, .6], [0, 'nflute', 7, .6], [2, 'nflute', 3, .6], [4, 'nflute', 0, .6]],
    toss: [[0, 'bow', -14, .5]], cine: [[0, 'nbit', 12, .5], [1, 'nbit', 7, .5], [2, 'nbit', 0, .5], [2, 'amethyst', 0, .5]], // 눈덩이 던지기 (마크도 활 소리를 낮게 튼 것) · 레이저
    tri1: [[0, 'nxylo', 0, .7], [1, 'nxylo', 7, .7]], tri2: [[0, 'nxylo', 0, .7], [1, 'nxylo', 4, .7], [2, 'nxylo', 7, .7]], tri3: [[0, 'pling', 12, .7], [1, 'pling', 7, .7], [2, 'pling', 4, .7], [0, 'firework', 5, .4]], // 삼각형: 각도가 클수록 음이 많음
    trileap: [[0, 'teleport', 0, .6], [1, 'nxylo', 7, .6], [2, 'nxylo', 12, .6]], half: [[0, 'glass', 2, .5], [1, 'nchime', 0, .6], [3, 'nchime', 4, .6], [5, 'nchime', 7, .6]], illu: [[0, 'beacon', 4, .6], [0, 'pling', 0, .7], [2, 'pling', 4, .7], [4, 'pling', 7, .7], [6, 'pling', 12, .8], [6, 'bass', 0, .9]],
    count: [[0, 'pling', 0, .7], [0, 'hat', 0, .6]], dodge: [[0, 'nchime', 7, .6], [1, 'nchime', 12, .6]],
    charge: [[0, 'nbell', 0, .5], [3, 'nbell', 2, .5], [6, 'nbell', 4, .6], [9, 'nbell', 7, .6]], scholar: [[0, 'nbell', 0, .6], [2, 'nbell', 4, .6], [4, 'nbell', 7, .6], [6, 'nbell', 12, .8]], guard: [[0, 'shield', 0, .8], [0, 'beacon', 5, .5], [2, 'nchime', 7, .6]], swap: [[0, 'teleport', 0, .7], [1, 'nxylo', 0, .5], [3, 'nxylo', 5, .5]],
  },
  mcs(name, at, tr) { G.emitAndApply({ k: 'mcs', n: name, t: tr || undefined, p: [r1(at.x), r1(at.y), r1(at.z)] }); },
  mcsPlay(ev) { const L = SK.MCS[ev.n]; if (!L || !ev.p) return; const pos = { x: ev.p[0], y: ev.p[1], z: ev.p[2] }; for (const [t, k, n, v] of L) { const f = () => AU.sfx(k, pos, v, Math.pow(2, (n + (ev.t || 0)) / 12)); if (t) G.after(t, f); else f(); } },
  nsyn(d, at) { G.emitAndApply({ k: 'syn', d, p: at ? [r1(at.x), r1(at.y), r1(at.z)] : 0 }); }, // AU.synth heard by everyone nearby
  // lasting visuals of one player (allays circling, gauge orbs …): s = small state, null = off. Every client calls JOB_HOOK[job].vis(e, s, age, tick) each tick
  // (s holds durations in ticks from now: age = ticks since it was sent). Cleared on death.
  jv(p, s) { G.emitAndApply({ k: 'jv', id: p.id, j: p.job, s: s || null }); },
  // job status lines from the same jv state (JOB_HOOK[job].badge(owner, s, age, target, self) → HTML): above other players' heads (UI.tags) and my own HUD (#jobHud, self = true)
  jobBadges(tg, self) {
    let h = ''; for (const [id, v] of G.jvis) { const H = JOB_HOOK[v.j]; if (!H || !H.badge) continue; const e = G.entity(id); if (!e || e.job !== v.j || !e.alive || e.spectator) continue; const b = H.badge(e, v.s, G.tick - v.t0, tg, self); if (b) h += b; }
    return h;
  },
  jvisTick() {
    for (const [id, v] of G.jvis) { const e = G.entity(id); if (!e || e.job !== v.j) { G.jvis.delete(id); continue; } /* gone / switched job */ if (!e.alive || e.spectator) continue; const H = JOB_HOOK[v.j]; if (H && H.vis) H.vis(e, v.s, G.tick - v.t0, G.tick); }
  },
  // 결계 (G.barriers, 모든 클라이언트가 같은 목록 — JOB_HOOK ev 로 만듦): {by, x, y, z, r, t0, end, …}
  // 투사체는 쏜 사람 쪽 클라이언트가 지움: 밖에서 안으로 들어오는 것만 (안에서 쏜 것은 그대로)
  barrierTick() {
    G.barriers = G.barriers.filter(d => G.tick < d.end);
    for (const d of G.barriers) {
      const cy = d.y + .9, cross = q => { // 다음 틱에 결계 안을 지나가는지
        const ax = q.x - d.x, ay = q.y - cy, az = q.z - d.z; if (ax * ax + ay * ay + az * az < d.r * d.r) return !!(q.age <= 1 && Math.hypot(ax - q.vx * q.age, ay - q.vy * q.age, az - q.vz * q.age) >= d.r); // (첫 틱에 이미 들어온 빠른 것)
        const l2 = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz || 1e-9, k = clamp(-(ax * q.vx + ay * q.vy + az * q.vz) / l2, 0, 1); return Math.hypot(ax + q.vx * k, ay + q.vy * k, az + q.vz * k) < d.r;
      };
      const foe = id => id !== d.by && !G.sameTeam(id, d.by), pop = q => { const ax = q.x - d.x, ay = q.y - cy, az = q.z - d.z, l = Math.hypot(ax, ay, az) || 1; SK.vfx(['p', 'mccloud', d.x + ax / l * d.r, cy + ay / l * d.r, d.z + az / l * d.r, 5], ['p', 'mcspark', d.x + ax / l * d.r, cy + ay / l * d.r, d.z + az / l * d.r, 6, [.95, .8, .4]]); SK.mcs('mbpop', q); };
      for (const a of G.arrows) if (a.local && !a.dead && !a.stuck && foe(a.owner) && cross(a)) { a.dead = true; G.emit({ k: 'ae', id: a.id }); pop(a); }
      for (const q of SK.bolts) if (!q.dead && foe(q.owner.id) && cross(q)) { q.dead = true; SK.vboltEnd(q.vid); pop(q); }
      for (const q of MOD.proj) if (!q.dead && foe(q.owner.id) && cross(q)) { q.dead = true; pop(q); }
    }
  },
  // 결계 주인이 결계 안에 있고 때린 사람이 결계 밖(1칸 넘게)에 있으면 그 공격은 안 맞음 (레이저 · 능력처럼 투사체가 아닌 것)
  barred(p, src) {
    if (!src.by || src.by === p.id || src.mob) return false; const a = G.entity(src.by); if (!a || src.type === 'mob') return false;
    for (const d of G.barriers) if (d.by === p.id && G.tick < d.end && dist3(p, d) <= d.r && dist3(a, d) > d.r + 1) { SK.vfx(['p', 'mccloud', p.x, p.y + 1, p.z, 6]); return true; }
    return false;
  },
  // visual copy of a projectile on every client (the owner simulates the real one and ends the copy): v = per-tick velocity
  _vbN: 0,
  vbolt(p, pos, v, col, n, life, g, s) { const id = p.id + ':v' + (++SK._vbN); G.emitAndApply({ k: 'vb', id, p: [r1(pos.x), r1(pos.y), r1(pos.z)], v: [r1(v.x), r1(v.y), r1(v.z)], c: col, n, l: life, g: g || 0, s }); return id; }, // s = 모양 이름 (DRAW_HOOKS 가 그림)
  vboltSet(id, pos, v) { G.emitAndApply({ k: 'vbu', id, p: [r1(pos.x), r1(pos.y), r1(pos.z)], v: [r1(v.x), r1(v.y), r1(v.z)] }); },
  vboltEnd(id) { if (id) G.emitAndApply({ k: 'vbx', id }); },
  vboltTick() {
    const W = G.world;
    for (const b of G.vbolts) { b.age++; for (let s = 0; s < 4 && !b.dead; s++) { b.vy -= b.g / 4; b.x += b.vx / 4; b.y += b.vy / 4; b.z += b.vz / 4; if (W.solidAt(b.x, b.y, b.z)) b.dead = true; } if (b.age > b.life) b.dead = true; if (!b.dead) { if (VBOLT_TICK[b.s]) VBOLT_TICK[b.s](b); else if (b.s && b.s.startsWith('mc')) for (let i = 0; i < b.n; i++) G.particles(b.s, b.x - b.vx * i / b.n, b.y - b.vy * i / b.n, b.z - b.vz * i / b.n, 1, b.col); /* 마크 파티클 꼬리 (한 틱에 지나온 길을 고르게) */ else G.particles('dust', b.x, b.y, b.z, b.n, b.col); } }
    G.vbolts = G.vbolts.filter(b => !b.dead);
  },
  // simple magic projectile, simulated by the owner's client (everyone sees its trail: SK.vbolt): o = { speed, gravity, size, life (ticks), damage, type, kb, color, trail, pierce, onHit(t, pos), shape }
  bolts: [],
  bolt(p, o) {
    const d = o.dir || lookVec(p.yaw, p.pitch), sp = o.speed || 1.2, e = { x: p.x, y: p.y + p.eye, z: p.z };
    SK.bolts.push({ owner: p, x: e.x + d.x * .6, y: e.y + d.y * .6 - .1, z: e.z + d.z * .6, vx: d.x * sp, vy: d.y * sp, vz: d.z * sp, gravity: o.gravity || 0, size: o.size || .3, damage: o.damage || 0, type: o.type || 'magic', kb: o.kb || 0,
      life: o.life || 60, color: o.color || [1, .6, .2], trail: o.trail || 2, pierce: !!o.pierce, onHit: o.onHit, hitIds: new Set(), age: 0 });
    const q = SK.bolts[SK.bolts.length - 1]; q.vid = SK.vbolt(p, q, { x: q.vx, y: q.vy, z: q.vz }, q.color, q.trail, q.life + 1, q.gravity, o.shape); // everyone sees the trail
  },
  boltTick() {
    const W = G.world;
    for (const q of SK.bolts) {
      if (q.dead) continue; q.age++; const sub = 4;
      for (let s = 0; s < sub && !q.dead; s++) {
        q.vy -= q.gravity / sub; q.x += q.vx / sub; q.y += q.vy / sub; q.z += q.vz / sub;
        if (W.solidAt(q.x, q.y, q.z)) { q.dead = true; break; }
        for (const t of otherTargets(q.owner, 60)) { if (q.hitIds.has(t.id)) continue; const hw = t.w / 2 + q.size; if (Math.abs(t.x - q.x) < hw && Math.abs(t.z - q.z) < hw && q.y > t.y - q.size && q.y < t.y + t.h + q.size) {
          q.hitIds.add(t.id); if (q.damage) SK.deal(t, q.damage, q.owner, q.type, q.kb, { x: q.x - q.vx, z: q.z - q.vz });
          if (q.onHit) q.onHit(t, { x: q.x, y: q.y, z: q.z });
          if (!q.pierce) { q.dead = true; break; } } }
      }
      if (!q.dead && q.age >= q.life) q.dead = true;
      if (q.dead) SK.vboltEnd(q.vid);
    }
    SK.bolts = SK.bolts.filter(q => !q.dead);
  },
};

// ===================== mobs =====================
const MOBT = {
  spider: { hp: 7, atk: 2, kb: .3, spd: .35, sc: .6, w: 1.4, h: .9 },
  cave: { hp: 1, atk: 1, kb: .1, spd: .35, sc: .3, w: .7, h: .5 },
  big: { hp: 40, atk: 4, kb: 0, spd: .25, sc: 1.5, w: 1.4, h: .9 },
  dog: { hp: 15, atk: 3, kb: .3, spd: .5, sc: 1, w: .6, h: .85 },
  cat: { hp: 20, atk: 4, kb: .3, spd: .5, sc: 1, w: .7, h: 1.35 }, // 스크래치 고양이: 스스로 생각하지 않고 스크립트대로만 (SK.scCat)
};
class Mob {
  constructor(id, type, owner, x, y, z) {
    const T = MOBT[type]; this.id = id; this.type = type; this.owner = owner; this.kind = 'mob'; this.local = true; this.alive = true;
    this.hp = T.hp; this.maxHp = T.hp; this.w = T.w * T.sc; this.h = T.h * T.sc; this.x = x; this.y = y; this.z = z; this.px = x; this.py = y; this.pz = z;
    this.vx = 0; this.vy = 0; this.vz = 0; this.yaw = 0; this.onGround = false; this.atkCd = 10; this.life = -1; this.invul = 0; this.hurtTime = 0; this.target = null; this.age = 0;
  }
  tick() {
    const T = MOBT[this.type]; this.px = this.x; this.py = this.y; this.pz = this.z; this.age++;
    if (this.life > 0 && --this.life === 0) { this.alive = false; G.fx('poof', this.x, this.y, this.z); this.burst(); return; }
    if (this.invul > 0) this.invul--; if (this.hurtTime > 0) this.hurtTime--; if (this.atkCd > 0) this.atkCd--;
    if (this.type === 'cat') { SK.scCat(this); return; }
    const dog = this.type === 'dog', own = dog ? G.entity(this.owner) : null;
    const ownD = own && own.alive && !own.spectator ? Math.hypot(own.x - this.x, own.z - this.z) : 0; const leash = dog && ownD > 12;
    if (leash) this.target = null;
    if (!leash && (this.age % 10 === 1 || !this.target || !this.target.alive || this.target.spectator)) {
      let b = null, bd = dog ? 16 : 40;
      // dogs: a spider right next to the dog (3 blocks) first, then whatever the summoner last hit / was hit by,
      // then the nearest enemy player within 16 blocks, then the nearest spider within 16 blocks
      let near = null, far = null;
      if (dog) { let nd = 3, fd = 16; for (const m of [...G.mobs, ...G.rmobs.values()]) { if (m === this || m.type === 'dog' || !m.alive || m.owner === this.owner || G.sameTeam(m.owner, this.owner)) continue; const d = dist3(m, this); if (d < nd) { nd = d; near = m; } if (d < fd) { fd = d; far = m; } } b = near; }
      const mk = own && own.st && own.st.dogMark; if (!b && mk && G.tick < mk.until) { const e = G.entity(mk.id); if (e && e.alive && !e.spectator && dist3(e, this) < 24 && !G.sameTeam(e.id, this.owner)) b = e; }
      if (!b) for (const t of G.players()) { if (t.id === this.owner || t.spectator || !t.alive || G.sameTeam(t.id, this.owner)) continue; const d = dist3(t, this); if (d < bd) { bd = d; b = t; } }
      if (!b && dog) b = far;
      this.target = b;
    }
    const t = this.target; let ix = 0, iz = 0; let fast = 1;
    const stun = this.hurtTime > 2; // MC-like: knocked back, pauses, then comes again
    if (t && !stun) {
      const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz) || 1; ix = dx / d; iz = dz / d; this.yaw = yawTo(dx, dz);
      const reach = Math.sqrt((2 * this.w) ** 2 + (t.w || .6)) + .2;
      if (d < reach && t.y < this.y + this.h + .1 && t.y + t.h > this.y - .1 && this.atkCd === 0) { // MC: attack box is not grown vertically
        const vsSpider = dog && t.kind === 'mob' && t.type !== 'dog' && t.type !== 'cat';
        this.atkCd = vsSpider ? 10 : dog ? 30 : 20; // dogs bite players every 1.5 s
        G.damage(t, vsSpider ? 10 : T.atk, { type: 'mob', by: this.owner, dx: ix, dz: iz, kbx: T.kb, fx: this.x, fz: this.z, mob: 1 });
        if (dog) G.sound('ukchuk_2b', this, 16);
      }
      if (this.onGround && d > 2 && d < 4 && Math.random() < .05) { this.vy = .4; this.vx += ix * .3; this.vz += iz * .3; }
    }
    else if (!t && !stun && dog && own && own.alive && !own.spectator) { // follow the summoner (always, whenever not fighting)
      const dx = own.x - this.x, dz = own.z - this.z, d = Math.hypot(dx, dz); if (d > 6) fast = 1.5;
      if (d > 16 || Math.abs(own.y - this.y) > 8) { this.x = this.px = own.x; this.y = this.py = own.y + .1; this.z = this.pz = own.z; this.vx = this.vy = this.vz = 0; }
      else if (d > 3) { ix = dx / d; iz = dz / d; this.yaw = yawTo(dx, dz); }
    }
    const g0 = this.onGround; const acc = g0 ? T.spd * 0.295 * fast : 0.02;
    this.vx += ix * acc; this.vz += iz * acc;
    const r = moveAABB(G.world, this, this.vx, this.vy, this.vz, 0.6);
    this.onGround = r.ground; const bump = (r.hx || r.hz) && (ix || iz);
    if (bump && !dog) this.vy = 0.2; // spiders climb walls
    else if (bump && this.onGround) this.vy = 0.42; // dogs only jump
    else { if (r.hy && this.vy > 0) this.vy = 0; if (this.onGround && this.vy < 0) this.vy = 0; this.vy = (this.vy - 0.08) * 0.98; }
    if (r.hx) this.vx = 0; if (r.hz) this.vz = 0;
    const fr = g0 ? 0.546 : 0.91; this.vx *= fr; this.vz *= fr;
    if (aabbBlocks(G.world, this, d => d.lava) || this.y < -20) this.hurt(4, { type: 'lava', nokb: true });
  }
  burst() { if (this.type !== 'big' || this._burst) return; this._burst = true; const o = G.entity(this.owner) || { id: this.owner }; for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; const c = G.spawnMob('cave', o, this.x, this.y + .3, this.z); c.vx = Math.cos(a) * .35; c.vz = Math.sin(a) * .35; c.vy = .35; c.life = 81; } }
  hurt(a, src) {
    if (!this.alive) return false;
    if (src.by && G.sameTeam(src.by, this.owner)) return false; if (src.by) a *= botDmg(this.owner, src.by);
    if (this.type !== 'dog' && this.type !== 'cat' && src.by && !src.mob && G.players().some(p => p.id === src.by)) a = Math.max(a, this.hp); // 스파이더's spiders die in one hit from a player
    if (this.invul > 10) return false; this.invul = 20; this.hurtTime = 10; this.hp -= a;
    if (!src.nokb && src.dx !== undefined) { const one = s => { this.vx = this.vx / 2 + src.dx * s; this.vz = this.vz / 2 + src.dz * s; if (this.onGround) this.vy = Math.min(.4, this.vy / 2 + s); }; one(.4); if (src.kbx) one(src.kbx * .5); }
    if (this.type === 'dog') AU.sfx(PACK.on ? 'wolfhurt' : 'hurt', this, .5, PACK.on ? 1 : 1.7); else if (this.type === 'cat') AU.sfx('hurt', this, .6, 1.5); else AU.sfx('spider', this, .6, 1.4);
    if (this.hp <= 0) {
      this.alive = false; G.fx('poof', this.x, this.y + .3, this.z);
      this.burst(); if (this.type === 'cat') SK.scFall(this);
    }
    return true;
  }
}

// ===================== arrows =====================
class Arrow {
  constructor(id, owner, o, v, sp, opt = {}) { this.id = id; this.owner = owner; this.x = o.x; this.y = o.y; this.z = o.z; this.vx = v.x * sp; this.vy = v.y * sp; this.vz = v.z * sp; this.stuck = false; this.life = 600; this.burst = !!opt.burst; this.crit = !!opt.crit; this.noPick = !!opt.noPick; this.potion = !!opt.potion; this.local = !!opt.local; this.age = 0; this.dead = false; }
  tick() {
    this.age++;
    if (this.stuck) { if (--this.life <= 0) this.dead = true; if (this.local) this.checkBurst(); if (this.local && !this.noPick && !this.burst) { const o = G.entity(this.owner); if (o && o.local && dist3(o, this) < 1.5 && this.age > 10) { o.addItem('arrow', 1); this.dead = true; AU.sfx('pop', o, .5); } } return; }
    const sp = Math.hypot(this.vx, this.vy, this.vz); const d = { x: this.vx / sp, y: this.vy / sp, z: this.vz / sp };
    const bh = G.world.ray(this, d, sp);
    if (this.local) {
      let best = null, bt = bh ? bh.t : sp;
      for (const t of G.targets()) { if (t.id === this.owner && this.age < 5) continue; const tt = rayAABB(this, d, t, bt, .3); if (tt !== null && tt < bt) { bt = tt; best = t; } }
      if (best && this.potion) { this.x += d.x * bt; this.y += d.y * bt; this.z += d.z * bt; this.splash(); return; }
      if (best) {
        let dmg = Math.ceil(sp * 2); if (this.crit) dmg += randi(0, Math.floor(dmg / 2 + 1));
        const l = Math.hypot(this.vx, this.vz) || 1;
        G.damage(best, dmg, { type: 'proj', by: this.owner, dx: this.vx / l, dz: this.vz / l, kbx: 0, fx: this.x, fz: this.z });
        AU.sfx('arrowhit', best); this.dead = true; G.emit({ k: 'ae', id: this.id }); return;
      }
    }
    if (bh && this.potion) { this.x += d.x * bh.t; this.y += d.y * bh.t; this.z += d.z * bh.t; if (this.local) this.splash(); else { this.dead = true; G.particles('potion', this.x, this.y, this.z); AU.sfx('glass', this, .5); } return; }
    if (bh) { this.x += d.x * bh.t; this.y += d.y * bh.t; this.z += d.z * bh.t; this.stuck = true; AU.sfx('arrowhit', this, .5); if (this.local) this.checkBurst(); return; }
    this.x += this.vx; this.y += this.vy; this.z += this.vz; this.vx *= .99; this.vy = this.vy * .99 - .05; this.vz *= .99;
    if (this.crit && this.age % 2 === 0) G.particles('crit', this.x, this.y, this.z, 1);
    if (this.local) this.checkBurst();
    if (this.y < -25) this.dead = true;
  }
  // splash potion of harming II: 6 to everyone within 3 blocks of the impact (thrower excluded)
  splash() {
    for (const t of G.targets()) { if (t.id === this.owner) continue; const c = { x: t.x, y: t.y + t.h / 2, z: t.z }; if (dist3(c, this) <= 3) G.damage(t, 6, { type: 'magic', by: this.owner, nokb: true }); }
    G.particles('potion', this.x, this.y, this.z); AU.sfx('glass', this, .5); this.dead = true;
  }
  checkBurst() {
    if (!this.burst || this.dead) return;
    const id = G.world.get(Math.floor(this.x), Math.floor(this.y - .5), Math.floor(this.z));
    if (!id || !BL[id].solid && !BL[id].snow) { if (!this.stuck) return; }
    let b = null, bd = 3; for (const t of G.targets()) { if (t.id === this.owner || G.sameTeam(t.id, this.owner)) continue; const dd = dist3(t, this); if (dd <= bd) { bd = dd; b = t; } }
    if (b) G.damage(b, 8, { type: 'explosion', by: this.owner, nokb: true, fx: this.x, fz: this.z });
    G.fx('flame', this.x, this.y, this.z); this.dead = true; G.emit({ k: 'ae', id: this.id });
  }
}
