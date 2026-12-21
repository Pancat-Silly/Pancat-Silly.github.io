// ===================== 능력 시범 (능력 정보 화면의 "영상" 칸) =====================
// No video files: the real engine plays the job's abilities one after another on a small stage of its own.
// Everything the engine keeps in globals (G.*, the chunk meshes, NET, UI messages …) is swapped in only while the demo steps / draws
// (DEMO.run) and swapped back right after, so the lobby, the room and even a running match never notice it.
// The #cv canvas itself moves into the box while the demo is on (one WebGL context, no extra copy per frame).
const DEMO = {
  on: false, job: null, items: [], i: 0, t: 0, acc: 0, S: null, box: null, snd: true, onItem: null, srcs: [], world: null, orig: null, chunks: null, fx: [],
  A: { x: 24.5, y: 3, z: 15.5 }, // where the demo player starts (looks toward +z, the dummy stands d blocks ahead)
  // G fields that belong to one "game"
  KEYS: ['tick', 'phase', 'world', 'orig', 'me', 'bots', 'remotes', 'mobs', 'rmobs', 'arrows', 'drops', 'chains', 'parts', 'timers', 'ices', 'vigs', 'pigs', 'dancers', 'jvis', 'barriers', 'vbolts', 'cut', 'domains', 'ghosts', 'dashFx', 'fangs', 'fangLines', 'zones', 'fangHit', 'match', 'winShown', 'matchT0', 'winCut', 'endGrace', 'kills', 'practice', 'ffa', 'uniq', 'camPos', 'lastStep', 'pads'],
  fresh() {
    const A = this.A, pad = z => ({ x: A.x, y: A.y, z, k: 'red' });
    return { tick: 1000, phase: 'game', world: this.world, orig: this.orig, me: null, bots: [], remotes: new Map(), mobs: [], rmobs: new Map(), arrows: [], drops: [], chains: [], parts: [], timers: [], ices: [], vigs: [], pigs: [], dancers: new Map(), jvis: new Map(), barriers: [], vbolts: [], cut: null, domains: [], ghosts: [], dashFx: new Map(), fangs: [], fangLines: [], zones: [], fangHit: new Map(), match: false, winShown: false, matchT0: 0, winCut: null, endGrace: 0, kills: {}, practice: true, ffa: true, uniq: false, camPos: null, lastStep: 0, pads: [pad(A.z), pad(A.z + 8), pad(A.z + 8), pad(A.z + 8)] };
  },
  // stage: floor top at y 2 (비글's 다 부셔버려 only breaks blocks above it), a few walls and pillars to break / climb
  build() {
    if (this.world) return; const W = this.world = new World(48, 48, 48), set = (x, y, z, v) => { W.b[(y * W.sz + z) * W.sx + x] = v; };
    for (let z = 4; z < 44; z++) for (let x = 4; x < 44; x++) { const r = Math.hypot(x - 23.5, z - 23.5); if (r > 19.5) continue; set(x, 1, z, 2); set(x, 2, z, r > 18.3 ? 2 : (x >> 1) + (z >> 1) & 1 ? 1 : 3); }
    for (let x = 17; x <= 31; x++) for (let y = 3; y <= 6; y++) if (y < 6 || x % 2) set(x, y, 35, 20); // back wall
    for (const [x, z] of [[11, 15], [11, 31], [36, 31]]) { for (let y = 3; y <= 7; y++) set(x, y, z, 9); set(x, 8, z, 4); }
    this.orig = W.b.slice(); this.chunks = new Map(); for (let i = 0; i < W.cx * W.cy * W.cz; i++) W.dirty.add(i);
  },
  // ---------- sandbox ----------
  run(fn) {
    if (this._in) return; this._in = true;
    const S = this.S, g = {}, u = {}, no = () => { }; for (const k of this.KEYS) { g[k] = G[k]; G[k] = S[k]; }
    const ui = { chat: no, title: (a, b) => this.msg(a, b), actionbar: a => this.msg('', a), noCd: false, hurtFlash: no, folPop: no, applyInput: () => this.direct(), botAI: false, god: false, botLv: 2, deathMode: 'hide', menuDirty: UI.menuDirty };
    for (const k in ui) { u[k] = [k in UI && Object.prototype.hasOwnProperty.call(UI, k), UI[k]]; UI[k] = ui[k]; }
    const net = NET.mode, r = { third: R.third, fov: R.fov, fovS: R.fovS, demoCam: R.demoCam, cam: R.cam }, ch = R.gfx.chunks, bolts = SK.bolts, proj = MOD.proj, sprites = MOD.sprites, used = MOD.used, play = AU.play, ctx = AU.ctx;
    NET.mode = 'off'; R.third = 1; R.fov = 60; R.fovS = 1; R.demoCam = this.cam; R.gfx.chunks = this.chunks; SK.bolts = S.bolts; MOD.proj = S.proj; MOD.sprites = S.sprites; MOD.used = {};
    if (!this.snd) AU.ctx = null; else AU.play = (n, o = {}) => { const s = play.call(AU, n, Object.assign({}, o, { gain: (o.gain || 1) * .7 })); if (s) { this.srcs.push(s); if (this.srcs.length > 40) this.srcs.shift(); } return s; };
    try { fn(); } finally {
      for (const k of this.KEYS) { S[k] = G[k]; G[k] = g[k]; } S.bolts = SK.bolts; S.proj = MOD.proj; S.sprites = MOD.sprites; SK.bolts = bolts; MOD.proj = proj; MOD.sprites = sprites; MOD.used = used;
      for (const k in u) if (u[k][0]) UI[k] = u[k][1]; else delete UI[k];
      NET.mode = net; Object.assign(R, r); R.gfx.chunks = ch; AU.play = play; AU.ctx = ctx; this._in = false;
    }
  },
  // 장면 설명 한 줄 (C.say = [[틱, 글], …]) · 내 능력의 지금 상태(지하 시간 · 보호막 …)
  hud() {
    if (!this.box) return; const put = (k, h) => { let el = this[k]; if (!el || el.parentNode !== this.box) { el = this[k] = document.createElement('div'); el.className = k; this.box.appendChild(el); } if (el._h !== h) { el._h = h; el.innerHTML = h; el.style.display = h ? '' : 'none'; } };
    const S = this.C.say || [], n = S.filter(q => q[0] <= this.t).length; put('dmsay', n ? (S.length > 1 ? '<i>' + n + '/' + S.length + '</i>' : '') + esc(S[n - 1][1]) : ''); put('dmme', G.me.alive && !G.cut ? SK.jobBadges(G.me, true) : '');
  },
  // ---------- open / close ----------
  itemsOf(job) { const J = JOBS[job]; return J && J.demo ? J.demo.filter(id => ITEMS[id]) : J ? [...J.kit.filter(Boolean).map(k => k[0]).filter(id => ITEMS[id] && (ITEMS[id].dmg || ITEMS[id].use)), ...(J.off ? [J.off] : [])] : []; },
  start(box, job, onItem) {
    this.stop(); if (!R.gfx) return; this.items = this.itemsOf(job); if (!this.items.length) return; this.build();
    this.box = box; this.job = job; this.onItem = onItem; this.acc = 0; this.cam = null; box.insertBefore($('cv'), box.firstChild); this.on = true;
    this.go(0); this.run(() => R.rebuild(999));
  },
  stop() {
    if (!this.on) return; this.on = false; this.run(() => { SK.onDeath(G.me); G.dancers.clear(); }); this.hush();
    const a = $('app'); a.insertBefore($('cv'), a.firstChild); for (const e of this.box.querySelectorAll('.modscr')) e.remove(); for (const f of this.fx) f.el.remove(); this.fx = []; document.body.classList.remove('apvpcut'); if (this.hpEl) { this.hpEl.remove(); this.hpEl = null; } for (const k of ['dmsay', 'dmme']) if (this[k]) { this[k].remove(); this[k] = null; } this.box = null;
  },
  hush() { for (const s of this.srcs) try { s.stop(); } catch (e) { } this.srcs = []; AU.endLoops(); },
  setSnd(v) { this.snd = !!v; if (!v) this.hush(); },
  go(i) { // (re)start the scene of ability i: new player, new dummy, stage as it was
    this.i = (i + this.items.length) % this.items.length; this.hush();
    const id = this.items[this.i], C = this.C = Object.assign({ d: 6, n: 80 }, this.SCENE[id] || this.auto(id)), W = this.world;
    for (let k = 0; k < W.b.length; k++) if (W.b[k] !== this.orig[k]) W.set(k % W.sx, Math.floor(k / (W.sx * W.sz)), Math.floor(k / W.sx) % W.sz, this.orig[k]);
    this.S = this.fresh(); this.S.bolts = []; this.S.proj = []; this.S.sprites = []; for (const e of this.box.querySelectorAll('.modscr')) e.remove(); this.t = 0; this.hits = 0; this.hpL = null; this.msgT = 0; $('jiMsg').innerHTML = '';
    for (const f of this.fx) f.el.remove(); this.fx = [];
    this.run(() => {
      const A = this.A, me = G.me = new Player('demo', '나', 0, this.job), b = new Player('demobot', '허수아비', 1, C.foe && JOBS[C.foe] && C.foe !== this.job ? C.foe : this.job === 'dude_new' ? 'rusher' : 'dude_new', true);
      me.skin = UI.skinName || ''; me.pad = 0; b.pad = 1; b.yaw = Math.PI; G.bots = [b];
      Object.assign(me, { x: A.x, y: A.y + (C.up || 0), z: A.z, yaw: 0, pitch: 0, onGround: !C.up, prot: 0 }); Object.assign(b, { x: A.x + (C.side || 0), y: A.y, z: A.z + C.d, onGround: true, prot: 0 });
      for (const e of [me, b]) { e.px = e.x; e.py = e.y; e.pz = e.z; e.spawnT = -99; e.updAttr(); }
      const P = this.PRE[this.job]; if (P) P(me, b, C); if (C.pre) C.pre(me, b); // 능력을 쓸 수 있는 조건을 미리 갖춤 (모드 · 돈 · 갈증 · 부활 직후 잠김 …)
      if (C.hp) me.hp = Math.min(me.maxHp(), C.hp); this.hold(id);
    });
    if (this.onItem) this.onItem(id, this.i);
  },
  // ---------- what the demo player does ----------
  hold(id) { // put the item in hand (given if it is not in the kit)
    const me = G.me; if (me.off && me.off.id === id) { me.sel = 0; return 0; }
    let k = me.inv.findIndex(s => s && s.id === id); if (k < 0) { k = me.inv.findIndex(s => !s); if (k < 0) k = 8; me.inv[k] = mkSlot(id, 1); } me.sel = k; return k;
  },
  use(id) { const me = G.me, D = ITEMS[id]; this.hold(id); if (D.group) delete me.cds[D.group]; return me.usePress(); },
  useR(id, r) { const M = Math.random; Math.random = () => r; try { return this.use(id); } finally { Math.random = M; } }, // 확률 능력: 결과를 정해서 (r = Math.random 값)
  aim(k = .35, dy = .6) { const me = G.me, b = G.bots[0], d = Math.hypot(b.x - me.x, b.z - me.z); if (d < .05) return; me.yaw = lerpA(me.yaw, yawTo(b.x - me.x, b.z - me.z), k); me.pitch = lerp(me.pitch, clamp(-Math.atan2(b.y + b.h * dy - (me.y + me.eye), d), -1.4, 1.4), k); },
  chase(max = 99) { // walk up and hit with a full charge
    const me = G.me, b = G.bots[0], I = me.inp, d = Math.hypot(b.x - me.x, b.z - me.z); this.aim(.5); if (!b.alive) return;
    I.f = d > me.reach * .8 ? 1 : d < 1.2 ? -.3 : 0; if (me.hx && me.onGround) I.jump = true;
    if (this.hits < max && me.charge() >= .95 && me.reachTo(b) < me.reach - .05 && G.tick % 2 === 0) { this.hits++; me.attack({ target: b }); }
  },
  circle(r = 5) { // run around the dummy
    const me = G.me, b = G.bots[0], dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx) + .6, tx = b.x + Math.cos(a) * r, tz = b.z + Math.sin(a) * r;
    me.yaw = lerpA(me.yaw, yawTo(tx - me.x, tz - me.z), .5); me.pitch = 0; me.inp.f = 1; me.inp.sprint = true;
  },
  foeHit() { const me = G.me, b = G.bots[0], d = Math.hypot(b.x - me.x, b.z - me.z); b.yaw = yawTo(me.x - b.x, me.z - b.z); b.sel = 0; b.inp.f = d > 2.2 ? 1 : 0; if (b.charge() >= .95 && this.t % 20 === 0) b.attack({ target: me }); }, // the dummy hits me (shield, barrier)
  // scene of an item without its own entry (also custom · uploaded jobs)
  auto(id) {
    const D = ITEMS[id]; if (D.use === 'shield') return { d: 3, n: 90, f: t => { DEMO.aim(); G.me.inp.use = t > 12; DEMO.foeHit(); } };
    if (D.use === 'bow') return { d: 11, n: 100, f: t => { DEMO.aim(.35, .75); if (t === 1) { G.me.addItem('arrow', 5); DEMO.hold(id); } G.me.inp.use = t % 45 > 8 && t % 45 < 34; } };
    if (D.use === 'crossbow') return { d: 9, n: 80, f: t => { DEMO.aim(.35, .7); if (t === 1) { if (!G.me.count('arrow')) G.me.addItem('arrow', 5); DEMO.hold(id); } if (t === 18) DEMO.use(id); } };
    if (D.use === 'skill') return { d: 5, n: 90, f: t => { DEMO.aim(); if (t === 18) DEMO.use(id); if (D.dmg && t > 30) DEMO.chase(); } };
    return { d: 5, n: 95, f: () => DEMO.chase(4) };
  },
  // 직업마다 장면 전에 갖출 조건 (go 에서 플레이어를 만든 바로 뒤)
  PRE: {
    jeongyeon(me, b, C) { if (C.jy) me.jyForce = 'jy'; SK.jyApply(me); }, // 목숨 모드 (C.jy = 정연집합) · 핫바 · 갈증 · 돈
    susu(me) { me.st.angle = 180; me.st.lock = 0; },
    mole_bonchan(me, b, C) { MB_TRAIL.length = 0; if (C.under) SK.mbEnter(me); }, // C.under = 지하에서 시작
    gudayun_chayeongju(me, b, C) { me.st.gcInit = 1; me.st.mode = 'cha'; if (C.gu) SK.gcSwap(me); }, // C.gu = 구다윤 모드로 시작 // 부활 직후 3초 사격 잠김 없이
  },
  SCENE: {
    // 러셔 · 폴리셔 · 스파이더 · 360
    rush: { d: 9, n: 80, f: t => { if (t === 18) DEMO.use('rush'); if (t > 18) DEMO.circle(6); else DEMO.aim(); } },
    rzone: { d: 7, n: 120, f: t => { if (t === 14) DEMO.use('rzone'); if (t > 14 && t < 34) { DEMO.aim(); G.me.inp.f = 1; G.me.inp.sprint = true; } else if (t >= 34) DEMO.circle(2); else DEMO.aim(); } },
    baton: { d: 9, n: 110, f: t => { if (t === 14) DEMO.use('baton'); if (t > 42) DEMO.chase(5); else DEMO.aim(); } },
    colony: { d: 8, n: 150, f: t => { DEMO.aim(); if (t === 16) DEMO.use('colony'); } },
    egg: { d: 8, n: 220, f: t => { DEMO.aim(); if (t === 16) DEMO.use('egg'); } },
    rod0: { d: 6, n: 130, f: t => { DEMO.aim(); if (t === 16) DEMO.useR('rod0', .05); if (t === 80) DEMO.useR('rod0', .5); } }, // 대박 → 꽝 둘 다
    rod6: { d: 4, n: 70, f: t => { if (t === 18) DEMO.use('rod6'); if (t > 18) DEMO.circle(4); else DEMO.aim(); } },
    // 얼빙 · 랜더마이져 · 수노 · 그랩
    icejail: { d: 2.4, n: 130, f: t => { if (t === 16) DEMO.use('icejail'); if (t > 30) { DEMO.hold('frost'); DEMO.chase(4); } else DEMO.aim(); } },
    luckybox: { d: 6, n: 110, f: t => { DEMO.aim(); if (t === 16 || t === 56) { const n = G.me.inv.map(s => s ? s.id + s.count : ''); DEMO.use('luckybox'); DEMO.got = G.me.inv.findIndex((s, i) => s && s.id !== 'luckybox' && s.id + s.count !== n[i]); } if ((t === 28 || t === 68) && DEMO.got >= 0) G.me.sel = DEMO.got; if (t === 50) DEMO.hold('luckybox'); } },
    wait: { d: 6, n: 80, f: t => { DEMO.aim(); G.bots[0].inp.s = t % 40 < 20 ? 1 : -1; if (t === 24) DEMO.use('wait'); if (t > 26) G.me.inp.jump = t < 40; } },
    study: { d: 8, n: 110, f: t => { const m = G.me; if (t < 40) { m.yaw = t < 20 ? -1.2 : .4; m.inp.f = 1; m.inp.sprint = true; } if (t === 42) DEMO.use('study'); } },
    grab: { d: 11, n: 90, f: t => { const m = G.me; DEMO.aim(); m.inp.sneak = t > 6 && !DEMO.hits; if (!DEMO.hits && (m.st.charge || 0) >= 23) { DEMO.hits = 1; DEMO.use('grab'); } } },
    grabex: { d: 11, n: 115, f: t => { const m = G.me; DEMO.aim(); if (t === 12) DEMO.use('grabex'); if (t === 24) DEMO.hold('grab'); m.inp.sneak = t > 24 && !DEMO.hits; if (!DEMO.hits && (m.st.charge || 0) >= 23) { DEMO.hits = 1; DEMO.use('grab'); } } },
    // 슬라임 · 비글 · 소환사
    cutter: { d: 2.2, n: 80, f: t => { DEMO.aim(); if (t === 16) DEMO.use('cutter'); if (t > 40) { G.me.inp.f = t < 60 ? 1 : 0; } } },
    drone: { d: 2.2, n: 100, f: t => { DEMO.aim(.35); if (t === 16) DEMO.use('drone'); } },
    destroy: { d: 7, n: 185, f: t => { G.me.yaw = 0; if (t === 14) DEMO.use('destroy'); } },
    spinpot: { d: 3, n: 120, f: t => { if (!G.me.st.spin) DEMO.aim(); if (t === 12) DEMO.use('spinpot'); if (t === 32) DEMO.use('drone'); } },
    dogs: { d: 6, n: 150, f: t => { DEMO.aim(); if (t === 16) DEMO.use('dogs'); } },
    fangl: { d: 8, n: 90, f: t => { DEMO.aim(); if (t === 16) DEMO.use('fangl'); } },
    fangc: { d: 2.6, n: 80, f: t => { DEMO.aim(); if (t === 16) DEMO.use('fangc'); } },
    // 세룡이 · Ai · 창찬
    sr_laser: { d: 10, n: 90, f: t => { DEMO.aim(); if (t === 18) DEMO.use('sr_laser'); } },
    sr_pig: { d: 7, n: 96, f: t => { DEMO.aim(); if (t === 18) DEMO.use('sr_pig'); } },
    sr_domain: { d: 8, n: 170, f: t => { if (t === 14) DEMO.use('sr_laser'); if (t === 34) DEMO.use('sr_domain'); if (t > 50) { DEMO.hold('sr_sword'); DEMO.chase(5); } else DEMO.aim(); } },
    ai_glasses: { d: 7, n: 130, foe: 'ice_wizard', f: t => { DEMO.aim(); if (t === 16) DEMO.use('ai_glasses'); if (t === 50) { const s = G.me.st.aiSteal, id = s && Object.keys(s.ids)[0]; if (id && ITEMS[id]) DEMO.use(id); } } },
    big_data: { d: 8, n: 110, hp: 10, f: t => { const m = G.me; if (t === 14) DEMO.use('big_data'); if (t > 20 && t < 56) { m.yaw = -1.1; m.inp.f = 1; m.inp.sprint = true; } if (t === 66) DEMO.use('big_data'); } },
    gather: { d: 6, n: 90, f: t => { DEMO.aim(); if (t === 16) DEMO.use('gather'); } },
    bdash: { d: 6, n: 70, f: t => { if (t < 20) DEMO.aim(); if (t === 18) DEMO.use('bdash'); } },
    squid: { d: 6, n: 60, hp: 8, f: t => { DEMO.aim(); if (t === 18) DEMO.use('squid'); } },
    drug: { d: 8, n: 90, f: t => { if (t === 16) DEMO.use('drug'); if (t > 20) DEMO.circle(5); else DEMO.aim(); } },
    // dude old / New
    rodwood: { d: 6, n: 70, f: t => { DEMO.aim(); if (t === 16) DEMO.useR('rodwood', .1); } }, // 크레이트도 얻는 쪽
    mace: { d: 1.4, up: 9, n: 60, f: t => { const m = G.me; DEMO.aim(1); if (!DEMO.hits && m.fallDist > 3 && m.reachTo(G.bots[0]) < 2.6) { DEMO.hits = 1; m.attack({ target: G.bots[0] }); } } },
    dance: { d: 8, n: 190, f: t => { if (t === 10 || t === 150) DEMO.use('dance'); if (t < 10) DEMO.aim(); } },
    df_find: { d: 8, n: 125, pre: me => { me.frogs = 40; }, f: t => { const m = G.me; DEMO.aim(); if (t === 14 || t === 26 || t === 38 || t === 50) DEMO.use('df_find'); if (m.st.dfQ && m.st.dfQ.find) DEMO.msg('', SK.dfBar(m)); if (t === 84) { const R0 = Math.random; let k = 0; Math.random = () => k++ < 2 ? .05 : .5; try { m.st.dfQ.find.t = G.tick; SK.dfTick(m); } finally { Math.random = R0; } } } }, // 보낼 개구리를 늘리다가 → 출발
    df_fish: { d: 8, n: 190, pre: me => { me.frogs = 40; }, f: t => { const m = G.me; DEMO.aim(); if (t === 14 || t === 26 || t === 38) DEMO.use('df_fish'); if (t > 14) DEMO.msg('', SK.dfBar(m)); if (t === 134) { const R0 = Math.random; let k = 0; Math.random = () => k++ ? .9 : .01; try { m.frogT = G.tick; SK.dfTick(m); } finally { Math.random = R0; } } } },
    jinju_crate: { d: 6, n: 130, f: t => { DEMO.aim(); if (t === 14) { DEMO.hold('jinju_crate'); G.me.heldSlot().count = 4; DEMO.use('jinju_crate'); } } },
    casing: { d: 6, n: 80, pre: me => { me.addItem('casing', 1); me.addItem('palladium', 1); }, f: t => { DEMO.aim(); if (t === 20) DEMO.use('casing'); if (t === 36) DEMO.hold('dude_bullet'); } },
    palladium: { d: 6, n: 80, pre: me => { me.addItem('casing', 1); me.addItem('palladium', 1); }, f: t => { DEMO.aim(); if (t === 20) DEMO.use('palladium'); if (t === 36) DEMO.hold('dude_bullet'); } },
    pistol: { d: 10, n: 105, f: t => { DEMO.aim(.5); if (t === 1) { G.me.addItem('dude_bullet', 1); DEMO.hold('pistol'); } G.me.inp.use = t > 10 && t < 36; } },
    // 젬웬티 · 윤톰맨 · 수수
    jw_shadow: { d: 8, n: 90, f: t => { DEMO.aim(); if (t === 16 || t === 46) DEMO.use('jw_shadow'); } },
    jw_blast: { d: 8, n: 150, f: t => { DEMO.aim(); if (t === 10 || t === 26) DEMO.use('jw_shadow'); if (t === 48) DEMO.use('jw_blast'); } },
    jw_barrier: { d: 3, n: 90, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jw_barrier'); if (t > 34) DEMO.foeHit(); } },
    jw_ult: { d: 5, n: 150, f: t => { if (t === 14) DEMO.use('jw_ult'); if (t > 34) { DEMO.hold('jw_staff'); DEMO.chase(5); } else DEMO.aim(); } },
    yt_blast: { d: 5, n: 80, hp: 9, f: () => DEMO.chase(1) },
    yt_ult: { d: 12, n: 130, f: t => { DEMO.aim(); if (t === 16) DEMO.use('yt_ult'); if (t > 20) G.me.inp.f = 1; } },
    ss_shot: { d: 10, n: 120, f: t => { DEMO.aim(); if (t === 16 || t === 48 || t === 80) DEMO.use('ss_shot'); } },
    ss_leap: { d: 14, n: 70, side: 2, f: t => { if (t === 1) G.me.yaw = 0; if (t === 20) DEMO.use('ss_leap'); } },
    // 정연도령 (뱅학도령)
    jy_song: { d: 2.4, n: 140, f: t => { DEMO.aim(); if (t === 14 || t === 76) DEMO.use('jy_song'); } },
    jy_water: { d: 6, n: 90, pre: me => { me.st.thirst = 0; SK.jySwap(me, 'jy_song', 'jy_water'); }, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jy_water'); } },
    jy_money: { d: 6, n: 110, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jy_money'); } },
    jy_lotto: { d: 6, n: 100, pre: me => { me.st.won = 1500000; }, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jy_lotto'); } },
    jy_crane: { d: 6, n: 90, f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_crane'); } },
    jy_cone: { d: 5, n: 95, jy: 1, f: () => DEMO.chase(4) },
    jy_baekhak: { d: 5, n: 100, jy: 1, f: t => { DEMO.aim(); if (t % 8 === 4 && t < 60) DEMO.use('jy_baekhak'); } },
    jy_jump: { d: 4.5, n: 90, jy: 1, f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_jump'); } },
    jy_cinema: { d: 9, n: 150, f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_cinema'); if (t > 20 && t < 110) G.bots[0].inp.f = 1; } },
    // 구다윤&차영주
    cyj_punch: { d: 2.2, n: 80, f: t => { DEMO.aim(); if (t === 14 || t === 34 || t === 54) DEMO.use('cyj_punch'); } },
    cyj_glance: { d: 5, n: 150, f: t => { DEMO.aim(); if (t === 12 || t === 62) DEMO.use('cyj_glance'); } }, // 모으기 → 다시 눌러 풀기 → 끌려옴
    cyj_dash: { d: 4.5, n: 70, f: t => { DEMO.aim(); if (t === 16) DEMO.use('cyj_dash'); } },
    gdy_beam: { d: 15, n: 110, gu: 1, f: t => { DEMO.aim(.35, .55); if (t === 16 || t === 60) DEMO.use('gdy_beam'); } }, // 뒷벽이 z 35 라 허수아비는 18칸 안에 (22칸이면 벽 뒤라 안 보였음)
    gdy_scholar: { d: 14, n: 110, gu: 1, f: t => { DEMO.aim(.35, .55); if (t === 14) DEMO.use('gdy_scholar'); if (t === 40 || t === 70) DEMO.use('gdy_beam'); } },
    gdy_mgmt: { d: 3, n: 150, gu: 1, f: t => { DEMO.aim(); if (t === 14) DEMO.use('gdy_mgmt'); DEMO.foeHit(); } },
    gc_swap: { d: 6, n: 100, f: t => { DEMO.aim(); if (t === 16 || t === 64) DEMO.use('gc_swap'); } },
    // 두더지본찬
    mole_slash: { d: 2.4, n: 90, z: .85, say: [[1, '적에게 다가가서'], [14, '세 번 연달아 베기 · 한 번에 2 피해']], f: t => { DEMO.aim(); if (t === 14) DEMO.use('mole_slash'); } },
    mole_shield: { d: 2.4, n: 150, z: .85, say: [[1, '보호막 6을 두르고'], [30, '맞아도 보호막이 대신 깎여요'], [73, '3초를 버티면 (수정됨)으로 바뀌고, 안 쓰면 저절로 터져요']], f: t => { DEMO.aim(); if (t === 12) DEMO.use('mole_shield'); if (t > 30 && t < 60) DEMO.foeHit(); } },
    mole_edit: { d: 1.8, n: 120, z: .9, say: [[1, '보호막이 3초 동안 남아 있으면'], [62, '(수정됨)으로 바뀌고'], [72, '터뜨려서 주변에 4 피해!']], pre: me => { SK.mbShield(me); }, f: t => { DEMO.aim(); if (t === 2) { G.me.inv = JOBS.mole_bonchan.kit.map(k => mkSlot(k[0], 1)).concat(Array(5).fill(null)); G.me.sel = 1; } if (t === 72) DEMO.use('mole_edit'); } }, // 3초 뒤 (수정됨)으로 바뀌면 바로 터뜨리기
    mole_desert: { d: 2, n: 130, z: .85, hi: .34, say: [[1, '적이 붙었을 때'], [14, '결계를 펼쳐 밖으로 밀어내고'], [42, '날아오는 화살도 지워요']], f: t => { DEMO.aim(); if (t === 14) DEMO.use('mole_desert'); if (t > 40 && t % 16 === 0) { const b = G.bots[0], e = { x: b.x, y: b.y + b.eye, z: b.z }, m = G.me, dx = m.x - e.x, dy = m.y + 1 - e.y, dz = m.z - e.z, l = Math.hypot(dx, dy, dz) || 1; G.spawnArrow(b, e, { x: dx / l, y: dy / l + .04, z: dz / l }, 1.6, {}); } } }, // 밀려난 상대가 쏘는 화살이 결계에 막힘
    mole_toggle: { d: 5, n: 200, z: .8, hi: .5, say: [[1, '2초 동안 땅을 파고들어요'], [54, '땅속에선 안 보이고 안 맞아요 · 땅 자국만 남아요'], [116, '다시 2초 뒤 땅 위로']], f: t => { const m = G.me; if (t < 54) DEMO.aim(); if (t === 12 || t === 116) DEMO.use('mole_toggle'); if (t > 54 && t < 114) { m.yaw = Math.sin((t - 54) / 60 * Math.PI * 2) * 1.15; m.inp.f = .75; } } }, // 파고들기 → 땅 자국 → 올라오기
    mole_blade: { d: 5, n: 130, under: 1, z: .75, hi: .36, say: [[1, '땅속에서 칼날을 세우고'], [24, '적의 발밑으로 · 닿아 있으면 0.5초마다 2 피해']], f: t => { DEMO.aim(); if (t === 12) DEMO.use('mole_blade'); const m = G.me, b = G.bots[0]; if (t > 24) m.inp.f = Math.hypot(b.x - m.x, b.z - m.z) > .9 ? .6 : 0; } },
    mole_pierce: { d: 8, n: 165, under: 1, z: .8, hi: .42, say: [[1, '벽 뒤에 있는 적에게'], [14, '벽을 뚫고 돌진 · 4 피해 + 3초 스턴'], [84, '지하 시간이 남아 있으면 또 쓸 수 있어요']], pre: () => { for (let x = 22; x <= 26; x++) for (let y = 3; y <= 4; y++) G.world.set(x, y, 19, 20); }, f: t => { const m = G.me; if (!(m.st.mb && m.st.mb.dash)) DEMO.aim(); if (t === 14 || t === 88) DEMO.use('mole_pierce'); } },
    mole_hole: { d: 3, n: 170, under: 1, z: .85, hi: .4, say: [[1, '구멍이 나를 따라다니다가'], [50, '튀어올라요 · 체력 5 이하인 적은 땅속으로 끌고 내려가 처형'], [74, '처형하면 다시 60초 잠복']], pre: (me, b) => { b.hp = 5; }, f: t => { const m = G.me, b = G.bots[0]; if (t < 50) DEMO.aim(); if (t === 10) DEMO.use('mole_hole'); if (t > 12 && t < 48 && Math.hypot(b.x - m.x, b.z - m.z) > .9) m.inp.f = .8; } }, // 체력 5 이하 → 끌고 내려가 처형
    ss_half: { d: 6, n: 90, f: t => { DEMO.aim(); if (t === 10) DEMO.use('ss_shot'); if (t === 40) DEMO.use('ss_half'); } },
  },
  direct() { // stands in for UI.applyInput while the demo steps
    const me = G.me, b = G.bots[0]; Object.assign(me.inp, { f: 0, s: 0, jump: false, sneak: false, sprint: false, use: false }); Object.assign(b.inp, { f: 0, s: 0 });
    me.prot = 0; b.prot = 0; try { this.C.f(this.t); } catch (e) { if (!this._err) { this._err = 1; console.warn('demo', this.items[this.i], e); } }
  },
  step() {
    this.t++; if (this.msgT > 0 && !--this.msgT) $('jiMsg').innerHTML = ''; G.step(); const b = G.bots[0];
    const me = G.me; if (b.ai) b.ai = null; if (this.hpL !== null && b.hp < this.hpL - .05) this.pop(b, this.hpL - b.hp); this.hpL = b.hp;
    for (const e of [me, b]) if (e.y < 1) { e.y = this.A.y; e.x = this.A.x; e.z = this.A.z + (e === b ? 6 : 0); e.vx = e.vy = e.vz = 0; e.fallDist = 0; } // off the stage
  },
  // 상대(허수아비)의 지금 체력 · 직업 상태(젬웬티 표식 …)를 머리 위에
  hpTag(a) {
    if (!this.box) return; let el = this.hpEl; if (!el || el.parentNode !== this.box) { el = this.hpEl = document.createElement('div'); el.className = 'dmhp'; el.innerHTML = '<s></s><em></em><i><b></b></i>'; this.box.appendChild(el); }
    const b = G.bots[0], p = b && b.alive && !G.cut ? R.project(lerp(b.px, b.x, a), lerp(b.py, b.y, a) + b.h + .45, lerp(b.pz, b.z, a)) : null; el.style.display = p ? '' : 'none'; if (!p) return;
    const mx = b.maxHp(), hp = Math.max(0, b.hp), J = JOBS[b.job], t = (J ? J.icon + ' ' : '') + b.name + ' · ' + (hp > 0 ? Math.max(.5, Math.round(hp * 2) / 2) : 0) + ' / ' + mx + ' ❤', bg = SK.jobBadges(b, false);
    if (el._t !== t) { el._t = t; el.children[1].textContent = t; } if (el._b !== bg) { el._b = bg; el.firstChild.innerHTML = bg; } el.firstChild.style.display = bg ? '' : 'none';
    el.lastChild.firstChild.style.width = clamp(hp / mx, 0, 1) * 100 + '%'; el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)';
  },
  msg(a, b) { const el = $('jiMsg'); if (!el) return; this.msgT = 45; el.innerHTML = (a ? '<b>' + mcfmt(a) + '</b>' : '') + (b ? '<span>' + mcfmt(b) + '</span>' : ''); }, // titles · action bar texts of the ability show inside the box
  pop(b, n) { if (!this.box || !this.cam) return; const el = document.createElement('b'); el.className = 'dmpop'; el.textContent = '-' + (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10); this.box.appendChild(el); this.fx.push({ el, x: b.x + rand(-.3, .3), y: b.y + b.h + .2, z: b.z, t: 0 }); },
  // camera: from the side (a little behind the player), far enough to see both, gently following
  camera(alpha, dt) {
    const me = G.me, b = G.bots[0], L = (e, k) => lerp(e['p' + k], e[k], alpha), m = { x: L(me, 'x'), y: L(me, 'y'), z: L(me, 'z') }, q = b.alive ? { x: L(b, 'x'), y: L(b, 'y'), z: L(b, 'z') } : m;
    const sep = Math.min(16, Math.hypot(m.x - q.x, m.z - q.z)), dy = Math.min(16, Math.abs(m.y - q.y)), asp = R.cv.clientWidth / Math.max(1, R.cv.clientHeight), D = clamp(3.6 + sep * .62 + dy * .95 + (1.6 - Math.min(1.6, asp)) * 3, 4.6, 19) * (this.C.z || 1); // 장면마다 C.z = 거리 배수 · C.hi = 카메라 높이
    const want = { x: (m.x + q.x) / 2, y: (m.y + q.y) / 2 + .9, z: (m.z + q.z) / 2, D }, c = this.c = this.c && this.t > 1 ? this.c : want, k = 1 - Math.pow(.0015, dt / 1000);
    for (const n of ['x', 'y', 'z', 'D']) c[n] = lerp(c[n], want[n], k);
    const a = -.42 + Math.sin(performance.now() / 5200) * .16, eye = { x: c.x + Math.cos(a) * c.D, y: c.y + 1 + c.D * (this.C.hi || .24), z: c.z + Math.sin(a) * c.D };
    this.cam = { eye, yaw: yawTo(c.x - eye.x, c.z - eye.z), pitch: Math.atan2(eye.y - c.y, Math.hypot(c.x - eye.x, c.z - eye.z)) }; R.demoCam = this.cam;
  },
  frame(dt) {
    this.acc += dt; let n = 0;
    while (this.acc >= 50 && n++ < 5) { this.acc -= 50; if (this.t >= this.C.n) this.go(this.i + 1); this.run(() => this.step()); } if (n >= 5) this.acc = 0;
    this.run(() => {
      this.camera(this.acc / 50, dt); R.frame(this.acc / 50, dt);
      for (const f of this.fx) { f.t += dt; const p = G.cut ? null : R.project(f.x, f.y + f.t / 1400, f.z); f.el.style.display = p ? '' : 'none'; if (p) f.el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)'; f.el.style.opacity = clamp(2 - f.t / 450, 0, 1); if (f.t > 900) f.el.remove(); }
      this.fx = this.fx.filter(f => f.t <= 900);
      this.hpTag(this.acc / 50); this.hud();
    });
    if (this.box) this.box.style.setProperty('--p', clamp(this.t / this.C.n, 0, 1));
  },
};
