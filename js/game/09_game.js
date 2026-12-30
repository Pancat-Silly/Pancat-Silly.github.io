// ===================== game state =====================
const MOB_TYPES = ['spider', 'cave', 'big', 'dog', 'cat']; // presence 에 번호로 보냄 (뒤에만 추가)
const VIG_W = 3, VIG_N = 23; // 다 부셔버려: half-width (7 wide) and length
const G = {
  tick: 0, phase: 'menu', world: null, me: null, bots: [], remotes: new Map(), mobs: [], rmobs: new Map(), arrows: [], drops: [], chains: [], parts: [], timers: [], ices: [], vigs: [], pigs: [], runs: [], dancers: new Map(), jvis: new Map(), barriers: [], beams: [], rods: [], zaps: [], vbolts: [], cut: null, domains: [], ghosts: [], dashFx: new Map(), fangs: [], fangLines: [], zones: [], fangHit: new Map(),
  match: false, winShown: false, matchT0: 0, winCut: null, endGrace: 0, MATCH_MS: 15 * 60 * 1000, WIN_CUT: 200, // 경기 15분 · 승리 컷씬 10초(틱)
  kills: {}, mobN: 0, fangN: 0, arrowN: 0, dropN: 0, practice: false, nid: uid(6),
  // 맵 (01c_maps MAPS): map = 지금 불러온 맵, roomMap = 방장이 정한 맵(방 설정), 봇전은 UI.botMap. pads = 스폰포인트 [{x, y, z}] (MAPS[].sp)
  map: 0, roomMap: 0, pads: [],
  matchOn() { return !this.practice && (this.match || !!this.winCut || [...this.remotes.values()].some(r => r.mt)); }, // 이 방에서 경기 중 (방장이 로비에 있어도) → 맵을 못 바꿈
  wantMap() { const i = this.practice || (this.phase === 'menu' && UI.pgNow === 'bot') ? UI.botMap : this.roomMap; return MAPS[i] ? i : 0; },
  syncMap() { const i = this.wantMap(); if (i === this.map || !this.world) return false; this.loadMap(i); return true; }, // 방 설정 · 봇전 화면이 바뀔 때마다 부름
  loadMap(i) {
    if (DCAM.C) DCAM.off(); this.map = i; if (R.gfx) R.gfx.clearChunks(); this.initWorld(); this.mobs = []; this.arrows = []; this.drops = []; this.chains = []; this.resetWorld();
    if (this.phase !== 'game') return; const M = MAPS[i];
    for (const p of [this.me, ...this.bots]) { if (!p) continue; SK.onDeath(p); p.cds = {}; p.cdLen = {}; p.effects = {}; p.st = {}; p.vx = p.vy = p.vz = 0; p.fallDist = 0; p.lastAtk = null; p.rec = []; p.pad = -1; p.giveKit(true); } if (this.me && !this.me.spectator) this.me.respawn(); // 새 맵에서 스폰포인트부터 다시 (사망 수는 그대로)
    R.rebuild(9999); UI.chat('§e맵이 ' + M.n + '(으)로 바뀌었어요');
  },
  initWorld() { const M = MAPS[this.map], [sx, sy, sz] = M.size; this.world = new World(sx, sy, sz); this.world.loadRLE(M.rle); this.world.open = !!M.open; this.pads = M.sp.map(([x, y, z]) => ({ x, y, z }));
    const W = this.world; for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) if (W.get(x, 1, z) === 39 && W.get(x, 2, z) === 39) W.set(x, 1, z, 1); // lava sea 1 deep: y1 = light gray concrete (same as y0)
    for (let i = 0; i < W.cx * W.cy * W.cz; i++) W.dirty.add(i); // loadRLE marks nothing: mesh every chunk (else the menu background showed only the lava layer until a game reset the world)
    this.orig = this.world.b.slice(); },
  resetWorld() { DCAM.wipe(); { const W = this.world, b = W.b, o = this.orig, q = W.sx * W.sz; for (let i = 0; i < b.length; i++) if (b[i] !== o[i]) W.set(i % W.sx, Math.floor(i / q), Math.floor(i / W.sx) % W.sz, o[i]); } /* 바뀐 블록만 되돌림 (넓은 맵은 청크가 600개라 전부 다시 만들면 몇 초 동안 비어 보임) */ this.ices = []; this.vigs = []; this.fangs = []; this.fangLines = []; this.zones = []; this.fangHit.clear(); MOD.proj = []; MOD.sprites = []; SK.bolts = []; this.vbolts = []; this.jvis.clear(); this.barriers = []; this.rods = []; this.zaps = []; this.pigs = []; this.runs = []; this.dancers.clear(); this.cut = null; this.domains = []; this.ghosts = []; this.dashFx.clear(); },
  // ---------- entity queries ----------
  players() {
    const a = []; if (this.phase === 'game' && this.me) a.push(this.me); for (const b of this.bots) a.push(b);
    for (const r of this.remotes.values()) if (r.ph === 'game') a.push(r); return a;
  },
  targets() { const a = this.players().filter(p => p.alive && !p.spectator && !isHid(p)); for (const m of this.mobs) if (m.alive) a.push(m); for (const m of this.rmobs.values()) a.push(m); return a; },
  entity(id) { if (!id) return null; for (const p of this.players()) if (p.id === id) return p; for (const m of this.mobs) if (m.id === id) return m; return this.rmobs.get(id) || null; },
  // room settings, decided by the room host (방장): ffa = 개인전 (everyone is an enemy) / 팀전 (same persona = allies),
  // uniq = 직업당 1명 (first pick wins) / 여러 명 가능
  ffa: false, uniq: false, modeT: 0, since: Date.now(),
  setMode(ffa, t, uniq, map) { this.ffa = !!ffa; if (uniq !== undefined) this.uniq = !!uniq; if (MAPS[map]) this.roomMap = +map; this.modeT = t || Date.now(); this.syncMap(); SPAWN.bots(); UI.modeUI(); },
  roomArr() { return [this.ffa ? 1 : 0, this.modeT, this.uniq ? 1 : 0, this.roomMap]; },
  // host: P2P host peer; otherwise whoever has been connected the longest; offline / practice: me
  isHost() {
    if (this.practice || NET.mode === 'off') return true; const ov = this.hostOv(); if (ov) return ov === this.nid; if (NET.mode === 'p2p') return NET.isHost;
    for (const r of this.remotes.values()) if (r.hs && (r.hs < this.since || (r.hs === this.since && r.id < this.nid))) return false; return true;
  },
  // ---------- 방장 이전 투표 (3명 이상): 방장이 잠수면 나머지가 투표해서 다른 사람에게 방장을 넘김 ----------
  // hov = [새 방장 nid, 시각]: presence ho 로 퍼지고 더 새 것을 따름. 새 방장이 나가면 원래 규칙(P2P 방장 · 가장 오래 있던 사람)으로 돌아감.
  // 투표 = 내 presence hv [대상 nid, 시각] (VOTE_MS 동안 유효). 방장을 뺀 사람 중 과반이 같은 사람을 찍으면 넘어감 (모두가 같은 계산 → 같은 결과)
  hov: null, myVote: null, VOTE_MS: 90000, VOTE_MIN: 3,
  hostOv() { const o = this.hov; if (!o || NET.mode === 'off' || this.practice) return null; if (o[0] === this.nid) return o[0]; for (const r of this.remotes.values()) if (r.id === o[0]) return o[0]; return null; },
  isRemoteHost(r) { const ov = this.hostOv(); return ov ? r.id === ov : !!r.H; },
  hostNid() { if (this.isHost()) return this.nid; for (const r of this.remotes.values()) if (this.isRemoteHost(r)) return r.id; return null; },
  voteInfo() { // { n: 방 인원, need, host, tally: {nid: [투표한 nid…]}, can: 투표할 수 있나 }
    const now = Date.now(), host = this.hostNid(), all = [{ id: this.nid, hv: this.myVote }, ...[...this.remotes.values()].map(r => ({ id: r.id, hv: r.hv }))], ids = new Set(all.map(a => a.id));
    const n = all.length, need = Math.floor((n - 1) / 2) + 1, tally = {};
    for (const a of all) { const v = a.hv; if (a.id === host || !Array.isArray(v) || !ids.has(v[0]) || v[0] === host || now - v[1] > this.VOTE_MS || now - v[1] < -5000) continue; (tally[v[0]] = tally[v[0]] || []).push([a.id, v[1]]); }
    return { n, need, host, tally, can: NET.mode !== 'off' && !this.practice && n >= this.VOTE_MIN };
  },
  vote(tgt) { // 다시 누르면 취소
    if (this.myVote && this.myVote[0] === tgt) { this.myVote = null; UI.menuDirty = true; return; }
    const V = this.voteInfo(); if (!V.can || tgt === V.host || this.isHost()) return; this.myVote = [tgt, Date.now()]; UI.menuDirty = true; this.voteTick();
    const k = (V.tally[tgt] || []).length + 1; UI.chat('§e' + (tgt === this.nid ? '나를' : this.plainName(tgt) + ' 님을') + ' 방장으로 투표했어요 §7(' + k + '/' + V.need + ')');
  },
  plainName(id) { if (id === this.nid) return UI.name; for (const r of this.remotes.values()) if (r.id === id) return r.name; return '?'; },
  voteTick() {
    if (this.myVote && Date.now() - this.myVote[1] > this.VOTE_MS) { this.myVote = null; UI.menuDirty = true; }
    const V = this.voteInfo(); if (!V.can) return;
    for (const tgt in V.tally) { const L = V.tally[tgt]; if (L.length < V.need) continue; const t = Math.max(...L.map(x => x[1])); this.setHov([tgt, t]); break; }
  },
  setHov(o) {
    if (!Array.isArray(o) || typeof o[0] !== 'string' || typeof o[1] !== 'number') return; const h = this.hov; if (h && (h[1] > o[1] || (h[1] === o[1] && h[0] >= o[0]))) return;
    this.hov = [o[0], o[1]]; if (this.myVote && this.myVote[1] <= o[1]) this.myVote = null; UI.menuDirty = true; if (NET.mode === 'p2p' && NET.online) NET.p2pStatus();
    if (Date.now() - o[1] < 30000) UI.chat('§a👑 투표로 ' + (o[0] === this.nid ? '내가' : this.plainName(o[0]) + ' 님이') + ' 새 방장이 됐어요'); if (o[0] === this.nid) UI.modeSync();
    if (UI.mcRefresh && UI.paused) UI.mcRefresh();
  },
  teamOf(id) {
    if (!id) return null; const p = this.players().find(p => p.id === id); if (p) return this.ffa ? p.id : p.persona;
    const m = this.mobs.find(m => m.id === id) || this.rmobs.get(id); if (m) return this.teamOf(m.owner);
    const r = [...this.remotes.values()].find(r => r.id === id); return r ? (this.ffa ? r.id : r.persona) : null;
  },
  sameTeam(a, b) { const ta = this.teamOf(a), tb = this.teamOf(b); return ta !== null && ta !== undefined && ta === tb; },
  jobOf(id) { const p = this.players().find(p => p.id === id) || [...this.remotes.values()].find(r => r.id === id); return p && JOBS[p.job] ? JOBS[p.job].name : '?'; },
  nameOf(id) {
    if (!id) return '?'; const e = this.players().find(p => p.id === id) || [...this.remotes.values()].find(r => r.id === id);
    if (!e) { const m = this.mobs.find(m => m.id === id) || this.rmobs.get(id); return m ? (m.type === 'dog' ? '개' : m.type === 'cat' ? '스크래치 고양이' : '거미') : '알 수 없음'; }
    const P = PERSONAS[e.persona] || PERSONAS[0]; return '§' + 'x' + P.color + '[' + P.name + '] §f' + e.name;
  },
  after(n, fn) { this.timers.push({ at: this.tick + n, fn }); },
  // ---------- messaging ----------
  emit(ev) { NET.emit(ev); },
  emitAndApply(ev) { this.onEvent(ev, this.me ? this.me.id : null, true); NET.emit(ev); },
  send(t, ev) { if (!t) return; if (t.local) this.localEvent(t, ev); else { ev.t = t.id; NET.emit(ev); } },
  localEvent(p, ev) {
    switch (ev.k) {
      case 'pol': if (p === this.me) SK.policeWarn(); break;
      case 'snd': AU.play(ev.n, p === this.me ? {} : { pos: p }); break;
      case 'pull': if (!p.st.rewind && !isHid(p)) p.st.pulled = { by: ev.by, t: 0 }; break;
      case 'suck': if (!p.st.rewind && !p.spectator && !isHid(p)) p.st.sucked = { by: ev.by, c: { x: ev.x, y: ev.y, z: ev.z }, t: 0 }; break;
      case 'fx': if (G.tick - (p.spawnT || -99) < 4 || isHid(p)) break; for (const e of ev.e) p.addEff(e[0], e[1], e[2]); break; // a hit that killed must not leave its debuff on the respawned player
    }
  },
  applyFx(t, effs) { if (!t || t.kind !== 'player') return; this.send(t, { k: 'fx', e: effs }); },
  sound(name, ent, mode, vol) {
    const pos = ent ? { x: ent.x, y: ent.y, z: ent.z } : null;
    const range = typeof mode === 'number' ? mode : 20;
    if (name.endsWith('_')) AU.sfx(name.slice(0, -1), pos, vol || 1); else AU.play(name, { pos, range, gain: vol });
    NET.emit({ k: 'snd', n: name, p: pos ? [r1(pos.x), r1(pos.y), r1(pos.z)] : 0, r: range !== 20 ? range : undefined, v: vol });
  },
  stopSound(name) { AU.stop(name); NET.emit({ k: 'sst', n: name }); },
  broadcastTitle(t, s, o) { UI.title(t, s, o); NET.emit({ k: 'title', a: t, b: s, o }); },
  fx(type, x, y, z) { this.particles(type, x, y, z); NET.emit({ k: 'pt', y: type, p: [r1(x), r1(y), r1(z)] }); },
  damage(t, amt, src) {
    if (!t || !t.alive) return; if (this.me && src.by === this.me.id && t !== this.me && CHEAT.has(this.me, 'dmg')) amt *= CHEAT.f.dmg; // 치트 메뉴: 공격력
    if (t.local) t.hurt(amt, src);
    else NET.emit({ k: 'd', t: t.id, a: r1(amt), s: { y: src.type, b: src.by, dx: r1(src.dx || 0), dz: r1(src.dz || 0), kx: r1(src.kbx || 0), ax: src.axe ? 1 : 0, fx: src.fx !== undefined ? r1(src.fx) : null, fz: src.fz !== undefined ? r1(src.fz) : null, nk: src.nokb || src.dx === undefined ? 1 : 0, nb: src.dx === undefined ? 1 : 0 } });
    if (this.me && src.by === this.me.id && src.type === 'melee') { AU.sfx(src.crit ? 'crit' : 'hit', t, .9); }
    if (amt >= 1) this.particles('hit', t.x, t.y + t.h * .6, t.z, 3);
  },
  // touch targeting: what is under the finger (generous hitbox)
  // PE touch: if the finger ray just misses, take the enemy closest to it (within ~15°) that is in melee reach
  pickNear(sx, sy) {
    const r = R.rayAt(sx, sy), me = this.me; if (!r || !me) return null; let best = null, ba = .26;
    for (const t of this.targets()) {
      if (t === me || t.id === me.id || this.sameTeam(t.id, me.id) || me.reachTo(t) > me.reach + .4) continue;
      const c = { x: t.x - r.o.x, y: t.y + t.h * .5 - r.o.y, z: t.z - r.o.z }, l = Math.hypot(c.x, c.y, c.z) || 1;
      const a = Math.acos(clamp((c.x * r.d.x + c.y * r.d.y + c.z * r.d.z) / l, -1, 1)); if (a < ba) { ba = a; best = t; }
    }
    return best ? { target: best } : null;
  },
  pickAt(sx, sy, grow) {
    const r = R.rayAt(sx, sy), me = this.me; if (!r || !me) return null;
    const bh = this.world.ray(r.o, r.d, 80, B => B.solid || B.ice);
    let best = null, bt = bh ? bh.t : 80;
    for (const t of this.targets()) { if (t === me || t.id === me.id || SK.scMine(t, me)) continue; const tt = rayAABB(r.o, r.d, t, bt, grow); if (tt !== null && tt < bt) { bt = tt; best = t; } }
    if (best) return { target: best };
    if (bh && bh.id === 40 && dist3({ x: bh.x + .5, y: bh.y + .5, z: bh.z + .5 }, { x: me.x, y: me.y + me.eye, z: me.z }) <= me.blockReach + .5) return { ice: bh };
    return null;
  },
  // ---------- spawners ----------
  spawnMob(type, owner, x, y, z) { const m = new Mob(owner.id + ':m' + (++this.mobN), type, owner.id, x, y, z); this.mobs.push(m); return m; },
  spawnArrow(owner, o, v, sp, opt) {
    const id = owner.id + ':a' + (++this.arrowN); const a = new Arrow(id, owner.id, o, v, sp, Object.assign({ local: true }, opt)); this.arrows.push(a);
    NET.emit({ k: 'arrow', id, o: [r1(o.x), r1(o.y), r1(o.z)], v: [r1(v.x * sp), r1(v.y * sp), r1(v.z * sp)], c: opt.crit ? 1 : 0, pt: opt.potion ? 1 : 0 });
  },
  spawnDrop(x, y, z, owner, it) { this.emitAndApply({ k: 'ball', id: owner.id + ':b' + (++this.dropN), p: [r1(x), r1(y), r1(z)], it }); }, // it: 슬라임볼 말고 다른 것 (스크래치 블록)
  breakIce(x, y, z, net) { if (this.world.get(x, y, z) !== 40) return; this.world.set(x, y, z, 0); this.particles('ice', x + .5, y + .5, z + .5, 8); AU.sfx('glass', { x, y, z }, .8); if (net) NET.emit({ k: 'iceb', x, y, z }); },
  // knockback without damage (mod api.knockback): MC knock + optional lift
  applyKb(e, o) { if (isHid(e)) return; if (e.knock) e.knock(o.s, o.dx, o.dz, 0); else { const l = Math.hypot(o.dx, o.dz) || 1; e.vx += o.dx / l * o.s; e.vz += o.dz / l * o.s; } if (o.up) { e.vy = Math.max(e.vy, o.up); e.onGround = false; } },
  // ---------- events ----------
  onEvent(ev, from, self) {
    const me = this.me;
    const forMe = ev.t && me && ev.t === me.id;
    switch (ev.k) {
      case 'kb': { const e = forMe ? me : this.mobs.find(m => m.id === ev.t); if (e) G.applyKb(e, ev); break; }
      case 'd': {
        const s = ev.s || {}; const src = { type: s.y, by: s.b, kbx: s.kx, axe: !!s.ax, nokb: !!s.nk };
        if (!s.nb) { src.dx = s.dx; src.dz = s.dz; } if (s.fx !== null && s.fx !== undefined) { src.fx = s.fx; src.fz = s.fz; }
        if (forMe) me.hurt(ev.a, src);
        else { const m = this.mobs.find(m => m.id === ev.t); if (m) m.hurt(ev.a, src); }
        break;
      }
      case 'fx': case 'pol': case 'pull': case 'suck': if (forMe) this.localEvent(me, ev); break;
      case 'snd':
        if (ev.t && !forMe) break;
        if (ev.t) { AU.play(ev.n, {}); break; }
        { const pos = ev.p ? { x: ev.p[0], y: ev.p[1], z: ev.p[2] } : null; if (ev.n.endsWith('_')) AU.sfx(ev.n.slice(0, -1), pos, ev.v || 1); else AU.play(ev.n, { pos, range: ev.r || 20, gain: ev.v }); }
        break;
      case 'sst': AU.stop(ev.n); break;
      case 'title': UI.title(ev.a, ev.b, ev.o); break;
      case 'pt': this.particles(ev.y, ev.p[0], ev.p[1], ev.p[2]); break;
      case 'ice': this.placeIce(ev.x, ev.y, ev.z, ev.by); break;
      case 'iceb': this.breakIce(ev.x, ev.y, ev.z, false); break;
      case 'fang': SK.fangSpawn(ev); break;
      case 'rmark': this.zones.push({ x: ev.x, y: ev.y, z: ev.z, r: SK.MARK_R, by: ev.by, t0: this.tick }); break; // 러셔 번개 자국
      case 'dance': // dude 댄스 on/off (t0: local clock, so the dance + song start together on every client)
        if (ev.on) this.dancers.set(ev.by, { t0: performance.now(), yaw: ev.yaw || 0, frogs: [] });
        else { const d = this.dancers.get(ev.by); if (d) for (const f of d.frogs) this.particles('poof', f.x, f.y + .6, f.z, 6); this.dancers.delete(ev.by); }
        break;
      case 'gshot': SK.srLine({ x: ev.a[0], y: ev.a[1], z: ev.a[2] }, { x: ev.b[0], y: ev.b[1], z: ev.b[2] }, [1, .92, .6], .35); this.particles('crit', ev.b[0], ev.b[1], ev.b[2], 4); break;
      case 'gcut': { // 권총 hit: the shooter and the target see the 컷씬, everyone else just hears the shot
        const mine = me && (ev.by === me.id || ev.tid === me.id), pos = { x: ev.b[0], y: ev.b[1], z: ev.b[2] };
        if (mine) { this.cut = { t0: performance.now(), by: ev.by, tid: ev.tid, a: ev.a, b: ev.b }; if (ev.tid === me.id) { me.st.cutUntil = this.tick + Math.round((SK.CUT_T[0] + SK.CUT_T[1] + SK.CUT_T[2]) * 20); if (!self) this.after(3, () => { if (me.alive && me.st.cutUntil > this.tick) this.emitAndApply({ k: 'gcutx', by: ev.by, tid: me.id }); }); } AU.play('dudeshot', {}); } // the shot (sent right after) didn't kill me -> cancel
        else AU.play('dudeshot', { pos, range: 40 });
        break;
      }
      case 'gcutx': SK.onGunCancel(ev); break;
      case 'dfrog': { const d = this.dancers.get(ev.by); if (d && d.frogs.length < 40) { d.frogs.push({ x: ev.x, y: ev.y, z: ev.z, yaw: ev.yaw || 0, s0: performance.now() }); this.particles('poof', ev.x, ev.y + .4, ev.z, 5); } break; }
      // effects everyone sees (jobs in js/jobs/ that were ported from dev-tool results): SK.vfx / SK.jv / SK.vbolt / SK.nsyn
      case 'jfx': SK.vfxRun(ev.o); break;
      case 'jev': { const H = JOB_HOOK[ev.j]; if (H && H.ev) H.ev(ev, forMe, self); break; } // 직업 전용 네트워크 이벤트 (js/jobs/<직업>.js 의 JOB_HOOK.<id>.ev)
      case 'jv': if (ev.s) this.jvis.set(ev.id, { j: ev.j, s: ev.s, t0: this.tick }); else this.jvis.delete(ev.id); break;
      case 'vb': this.vbolts = this.vbolts.filter(b => b.id !== ev.id); this.vbolts.push({ id: ev.id, x: ev.p[0], y: ev.p[1], z: ev.p[2], vx: ev.v[0], vy: ev.v[1], vz: ev.v[2], g: ev.g || 0, col: ev.c, n: ev.n || 2, life: ev.l || 60, age: 0, s: ev.s }); break;
      case 'vbu': { const b = this.vbolts.find(b => b.id === ev.id); if (b) { b.x = ev.p[0]; b.y = ev.p[1]; b.z = ev.p[2]; b.vx = ev.v[0]; b.vy = ev.v[1]; b.vz = ev.v[2]; } break; }
      case 'vbx': this.vbolts = this.vbolts.filter(b => b.id !== ev.id); break;
      case 'mcs': SK.mcsPlay(ev); break;
      case 'syn': AU.synth(ev.d || {}, ev.p ? { x: ev.p[0], y: ev.p[1], z: ev.p[2] } : null); break;
      case 'srpig': this.pigs.push({ x: ev.x, y: ev.y, z: ev.z, by: ev.by, yaw: ev.yaw || 0, t0: this.tick }); break;
      case 'srbeam': SK.srLine({ x: ev.a[0], y: ev.a[1], z: ev.a[2] }, { x: ev.b[0], y: ev.b[1], z: ev.b[2] }, ev.c || [1, .15, .15], .3); this.particles('glow', ev.b[0], ev.b[1], ev.b[2]); break;
      case 'srdomain': this.domains = this.domains.filter(d => d.by !== ev.by); this.domains.push({ x: ev.x, y: ev.y, z: ev.z, r: 5, by: ev.by, tid: ev.tid, t0: this.tick }); break;
      case 'dfx': this.dashFx.set(ev.id, this.tick + 8); break;
      case 'vig': this.vigs.push({ x: ev.x, y: ev.y, z: ev.z, d: ev.d, t: 0, backup: [], by: ev.by, hit: new Set() }); break;
      case 'chain': this.chains.push({ o: { x: ev.o[0], y: ev.o[1], z: ev.o[2] }, d: { x: ev.d[0], y: ev.d[1], z: ev.d[2] }, l: ev.l === undefined ? 20 : ev.l, t: 0 }); break;
      case 'arrow': if (!self) { const a = new Arrow(ev.id, from, { x: ev.o[0], y: ev.o[1], z: ev.o[2] }, { x: ev.v[0], y: ev.v[1], z: ev.v[2] }, 1, { crit: ev.c, potion: ev.pt }); this.arrows.push(a); } break;
      case 'ae': { const a = this.arrows.find(a => a.id === ev.id); if (a) a.dead = true; break; }
      case 'ball': this.drops.push({ id: ev.id, x: ev.p[0], y: ev.p[1], z: ev.p[2], vy: .3, born: this.tick, life: ev.it ? 400 : 100, it: ITEMS[ev.it] ? ev.it : undefined }); break;
      case 'bp': this.drops = this.drops.filter(d => d.id !== ev.id); break;
      case 'gex': {
        const c = { x: ev.x, y: ev.y, z: ev.z };
        for (const t of [this.me, ...this.bots]) { if (!t || t.id === ev.by || !t.alive || t.spectator) continue;
          if (G.sameTeam(t.id, ev.by)) continue;
          if (t.st.pulled && t.st.pulled.by === ev.by) t.st.pulled.ex = c; else if (dist3(t, c) <= 3) SK.gexHit(t, c, ev.by); }
        for (const m of this.mobs) if (m.alive && dist3(m, c) <= 3) m.hurt(6, { type: 'explosion', by: ev.by, nokb: true });
        break;
      }
      case 'death': this.jvis.delete(ev.v); this.deathMsg(ev.v, ev.by, ev.c, ev.p ? { x: ev.p[0], y: ev.p[1], z: ev.p[2] } : null); break;
      case 'start': if (ev.fm) this.setMode(ev.fm[0], ev.fm[1], ev.fm[2], ev.fm[3]); this.startMatch(false); break;
      case 'end': this.endMatch(false); break;
      case 'win': this.startWinCut(ev); break;
      case 'mode': if (!this.isHost()) this.setMode(ev.ffa, ev.t, ev.uniq, ev.map); break;
      case 'cheat': CHEAT.onEvent(ev, from, self); break; // 치트 활성화 · 모두에게 열기 · 모으기 (방장만)
      case 'wh': WHIS.onEvent(ev, from); break;
      case 'chat': UI.chat('<' + this.nameOf(from) + '§f> ' + String(ev.m).slice(0, 120), true); break;
    }
  },
  presHost(pres) { const ov = this.hostOv(); return ov ? pres.nid === ov : !!pres.H; },
  onPresence(peer, pres, first) {
    const ph = this.presHost(pres); if (pres.ho) this.setHov(pres.ho);
    if (pres.fm && ph && !this.isHost() && (pres.fm[0] !== (this.ffa ? 1 : 0) || pres.fm[2] !== (this.uniq ? 1 : 0) || (MAPS[pres.fm[3]] && pres.fm[3] !== this.roomMap))) this.setMode(pres.fm[0], pres.fm[1], pres.fm[2], pres.fm[3]); // follow the host's room settings
    if (ph && !this.practice && !this.isHost()) CHEAT.sync(pres.ch); // 치트 상태는 방장 것을 따름 (늦게 들어온 사람도)
    if (pres.uj) UPJ.onPresence(pres);
    if (ph && !this.practice && this.phase === 'game' && this.me) { // 방장의 경기 상태를 따름: 경기 중에 들어온 사람 = 관전, 경기가 끝났는데 못 들은 사람 = 자유대전
      if (pres.mt && !this.match && !this.winCut && Date.now() > this.endGrace) this.lateJoin(pres); else if (pres.mt === 0 && this.match && !this.winCut && !this.isHost()) this.endMatch(false);
      if (pres.mt && this.match && pres.mtT !== undefined) { const t0 = Date.now() - pres.mtT; if (Math.abs(t0 - this.matchT0) > 1500) this.matchT0 = t0; } } // 경기 타이머는 방장 것을 따름
    let r = this.remotes.get(peer);
    if (!r) { r = new Remote(peer, pres); this.remotes.set(peer, r); }
    else { const was = r.ph, hv0 = r.hv && r.hv.join(); r.upd(pres); if (r.hv && r.hv.join() !== hv0 && Date.now() - r.hv[1] < 10000) { const V = this.voteInfo(), k = (V.tally[r.hv[0]] || []).length; if (V.can && k) UI.chat('§e' + r.name + ' 님이 ' + (r.hv[0] === r.id ? '자기를' : r.hv[0] === this.nid ? '나를' : this.plainName(r.hv[0]) + ' 님을') + ' 방장으로 투표했어요 §7(' + k + '/' + V.need + ') · ' + (this.phase === 'game' ? '메뉴 → 호스트 설정' : '멀티플레이 설정') + '에서 투표'); } if (was !== 'game' && r.ph === 'game' && this.phase === 'game') UI.chat('§e' + r.name + ' 님이 아레나에 들어왔습니다'); }
    // remote mobs
    const keep = new Set();
    for (const m of (r.ph === 'game' ? r.mobs : [])) {
      const id = r.id + ':m' + m[0]; keep.add(id); let o = this.rmobs.get(id);
      const type = MOB_TYPES[m[1]]; const T = MOBT[type]; if (!T) continue;
      if (!o) { o = { id, type, owner: r.id, kind: 'mob', local: false, alive: true, x: m[2], y: m[3], z: m[4], yaw: m[5], w: T.w * T.sc, h: T.h * T.sc, tx: m[2], ty: m[3], tz: m[4], hurtTime: 0 }; this.rmobs.set(id, o); }
      o.tx = m[2]; o.ty = m[3]; o.tz = m[4]; o.yaw = m[5]; o.seen = performance.now(); if (m[6]) o.hurtTime = 6; if (m[7]) o.ex = m[7];
    }
    for (const [id, o] of this.rmobs) if (o.owner === r.id && !keep.has(id)) this.rmobs.delete(id);
    UI.menuDirty = true;
  },
  onLeave(peer, pres) {
    const r = this.remotes.get(peer); if (!r) return; this.remotes.delete(peer);
    for (const j of this.ices) if (j.by === r.id) { this.clearIce(j, true); j.dead = true; } this.ices = this.ices.filter(j => !j.dead);
    for (const [id, o] of this.rmobs) if (o.owner === r.id) this.rmobs.delete(id);
    if (this.phase === 'game' && r.ph === 'game') RECON.left(r);
    UI.menuDirty = true;
  },
  deathMsg(vid, kid, c, pos) {
    if (kid) this.kills[kid] = (this.kills[kid] || 0) + 1;
    this.domains = this.domains.filter(d => d.by !== vid); // 세룡이's space ends when its owner dies
    if (kid && kid !== vid) { const k = [this.me, ...this.bots].find(q => q && q.id === kid); if (k) { if (k.job === 'seryong') SK.srKill(k, pos); jobHook(k, 'kill', this.players().find(q => q.id === vid) || { id: vid }, pos || null); if (MOD.defs[k.job]) MOD.fire(k, 'kill', this.players().find(q => q.id === vid) || { id: vid }, pos || null); } }
    // 세룡이's space also ends when the enemy trapped in it dies (after srKill above, so the in-space kill bonus still counts):
    // the space disappears on every client and its owner loses the space's Regeneration III / Strength II
    for (const dm of this.domains) if (dm.tid === vid) {
      const o = [this.me, ...this.bots].find(q => q && q.id === dm.by && q.effects);
      if (o) { for (const [n, amp] of [['regeneration', 2], ['strength', 1]]) { const e = o.effects[n]; if (e && e.amp === amp) { if (e.hidden && e.hidden.t > 0) o.effects[n] = e.hidden; else delete o.effects[n]; } } o.actionbar && o.actionbar('§7귀멸의 세명컴고: 갇힌 적이 쓰러져서 공간이 사라졌어요'); }
    }
    this.domains = this.domains.filter(d => d.tid !== vid);
    if (UI.deathMode === 'hide') return;
    if (UI.deathMode !== 'full') {
      const tag = id => { const e = this.players().find(p => p.id === id) || [...this.remotes.values()].find(r => r.id === id); const P = PERSONAS[e ? e.persona : 0] || PERSONAS[0]; return '§x' + P.color + '[' + (e ? e.name : '?') + ']§7(' + this.jobOf(id) + ')§f'; };
      UI.chat(kid ? tag(kid) + ' -> ' + tag(vid) + ' 처치' : tag(vid) + ' 사망'); return;
    }
    const v = this.nameOf(vid), k = kid ? this.nameOf(kid) : null; let m;
    if (c === 'fall') m = k ? v + '§f이(가) ' + k + '§f에 의해 추락했습니다' : v + '§f이(가) 높은 곳에서 떨어졌습니다';
    else if (c === 'lava') m = k ? v + '§f이(가) ' + k + '§f에게서 도망치려다 용암에서 수영하려 했습니다' : v + '§f이(가) 용암에서 수영하려 했습니다';
    else if (c === 'fire') m = v + '§f이(가) 불에 타 죽었습니다';
    else if (c === 'void') m = v + '§f이(가) 세계 밖으로 떨어졌습니다';
    else if (c === 'explosion') m = k ? v + '§f이(가) ' + k + '§f에 의해 폭사했습니다' : v + '§f이(가) 폭발했습니다';
    else if (c === 'follower') m = v + '§f이(가) 팔로워 100명을 찍었습니다';
    else if (c === 'magic') m = k ? v + '§f이(가) ' + k + '§f의 마법에 살해당했습니다' : v + '§f이(가) 마법으로 살해당했습니다';
    else if (c === 'mob') { const ke = kid && (this.players().find(p => p.id === kid) || [...this.remotes.values()].find(r => r.id === kid)); m = ke && ke.job === 'scratch' ? v + '§f이(가) ' + k + '§f의 스크래치 고양이에게 할퀴어 죽었습니다' : ke && ke.job === 'summoner' ? v + '§f이(가) ' + k + '§f의 개에게 물려 죽었습니다' : v + '§f이(가) ' + (k || '') + '§f의 거미에게 살해당했습니다'; }
    else m = k ? v + '§f이(가) ' + k + '§f에게 살해당했습니다' : v + '§f이(가) 죽었습니다';
    UI.chat(m);
  },
  onDeath(p, killer, type) {
    const pos = { x: r1(p.x), y: r1(p.y), z: r1(p.z) }; this.jvis.delete(p.id); this.deathMsg(p.id, killer, type, pos); NET.emit({ k: 'death', v: p.id, by: killer, c: type, p: [pos.x, pos.y, pos.z] });
    const hold = (p.st.cutUntil || 0) - this.tick; // 권총 컷씬 victim: still looks alive until the 컷씬 ends -> poof then
    if (hold > 0) this.after(hold, () => { this.particles('poof', p.x, p.y + 1, p.z, 12); AU.sfx('death', p); });
    else { this.particles('poof', p.x, p.y + 1, p.z, 12); AU.sfx('death', p); }
    if (p === this.me) { UI.hurtFlash(); if (UI.deathMode !== 'hide') UI.chat('§7사망 ' + (p.deaths + 1) + '회' + (this.match ? ' (11번째 사망 시 탈락)' : '')); }
    this.after(1, () => this.checkWin());
  },
  isLate(p) { return p.local ? !!p.lateSpec : !!p.lateF; }, // 경기 도중에 들어와 관전만 하는 사람: 승패 계산에서 빠짐
  // 승패는 방장(연습 모드는 나)만 정해서 'win'으로 모두에게 알림 → 다 같이 승리 컷씬 → 자유대전으로 리셋
  checkWin() {
    if (!this.match || this.winShown || this.winCut || !this.isHost()) return; const ps = this.players().filter(p => !this.isLate(p)); if (ps.length < 2) return;
    const alive = ps.filter(p => !p.spectator); if (!alive.length) return;
    const key = p => this.ffa ? p.id : p.persona;
    const teams = new Set(alive.map(key)); if (teams.size !== 1 || new Set(ps.map(key)).size < 2) return;
    const T = PERSONAS[alive[0].persona] || PERSONAS[0];
    this.declareWin(alive.map(p => p.id), alive.length === 1 ? '§6' + alive[0].name + ' 승리!' : '§x' + T.color + T.name + ' §6팀 승리!', '§e마지막 생존' + (alive.length === 1 ? '자' : ' 팀'));
  },
  // 15분이 끝남: 남은 목숨(11 - 사망, 탈락 0)이 가장 많은 사람/팀, 같으면 처치 수, 그것도 같으면 무승부
  timeUp() {
    const ps = this.players().filter(p => !this.isLate(p)), key = p => this.ffa ? p.id : p.persona, sc = new Map();
    for (const p of ps) { const k = key(p), o = sc.get(k) || { lives: 0, kills: 0, ids: [], p }; o.lives += p.spectator && (p.deaths || 0) >= 11 ? 0 : Math.max(0, 11 - (p.deaths || 0)); o.kills += this.kills[p.id] || 0; o.ids.push(p.id); sc.set(k, o); }
    const L = [...sc.values()].sort((a, b) => b.lives - a.lives || b.kills - a.kills);
    if (!L.length || (L[1] && L[0].lives === L[1].lives && L[0].kills === L[1].kills)) { this.declareWin([], '§e시간 종료!', '§7무승부'); return; }
    const T = PERSONAS[L[0].p.persona] || PERSONAS[0];
    this.declareWin(L[0].ids, this.ffa ? '§6' + L[0].p.name + ' 승리!' : '§x' + T.color + T.name + ' §6팀 승리!', '§e시간 종료 · 남은 목숨이 가장 많아요');
  },
  declareWin(w, t, st) {
    const e = w.length && this.players().find(p => p.id === w[0]) || this.me; if (!e) return;
    const ev = { k: 'win', w, t, st, c: [r1(e.x), r1(e.y), r1(e.z)], ids: this.players().map(p => p.id).sort(), dn: DANCE.pick(randi(0, 999)) || 'gangnam' };
    NET.emit(ev); this.startWinCut(ev);
  },
  // 승리 컷씬: 모두(관전하던 사람도) 승리자 주위에 모이고 승리자만 춤을 추고, 카메라가 승리자 주위를 돎. 그동안 입력·피해 없음. 끝나면 리셋
  startWinCut(ev) {
    if (this.winCut || this.phase !== 'game') return; this.winShown = true; this.cut = null;
    const c = { x: ev.c[0], y: ev.c[1], z: ev.c[2] }, W = new Set(ev.w || []), id = uid(4);
    this.winCut = { id, t0: performance.now(), c, w: W, dn: ev.dn || 'gangnam' };
    this.mobs = []; this.arrows = []; this.drops = []; this.runs = []; this.dancers.clear(); AU.loop('360song', false);
    UI.title(ev.t || '§6승리!', ev.st || '', { fi: 10, st: 150, fo: 30 }); AU.sfx('levelup', null);
    const ids = ev.ids || [], Wl = ids.filter(i => W.has(i)), Ol = ids.filter(i => !W.has(i));
    const spot = pid => { let i = Wl.indexOf(pid), n = Wl.length, r = n > 1 ? 1.3 : 0; if (i < 0) { i = Ol.indexOf(pid); n = Ol.length; r = 3.2; } if (i < 0) { i = 0; n = 1; r = 4; } const a = i / Math.max(1, n) * Math.PI * 2 + (r > 2 ? .5 : 0); return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }; };
    const free = (x, z) => !this.world.get(Math.floor(x), Math.floor(c.y), Math.floor(z)) && !this.world.get(Math.floor(x), Math.floor(c.y + 1), Math.floor(z));
    for (const p of [this.me, ...this.bots]) { if (!p) continue; SK.onDeath(p);
      p.spectator = false; p.alive = true; p.hp = p.maxHp(); p.fire = 0; p.effects = {}; p.st = {}; p.vx = p.vy = p.vz = 0; p.drawT = 0; p.blocking = false;
      const s = spot(p.id), ok = free(s.x, s.z); p.x = p.px = ok ? s.x : c.x; p.z = p.pz = ok ? s.z : c.z; p.y = p.py = c.y;
      p.yaw = W.has(p.id) && Wl.length === 1 ? 0 : yawTo(c.x - p.x, c.z - p.z); p.pitch = 0; p.prot = this.tick + this.WIN_CUT + 40; }
    this.after(this.WIN_CUT, () => this.endWinCut(id));
  },
  endWinCut(id) {
    if (!this.winCut || this.winCut.id !== id) return; this.winCut = null;
    if (this.practice) { this.startMatch(false); return; } // 연습 모드(봇전)는 자유대전이 없어서 새 경기
    this.endMatch(this.isHost());
  },
  startMatch(local) {
    if (local) NET.emit({ k: 'start', fm: this.roomArr() });
    this.match = true; this.winShown = false; this.kills = {}; this.matchT0 = Date.now(); this.winCut = null;
    for (const p of [this.me, ...this.bots]) { if (!p) continue; p.deaths = 0; p.spectator = false; p.lateSpec = p.outSpec = false; p.cds = {}; p.effects = {}; p.giveKit(true); p.respawn(); }
    this.mobs = []; this.arrows = []; this.drops = []; this.resetWorld();
    UI.title('§a경기 시작!', '15분 · 부활 10회 · 11번째 사망 시 관전', { fi: 5, st: 50, fo: 15 }); AU.sfx('levelup', null);
  },
  // 방장이 게임 종료: 다시 자유대전 (사망 수 안 셈) · 탈락한 사람과 경기 도중에 들어와 관전하던 사람도 스폰 지점에서 다시 참가
  endMatch(local) {
    if (local) NET.emit({ k: 'end' });
    this.winCut = null; if (!this.match) return; this.match = false; this.winShown = false; this.kills = {}; this.endGrace = Date.now() + 5000; // endGrace: 방장의 예전 presence(경기 중)로 다시 관전되지 않게
    for (const p of [this.me, ...this.bots]) { if (!p) continue; const keep = p.spectator && !p.lateSpec && !p.outSpec; p.deaths = 0; p.lateSpec = p.outSpec = false; if (keep) continue; // 스스로 관전하던 사람은 그대로
      SK.onDeath(p); p.spectator = false; p.cds = {}; p.cdLen = {}; p.effects = {}; p.giveKit(true); p.respawn(); }
    this.mobs = []; this.arrows = []; this.drops = []; this.resetWorld();
    UI.title('§b자유대전 모드', '§7게임 시작을 기다리는 중...', { fi: 5, st: 50, fo: 15 }); UI.chat('§e경기가 끝났어요 · 다시 자유대전 모드예요 (누구나 들어와서 바로 참가)'); UI.menuDirty = true;
  },
  // 경기가 이미 시작된 방에 들어옴: 참가하지 않고 관전 (방장이 게임 종료를 누르면 참가)
  lateJoin(pres) {
    const me = this.me; this.match = true; if (pres && pres.mtT !== undefined) this.matchT0 = Date.now() - pres.mtT; this.winShown = true; // winShown: 늦게 들어온 사람은 승리 판정을 하지 않음
    if (!me.spectator) { SK.onDeath(me); me.spectator = true; me.alive = true; me.hp = me.maxHp(); me.vx = me.vy = me.vz = 0; }
    me.lateSpec = true; UI.title('§e경기 진행 중', '§7관전 모드로 들어왔어요 · 방장이 게임을 끝내면 참가할 수 있어요', { fi: 5, st: 70, fo: 20 }); UI.chat('§7이미 경기가 시작된 방이라 관전 모드로 들어왔어요');
  },
  // ice jail: lasts 98 ticks (4.9 s, wall-clock so it also expires while this tab is in the menu / throttled) and is
  // removed right away when its 얼빙 leaves the arena. Inside it: the owner gets Strength I, enemies get Weakness I.
  placeIce(x, y, z, by) {
    const cells = []; for (let h = 0; h < 4; h++) for (let k = -2; k <= 2; k++) { cells.push([x - 3, y + h, z + k], [x + k, y + h, z + 3], [x + 3, y + h, z + k], [x + k, y + h, z - 3]); }
    const placed = []; for (const [cx, cy, cz] of cells) if (this.world.get(cx, cy, cz) === 0) { this.world.set(cx, cy, cz, 40); placed.push([cx, cy, cz]); }
    AU.sfx('anvil', { x, y, z }, .6);
    this.ices.push({ x, y, z, by, placed, end: this.tick + 98, until: Date.now() + 4900 });
  },
  clearIce(j, fx) { for (const [cx, cy, cz] of j.placed) if (this.world.get(cx, cy, cz) === 40) { this.world.set(cx, cy, cz, 0); if (fx && Math.random() < .4) this.particles('ice', cx + .5, cy + .5, cz + .5, 3); } if (fx) AU.sfx('glass', { x: j.x, y: j.y, z: j.z }, .8); },
  iceTick() {
    if (!this.ices.length) return; const now = Date.now();
    const gone = j => this.tick >= j.end || now > j.until + 400 || (j.by && j.by !== (this.me && this.me.id) && !this.players().some(p => p.id === j.by));
    for (const j of this.ices) if (gone(j)) { this.clearIce(j, true); j.dead = true; }
    this.ices = this.ices.filter(j => !j.dead); if (this.phase !== 'game') return;
    for (const j of this.ices) for (const t of [this.me, ...this.bots]) {
      if (!t || !t.alive || t.spectator) continue;
      if (Math.abs(t.x - (j.x + .5)) >= 3 || Math.abs(t.z - (j.z + .5)) >= 3 || t.y < j.y - 1 || t.y >= j.y + 4) continue;
      if (t.id === j.by) { if (t.eff('strength') <= 1) t.addEff('strength', 0, 1.1); }
      else if (!this.sameTeam(t.id, j.by)) { if (t.eff('weakness') <= 1) t.addEff('weakness', 0, 1.1); }
    }
  },
  vigCells(v, k, f) {
    const F = [[0, 1], [-1, 0], [0, -1], [1, 0]][v.d]; const L = [-F[1], F[0]]; const fw = k + 1;
    for (let l = -VIG_W; l <= VIG_W; l++) for (let h = -20; h <= 20; h++) f(v.x + F[0] * fw + L[0] * l, v.y + h, v.z + F[1] * fw + L[1] * l);
  },
  tickVig(v) {
    v.t++; const W = this.world;
    if (v.t >= 45 && v.t < 45 + VIG_N) {
      const k = v.t - 45; let n = 0;
      this.vigCells(v, k, (x, y, z) => { const id = W.get(x, y, z); if (id && id !== 39 && !BL[id].hidden && y > 2 && x > 0 && z > 0 && x < W.sx - 1 && z < W.sz - 1) { v.backup.push([x, y, z, id, k]); W.set(x, y, z, 0); if (n++ % 9 === 0) this.particles('block', x + .5, y + .5, z + .5, 1, BL[id].col); } });
      if (k % 4 === 0) AU.sfx('explode', { x: v.x, y: v.y, z: v.z }, .4);
      const own = this.entity(v.by);
      if (own && own.local) { const F = [[0, 1], [-1, 0], [0, -1], [1, 0]][v.d], L = [-F[1], F[0]];
        for (const t of this.targets()) { if (t.id === v.by || v.hit.has(t.id)) continue; const dx = Math.floor(t.x) - v.x, dz = Math.floor(t.z) - v.z; const fw = dx * F[0] + dz * F[1], lat = dx * L[0] + dz * L[1];
          if (fw === k + 1 && Math.abs(lat) <= VIG_W && t.y >= v.y - 20 && t.y <= v.y + 21) { v.hit.add(t.id); this.damage(t, 6, { type: 'explosion', by: v.by, nokb: true }); this.fx('explosion', t.x, t.y + .5, t.z); } } }
    }
    // restore one slice per tick, in the same order it was destroyed
    if (v.t >= 120 && v.t < 120 + VIG_N) {
      const k = v.t - 120; for (const c of v.backup) if (c[4] === k && W.get(c[0], c[1], c[2]) === 0) W.set(c[0], c[1], c[2], c[3]);
      for (const p of [this.me, ...this.bots]) { if (!p || p.spectator) continue; let g = 0; while (aabbBlocks(W, p, d => d.solid) && g++ < 45) p.y += 1; }
      for (const m of this.mobs) { let g = 0; while (aabbBlocks(W, m, d => d.solid) && g++ < 45) m.y += 1; }
      if (k % 4 === 0) AU.sfx('click', { x: v.x, y: v.y, z: v.z }, .5);
    }
    if (v.t === 120 + VIG_N) {
      for (const p of [this.me, ...this.bots]) { if (!p || p.spectator) continue; let g = 0; while (aabbBlocks(W, p, d => d.solid) && g++ < 45) p.y += 1; }
      for (const m of this.mobs) { let g = 0; while (aabbBlocks(W, m, d => d.solid) && g++ < 45) m.y += 1; }
      v.done = true;
    }
  },
  // ---------- particles ----------
  particles(type, x, y, z, n, col) {
    const P = this.parts; if (P.length > 700) return; type = (R.mcpOn() ? MCP_UP : MCP_ALT)[type] || type; // 마크 파티클은 리소스팩을 켠 사람만 (아니면 예전 네모 조각)
    const add = (o) => P.push(Object.assign({ x, y, z, vx: 0, vy: 0, vz: 0, life: 20, max: 0, s: .06, g: 0, col: [1, 1, 1], a: 1 }, o));
    switch (type) {
      case 'hit': for (let i = 0; i < (n || 3); i++) add({ vx: rand(-.1, .1), vy: rand(0, .15), vz: rand(-.1, .1), col: [.7, .05, .05], g: .02, life: 12, s: .05 }); break;
      case 'crit': for (let i = 0; i < (n || 10); i++) add({ vx: rand(-.3, .3), vy: rand(-.1, .3), vz: rand(-.3, .3), col: [.95, .95, .8], life: 14, s: .04 }); break;
      case 'sweep': add({ sw: 1, life: 4, max: 4, s: n || 1, c: rand(.6, 1), yw: typeof col === 'number' ? col : undefined }); break; // MC 휘두르기 (SweepAttackParticle): 8프레임 · 4틱, R.drawSweeps 가 그림 (리소스팩 particle/sweep_0~7, 없으면 그린 그림) · n = 반 크기 · col 자리 = 휘두른 사람 yaw (그 방향을 보고 서 있는 판, 없으면 카메라를 봄)
      // 마크 파티클 (리소스팩 그림, R.drawMcParts): 종류별 움직임 · 색은 바닐라를 따름. col 이 있으면 그 색
      case 'mccrit': for (let i = 0; i < (n || 10); i++) { const c = rand(.6, .9); add({ mc: 'critical_hit', vx: rand(-.25, .25), vy: rand(-.05, .3), vz: rand(-.25, .25), g: .03, col: [c, c, c], life: randi(8, 14), s: rand(.09, .14) }); } break;
      case 'mcmagic': for (let i = 0; i < (n || 10); i++) { const c = rand(.6, .9); add({ mc: 'enchanted_hit', vx: rand(-.25, .25), vy: rand(-.05, .3), vz: rand(-.25, .25), g: .03, col: col || [c * .3, c * .8, c], life: randi(8, 14), s: rand(.09, .14) }); } break;
      case 'mcrod': for (let i = 0; i < (n || 1); i++) add({ mc: 'glitter', x: x + rand(-.04, .04), y: y + rand(-.04, .04), z: z + rand(-.04, .04), vx: rand(-.01, .01), vy: rand(-.01, .01), vz: rand(-.01, .01), col: col || [1, 1, 1], life: randi(10, 18), s: rand(.1, .15) }); break; // 엔드 막대기
      case 'mcspark': for (let i = 0; i < (n || 16); i++) { const a = Math.random() * 6.283, u = rand(-1, 1), q = Math.sqrt(1 - u * u), v = rand(.08, .24); add({ mc: 'spark', vx: Math.cos(a) * q * v, vy: u * v, vz: Math.sin(a) * q * v, g: .006, col: col || [1, 1, 1], life: randi(12, 22), s: rand(.09, .14) }); } break; // 폭죽
      case 'mccloud': for (let i = 0; i < (n || 10); i++) { const c = rand(.8, 1); add({ mc: 'generic', x: x + rand(-.35, .35), y: y + rand(-.3, .3), z: z + rand(-.35, .35), vx: rand(-.06, .06), vy: rand(0, .06), vz: rand(-.06, .06), col: [c, c, c], life: randi(10, 20), s: rand(.14, .26) }); } break; // 구름
      case 'mcspell': for (let i = 0; i < (n || 1); i++) add({ mc: 'spell', x: x + rand(-.15, .15), z: z + rand(-.15, .15), vy: rand(.03, .08), col: col || [1, 1, 1], life: randi(12, 20), s: rand(.11, .16) }); break; // 즉시 효과
      case 'mceffect': for (let i = 0; i < (n || 6); i++) add({ mc: 'effect', x: x + rand(-.4, .4), y: y + rand(-.6, .6), z: z + rand(-.4, .4), vy: rand(.02, .07), col: col || [1, 1, 1], life: randi(14, 24), s: rand(.1, .15) }); break; // 물약 효과
      case 'mcangry': for (let i = 0; i < (n || 3); i++) add({ mc: 'angry', x: x + rand(-.4, .4), y: y + rand(-.1, .3), z: z + rand(-.4, .4), vy: .02, life: 20, s: .2 }); break; // 화난 주민
      case 'mchappy': for (let i = 0; i < (n || 8); i++) add({ mc: 'glint', x: x + rand(-.6, .6), y: y + rand(-.8, .9), z: z + rand(-.6, .6), vy: rand(0, .02), col: col || [1, 1, 1], life: randi(14, 26), s: rand(.09, .14) }); break; // 기쁜 주민
      case 'mctotem': for (let i = 0; i < (n || 22); i++) add({ mc: 'glitter', x: x + rand(-.3, .3), y: y + rand(-.6, .6), z: z + rand(-.3, .3), vx: rand(-.25, .25), vy: rand(.05, .4), vz: rand(-.25, .25), g: .02, col: Math.random() < .25 ? [rand(.6, .8), rand(.6, .9), rand(0, .2)] : [rand(.1, .3), rand(.4, .7), rand(0, .2)], life: randi(20, 34), s: rand(.1, .15) }); break; // 불사의 토템
      case 'mcportal': for (let i = 0; i < (n || 30); i++) { const c = rand(.4, 1), a = Math.random() * 6.283, r = rand(.5, 1.3), L = randi(12, 22), k = .08 / (1 - Math.pow(.92, L)); add({ mc: 'generic', st: 1, x: x + Math.cos(a) * r, y: y + rand(-.9, .9), z: z + Math.sin(a) * r, vx: -Math.cos(a) * r * k, vy: rand(-.02, .02), vz: -Math.sin(a) * r * k, col: [c * .9, c * .3, c], life: L, s: rand(.07, .13) }); } break; // 네더 · 엔더 포탈 (안쪽으로 빨려 듦)
      case 'mcdust': for (let i = 0; i < (n || 1); i++) { const k = rand(.75, 1), c = col || [1, 1, 1]; add({ mc: 'generic', x: x + rand(-.08, .08), y: y + rand(-.08, .08), z: z + rand(-.08, .08), vx: rand(-.01, .01), vy: rand(0, .02), vz: rand(-.01, .01), col: [c[0] * k, c[1] * k, c[2] * k], life: randi(10, 18), s: rand(.08, .13) }); } break; // 색 가루 (레드스톤)
      case 'mcred': this.particles('dust', x, y, z, n || 5, [1, .1, .1]); break;
      case 'mcboom': // 폭발: 큰 폭발 그림 여러 개 + 연기
        for (let i = 0; i < 7; i++) { const c = rand(.6, 1); add({ mc: 'explosion', fw: 1, x: x + rand(-1, 1), y: y + rand(-.5, 1), z: z + rand(-1, 1), col: [c, c, c], life: randi(6, 10), s: rand(.6, 1.1) }); }
        for (let i = 0; i < 12; i++) { const c = rand(.7, 1); add({ mc: 'generic', x: x + rand(-.8, .8), y: y + rand(-.4, .8), z: z + rand(-.8, .8), vx: rand(-.14, .14), vy: rand(0, .12), vz: rand(-.14, .14), col: [c, c, c], life: randi(12, 24), s: rand(.14, .26) }); } break;
      case 'mcfire': // 불꽃 + 연기
        for (let i = 0; i < 14; i++) add({ mc: 'flame', x: x + rand(-1, 1), y: y + rand(0, .4), z: z + rand(-1, 1), vx: rand(-.02, .02), vy: rand(.02, .08), vz: rand(-.02, .02), life: randi(12, 22), s: rand(.1, .16) });
        for (let i = 0; i < 5; i++) { const c = rand(.1, .3); add({ mc: 'generic', x: x + rand(-.9, .9), y: y + rand(.1, .6), z: z + rand(-.9, .9), vy: rand(.03, .08), col: [c, c, c], life: randi(12, 24), s: rand(.1, .18) }); } break;
      case 'mcheart': for (let i = 0; i < Math.min(8, n || 4); i++) add({ mc: 'heart', x: x + rand(-.5, .5), y: y + rand(-.1, .3), z: z + rand(-.5, .5), vy: .04, life: randi(14, 20), s: rand(.13, .18) }); break;
      case 'mcburn': for (let i = 0; i < (n || 2); i++) { const sm = Math.random() < .3, c = rand(.1, .3); add({ mc: sm ? 'generic' : 'flame', x: x + rand(-.32, .32), y: y + rand(0, 1.7), z: z + rand(-.32, .32), vy: rand(.03, .07), col: sm ? [c, c, c] : [1, 1, 1], life: randi(8, 14), s: rand(.08, .13) }); } break; // 몸에 붙은 불
      case 'mchurt': for (let i = 0; i < (n || 3); i++) add({ mc: 'damage', vx: rand(-.12, .12), vy: rand(.05, .18), vz: rand(-.12, .12), g: .02, life: randi(10, 16), s: rand(.09, .13) }); break; // 피해 (어두운 하트)
      case 'mcglow': for (let i = 0; i < Math.min(20, n || 3); i++) add({ mc: 'glow', x: x + rand(-.3, .3), y: y + rand(-.4, .4), z: z + rand(-.3, .3), vx: rand(-.02, .02), vy: rand(0, .03), vz: rand(-.02, .02), col: col || [1, 1, .6], life: randi(10, 18), s: rand(.08, .14) }); break;
      case 'mcspit': for (let i = 0; i < (n || 8); i++) add({ mc: 'generic', vx: rand(-.1, .1), vy: rand(0, .1), vz: rand(-.1, .1), col: [.95, .95, .9], life: randi(10, 16), s: rand(.09, .15), g: .02 }); break; // 라마 침
      case 'mcslime': for (let i = 0; i < 16; i++) add({ mc: 'c_slime', st: 1, x: x + rand(-1.5, 1.5), y: y + rand(-.5, .5), z: z + rand(-1.5, 1.5), vy: rand(0, .2), g: .04, life: randi(12, 20), s: rand(.07, .12) }); break;
      case 'mcice': for (let i = 0; i < (n || 6); i++) add({ mc: 'c_ice', st: 1, x: x + rand(-.4, .4), y: y + rand(-.4, .4), z: z + rand(-.4, .4), vx: rand(-.1, .1), vy: rand(0, .2), vz: rand(-.1, .1), g: .04, life: randi(14, 22), s: rand(.06, .11) }); break;
      case 'mcblock': for (let i = 0; i < Math.max(3, n || 0); i++) add({ mc: 'c_block', st: 1, x: x + rand(-.3, .3), y: y + rand(-.1, .3), z: z + rand(-.3, .3), vx: rand(-.15, .15), vy: rand(0, .3), vz: rand(-.15, .15), g: .05, col: col || [1, 1, 1], life: randi(14, 24), s: rand(.07, .12) }); break;
      case 'mcdirt': for (let i = 0; i < Math.max(3, n || 0); i++) add({ mc: 'c_dirt', st: 1, x: x + rand(-.35, .35), y: y + rand(-.05, .25), z: z + rand(-.35, .35), vx: rand(-.12, .12), vy: rand(.02, .3), vz: rand(-.12, .12), g: .05, col: col || [1, 1, 1], life: randi(12, 22), s: rand(.07, .13) }); break; // 흙 부스러기 (두더지본찬)
      case 'mcsuck': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = rand(2, 7.5), L = randi(12, 18), k = .08 / (1 - Math.pow(.92, L)), c = rand(.4, 1); add({ mc: 'generic', st: 1, x: x + Math.cos(a) * r, y: y + rand(-.5, 1.5), z: z + Math.sin(a) * r, vx: -Math.cos(a) * r * k, vz: -Math.sin(a) * r * k, col: [c * .9, c * .3, c], life: L, s: rand(.1, .17) }); } break; // 포탈처럼 안으로 빨려 듦
      case 'mcpotion': for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, r = rand(.2, 2.5), k = rand(.75, 1), c = col || [.55, .12, .2]; add({ mc: i % 3 ? 'spell' : 'effect', x: x + Math.cos(a) * r, y: y + rand(0, .8), z: z + Math.sin(a) * r, vy: rand(.02, .1), col: [c[0] * k, c[1] * k, c[2] * k], life: randi(14, 24), s: rand(.11, .17) }); } break; // 투척 물약 깨짐
      case 'explosion': for (let i = 0; i < 18; i++) add({ x: x + rand(-1, 1), y: y + rand(-.5, 1), z: z + rand(-1, 1), vx: rand(-.1, .1), vy: rand(0, .1), vz: rand(-.1, .1), col: [.85, .85, .85].map(c => c * rand(.7, 1)), life: randi(10, 22), s: rand(.15, .35) }); break;
      case 'poof': for (let i = 0; i < (n || 8); i++) add({ x: x + rand(-.4, .4), y: y + rand(-.3, .3), z: z + rand(-.4, .4), vx: rand(-.05, .05), vy: rand(0, .08), vz: rand(-.05, .05), col: [.95, .95, .95], life: 16, s: .1 }); break;
      case 'burn': for (let i = 0; i < (n || 2); i++) add({ x: x + rand(-.32, .32), y: y + rand(0, 1.7), z: z + rand(-.32, .32), vy: rand(.03, .07), col: [1, rand(.45, .75), .08], life: randi(8, 14), s: rand(.06, .1) }); break; // on fire (lava, fire aspect …)
      case 'flame': for (let i = 0; i < 14; i++) add({ x: x + rand(-1, 1), y: y + rand(0, .3), z: z + rand(-1, 1), vy: rand(.02, .08), col: [1, rand(.4, .7), .1], life: 18, s: .07 }); add({ col: [.9, .9, .9], s: .4, life: 6 }); break;
      case 'ice': for (let i = 0; i < (n || 6); i++) add({ x: x + rand(-.4, .4), y: y + rand(-.4, .4), z: z + rand(-.4, .4), vx: rand(-.1, .1), vy: rand(0, .2), vz: rand(-.1, .1), g: .04, col: [.6, .8, 1], life: 18, s: .07 }); break;
      case 'slime': for (let i = 0; i < 16; i++) add({ x: x + rand(-1.5, 1.5), y: y + rand(-.5, .5), z: z + rand(-1.5, 1.5), vy: rand(0, .2), g: .04, col: [.45, .85, .35], life: 16, s: .08 }); break;
      case 'red': add({ col: [1, .1, .1], life: 10, s: .05 }); break;
      case 'heart': for (let i = 0; i < 4; i++) add({ x: x + rand(-.4, .4), z: z + rand(-.4, .4), vy: .05, col: [1, .2, .3], life: 20, s: .09 }); break;
      case 'spit': for (let i = 0; i < 8; i++) add({ vx: rand(-.1, .1), vy: rand(0, .1), vz: rand(-.1, .1), col: [.95, .95, .9], life: 12, s: .06, g: .02 }); break;
      case 'block': add({ vx: rand(-.15, .15), vy: rand(0, .3), vz: rand(-.15, .15), g: .05, col: col || [.6, .6, .6], life: 20, s: .12 }); break;
      case 'dirt': for (let i = 0; i < Math.max(2, n || 0); i++) { const k = rand(.7, 1.15); add({ x: x + rand(-.35, .35), y: y + rand(-.05, .2), z: z + rand(-.35, .35), vx: rand(-.12, .12), vy: rand(.02, .28), vz: rand(-.12, .12), g: .05, col: [.45 * k, .3 * k, .17 * k], life: randi(12, 20), s: rand(.05, .1) }); } break;
      case 'glow': add({ col: [1, 1, .6], life: 10, s: .04 }); break;
      case 'sq': case 'dust': for (let i = 0; i < (n || 1); i++) add({ x: x + rand(-.08, .08), y: y + rand(-.08, .08), z: z + rand(-.08, .08), vx: rand(-.01, .01), vy: rand(0, .02), vz: rand(-.01, .01), col: col || [1, 1, 1], life: 12, s: .07 }); break;
      case 'totem': for (let i = 0; i < 40; i++) add({ x: x + rand(-.5, .5), y: y + rand(-.5, 1), z: z + rand(-.5, .5), vx: rand(-.25, .25), vy: rand(.1, .45), vz: rand(-.25, .25), g: .02, col: Math.random() < .5 ? [.95, .85, .2] : [.4, .9, .3], life: randi(20, 35), s: .08 }); break;
      case 'suck': for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, r = rand(2, 7.5); add({ x: x + Math.cos(a) * r, y: y + rand(-.5, 1.5), z: z + Math.sin(a) * r, vx: -Math.cos(a) * r / 12, vz: -Math.sin(a) * r / 12, col: [.25, .05, .35], life: 12, s: .1 }); } break;
      case 'potion': for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, r = rand(.2, 2.5); add({ x: x + Math.cos(a) * r, y: y + rand(0, .8), z: z + Math.sin(a) * r, vy: rand(.02, .1), col: [.45, .05, .1].map(c => c * rand(.8, 1.4)), life: randi(14, 24), s: .09 }); } break;
    }
  },
  // MC footsteps (vanilla pack only): one step sound per ~1.67 blocks walked on the ground (moveDist += d*0.6, next = +1)
  footsteps() {
    const W = this.world;
    for (const e of this.players()) {
      if (!e.alive || e.spectator || isHid(e)) { e._fx = undefined; continue; }
      if (e._fx === undefined) { e._fx = e.x; e._fz = e.z; e._wd = 0; e._ns = 1; continue; }
      const d = Math.hypot(e.x - e._fx, e.z - e._fz); e._fx = e.x; e._fz = e.z; if (d > 2) continue;
      const ground = e.local ? e.onGround : BL[W.get(Math.floor(e.x), Math.floor(e.y - .2), Math.floor(e.z))].solid;
      const lad = BL[W.get(Math.floor(e.x), Math.floor(e.y + .01), Math.floor(e.z))].ladder || e.wallClimb;
      if ((!ground && !lad) || e.sneaking) continue;
      e._wd += (lad && !ground ? Math.abs(e.y - (e._fy || e.y)) + d : d) * .6; e._fy = e.y;
      if (e._wd > e._ns) { e._ns = e._wd + 1; const id = lad && !ground ? 30 : W.get(Math.floor(e.x), Math.floor(e.y - .2), Math.floor(e.z)); const k = STEP_OF(id) || 'st_stone'; AU.sfx(k, e === this.me ? null : e, e === this.me ? .15 : .3); }
    }
  },
  // one seamless ukchuk_1b loop per summoner, following whichever of their dogs is closest to the camera
  dogLoops() {
    const best = new Map(), cam = this.camPos;
    if (this.phase === 'game' && cam) for (const m of [...this.mobs, ...this.rmobs.values()]) { if (m.type !== 'dog' || !m.alive) continue; const d = dist3(m, cam), b = best.get(m.owner); if (!b || d < b.d) best.set(m.owner, { d, m }); }
    for (const [o, b] of best) AU.posLoop('dog:' + o, 'ukchuk_1b', { x: b.m.x, y: b.m.y + .5, z: b.m.z }, 20, .8);
    // dude 댄스: the song plays at each dancer (heard around them); dancers who left / died / became spectators stop
    for (const [id, d] of this.dancers) { const p = this.phase === 'game' && this.players().find(q => q.id === id); if (!p || !p.alive || p.spectator) { this.dancers.delete(id); continue; } AU.posLoop('dance:' + id, 'dude_dance', { x: p.x, y: p.y + 1, z: p.z }, 40, 1); }
    if (this.phase === 'game') for (const r of this.runs) AU.posLoop('run:' + r.by + r.t0, 'df_run', { x: r.x, y: r.y + 1.2, z: r.z }, 20, 1); // dude New 저리좀비켜: 달려가는 자리에서, 가까울수록 크게 (범위 40 → 20칸, 사용자 요청)
    HS_MUS.frame(); // 숨바꼭질 테마곡
    AU.endLoops();
  },
  // ---------- presence ----------
  buildPresence() {
    const me = this.me; const o = { fm: this.roomArr(), H: this.isHost() ? 1 : 0, ch: CHEAT.on && this.isHost() ? [1, CHEAT.all ? 1 : 0] : undefined, mt: this.phase === 'game' && !this.practice ? (this.match ? 1 : 0) : undefined, mtT: this.match && this.isHost() ? Date.now() - this.matchT0 : undefined, uj: this.isHost() && UPJ.files.size ? UPJ.list() : undefined, hs: this.since, nid: this.nid, n: UI.name, sk: UI.skinName || '', pe: UI.persona, j: UI.job, jt: UI.job ? (UI.jobT || 0) : 0, ph: this.phase, ho: this.hov || undefined, hv: this.myVote || undefined };
    if (this.phase === 'game' && me) {
      let fl = 0; if (me.sneaking) fl |= 1; if (me.blocking) fl |= 2; if (me.eff('glowing')) fl |= 4; if (me.hurtTime > 5) fl |= 8; if (me.spectator) fl |= 16; if (me.sprinting) fl |= 32; if (me.fire > 0) fl |= 64; if (G.tick < (me.prot || 0)) fl |= 128; if (me.st.rewind) fl |= 256; if (!me.alive) fl |= 512; if (me.lateSpec) fl |= 1024; if (me.st.dc && !me.alive) fl |= 2048; if (me.st.hid) fl |= 4096;
      o.s = [r1(me.x), r1(me.y), r1(me.z), r1(me.yaw), r1(me.pitch), r1(me.hp), me.maxHp(), fl, me.swing % 100, me.inv[me.sel] ? me.inv[me.sel].id : 0, r1(me.scale), me.off ? me.off.id : 0, me.armorType || 0, me.drawT];
      if (me.pad >= 0) o.sp = [this.map, me.pad, me.padT]; o.ht = HS_MUS.sync(); o.d = me.deaths; o.m = this.mobs.filter(m => m.alive).slice(0, 48).map(m => [+m.id.split(':m')[1], MOB_TYPES.indexOf(m.type), r1(m.x), r1(m.y), r1(m.z), r1(m.yaw), m.hurtTime > 5 ? 1 : 0, ...(m.ex ? [m.ex] : [])]); // ex: 스크래치 고양이 모습 (SK.scEx)
    }
    else { o.s = null; o.m = null; o.d = null; }
    return o;
  },
  // ---------- main step ----------
  step() {
    this.tick++; this.lastStep = performance.now();
    this.iceTick();
    const due = this.timers.filter(t => t.at <= this.tick); this.timers = this.timers.filter(t => t.at > this.tick);
    for (const t of due) { try { t.fn(); } catch (e) { console.error(e); } }
    DCAM.tick();
    if (this.phase === 'game' && this.me) {
      UI.applyInput(this.me);
      if (this.winCut) { for (const p of [this.me, ...this.bots]) Object.assign(p.inp, { f: 0, s: 0, jump: false, sneak: false, sprint: false, use: false }); } // 승리 컷씬: 제자리에서 춤만
      else for (const b of this.bots) botThink(b);
      if (this.match && !this.winCut && !this.winShown && this.isHost() && this.matchT0 && Date.now() - this.matchT0 >= this.MATCH_MS) this.timeUp(); // 15분
      if (!DEMO._in) CHEAT.tick(this.me); this.me.tick(); for (const b of this.bots) b.tick();
      for (const m of this.mobs) m.tick(); this.mobs = this.mobs.filter(m => m.alive);
      // dogs push other mobs apart (MC Entity.push) so they don't stack inside each other
      for (let i = 0; i < this.mobs.length; i++) for (let j = i + 1; j < this.mobs.length; j++) {
        const a = this.mobs[i], c = this.mobs[j]; if (a.type !== 'dog' && c.type !== 'dog') continue;
        let dx = c.x - a.x, dz = c.z - a.z; const rr = (a.w + c.w) / 2; if (Math.abs(dx) >= rr || Math.abs(dz) >= rr || Math.abs(a.y - c.y) > 1) continue;
        if (Math.abs(dx) < .01 && Math.abs(dz) < .01) { const q = Math.random() * 6.28; dx = Math.cos(q) * .02; dz = Math.sin(q) * .02; }
        let m = Math.sqrt(Math.max(Math.abs(dx), Math.abs(dz))); const k = Math.min(1, 1 / m) * .08 / m; a.vx -= dx * k; a.vz -= dz * k; c.vx += dx * k; c.vz += dz * k;
      }
      for (const a of this.arrows) a.tick(); this.arrows = this.arrows.filter(a => !a.dead);
      for (const d of this.drops) {
        d.life--; d.vy -= .04; d.y += d.vy; if (this.world.solidAt(d.x, d.y, d.z) || BL[this.world.get(Math.floor(d.x), Math.floor(d.y), Math.floor(d.z))].snow) { d.y = Math.floor(d.y) + 1; d.vy = 0; }
        if (this.tick - d.born >= 20 && !d.dead) for (const p of [this.me, ...this.bots]) if (p.alive && !p.spectator && Math.abs(p.x - d.x) < p.w / 2 + 1 && Math.abs(p.z - d.z) < p.w / 2 + 1 && d.y > p.y - .5 && d.y < p.y + p.h + .5) { if (d.it ? SK.scPick(p, d) : p.addItem('slimeball', 1)) { d.dead = true; NET.emit({ k: 'bp', id: d.id }); AU.sfx('pop', p, .6); break; } }
      }
      this.drops = this.drops.filter(d => d.life > 0 && !d.dead);
      // original: a repeating command block plays block.chain.step to everyone within 15 blocks EVERY tick while the chain
      // flies out and back (continuous rattle), then block.chain.place when it is done
      { let rattle = false, done = false; const cp = this.camPos;
        for (const c of this.chains) { c.t++; const near = !cp || dist3(cp, c.o) <= 15; if (near && c.t <= 20) rattle = true; if (near && c.t === 20) done = true; }
        if (rattle) AU.sfx('chain', null, .55, .85 + Math.random() * .3); if (done) AU.sfx('chainplace', null, .7); }
      this.chains = this.chains.filter(c => c.t <= 20);
      for (const r of this.remotes.values()) { if (r.hurtTime > 0) r.hurtTime--; if (r.swingT > 0) r.swingT--; if (r.spectator || r.ph !== 'game') r.hurtTime = 0; } // remotes: hurt flash/swing count down here (they have no own tick) -> no permanent red skin
      SK.fangTick(); if (MOD.proj.length) MOD.projTick(); if (MOD.sprites.length) MOD.spriteTick(); if (SK.bolts.length) SK.boltTick(); if (this.vbolts.length) SK.vboltTick(); if (this.jvis.size) SK.jvisTick(); if (this.barriers.length) SK.barrierTick(); if (this.pigs.length) SK.srPigTick(); if (this.runs.length) SK.dfRunTick(); if (this.domains.length) SK.srDomainTick(); if (this.zones.length) SK.zoneTick(); if (this.rods.length || this.zaps.length) SK.hsTick();
      if (PACK.on) this.footsteps();
      // 창찬 dash afterimages: a fading copy every tick while dashing (works for remote players too)
      for (const [id, until] of this.dashFx) { if (this.tick >= until) { this.dashFx.delete(id); continue; } const e = this.players().find(q => q.id === id); if (!e) continue; const lg = this.ghosts[this.ghosts.length - 1]; if (lg && lg.id === id && Math.hypot(lg.x - e.x, lg.z - e.z) < .4) continue; this.ghosts.push({ id, e, x: e.x, y: e.y, z: e.z, yaw: e.yaw, pitch: e.pitch, walkP: e.walkP || 0, walkA: e.walkA || 0, life: 10 }); }
      for (const g of this.ghosts) g.life--; this.ghosts = this.ghosts.filter(g => g.life > 0);
      for (const v of this.vigs) this.tickVig(v); this.vigs = this.vigs.filter(v => !v.done);
      // suno trails / low hp
      for (const p of this.players()) if (p.job === 'suno' && !p.local && !p.spectator && !p.rewindF && this.tick % 2 === 0) { p.trail = p.trail || []; p.trail.push([p.x, p.y + .1, p.z]); if (p.trail.length > 40) p.trail.shift(); }
      if (this.tick % 20 === 0) this.checkWin();
      if (!DEMO._in) DCAM.rec();
    }
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vy -= p.g; p.vx *= .92; p.vz *= .92; p.life--; }
    this.parts = this.parts.filter(p => p.life > 0);
    if (this.tick % 10 === 0 && NET.mode !== 'off') { this.voteTick(); if (!this.practice) SPAWN.sync(); }
    if (NET.mode !== 'off') NET.send(this.buildPresence());
    NET.tickTimeouts();
  },
};
