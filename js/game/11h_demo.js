// ===================== 능력 시범 (능력 정보 화면의 "영상" 칸) =====================
// No video files: the real engine plays the job's abilities one after another on a small stage of its own.
// Everything the engine keeps in globals (G.*, the chunk meshes, NET, UI messages …) is swapped in only while the demo steps / draws
// (DEMO.run) and swapped back right after, so the lobby, the room and even a running match never notice it.
// The #cv canvas itself moves into the box while the demo is on (one WebGL context, no extra copy per frame).
const DEMO = {
  on: false, job: null, items: [], i: 0, t: 0, acc: 0, S: null, box: null, snd: true, onItem: null, srcs: [], world: null, orig: null, chunks: null, fx: [],
  A: { x: 24.5, y: 3, z: 15.5 }, // where the demo player starts (looks toward +z, the dummy stands d blocks ahead)
  // G fields that belong to one "game"
  KEYS: ['tick', 'phase', 'world', 'orig', 'me', 'bots', 'remotes', 'mobs', 'rmobs', 'arrows', 'drops', 'chains', 'parts', 'timers', 'ices', 'vigs', 'pigs', 'runs', 'dancers', 'jvis', 'barriers', 'beams', 'rods', 'zaps', 'vbolts', 'cut', 'domains', 'ghosts', 'dashFx', 'fangs', 'fangLines', 'zones', 'fangHit', 'match', 'winShown', 'matchT0', 'winCut', 'endGrace', 'kills', 'practice', 'ffa', 'uniq', 'camPos', 'lastStep', 'pads'],
  fresh() {
    const A = this.A, pad = z => ({ x: A.x, y: A.y, z });
    return { tick: 1000, phase: 'game', world: this.world, orig: this.orig, me: null, bots: [], remotes: new Map(), mobs: [], rmobs: new Map(), arrows: [], drops: [], chains: [], parts: [], timers: [], ices: [], vigs: [], pigs: [], runs: [], dancers: new Map(), jvis: new Map(), barriers: [], beams: [], rods: [], zaps: [], vbolts: [], cut: null, domains: [], ghosts: [], dashFx: new Map(), fangs: [], fangLines: [], zones: [], fangHit: new Map(), match: false, winShown: false, matchT0: 0, winCut: null, endGrace: 0, kills: {}, practice: true, ffa: true, uniq: false, camPos: null, lastStep: 0, pads: [pad(A.z), pad(A.z + 8), pad(A.z + 8), pad(A.z + 8)] };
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
    const ui = { chat: no, title: (a, b) => this.msg(a, b), actionbar: a => this.msg('', a), noCd: false, hurtFlash: no, folPop: (n, txt, cls) => this.fol(n, txt, cls), applyInput: () => this.direct(), botAI: false, god: false, botLv: 2, deathMode: 'hide', menuDirty: UI.menuDirty };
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
    const S = this.C.say, n = S.filter(q => q[0] <= this.t).length; put('dmsay', n ? (S.length > 1 ? '<i>' + n + '/' + S.length + '</i>' : '') + esc(S[n - 1][1]) : ''); put('dmme', G.me.alive && !G.cut ? SK.jobBadges(G.me, true) : '');
    { let el = this.dmpan; if (!el || el.parentNode !== this.box) { el = this.dmpan = document.createElement('div'); el.className = 'jobpan dmpan'; this.box.appendChild(el); } UI.jobPan(el, G.me, !G.me.alive || !!G.cut); }
  },
  // ---------- open / close ----------
  itemsOf(job) { // 킷 + 보조손 + 얻는 아이템(JOB_EXTRA) 중 장면이 있는 것
    const J = JOBS[job]; if (!J) return []; const L = J.demo ? J.demo.filter(id => ITEMS[id]) : [...J.kit.filter(Boolean).map(k => k[0]).filter(id => ITEMS[id] && (ITEMS[id].dmg || ITEMS[id].use)), ...(J.off ? [J.off] : [])];
    return [...new Set([...L, ...(JOB_EXTRA[job] || []).filter(id => ITEMS[id] && (this.SCENE[id] || ITEMS[id].dmg || ITEMS[id].use === 'shield'))])];
  },
  start(box, job, onItem) {
    this.stop(); if (!R.gfx) return; this.items = this.itemsOf(job); if (!this.items.length) return; this.build();
    this.box = box; this.job = job; this.onItem = onItem; this.acc = 0; this.cam = null; box.insertBefore($('cv'), box.firstChild); this.on = true;
    this.go(0); this.run(() => R.rebuild(999));
  },
  stop() {
    if (!this.on) return; this.on = false; this.run(() => { SK.onDeath(G.me); G.dancers.clear(); }); this.hush();
    const a = $('app'); a.insertBefore($('cv'), a.firstChild); for (const e of this.box.querySelectorAll('.modscr')) e.remove(); for (const f of this.fx) f.el.remove(); this.fx = []; document.body.classList.remove('apvpcut'); if (this.hpEl) { this.hpEl.remove(); this.hpEl = null; } for (const k of ['dmsay', 'dmme', 'dmpan']) if (this[k]) { this[k].remove(); this[k] = null; } this.box = null;
  },
  hush() { for (const s of this.srcs) try { s.stop(); } catch (e) { } this.srcs = []; AU.endLoops(); },
  setSnd(v) { this.snd = !!v; if (!v) this.hush(); },
  go(i) { // (re)start the scene of ability i: new player, new dummy, stage as it was
    this.i = (i + this.items.length) % this.items.length; this.hush();
    const id = this.items[this.i], C = this.C = Object.assign({ d: 6, n: 80 }, this.SCENE[id] || this.auto(id)), W = this.world; C.say = C.say || this.SAY[id] || this.sayOf(id, C.n);
    for (let k = 0; k < W.b.length; k++) if (W.b[k] !== this.orig[k]) W.set(k % W.sx, Math.floor(k / (W.sx * W.sz)), Math.floor(k / W.sx) % W.sz, this.orig[k]);
    for (let k = MB_TRAIL.length; k--;) if (MB_TRAIL[k].w === W) MB_TRAIL.splice(k, 1); // 앞 장면의 땅 자국 (진짜 경기 맵의 것은 그대로)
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
  // 설명글을 따로 안 쓴 능력(커스텀 · 업로드 직업, 새 직업)은 아이템 설명(lore + more)을 ' · ' 로 나눠 차례로
  sayOf(id, n) { const D = ITEMS[id], L = [D.lore, D.more].filter(Boolean).join(' · ').split(' · ').map(s => s.trim()).filter(Boolean).slice(0, 4); return L.map((s, i) => [1 + Math.floor(i * n / L.length), s]); },
  fol(n, txt, cls) { if (!this.box) return; const e = document.createElement('div'); e.className = 'folpop modscr' + (cls ? ' ' + cls : ''); e.textContent = txt || '+' + n + ' 팔로워'; e.style.left = 8 + Math.random() * 70 + '%'; e.style.top = 15 + Math.random() * 45 + '%'; this.box.appendChild(e); setTimeout(() => e.remove(), 1300); }, // 창찬 팔로워 글자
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
  near(r) { const me = G.me, b = G.bots[0]; this.aim(.5); if (b.alive && Math.hypot(b.x - me.x, b.z - me.z) > r) { me.inp.f = 1; me.inp.sprint = true; } }, // 상대에게 r칸까지 다가감
  wall(z, h = 3) { for (let x = 22; x <= 26; x++) for (let y = 3; y < 3 + h; y++) G.world.set(x, y, z, 20); }, // 나와 상대 사이에 벽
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
    scratch(me, b, C) { me.sc = Object.assign({ pre: 0, va: [0, 0, 0], n: 5, sp: [], tb: false, tc: 0, w: SK.SC_FREE }, C.sc); }, // C.sc = 처음 스크립트 (프리셋 · 넣은 블록 수 …)
    hideseek(me, b, C) { SK.hsSet(me, C.blk ? 'block' : 'seek'); me.st.hsInit = 1; }, // C.blk = 블록 모드에서 시작
    mole_bonchan(me, b, C) { if (C.under) SK.mbEnter(me); }, // C.under = 지하에서 시작
    gudayun_chayeongju(me, b, C) { me.st.gcInit = 1; me.st.mode = 'cha'; if (C.gu) SK.gcSwap(me); }, // C.gu = 구다윤 모드로 시작 // 부활 직후 3초 사격 잠김 없이
  },
  SCENE: {
    // 얻는 아이템 (JOB_EXTRA)
    baghak: { d: 9, n: 120, pre: () => DEMO.wall(20, 4), f: t => { DEMO.aim(); if (t === 20) DEMO.use('baghak'); if (t > 50) DEMO.circle(6); } },
    pot_res: { d: 3, n: 100, f: t => { DEMO.aim(); if (t === 40) DEMO.use('pot_res'); if (t > 5) DEMO.foeHit(); } },
    pot_spd: { d: 7, n: 90, f: t => { if (t === 24) DEMO.use('pot_spd'); if (t > 4) DEMO.circle(5); else DEMO.aim(); } },
    v4: { d: 6, n: 70, hp: 5, f: t => { DEMO.aim(); if (t === 20) DEMO.use('v4'); } },
    runsuno: { d: 9, n: 120, pre: () => DEMO.wall(20, 4), f: t => { DEMO.aim(); G.bots[0].inp.s = t % 40 < 20 ? .6 : -.6; if (t === 20) DEMO.use('runsuno'); } },
    slimeball: { d: 3, n: 100, hp: 12, pre: me => { me.addItem('slimeball', 3); }, f: t => { DEMO.aim(); if (t === 20 || t === 32 || t === 44) DEMO.use('slimeball'); if (t > 50) DEMO.foeHit(); } },
    harder: { d: 2.6, n: 130, pre: me => { me.st.awaken = true; const s = me.inv.find(q => q && q.id === 'squid'); if (s) s.id = 'harder'; me.hp = me.maxHp(); me.updAttr(); }, f: t => { if (t === 16 || t === 66) DEMO.use('harder'); if (t > 28) DEMO.near(2); else DEMO.aim(); } },
    crate: { d: 6, n: 100, f: t => { DEMO.aim(); if (t === 16) DEMO.useR('crate', .3); if (t === 30) DEMO.hold('pot_heal'); if (t === 54) DEMO.hold('crate'); if (t === 62) DEMO.useR('crate', .97); if (t === 74) DEMO.hold('boots'); } },
    pot_heal: { d: 6, n: 80, hp: 20, pre: me => { me.addItem('pot_heal', 5); }, f: t => { DEMO.aim(); if (t === 18 || t === 34 || t === 50) DEMO.use('pot_heal'); } },
    pot_turtle: { d: 3, n: 130, f: t => { DEMO.aim(); if (t === 50) DEMO.use('pot_turtle'); if (t > 5) DEMO.foeHit(); if (t > 80) { G.me.inp.f = -1; } } },
    pot_fire: { d: 7, n: 130, pre: me => { me.fire = 400; }, f: t => { DEMO.aim(); if (t === 60) DEMO.use('pot_fire'); if (t % 20 === 0) G.me.fire = 200; } },
    pot_swift: { d: 7, n: 90, f: t => { if (t === 24) DEMO.use('pot_swift'); if (t > 4) DEMO.circle(5); else DEMO.aim(); } },
    aglet: { d: 7, n: 90, f: t => { const m = G.me; if (t === 1) m.sel = 0; if (t === 34) DEMO.hold('aglet'); m.updAttr(); if (t > 4) DEMO.circle(5); else DEMO.aim(); } },
    boots: { d: 7, n: 90, f: t => { if (t === 30) { DEMO.use('boots'); G.me.updAttr(); } if (t > 4) DEMO.circle(5); else DEMO.aim(); } },
    dude_bullet: { d: 9, n: 95, pre: me => { me.addItem('dude_bullet', 1); }, f: t => { DEMO.aim(.5); if (t === 22) DEMO.hold('pistol'); G.me.inp.use = t > 26 && t < 50; } },
    // 기본 무기
    riot_shield: { d: 3, n: 110, f: t => { DEMO.aim(); if (t === 1) G.me.setCd(ITEMS.baton.group, 7); G.me.inp.use = t > 2 && t < 70; if (t > 14) DEMO.foeHit(); } },
    sr_sword: { d: 5, n: 170, pre: (me, b) => { b.hp = 12; }, f: () => DEMO.chase(6) }, // 처치 → 날카로움 +1 → 더 세짐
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
    luckybox: { d: 6, n: 110, f: t => { DEMO.aim(); if (t === 16 || t === 56) { const n = G.me.inv.map(s => s ? s.id + s.count : ''); DEMO.useR('luckybox', t === 16 ? .95 : .3); DEMO.got = G.me.inv.findIndex((s, i) => s && s.id !== 'luckybox' && s.id + s.count !== n[i]); } if ((t === 28 || t === 68) && DEMO.got >= 0) G.me.sel = DEMO.got; if (t === 50) DEMO.hold('luckybox'); } },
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
    squid: { d: 6, n: 70, hp: 8, f: t => { DEMO.aim(); if (t === 18) DEMO.use('squid'); } },
    drug: { d: 8, n: 120, f: t => { if (t === 16) DEMO.use('drug'); if (t > 60) { DEMO.hold('chang'); DEMO.chase(4); } else if (t > 20) DEMO.circle(5); else DEMO.aim(); } },
    // dude old / New
    rodwood: { d: 6, n: 70, f: t => { DEMO.aim(); if (t === 16) DEMO.useR('rodwood', .1); } }, // 크레이트도 얻는 쪽
    mace: { d: 1.4, up: 9, n: 60, f: t => { const m = G.me; DEMO.aim(1); if (!DEMO.hits && m.fallDist > 3 && m.reachTo(G.bots[0]) < 2.6) { DEMO.hits = 1; m.attack({ target: G.bots[0] }); } } },
    dance: { d: 8, n: 190, f: t => { if (t === 10 || t === 150) DEMO.use('dance'); if (t < 10) DEMO.aim(); } },
    df_find: { d: 8, n: 125, pre: me => { me.frogs = 40; }, f: t => { const m = G.me; DEMO.aim(); if (t === 14 || t === 26 || t === 38 || t === 50) DEMO.use('df_find'); if (m.st.dfQ && m.st.dfQ.find) DEMO.msg('', SK.dfBar(m)); if (t === 68) { const R0 = Math.random; let k = 0; Math.random = () => k++ < 2 ? .05 : .5; try { m.st.dfQ.find.t = G.tick; SK.dfTick(m); } finally { Math.random = R0; } } } }, // 보낼 개구리를 늘리다가 → 출발
    df_fish: { d: 8, n: 150, pre: me => { me.frogs = 40; }, f: t => { const m = G.me; DEMO.aim(); if (t === 14 || t === 26 || t === 38) DEMO.use('df_fish'); if (t > 14) DEMO.msg('', SK.dfBar(m)); if (t === 94) { const R0 = Math.random; let k = 0; Math.random = () => k++ ? .9 : .01; try { m.frogT = G.tick; SK.dfTick(m); } finally { Math.random = R0; } } } },
    jinju_crate: { d: 6, n: 130, f: t => { DEMO.aim(); if (t === 14) { DEMO.hold('jinju_crate'); G.me.heldSlot().count = 4; DEMO.use('jinju_crate'); } } },
    casing: { d: 6, n: 80, pre: me => { me.addItem('casing', 1); me.addItem('palladium', 1); }, f: t => { DEMO.aim(); if (t === 20) DEMO.use('casing'); if (t === 36) DEMO.hold('dude_bullet'); } },
    palladium: { d: 8, n: 130, z: 1.25, hi: .3, pre: me => { me.frogF = 20; me.frogT = G.tick + 999; me.addItem('palladium', 1); for (let x = 22; x <= 26; x++) for (let y = 3; y <= 5; y++) G.world.set(x, y, 19, 20); }, f: t => { if (t < 30) DEMO.aim(); if (t === 20 || t === 26) DEMO.use('palladium'); } }, // 저리좀비켜: 벽 뒤의 상대에게 (총알 만들기는 탄피 장면)
    pistol: { d: 10, n: 105, f: t => { DEMO.aim(.5); if (t === 1) { G.me.addItem('dude_bullet', 1); DEMO.hold('pistol'); } G.me.inp.use = t > 10 && t < 36; } },
    // 젬웬티 · 윤톰맨 · 수수
    jw_shadow: { d: 8, n: 90, f: t => { DEMO.aim(); if (t === 16 || t === 46) DEMO.use('jw_shadow'); } },
    jw_blast: { d: 8, n: 150, f: t => { DEMO.aim(); if (t === 10 || t === 26) DEMO.use('jw_shadow'); if (t === 48) DEMO.use('jw_blast'); } },
    jw_barrier: { d: 3, n: 90, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jw_barrier'); if (t > 34) DEMO.foeHit(); } },
    jw_ult: { d: 5, n: 150, f: t => { if (t === 14) DEMO.use('jw_ult'); if (t > 34) { DEMO.hold('jw_staff'); DEMO.chase(5); } else DEMO.aim(); } },
    yt_surprise: { d: 9, n: 95, pre: () => DEMO.wall(20, 4), f: t => { DEMO.aim(); if (t === 18) DEMO.use('yt_surprise'); } },
    yt_bomb: { d: 5, n: 140, f: t => { if (t === 14 || t === 36) DEMO.use('yt_bomb'); if (t > 62) { DEMO.hold('yt_blast'); DEMO.chase(1); } else DEMO.aim(); } }, // 설치 2번 → 세진 폭발
    yt_blast: { d: 5, n: 80, hp: 9, f: () => DEMO.chase(1) },
    yt_ult: { d: 12, n: 130, f: t => { DEMO.aim(); if (t === 16) DEMO.use('yt_ult'); if (t > 20) G.me.inp.f = 1; } },
    ss_shot: { d: 10, n: 120, f: t => { DEMO.aim(); if (t === 16 || t === 48 || t === 80) DEMO.use('ss_shot'); } },
    ss_leap: { d: 14, n: 70, side: 2, f: t => { if (t === 1) G.me.yaw = 0; if (t === 20) DEMO.use('ss_leap'); } },
    // 정연도령 (뱅학도령)
    jy_song: { d: 2.4, n: 165, f: t => { const m = G.me; if (t > 24 && t < 120) DEMO.near(1.8); else DEMO.aim(); if ((t === 14 || t === 66 || t === 118) && m.inv.some(s => s && s.id === 'jy_song')) DEMO.use('jy_song'); if (t > 122) m.sel = 0; } }, // 세 번 부르면 물병으로
    jy_water: { d: 6, n: 100, cam: (c, a) => SK.jyCamOf(G.me, c.eye, c.yaw, c.pitch, a), pre: me => { me.st.thirst = 0; SK.jySwap(me, 'jy_song', 'jy_water'); }, f: t => { DEMO.aim(); if (t === 14) DEMO.use('jy_water'); } },
    jy_money: { d: 6, n: 135, f: t => { DEMO.aim(); if (t === 8) DEMO.use('jy_money'); if (t >= 30 && t <= 70 && t % 5 === 0) SK.jyHouseHit(G.me); } }, // 실제 철집 화면을 9번 클릭
    jy_lotto: { d: 6, n: 110, cam: (c, a) => SK.jyCamOf(G.me, c.eye, c.yaw, c.pitch, a), pre: me => { me.st.won = 1500000; }, f: t => { DEMO.aim(); if (t === 14) DEMO.useR('jy_lotto', .4); } },
    jy_crane: { d: 6, n: 90, f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_crane'); if (t > 30) DEMO.circle(5); } },
    jy_cone: { d: 5, n: 95, jy: 1, f: () => DEMO.chase(4) },
    jy_baekhak: { d: 5, n: 100, jy: 1, f: t => { DEMO.aim(); if (t % 8 === 4 && t < 60) DEMO.use('jy_baekhak'); } },
    jy_jump: { d: 4.5, n: 90, jy: 1, f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_jump'); } },
    jy_cinema: { d: 9, n: 125, cam: (c, a) => SK.jyCamOf(G.bots[0], c.eye, c.yaw, c.pitch, a), f: t => { DEMO.aim(); if (t === 16) DEMO.use('jy_cinema'); const b = G.bots[0]; if (t < 100) { b.inp.f = t > 4 ? .5 : 0; b.yaw = Math.PI; } } }, // 카메라 = 맞은 사람이 보는 화면
    // 구다윤&차영주
    cyj_punch: { d: 2.2, n: 100, f: t => { DEMO.near(1.5); if (t === 14 || t === 34 || t === 54) DEMO.use('cyj_punch'); } },
    cyj_glance: { d: 5, n: 150, f: t => { DEMO.aim(); if (t === 12 || t === 62) DEMO.use('cyj_glance'); } }, // 모으기 → 다시 눌러 풀기 → 끌려옴
    cyj_dash: { d: 4.5, n: 70, f: t => { DEMO.aim(); if (t === 16) DEMO.use('cyj_dash'); } },
    gdy_beam: { d: 15, n: 120, gu: 1, cam: (c, a, t) => { const m = G.me; if (t < 46 || t > 92) return null; const d = lookVec(m.yaw, m.pitch); return { eye: { x: lerp(m.px, m.x, a) + d.x * .6, y: lerp(m.py, m.y, a) + m.eye + .05, z: lerp(m.pz, m.z, a) + d.z * .6 }, yaw: m.yaw, pitch: m.pitch, fov: lerp(60, 24, clamp((t - 46 + a) / 8, 0, 1)) }; }, f: t => { DEMO.aim(.35, .55); G.me.inp.sneak = t > 44 && t < 92; if (t === 16 || t === 66) DEMO.use('gdy_beam'); } }, // 두 번째는 웅크리고 조준(확대)한 내 화면 // 뒷벽이 z 35 라 허수아비는 18칸 안에 (22칸이면 벽 뒤라 안 보였음)
    gdy_scholar: { d: 14, n: 110, gu: 1, pre: () => DEMO.wall(22, 4), f: t => { DEMO.aim(.35, .55); if (t === 14) DEMO.use('gdy_scholar'); if (t === 40 || t === 70) DEMO.use('gdy_beam'); } },
    gdy_mgmt: { d: 3, n: 150, gu: 1, f: t => { DEMO.aim(); if (t === 14) DEMO.use('gdy_mgmt'); if (t < 90) DEMO.foeHit(); } },
    gc_swap: { d: 6, n: 100, f: t => { DEMO.aim(); if (t === 16 || t === 64) DEMO.use('gc_swap'); } },
    // 두더지본찬
    sc_cursor: { d: 5, n: 110, say: [[1, '끝까지 모은 공격으로 때리면'], [34, '코드 블록이 하나씩 생겨요']], f: () => DEMO.chase(4) },
    sc_flag: { d: 8, n: 200, z: .9, say: [[1, '깃발을 누르면 고양이가 나와서'], [16, '머리 위 블록을 하나씩 실행해요'], [70, '다 하면 처음부터 5번 되풀이해요']], f: t => { DEMO.aim(); if (t === 12) DEMO.use('sc_flag'); } },
    sc_code: { d: 7, n: 270, z: .9, sc: { n: 0 }, say: [[1, '쓸 때마다 위에서부터 한 블록씩 쌓여요'], [30, '두 개만 넣으면 달려가 부딪히기만 해요'], [84, '할퀴기를 넣으면 달려가 할퀴고'], [146, '5번 반복하기까지 넣으면 완성! ⚡ 터보 모드로 실행돼요']], f: t => { DEMO.aim(); if ([10, 20, 84, 136, 146].includes(t)) { if (!G.me.count('sc_code')) G.me.addItem('sc_code', 1); DEMO.use('sc_code'); } if (t === 32 || t === 94 || t === 160) DEMO.use('sc_flag'); } },
    sc_next: { d: 7, n: 270, z: .9, say: [[1, '쓸 때마다 틱! 다음 프리셋으로'], [36, '분신은 셋으로 나뉘어 덤비고'], [140, '레이저는 음이 세 번 난 뒤 쏴요'], [178, '세 번째 음에 조준이 멈춰서 그때 비키면 피할 수 있어요']], f: t => { DEMO.aim(); if ([8, 15, 22, 29, 140].includes(t)) DEMO.use('sc_next'); if (t === 40 || t === 152) DEMO.use('sc_flag'); } },
    sc_stop: { d: 5, n: 130, z: .9, say: [[1, '적이 달려들 때'], [40, '정지! 주위 5칸의 적과 고양이가 1초 동안 멈춰요']], f: t => { DEMO.aim(); if (t === 8) DEMO.use('sc_flag'); DEMO.foeHit(); if (t === 40) DEMO.use('sc_stop'); } },
    sc_clone: { d: 7, n: 210, z: .9, say: [[1, '스크립트 맨 뒤에 붙이고'], [22, '실행하면 한 바퀴 돌 때마다 분신이 늘어요']], f: t => { DEMO.aim(); if (t === 10) DEMO.use('sc_clone'); if (t === 22) DEMO.use('sc_flag'); } },
    sc_rep: { d: 5, n: 190, z: .9, say: [[1, '스크립트 맨 뒤에 붙이고'], [22, '실행하면 마지막에 주위를 열 번 할퀴어요']], f: t => { DEMO.aim(); if (t === 10) DEMO.use('sc_rep'); if (t === 22) DEMO.use('sc_flag'); } },
    sc_grow: { d: 7, n: 220, z: .9, say: [[1, '스크립트 맨 뒤에 붙이고'], [22, '실행하면 되풀이할 때마다 커지고 세져요']], f: t => { DEMO.aim(); if (t === 10) DEMO.use('sc_grow'); if (t === 22) DEMO.use('sc_flag'); } },
    sc_glide: { d: 9, n: 200, z: .9, say: [[1, '스크립트 맨 뒤에 붙이고'], [22, '실행하면 적이 있던 자리로 날아가 부딪혀요']], f: t => { DEMO.aim(); if (t === 10) DEMO.use('sc_glide'); if (t === 22) DEMO.use('sc_flag'); } },
    mole_slash: { d: 2.4, n: 90, z: .85, say: [[1, '적에게 다가가서'], [14, '앞 3.5칸을 세 번 연달아 베기 · 한 번에 3 피해']], f: t => { DEMO.aim(); if (t === 14) DEMO.use('mole_slash'); } },
    mole_shield: { d: 2.4, n: 150, z: .85, say: [[1, '보호막 6을 두르고'], [30, '맞아도 보호막이 대신 깎여요'], [73, '3초를 버티면 (수정됨)으로 바뀌고, 안 쓰면 저절로 터져요']], f: t => { DEMO.aim(); if (t === 12) DEMO.use('mole_shield'); if (t > 30 && t < 60) DEMO.foeHit(); } },
    mole_edit: { d: 1.8, n: 120, z: .9, say: [[1, '보호막이 3초 동안 남아 있으면'], [62, '(수정됨)으로 바뀌고'], [72, '터뜨려서 주변에 4 피해!']], pre: me => { SK.mbShield(me); }, f: t => { DEMO.aim(); if (t === 2) { G.me.inv = JOBS.mole_bonchan.kit.map(k => mkSlot(k[0], 1)).concat(Array(5).fill(null)); G.me.sel = 1; } if (t === 72) DEMO.use('mole_edit'); } }, // 3초 뒤 (수정됨)으로 바뀌면 바로 터뜨리기
    mole_desert: { d: 2, n: 130, z: .85, hi: .34, say: [[1, '적이 붙었을 때'], [14, '결계를 펼쳐 밖으로 밀어내고'], [42, '날아오는 화살도 지워요']], f: t => { DEMO.aim(); if (t === 14) DEMO.use('mole_desert'); if (t > 40 && t % 16 === 0) { const b = G.bots[0], e = { x: b.x, y: b.y + b.eye, z: b.z }, m = G.me, dx = m.x - e.x, dy = m.y + 1 - e.y, dz = m.z - e.z, l = Math.hypot(dx, dy, dz) || 1; G.spawnArrow(b, e, { x: dx / l, y: dy / l + .04, z: dz / l }, 1.6, {}); } } }, // 밀려난 상대가 쏘는 화살이 결계에 막힘
    mole_toggle: { d: 5, n: 200, z: .8, hi: .5, say: [[1, '2초 동안 땅을 파고들어요'], [54, '땅속에선 안 보이고 안 맞아요 · 땅 자국만 남아요'], [116, '다시 2초 뒤 땅 위로']], f: t => { const m = G.me; if (t < 54) DEMO.aim(); if (t === 12 || t === 116) DEMO.use('mole_toggle'); if (t > 54 && t < 114) { m.yaw = Math.sin((t - 54) / 60 * Math.PI * 2) * 1.15; m.inp.f = .75; } } }, // 파고들기 → 땅 자국 → 올라오기
    mole_blade: { d: 5, n: 130, under: 1, z: .75, hi: .36, say: [[1, '땅속에서 칼날을 세우고'], [24, '적의 발밑으로 · 닿아 있으면 0.5초마다 2 피해']], f: t => { DEMO.aim(); if (t === 12) DEMO.use('mole_blade'); const m = G.me, b = G.bots[0]; if (t > 24) m.inp.f = Math.hypot(b.x - m.x, b.z - m.z) > .9 ? .6 : 0; } },
    mole_pierce: { d: 8, n: 165, under: 1, z: .8, hi: .42, say: [[1, '벽 뒤에 있는 적에게'], [14, '벽을 뚫고 돌진해요'], [40, '맞히면 그 자리에서 멈춤 · 4 피해 + 3초 스턴'], [84, '지하 시간이 남아 있으면 또 쓸 수 있어요']], pre: () => { for (let x = 22; x <= 26; x++) for (let y = 3; y <= 4; y++) G.world.set(x, y, 19, 20); }, f: t => { const m = G.me; if (!(m.st.mb && m.st.mb.dash)) DEMO.aim(); if (t === 14 || t === 88) DEMO.use('mole_pierce'); } },
    mole_hole: { d: 3, n: 170, under: 1, z: .85, hi: .4, say: [[1, '구멍이 나를 따라다니다가'], [50, '튀어올라요 · 체력 5 이하인 적은 땅속으로 끌고 내려가 처형'], [74, '처형하면 다시 30초 잠복']], pre: (me, b) => { b.hp = 5; }, f: t => { const m = G.me, b = G.bots[0]; if (t < 50) DEMO.aim(); if (t === 10) DEMO.use('mole_hole'); if (t > 12 && t < 48 && Math.hypot(b.x - m.x, b.z - m.z) > .9) m.inp.f = .8; } }, // 체력 5 이하 → 끌고 내려가 처형
    hs_curse: { d: 6, n: 210, z: .95, f: t => { DEMO.aim(); const k = [14, 80, 146].indexOf(t); if (k >= 0) { G.me.st.hsNext = k; DEMO.use('hs_curse'); } if (t > 18 && t < 74) { const I = G.bots[0].inp; I.s = t % 28 < 14 ? 1 : -1; } } },
    hs_find: { d: 7, n: 140, z: 1.1, hi: .5, pre: (me, b) => { b.job = 'hideseek'; b.hp = b.maxHp(); SK.hsSet(b, 'block'); b.st.hsInit = 1; SK.hsScatter(b); }, f: t => { DEMO.aim(); if (t === 34) DEMO.use('hs_find'); } },
    hs_rod: { d: 7, n: 130, blk: 1, z: .8, hi: .5, f: t => { const m = G.me; if (t === 14 || t === 26 || t === 66 || t === 92) DEMO.use('hs_rod'); if ((t > 14 && t < 26) || (t > 28 && t < 38)) m.inp.s = -1; m.inp.sneak = t > 48; if (t > 67 && t < 88) m.inp.s = -1; } },
    hs_scatter: { d: 7, n: 110, blk: 1, z: 1.15, hi: .6, f: t => { G.me.inp.sneak = t > 60; if (t === 16) DEMO.use('hs_scatter'); } },
    hs_zap: { d: 4.2, n: 120, blk: 1, z: 1.2, hi: .5, pre: me => { SK.hsScatter(me); }, f: t => { if (t === 34) DEMO.use('hs_zap'); } },
    hs_swap: { d: 6, n: 130, z: .85, f: t => { if (t < 16 || t > 84) DEMO.aim(); if (t === 16 || t === 84) DEMO.use('hs_swap'); } },
    ss_half: { d: 6, n: 90, f: t => { DEMO.aim(); if (t === 10) DEMO.use('ss_shot'); if (t === 40) DEMO.use('ss_half'); } },
  },
  // 장면 설명글 (틱, 글). 장면 안에 say 가 있으면 그것 · 둘 다 없으면 sayOf 가 아이템 설명으로 만듦. 새 능력 아이템은 장면과 함께 여기에 적는다
  SAY: {
    // 공용
    iron_sword: [[1, '기본 검 · 다가가서'], [12, '한 번에 6 피해']], stone_sword: [[1, '기본 검 · 다가가서'], [12, '한 번에 5 피해']],
    bow: [[1, '꾹 눌러 활을 당겼다가'], [34, '떼면 발사 · 끝까지 당기면 치명타'], [60, '화살은 라운드마다 받는 만큼만']], shield: [[1, '방패를 들면'], [13, '앞에서 오는 공격을 막아요 · 내구도 25']], dia_sword: [[1, '럭키 박스에서 나온 다이아 검'], [12, '철 검보다 세지만 5번 쓰면 부서져요']],
    // 360
    xbow3: [[1, '적을 조준하고'], [18, '화살 3발을 한꺼번에 쏴요']], rod6: [[1, '어디에 있든 가장 가까운 적에게'], [18, '3 피해 · 나는 1초 동안 신속 5']], rod0: [[1, '10% 확률로'], [16, '대박! 최대 체력 +60 · 때리는 피해 +12 · 받는 피해 -40%'], [80, '꽝이면 3초 독 · 대신 10초 동안 때리는 피해 +3']],
    // 러셔 · 폴리셔
    breeze_rod: [[1, '피해는 약하지만 멀리 닿고'], [12, '맞히면 아주 멀리 밀쳐요']], rush: [[1, '쓰기 전'], [18, '1.5초 동안 신속 10!'], [48, '끝나면 원래 속도로']], rzone: [[1, '5초 동안'], [14, '지나간 자리에 번개 자국이 남아요'], [34, '밟은 적은 느려지고 1초마다 1 피해']],
    baton: [[1, '15칸 안 적에게 경고하고'], [14, '"경찰이 온다" 1.4초 뒤'], [42, '1.5초 동안 신속 6 + 때리는 피해 +6 · 내 위치도 보여요'], [73, '평소에는 때리면 6 피해']], riot_shield: [[1, '진압봉을 쓴 뒤 쿨타임 동안 우클릭을 꾹 누르면'], [18, '왼손 방패로 앞에서 오는 공격을 막아요'], [71, '내리면 그대로 맞아요']],
    // 스파이더 · 얼빙
    colony: [[1, '적 쪽으로'], [16, '거미 4마리를 던져요'], [46, '거미들이 적을 쫓아가 물고'], [83, '동굴거미로 쪼개져 모두 13마리!']], egg: [[1, '큰 거미를'], [16, '6초 동안 불러요 · 체력 40'], [135, '죽거나 시간이 끝나면 작은 거미 13마리로 터져요']],
    frost: [[1, '꽉 찬 공격으로 맞히면'], [12, '6 피해 + 1초 동안 느려져요']], icejail: [[1, '가장 가까운 적을'], [16, '얼음 감옥에 5초 동안 가둬요'], [32, '감옥 안에서 내 피해 +3 · 적의 피해 -4']],
    // 랜더마이져
    luckybox: [[1, '열면 아이템 하나!'], [16, '다이아 검이 나왔어요 · 기본 검이 바뀌어요'], [56, '이번엔 화살 5개']], baghak: [[1, '벽 뒤에 숨은 적도'], [20, '10초 동안 위치가 보이고'], [52, '나는 10초 동안 때리는 피해 +6 · 받는 피해 -40%']], pot_res: [[1, '마시기 전엔 그대로 맞고'], [40, '마시면 5초 동안 받는 피해 -40%']], pot_spd: [[1, '마시기 전'], [24, '5초 동안 신속 2']],
    // 수노
    create: [[1, '느리지만 센 도끼'], [12, '한 번에 8 피해']], wait: [[1, '20칸 안 적을 모두'], [24, '1초 동안 멈추고 나는 빨라지고 높이 뛰어요'], [45, '1초 뒤 다시 움직여요']], study: [[1, '돌아다니다가'], [42, '1.6초 전 자리로 되감겨요 · 되감는 동안 거의 안 아파요'], [62, '끝나면 "이제 수노 돌려라"를 얻어요']], v4: [[1, '체력이 낮을 때'], [20, '1초 동안 빠르게 회복 (재생 5) · 부활할 때마다 3개']], runsuno: [[1, '벽 뒤에 있는 적'], [20, '모든 플레이어의 위치가 5초 동안 보여요 · 나도 보여요']],
    // 그랩 · 슬라임
    stick_mace: [[1, '다가가서'], [12, '6 피해 + 세게 밀쳐요']], grab: [[1, '웅크리고 1.1초 모은 뒤'], [30, '사슬을 던져 5 피해 + 내 앞으로 끌어와요']], grabex: [[1, '먼저 켜 두면'], [25, '다음 그랩으로 끌어온 뒤'], [64, '내 주위가 터져요 · 6 피해']],
    slime_axe: [[1, '체력이 많을수록'], [26, '더 세고 멀리 닿고 세게 밀쳐요 · 몸도 커요']], cutter: [[1, '주위 적과 나에게'], [16, '1 피해 + 슬라임볼이 떨어지고 3초 빨라져요'], [38, '떨어진 슬라임볼을 주워요']], slimeball: [[1, '모은 슬라임볼을 먹으면'], [20, '하나에 체력 1 회복'], [50, '2.5초 동안 받는 피해 -20%']],
    // 비글 · 소환사
    hammer: [[1, '다가가서'], [12, '7 피해 + 밀쳐요']], drone: [[1, '적이 가까이 있을 때'], [16, '하늘로 솟구치며 4칸 안 적에게 6 피해'], [50, '떨어져도 안 다쳐요']], destroy: [[1, '보는 방향 앞쪽을'], [14, '모두 부숴 버려요'], [64, '그 안에 있던 적은 6 피해'], [110, '부순 곳은 잠시 뒤 돌아와요']], spinpot: [[1, '먼저 켜 두고'], [32, '드론으로 솟구치면'], [49, '꼭대기에서 돌며 피해 포션을 뿌려요 · 6 피해']],
    sstaff: [[1, '때린 적을'], [12, '5 피해 · 내 개들이 먼저 노려요']], dogs: [[1, '개 2마리를'], [16, '10초 동안 불러요'], [34, '1.5초마다 적을 물어요']], fangl: [[1, '적 쪽으로'], [16, '송곳니 줄이 휘어지며 뻗어요'], [30, '3 피해 + 3초 동안 느려지고 약해져요']], fangc: [[1, '가까이 붙은 적에게'], [16, '내 주위 3칸에 송곳니 원 · 3 피해 + 3초 느려짐']],
    // 세룡이
    sr_sword: [[1, '때리면 6 피해'], [26, '처치하면 때리는 피해가 올라가요'], [40, '죽기 전까지 계속 세져요']], sr_pig: [[1, '적이 있던 자리에'], [18, '성진이가 떨어져요 · 바닥 표시를 보고 피할 수 있어요'], [46, '펑! 1.6칸 안 5 피해']], sr_laser: [[1, '일직선 40칸 레이저'], [18, '맞은 적은 3초 동안 기절'], [50, '이때 귀멸의 세명컴고를 쓸 수 있어요']], sr_domain: [[1, '먼저 세명컴고가로 맞히고'], [34, '그 적을 7초 동안 못 나가는 공간에 가둬요'], [52, '나는 재생 3 + 때리는 피해 +6'], [88, '안에서 처치하면 최대 체력 +5']],
    // Ai
    ai_prompt: [[1, '때리면'], [12, '상대 지금 체력의 25% 피해 · 체력이 많을수록 아파요']], ai_glasses: [[1, '얼빙에게 레이저를 쏘면'], [16, '얼음 감옥을 훔쳐 와요 · 1회용'], [50, '훔친 능력을 쓰면'], [70, '다 쓰면 안경이 돌아와요']], big_data: [[1, '지금 자리에'], [14, '조각을 놓아두고'], [22, '멀리 갔다가'], [66, '다시 쓰면 조각으로 돌아와 체력 6 회복']],
    // 창찬
    chang: [[1, '맞히면'], [12, '4 피해 · 주위에 "창!"']], gather: [[1, '7.5칸 안 적을'], [16, '내 쪽으로 빨아들인 뒤'], [27, '터뜨려서 날려요 · 6 피해']], bdash: [[1, '앞으로 10칸'], [18, '돌진! 닿은 적에게 5 피해']], squid: [[1, '체력이 낮을 때'], [18, '체력 6 회복']], drug: [[1, '쓰기 전'], [16, '6초 동안 신속 3 · 때리는 피해 +3 · 받는 피해 -40%'], [62, '때리는 피해도 세져요']], harder: [[1, '쉰팝으로 각성하면 생기는 능력'], [16, '주위 적에게 4 피해 + 밀치고'], [66, '쓸 때마다 때리는 피해가 3씩 올라요']],
    // dude old
    mace: [[1, '높은 곳에서 떨어지며 때리면'], [15, '떨어진 높이만큼 추가 피해!']], rodwood: [[1, '물고기를 낚고'], [16, '33% 확률로 진주나무 크레이트도 얻어요']], crate: [[1, '크레이트를 열면 하나'], [16, '대부분은 소형 회복 포션 여러 개'], [62, '가끔 돛새치 부츠 · 애글릿 · 다른 포션']], pot_heal: [[1, '체력이 낮을 때'], [18, '마실 때마다 체력 4 회복']],
    pot_turtle: [[1, '마시기 전엔 그대로 맞고'], [50, '20초 동안 받는 피해가 크게 줄어요'], [80, '대신 아주 느려져요']], pot_fire: [[1, '불이 붙으면 계속 다치지만'], [60, '3분 동안 불 · 용암 피해가 없어요']], pot_swift: [[1, '마시기 전'], [24, '3분 동안 빨라져요 (신속 1)']], aglet: [[1, '다른 아이템을 들었을 때'], [34, '손에 들고 있으면 더 빨라져요']], boots: [[1, '신기 전'], [30, '신으면 빨라지고 방어력도 올라가요']],
    // dude New
    dance: [[1, '춤을 추면'], [10, '2초에 세 마리씩 개구리가 모여 같이 춤춰요 · 못 움직여요'], [150, '그만두면 모인 개구리를 데려와요']], df_find: [[1, '쓸 때마다 보낼 개구리가 늘어요'], [52, '1초 동안 안 쓰면 출발'], [68, '한 마리마다 10% 확률로 탄피 · 보낸 개구리는 사라져요']], df_fish: [[1, '쓸 때마다 보낼 개구리가 늘어요'], [40, '1초 동안 안 쓰면 출발'], [58, '3초마다 다 같이 낚아요 · 안 사라져요'], [94, '한 마리마다 5% 확률로 크레이트! · 25마리부터는 썩은 것도 섞여요']], jinju_crate: [[1, '가진 크레이트를'], [14, '한꺼번에 전부 열어요 · 회복 · 신속(5초) · 체력 증가'], [60, '10% 확률로 팔라듐도 나와요']],
    casing: [[1, '탄피 + 팔라듐이 있으면'], [20, '총알 1개를 만들어요']], palladium: [[1, '낚시 중인 개구리 10마리가 있을 때'], [20, '팔라듐을 두 번 연속으로 쓰면'], [30, '5명이 벽을 뚫고 달려가요'], [50, '맞으면 4 피해 + 뒤로 밀려나요'], [95, '한 번만 쓰면 탄피와 합쳐서 총알을 만들어요']], dude_bullet: [[1, '총알이 있으면'], [22, '권총을 쏠 수 있어요']], pistol: [[1, '꾹 눌러 조준하고'], [36, '떼면 발사 · 맞히면 바로 처치'], [82, '총알은 한 발에 하나']],
    // 젬웬티 · 수수 · 윤톰맨
    jw_staff: [[1, '때리면 5 피해'], [30, '알레이가 있으면 한 번 더 때려 줘요']], jw_shadow: [[1, '그림자를 날려'], [16, '맞히면 2 피해 + 표식 1개'], [46, '표식은 5개까지 쌓여요']], jw_blast: [[1, '먼저 표식을 쌓고'], [48, '터뜨리면 3초 뒤'], [108, '펑! 6 피해 · 표식 5개면 바로 처치']], jw_barrier: [[1, '6초 동안'], [14, '다음 공격 한 번을 막는 방벽'], [40, '막은 피해의 절반을 돌려줘요']], jw_ult: [[1, '알레이 3마리를'], [14, '15초 동안 불러요 · 내 피해 절반을 대신 맞아요'], [46, '내가 때릴 때마다 3 피해 추가']],
    ss_shot: [[1, '각도 180° · 레이저 + 폭발'], [40, '120° · 머리로 따라가는 탄'], [72, '60° · 똑바로 나가는 탄'], [94, '각도를 다 쓰면 5초 전투불능']], ss_leap: [[1, '각도 60°를 써서'], [20, '8칸 순간이동 · 신속 + 재생 + 투명화']], ss_half: [[1, '각도를 쓴 뒤에'], [40, '최대 체력을 절반으로 줄이고 각도 180° 회복']], ss_ult: [[1, '각도를 모두 써서'], [18, '40칸 안 모든 적에게 피할 수 없는 4 피해'], [40, '나는 쓰러지지만 재생 3 · 최대 체력도 늘어요']],
    yt_blast: [[1, '많이 다칠수록 세져요'], [12, '지금은 7.8 피해 · 나도 4 피해']], yt_surprise: [[1, '벽 뒤에 있어도'], [18, '모든 적에게 방어 무시 3 피해 + 위치 표시']], yt_bomb: [[1, '체력 3을 써서'], [14, 'TNT 설치 · 모든 능력 피해 +30%'], [36, '3번까지 겹쳐요'], [63, '세진 폭발!']], yt_ult: [[1, '적에게 돌격!'], [16, '10초 안에 닿아야 해요 · 점점 빨라져요'], [32, '최대 체력의 40% 피해 · 상대가 절반 미만이면 바로 처치'], [60, '그 뒤 나도 쓰러져요']],
    // 정연도령
    jy_song: [[1, '노래를 부르면'], [14, '주위 3칸에 7 피해 + 멀리 밀쳐요'], [66, '부를 때마다 갈증이 1칸씩 닳고'], [120, '다 닳으면 물병으로 바뀌어요']], jy_water: [[1, '목이 마르면'], [14, '3초 동안 물을 마시고'], [74, '갈증 3칸 회복 · 다시 노래할 수 있어요']], jy_money: [[1, '철집이 나타나면'], [28, '클릭 · 터치 연타로 부수고'], [71, '쏟아진 철이 돈으로! 약 50만원']], jy_lotto: [[1, '100만원을 내고'], [14, '2초 동안 복권을 긁으면'], [54, '신속 · 피해 +3 · 잭팟 … 버프는 죽기 전까지']], jy_crane: [[1, '마시면'], [16, '6초 동안 신속 2'], [30, '달리는 속도가 빨라져요']],
    jy_cinema: [[1, '40칸 레이저를 맞히면'], [17, '맞은 사람 화면에 이 사진이 뜨고'], [36, '위에서 멈춰 버린 자기를 내려다봐요'], [78, '3초 뒤에 다시 움직여요']], jy_cone: [[1, '정연집합의 기본 공격'], [12, '5 피해 · 맞은 사람 화면에 꼬깔모 사진']], jy_jump: [[1, '5칸 안 적에게'], [16, '뛰어올라 내리찍어요'], [27, '주위 2.5칸에 6 피해 · 맞은 사람 화면에 사진']], jy_baekhak: [[1, '꾹 누르면 쿨타임 없이'], [12, '정연이 머리를 계속 던져요 · 1 피해'], [40, '맞은 사람 화면에 사진이 겹쳐 보여요']],
    // 숨바꼭질
    hs_curse: [[1, '15칸 안 적 모두에게 셋 중 하나가 랜덤으로'], [14, '방향저주 · 4초 동안 좌우 이동이 반대예요'], [80, 'HP저주 · 체력이 6 닳아요'], [146, '투명감지 · 8초 동안 벽 너머로도 보여요']],
    hs_find: [[1, '피뢰침 사이에 숨은 블록이 있으면'], [34, '찾았다! 숨은 블록만 모두 발광해요'], [70, '5초 동안 벽 너머로도 보여요'], [105, '블록 모드인 적이 없으면 가장 가까운 적 1명이 발광해요']],
    hs_rod: [[1, '블록 모드에서는 내가 피뢰침으로 보여요'], [14, '내가 서 있는 자리 그대로 피뢰침을 세워요'], [48, '웅크리면 블록 칸에 맞춰 서고'], [66, '피뢰침도 블록 칸에 맞춰 세워요'], [100, '어느 게 진짜일까요?']],
    hs_scatter: [[1, '한 번에'], [16, '주위 2칸에 피뢰침을 빈틈없이 세워요'], [48, '그 사이에 섞여서 숨어요'], [72, '웅크리고 쓰면 블록 칸에 맞춰 세워요']],
    hs_zap: [[1, '세워 둔 피뢰침이 있으면'], [34, '0.5초 뒤 모든 피뢰침에 한꺼번에 번개가!'], [48, '피뢰침 2.5칸 안 적에게 6 피해'], [74, '피뢰침은 모두 사라져요']],
    hs_swap: [[1, '술래 모드 · 철 검과 저주'], [16, '블록 모드 · 피뢰침으로 위장'], [84, '다시 술래로 · 30초마다 바꿀 수 있어요']],
    // 구다윤&차영주
    cyj_punch: [[1, '앞 3칸 안 적 모두에게'], [14, '가까울수록 세요 · 3~8 피해']], cyj_glance: [[1, '최대 5초까지'], [12, '기를 모아요 · 다시 누르면 일찍 풀려요'], [62, '6칸 안 적이 모은 시간만큼 끌려와요']], cyj_dash: [[1, '앞으로 3칸'], [16, '대쉬 · 도착한 곳 2칸 안 적은 1초 스턴']], gdy_beam: [[1, '멀리서 맞힐수록'], [16, '세지는 빔 · 2~10 피해'], [46, '웅크리면 화면을 확대해서 조준해요']], gdy_scholar: [[1, '벽 뒤에 있는 적도'], [14, '3초 동안 위치가 보이고'], [40, '5초 동안 빔이 벽을 뚫어요']], gdy_mgmt: [[1, '2초 동안'], [14, '신속 2 + 무적!'], [54, '그 뒤 3초는 느려지고 능력을 못 써요']], gc_swap: [[1, '차영주 → 구다윤'], [16, '능력 3개가 통째로 바뀌어요'], [64, '다시 쓰면 차영주로']],
  },
  direct() { // stands in for UI.applyInput while the demo steps
    const me = G.me, b = G.bots[0]; Object.assign(me.inp, { f: 0, s: 0, jump: false, sneak: false, sprint: false, use: false }); Object.assign(b.inp, { f: 0, s: 0, jump: false, sneak: false, sprint: false, use: false });
    me.prot = 0; b.prot = 0; try { this.C.f(this.t); } catch (e) { if (!this._err) { this._err = 1; console.warn('demo', this.items[this.i], e); } }
  },
  step() {
    this.t++; if (this.msgT > 0 && !--this.msgT) $('jiMsg').innerHTML = ''; G.step(); if (G.me.fire > 0 || G.bots[0].fire > 0) UI.burnFx(); const b = G.bots[0];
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
    this.cam = { eye, yaw: yawTo(c.x - eye.x, c.z - eye.z), pitch: Math.atan2(eye.y - c.y, Math.hypot(c.x - eye.x, c.z - eye.z)) };
    const V = this.C.cam && this.C.cam(this.cam, alpha, this.t); if (V) { this.cam = V; if (V.fov) R.fov = V.fov; } R.demoCam = this.cam; // C.cam = 능력 전용 카메라 (컷씬 · 조준 확대)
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
