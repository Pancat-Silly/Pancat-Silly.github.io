// ===================== 랜덤블록 엔진 위의 다른 맵 (경찰과 도둑 · 크리스마스 눈싸움) =====================
// LemonyMEF의 Bedrock 맵 두 개 (tools/bedrockconv.py -> js/data/cnr_data.js · snow_data.js). 게임 창은 ?app=cnr | ?app=snow
// (APP은 'rbs', RMODE_ID가 모드). 엔진(블록·물리·전투·네트워크·렌더·메뉴)은 랜덤블록 것을 그대로 쓰고, 맵 데이터와
// 진행(RG.phaseTick / onPhase / hostTick / areaRules …)만 모드가 바꿔 끼운다. 진행은 랜덤블록처럼 호스트가 gs를 presence에
// 싣고 모든 클라이언트가 같은 타임라인을 재생한다(단계: lobby -> intro -> game -> end; 'win'은 랜덤블록 승리 컷씬이 쓰므로 안 씀).
const RMODE = {
  cur: null, list: {},
  add(id, m) { this.list[id] = m; },
  // before RTEX / RBLK build (34_rbs_main.js): swap the map data and hook the engine
  pre() {
    const M = this.cur = this.list[typeof RMODE_ID !== 'undefined' ? RMODE_ID : ''] || null; if (!M) return null;
    const D = M.D;
    RB_KEYS.length = 0; for (const k of D.keys) RB_KEYS.push(k); for (const k of M.keys || []) if (!RB_KEYS.includes(k)) RB_KEYS.push(k);
    Object.assign(RB_DIM, D.dim); RB_SIGNS.length = 0; for (const s of D.signs) RB_SIGNS.push(s); RB_MARK.floating_texts = [];
    RV.AREAS = M.areas; RV.spawn = RV.ret = RV.playground = M.lobby; RG.KIT = M.kit; RR.ZONES = [[-1e9, 1e9]];
    RG.gs.ph = 'lobby'; RG.gs.team = {}; this.hook(M); if (M.setup) M.setup();
    if (MCPACK.on()) MCPACK.load().then(async () => { if (!MCPACK.asked() && !MCPACK.has()) return; await PKUP.plan(Object.values(BESND.DEF).flat().map(d => 'be/sounds/' + d[0] + '.fsb')); for (const ev in BESND.DEF) BESND.load(ev); }); // the maps' /playsound events from the Bedrock pack (cached, played by RMODE.snd)
    return M;
  },
  // ---------- engine hooks ----------
  hook(M) {
    const self = this;
    // music: these maps have no BGM (the 랜덤블록 songs stay with 랜덤블록)
    RAU.gameBgm = RAU.dmBgm = () => { }; RAU.lobbyMusic = function () { if (this.bgm) this.stopBgm(); };
    // extra sounds (vanilla pack events; synth stand-ins without the pack)
    Object.assign(RPACK.SND, { hat: 'block.note_block.hat', pling: 'block.note_block.pling', harp: 'block.note_block.harp', portal: 'block.portal.trigger', blaze: 'entity.blaze.shoot', flap: 'entity.ender_dragon.flap', snowdig: 'block.snow.break', sb_throw: 'entity.snowball.throw', shot: 'ui.cartography_table.take_result', chain: 'block.chain.break', bellhit: 'block.bell.use' });
    const syn = RAU.synth.bind(RAU);
    RAU.synth = (k, p = 1, v = 1) => { switch (k) {
      case 'hat': RAU.nz(.04, .35 * v, 'highpass', 6000 * p, 1); return; case 'pling': RAU.tone('sine', 740 * p, 0, .5, .3 * v); RAU.tone('triangle', 1480 * p, 0, .25, .12 * v); return;
      case 'harp': return syn('note', p, v); case 'portal': RAU.tone('sawtooth', 120, 380, 1.4, .08 * v); return; case 'blaze': RAU.nz(.25, .4 * v, 'bandpass', 900, 1); return;
      case 'flap': RAU.nz(.3, .45 * v, 'lowpass', 500, 1); return; case 'snowdig': RAU.nz(.07, .3 * v, 'bandpass', 2500 * p, 1); return; case 'sb_throw': RAU.nz(.12, .25 * v, 'bandpass', 1400 * p, 2); return;
      case 'shot': RAU.nz(.08, .4 * v, 'highpass', 3000, 1); return; case 'chain': RAU.nz(.08, .3 * v, 'bandpass', 3500, 3); return; case 'bellhit': return syn('bell', p, v);
    } return syn(k, p, v); };
    // the round flow
    RG.phaseTick = function () { const gs = this.gs; const key = gs.ph + ':' + gs.t + ':' + gs.rnd; if (this.lp.key !== key) { const prev = this.lp.ph; this.lp = { ph: gs.ph, key, done: new Set(), prev }; self.onPhase(gs.ph, prev); } M.phaseTick(this.hostNow() - gs.t); };
    RG.hostTick = function () { self.manageBots(); M.hostTick(Date.now() - this.gs.t); };
    RG.areaRules = function (p) { if (!p.alive) return; if (p.spectator) return; M.areaRules(p, this.area(p)); };
    RG.miniTick = RG.miniHost = RG.miniBotTick = RG.keyTick = RG.achTick = RG.wantWorld = () => { }; RG.saveStats = () => { };
    RG.toSpawn = function (p) { this.tp(p, M.lobby, M.lobbyYaw || 0); p.pitch = 0; };
    RG.canEdit = function (x, y, z) { return !this.me.spectator && !!(M.canEdit && M.canEdit(x, y, z, this.me)); }; // adventure mode + can_destroy: the mode decides (경찰과 도둑: 도둑의 돌 곡괭이 -> 금고 금 블록)
    RG.hostReset = function () { M.regen = 0; this.setPh('lobby', { team: {}, win: null }); self.emit({ t: 'reset' }); };
    RG.canEditBot = (x, y, z) => false;
    RG.safeAt = function (p) { return this.area(p) === 'lobby'; };
    RG.pvpAt = function (p) { return this.area(p) === 'arena' && this.gs.ph === 'game' && M.pvp(p); };
    RG.sameTeam = M.friendly ? (a, b) => { const T = RG.gs.team || {}; return !!T[a.id] && T[a.id] === T[b.id]; } : null;
    RG.noRegen = !!M.noRegen;
    // keepinventory + doimmediaterespawn (both maps): nothing drops, back at the spawn point right away
    RG.die = function (p, src) {
      if (!p.alive) return; const killer = src.by ? this.byId(src.by) : (p.lastBy && this.tick - p.lastByT < 200 ? this.byId(p.lastBy) : null);
      const t = q => self.team(q); self.emit({ t: 'kill', v: p.id, vn: p.name, vt: t(p), a: killer && killer !== p ? killer.id : 0, an: killer ? killer.name : '', at: killer ? t(killer) : 0 }); // kill feed instead of chat lines (사용자 요청: 사망 채팅이 화면을 가림)
      p.clearEff(); p.fire = 0; p.hp = 20; p.food = 20; p.sat = 5; p.hurtTime = 0; p.dig = null; p.useT = 0; p.vx = p.vy = p.vz = 0;
      M.respawn(p);
    };
    RG.kitTick = function () {
      const me = this.me; const want = me.alive && !me.spectator && this.area(me) === 'lobby' && this.gs.ph !== 'game';
      for (let i = 0; i < me.inv.length; i++) { const s = me.inv[i]; if (s && RIT[s.id] && RIT[s.id].menu && (!want || this.KIT[i] !== s.id)) me.inv[i] = null; }
      if (!want) return; this.KIT.forEach((id, i) => { if (!id) return; const s = me.inv[i]; if (s && s.id === id) return; me.inv[i] = { id, n: 1 }; });
    };
    const oEv = RG.onEvent.bind(RG); RG.onEvent = function (ev, nid) { if (ev.k === 'mode') { self.onEvent(ev, nid); return; } oEv(ev, nid); };
    const oSplash = RG.onSplash.bind(RG); RG.onSplash = function (kind, x, y, z) { if (kind === 'snow') { RAU.at('snowdig', { x, y, z }); this.particles('splash', x, y, z, 8, [1, 1, 1]); return; } oSplash(kind, x, y, z); };
    const oThrow = RG.throwProj.bind(RG); RG.throwProj = function (p, kind) {
      if (kind !== 'snow') return oThrow(p, kind);
      const d = lookVec(p.yaw, p.pitch), sp = 1.5 * (this.gs.opts.rng || 1); for (const k of ['x', 'y', 'z']) d[k] += (Math.random() - Math.random()) * .0172275; /* MC Projectile.shoot: speed 1.5, inaccuracy 1 (gravity .03, drag .99: same in Java and Bedrock) */ const o = { i: p.id + ':' + (++this.seq), kind, g: .03, x: p.x + d.x * .3, y: p.y + p.eye - .1, z: p.z + d.z * .3, vx: d.x * sp, vy: d.y * sp, vz: d.z * sp, by: p.id, own: p === this.me || p.isBot, life: 200 };
      this.projs.push(o); this.emit({ k: 'proj', o: Object.assign({}, o, { own: false }) }); RAU.at('sb_throw', p);
    };
    const oUse = RG.useBlock.bind(RG); RG.useBlock = function (x, y, z, who) { const r = oUse(x, y, z, who); if (r && M.afterUse) M.afterUse(x, y, z, who); return r; };
    // bots
    RBOT.think = function (b) {
      const I = b.inp, L = this.lv(); const A = b.ai || (b.ai = { off: randi(0, 99), mem: {} }); this.L = L;
      if (A.last && b.alive && RUI.botAI !== false && (RG.tick + A.off) % L.every !== 0) { // between decisions: the same inputs, but keep walking along the path (RNAV) / digging the same block
        Object.assign(I, A.last); if (A.nav && A.nt >= A.lastT && !(b.hurtTime > 7)) { const sn = I.sneak; RNAV.steer(b, I, A); I.sneak = sn; } else I.jump = false; if (A.digG && b.dig && A.lastDig) RBOT.dig(b, A.digG); return; }
      I.f = 0; I.s = 0; I.jump = false; I.sneak = false; I.sprint = false; b.blocking = false; b.dig = b.dig && A.digging ? b.dig : null; A.digging = false; A.face = null;
      if (!b.alive || RUI.botAI === false) return;
      if (RG.area(b) !== 'arena' || RG.gs.ph !== 'game') { if (RG.tick % 60 === 0) b.wander = Math.random() < .5 ? rand(-Math.PI, Math.PI) : null; if (b.wander != null) { b.yaw = lerpA(b.yaw, b.wander, .1); I.f = .5; if (b.hx) I.jump = true; } }
      else M.bot(b, I, A, L);
      A.last = { f: I.f, s: I.s, jump: I.jump, sneak: I.sneak, sprint: I.sprint }; A.lastT = RG.tick; A.lastDig = A.digging;
    };
    // menu: the main page of the Esc menu and the lobby hotbar items
    const oAct = RUI.menuAct.bind(RUI); RUI.menuAct = function (k) { if (k === 'start') { self.askStart(); return; } if (k === 'rbook') { self.books(); return; } oAct(k); };
    RUI.ready = () => self.askStart(); if (M.menu.maps) RUI.MPAGE.maps = ['맵 선택', 'host'];
  },
  // ---------- shared helpers ----------
  // /playsound <Bedrock event> with the original volume / pitch: Bedrock pack sample (BESND), else the Java pack sample / synth stand-in
  snd(ev, pitch = 1, vol = 1) { if (!BESND.play(ev, pitch, vol)) RAU.play(BESND.FB[ev] || ev, pitch, false, Math.min(1, vol)); },
  // /title with the /title times of that moment ([fade in, stay, fade out] ticks)
  ti(t, s, tm = [10, 50, 10]) { RG.title(t, s, { fi: tm[0], stay: tm[1], fo: tm[2] }); },
  // a command chain's timeline: [ms, fn, always?] each once per phase; a late joiner skips what's more than 1.5 s old unless always
  seq(el, L, tag) { for (let i = 0; i < L.length; i++) { const [t, f, all] = L[i]; if (el >= t) RG.once(tag + i, () => { if (all || el - t < 1500) f(); }); } },
  team(p) { return (RG.gs.team || {})[p.id] | 0; },
  mine() { return [RG.me, ...RG.bots]; },
  inGame() { return RG.players().filter(p => !p.spectator && p.alive !== false && this.team(p)); },
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  mmss(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ' : ' + String(s % 60).padStart(2, '0'); },
  standOn(p) { const [x, y, z] = RG.mcOf(p); return RB_KEYS[RW.getM(Math.floor(x), Math.floor(y - .5), Math.floor(z))] || 'air'; }, // detect ~~-0.5~
  emit(ev) { ev.k = 'mode'; RG.emit(ev); this.onEvent(ev, RG.nid); },
  onEvent(ev, nid) { if (ev.t === 'kill') { this.feed(ev); return; } if (ev.t === 'start') { if (RG.isHost()) this.begin(); return; } if (ev.t === 'reset') { RUI.chat('§e호스트가 게임을 초기화했어요'); return; } if (this.cur.onEvent) this.cur.onEvent(ev, nid); },
  // spinning title (선택된 맵은... / 당신의 직업은...): subtitle cycles through the list with a hat tick, then lands
  spin(el, t0, dur, title, list, final, pitchEnd) {
    if (el < t0) return; const k = Math.floor((el - t0) / 200), last = Math.floor(dur / 200);
    for (let i = 0; i <= Math.min(k, last); i++) RG.once('sp' + t0 + ':' + i, () => { if (el - (t0 + i * 200) > 1500) return; if (i < last) { RG.title(title, list[i % list.length], { stay: 30 }); RAU.play('hat', 1, false, .7); } else { RG.title(title, final, { stay: 50 }); RAU.play('pling', pitchEnd || 1.5); } });
  },
  // the host starts a round (the lobby button / hotbar item / menu): at least 2 players; alone -> pick bots first
  askStart() {
    const ph = RG.gs.ph; if (ph !== 'lobby') { RUI.chat('§7게임이 끝나면 다시 시작해 주세요'); return; }
    if (RG.me.spectator) { RUI.chat('§c관전 중에는 시작할 수 없어요'); return; }
    if (RUI.humans() < 2 && RG.isHost() && !this._asked) { if (RUI.paused) RUI.menuTo(() => this.botForm()); else this.botForm(); return; } this._asked = false;
    if (RG.players().filter(p => !p.spectator).length < 2) { RUI.title('', '§c최소 인원: 2명 이상'); RAU.play('anvil_land', 1, true); return; }
    if (RG.isHost()) this.begin(); else this.emit({ t: 'start' });
  },
  botForm() {
    const cur = RG.gs.opts.bots | 0, lv = RG.gs.opts.botLv === undefined ? 1 : RG.gs.opts.botLv | 0; const LVT = v => '봇 난이도: ' + RUI.fmt(['§a쉬움', '§e보통', '§c어려움'][v]);
    let b = ''; for (const n of [1, 2, 3, 4, 5, 6, 7, 9, 11, 15]) b += '<button class="rbtn rbn' + (n === (cur || 3) ? ' on' : '') + '" data-bn="' + n + '">' + n + '</button>';
    RUI.open('form', { html: '<div class="rgw rform rbotp"><b>혼자예요 · 봇 몇 명과 할까요?</b><small>' + esc(this.cur.botTip || '') + '</small><div class="rbnrow">' + b + '</div><div class="rgflex"><button class="rbtn rblv" data-lv>' + LVT(lv) + '</button><button class="rbtn" data-bn="x">취소</button></div></div>',
      bind: el => { const e = el.querySelector('[data-lv]'); e.onclick = () => { const v = ((RG.gs.opts.botLv === undefined ? 1 : RG.gs.opts.botLv | 0) + 1) % 3; RG.gs.opts.botLv = v; this.saveOpts(); e.innerHTML = LVT(v); RAU.play('click', 1, true); };
        for (const e of el.querySelectorAll('[data-bn]')) e.onclick = () => { const v = e.dataset.bn; RUI.close(); if (v === 'x') return; RG.gs.opts.bots = +v; this.manageBots(); this._asked = true; this.askStart(); }; } });
  },
  // Esc menu -> 호스트 설정 (like 랜덤블록's): the mode's own options (rows) + the shared ones + reset. Called from M.menu.host with RUI as `ui`
  hostPage(ui, { B, T, host, O }, rows = '') {
    const no = host ? '' : ' dis', set = (k, v) => { if (!host) return; O[k] = v; this.saveOpts(); ui.menuDraw(); }, lv = O.botLv === undefined ? 1 : O.botLv | 0, lobby = RG.gs.ph === 'lobby';
    let h = host ? lobby ? '' : '<div class="rmnote">게임 중에는 일부 설정을 바꿀 수 없어요</div>' : '<div class="rmnote">호스트(가장 먼저 들어온 사람)만 바꿀 수 있어요 · 보기만 가능</div>';
    h += rows;
    h += B('봇 난이도: ' + ['§a쉬움', '§e보통', '§c어려움'][lv], () => set('botLv', (lv + 1) % 3), no, '혼자 할 때 함께하는 봇의 실력');
    h += B('상대 이름표: ' + (O.tags ? '§a켜짐' : '§c꺼짐'), () => set('tags', O.tags ? 0 : 1), (O.tags ? 'on' : '') + no, '경기 중 다른 플레이어 머리 위 이름표 (로비에서는 항상 보여요)');
    if (RG.bots.length) h += T('봇 AI', ui.botAI, () => { if (!host) return; ui.botAI = !ui.botAI; ui.menuDraw(); }, no, '끄면 봇이 가만히 서 있어요 (테스트용)');
    return h + B('§c게임 초기화', () => { if (!host) return; RG.hostReset(); ui.pause(false); }, 'full' + (lobby ? ' dis' : no), '진행 중인 게임을 끝내고 모두 로비로 보내요');
  },
  // one host option as ◀ value ▶ (vals: [[value, text], ...]); options that change the round only in the lobby
  optRow(ui, { reg, host, O }, k, label, vals, tip = '') {
    const i = Math.max(0, vals.findIndex(v => v[0] === O[k])), ok = host && RG.gs.ph === 'lobby', go = d => ({ act: () => { O[k] = vals[(i + d + vals.length) % vals.length][0]; this.saveOpts(); ui.menuDraw(); } });
    return '<div class="rmb rmpair' + (ok ? '' : ' dis') + '" title="' + esc(tip) + '"><button data-m="' + reg(go(-1)) + '">◀</button><span>' + ui.fmt(label + ': §e' + vals[i][1]) + '</span><button data-m="' + reg(go(1)) + '">▶</button></div>';
  },
  // saved host options over the mode's defaults (M.defs)
  loadOpts() { const O = RG.gs.opts = Object.assign({ bots: 0, botLv: 1, tags: 1 }, this.cur.defs); try { const o = JSON.parse(localStorage.getItem(this.cur.id + '_host') || 'null'); if (o) for (const k in O) if (k !== 'bots' && typeof o[k] === typeof O[k]) O[k] = o[k]; } catch (e) { } },
  // ---------- intro cutscene (게임 시작 ~ 추첨): M.scene(el, aspect) -> { eye, yaw, pitch, sky?, fov?, draw?(b, alpha, actor), tags? } while it runs, else null ----------
  // a set far above the map (STAGE, nothing is built there) with everybody lined up, then a flight over the real map
  STAGE: 400,
  scene(asp) { const M = this.cur; return M && M.scene && this.inScene() ? M.scene(RG.hostNow() - RG.gs.t, asp) : null; },
  inScene() { const M = this.cur; return !!(M && M.scene && RG.gs.ph === 'intro' && M.sceneOn(RG.hostNow() - RG.gs.t)); },
  sceneHud() { this.fadeTick(); const on = this.inScene(); if (on !== this._sc) { this._sc = on; this.hud(); document.body.classList.toggle('rbscene', on); } if (!on) this.card(''); },
  // scene changes go through black: M.fades(ph, el) = [[when, half length (ms), stay black until the phase changes?], ...]; the cut itself happens at `when`
  fadeTick() {
    const M = this.cur; if (!M || !M.fades) return; const el = RG.hostNow() - RG.gs.t; let v = 0; for (const [t, h, hold] of M.fades(RG.gs.ph, el)) v = Math.max(v, hold && el >= t ? 1 : this.ease(1 - Math.abs(el - t) / h));
    v = Math.round(v * 50) / 50; if (v === (this._fv || 0)) return; this._fv = v; let f = $('rmFade'); if (!f) { f = document.createElement('div'); f.id = 'rmFade'; $('rbTags').after(f); } f.style.opacity = v; f.style.display = v ? 'block' : 'none'; const c = $('rmCard'); if (c) c.style.opacity = 1 - v;
  },
  card(url) { if (url === (this._cd || '')) return; this._cd = url; let c = $('rmCard'); if (!c) { this.hud(); c = document.createElement('img'); c.id = 'rmCard'; c.alt = ''; $('rbHud').appendChild(c); } c.style.display = url ? 'block' : 'none'; if (url) c.src = url; },
  aim(eye, at, o) { const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z; return Object.assign({ eye, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)), fov: 60 }, o); },
  ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); },
  // how far back a 60 degree camera has to be to see a row this wide
  fit(w, asp) { return Math.max(4.4, (w / 2 + .8) / (Math.tan(30 * D2R) * asp)); },
  // everybody in the round as stand-ins for the set (same order on every client); slot: x = along the row (0 = middle), r = row
  actors(asp) {
    const L = RG.players().filter(p => this.team(p) && !p.spectator).sort((a, b) => a.id < b.id ? -1 : 1), per = asp < 1 ? 4 : 8, C = this._ac || (this._ac = {});
    return L.map((p, i) => { const e = C[p.id] || (C[p.id] = { id: p.id, local: false, walkP: 0, walkA: 0, swingT: 0, hurtTime: 0, armor: [], armorIds: [], heldId: '', offId: '', pitch: 0, yaw: 0 }), r = Math.floor(i / per), n = Math.min(per, L.length - r * per);
      e.name = p.name; e.skin = p.skin; e.team = this.team(p); e.slot = { x: (i % per - (n - 1) / 2) * 1.35, r, w: (Math.min(per, L.length) - 1) * 1.35 }; return e; });
  },
  // every person's client has the map drawn (nothing left to mesh)? RG.rd = the round it is ready for (goes out in the presence)
  loadTick(key) { if (RG.gs.ph === 'intro' && key && (document.hidden || !RW.w.dirty.size)) RG.rd = RG.gs.rnd; },
  allReady() { if (RG.rd !== RG.gs.rnd) return false; for (const r of RG.remotes.values()) if (this.team(r) && r.rd !== RG.gs.rnd) return false; return true; },
  hostBtn(ui, B, tip) { return B('호스트 설정...', () => ui.menuGo('host'), '', RG.isHost() ? tip : '호스트만 바꿀 수 있어요 (보기만 가능)'); },
  saveOpts() { try { localStorage.setItem(this.cur.id + '_host', JSON.stringify(RG.gs.opts)); } catch (e) { } },
  books() { const B = this.cur.bookList(); if (B.length === 1) { RUI.open('book', { p: 0, pages: B[0][1] }); return; } RUI.open('form', { html: '<div class="rgw rform"><b>📖 책</b>' + B.map((b, i) => '<button class="rbtn" data-book="' + i + '">' + esc(b[0]) + '</button>').join('') + '<button class="rbtn" data-book="x">닫기</button></div>', bind: el => { for (const e of el.querySelectorAll('[data-book]')) e.onclick = () => { const v = e.dataset.book; RUI.close(v !== 'x'); if (v !== 'x') setTimeout(() => RUI.open('book', { p: 0, pages: B[+v][1] }), 0); }; } }); },
  begin() { if (RG.gs.ph !== 'lobby') return; const L = this.shuffle(RG.players().filter(p => !p.spectator)); if (L.length < 2) return; RG.setPh('intro', Object.assign({ rnd: RG.gs.rnd + 1, win: null }, this.cur.teams(L))); },
  // bots: single play only (another person joins -> they leave), standing in the lobby
  manageBots() {
    if (RG.gs.ph === 'lobby' && RG.gs.opts.bots && RUI.humans() > 1) { RG.gs.opts.bots = 0; RUI.chat('§7다른 플레이어가 들어와서 봇이 빠졌어요 (봇은 혼자 할 때만)'); }
    const want = clamp(RG.gs.opts.bots | 0, 0, 15);
    while (RG.bots.length < want) { const n = RG.bots.length; const b = new RPlayer('bot' + RG.nid.slice(0, 4) + n + uid(3), this.cur.botNames[n % this.cur.botNames.length] + (n >= this.cur.botNames.length ? (n / this.cur.botNames.length | 0) + 1 : ''), true); RG.tp(b, this.cur.lobby); b.x += rand(-1.5, 1.5); b.z += rand(-1.5, 1.5); b.yaw = rand(-3, 3); b.mode = 'adventure'; RG.bots.push(b); }
    while (RG.bots.length > want && RG.gs.ph === 'lobby') RG.bots.pop();
  },
  onPhase(ph, prev) {
    const M = this.cur; if (ph !== 'game') RUI.actionbar('');
    if (ph === 'intro') { this._ac = {}; if (RUI.gui) RUI.close(true); if (RUI.chatOpen) RUI.closeChat(); if (RUI.paused) RUI.pause(false); } // the intro cutscene takes the screen
    if (ph === 'lobby') { RUI.spec(false, true); for (const p of this.mine()) { p.jam = 0; p.jamAt = null; p.sh = 0; if (prev && prev !== 'lobby' && !p.spectator) RG.toSpawn(p); p.clearInv(); p.clearEff(); p.hp = 20; p.mode = 'adventure'; p.fire = 0; } RG.items.clear(); RG.projs.length = 0; }
    M.onPhase(ph, prev, RG.hostNow() - RG.gs.t < 3000);
  },
  // aim a thrown / chased point: yaw + pitch toward (x, y, z) from the bot's eye
  look(b, x, y, z, k = 1) { const dx = x - b.x, dz = z - b.z, dy = y - (b.y + b.eye), hd = Math.hypot(dx, dz); b.yaw = lerpA(b.yaw, Math.atan2(-dx, dz), clamp(.5 * k, 0, 1)); b.pitch = clamp(-Math.atan2(dy, hd), -1.4, 1.4); return hd; },
  // a sidebar like the original scoreboards (#rbSide)
  side(title, rows) { if (!$('rmFeed')) this.hud(); return '<div class="rsh">' + RUI.fmt(title) + '</div>' + rows.map(r => '<div><span>' + RUI.fmt(r[0]) + '</span><b>' + RUI.fmt(String(r[1])) + '</b></div>').join(''); },
  // kill feed (top right, 4 lines, fades after 5 s) + a short line above the hotbar for my own death
  hud() { let F = $('rmFeed'); if (!F) { const s = document.createElement('style'); s.textContent = RM_CSS; document.head.appendChild(s); F = document.createElement('div'); F.id = 'rmFeed'; $('rbHud').appendChild(F); const d = document.createElement('div'); d.id = 'rmDie'; $('rbHud').appendChild(d); } return F; },
  note(html, me) { const F = this.hud(), e = document.createElement('div'); e.className = me ? 'me' : ''; e.innerHTML = html; F.prepend(e); while (F.children.length > 4) F.lastChild.remove(); setTimeout(() => e.classList.add('out'), 4600); setTimeout(() => e.remove(), 5100); },
  feed(ev) {
    const me = RG.me.id, C = this.cur.feedC || ['#fff', '#ff6b6b', '#6bb8ff'], n = (s, t) => '<b style="color:' + (C[t] || '#fff') + '">' + esc(s) + '</b>';
    this.note((ev.a ? n(ev.an, ev.at) + '<i>' + (this.cur.feedI || '⚔') + '</i>' : '<i>☠</i>') + n(ev.vn, ev.vt), ev.v === me || ev.a === me);
    if (ev.v === me) { const d = $('rmDie'); d.innerHTML = '☠ ' + (ev.a ? n(ev.an, ev.at) + esc(this.cur.dieT || '에게 당했어요') : '쓰러졌어요'); d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  },
};

const RM_CSS = `body.rbscene #rbBottom,body.rbscene #rbCross,body.rbscene #rbTouch,body.rbscene #rbRing,body.rbscene #rbHeld,body.rbscene #rbSide,body.rbscene #rbEff,body.rbscene #rbAct,body.rbscene #rbSpec,body.rbscene #rbSpecBar{display:none!important}
body.rbscene #rbHud:before,body.rbscene #rbHud:after{content:'';position:absolute;left:0;right:0;height:8vh;background:#000;animation:rmBar .6s}body.rbscene #rbHud:before{top:0}body.rbscene #rbHud:after{bottom:0}@keyframes rmBar{from{height:0}}body.rbscene #rbTitle{top:12%}body.rbscene #rbChat{bottom:10vh}
body.rbscene #rbTags{position:absolute;inset:0;z-index:5}
#rmFade{z-index:6;position:absolute;inset:0;background:#000;pointer-events:none;display:none}#rbTags .rtag.loc{font-size:17px;font-weight:bold;background:rgba(0,0,0,.6);padding:2px 10px;border-radius:4px;border:2px solid}
#rmCard{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);height:min(50vh,62vw);aspect-ratio:1.12;object-fit:contain;background:rgba(10,14,24,.82);border:3px solid #fff;box-shadow:0 8px 40px rgba(0,0,0,.7);display:none}
.rmmaps{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}@media(max-width:560px){.rmmaps{grid-template-columns:1fr 1fr}}.rmb.rmmap{flex-direction:column;padding:5px;font-size:13px;min-height:0}.rmmap img,.rmmap i{width:100%;aspect-ratio:1.25;object-fit:contain;background:#1a2233;display:flex;align-items:center;justify-content:center;font-size:44px;font-style:normal}.rmmap span{background:rgba(0,0,0,.6);width:100%;padding:2px 0}.rmb.rmmap.on{outline:3px solid #7efc20;box-shadow:none}
#rbTags .rtag.cop{text-align:center;padding:0 0 1px;background:rgba(0,0,0,.45);border-radius:3px}#rbTags .rtag.cop .copb{display:table;margin:0 auto 1px;background:#1c4fc4;color:#fff;font-size:14px;padding:1px 7px;border-radius:3px}
#rmFeed{position:absolute;right:6px;top:96px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:13px;text-shadow:none}
#rmFeed>div{background:rgba(0,0,0,.5);padding:2px 8px;border-radius:3px;white-space:nowrap;transition:opacity .5s;animation:rmIn .15s}#rmFeed>div.me{background:rgba(0,0,0,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.55)}#rmFeed>div.out{opacity:0}#rmFeed b{font-weight:normal}#rmFeed i{font-style:normal;margin:0 6px;color:#fff}
@keyframes rmIn{from{transform:translateX(20px);opacity:0}}body.rbmob #rmFeed{font-size:11px;top:6px;right:auto;left:50%;transform:translateX(-50%);align-items:center}body.rbmob #rmFeed>div:nth-child(n+4){display:none}
#rmDie{position:absolute;left:50%;bottom:164px;transform:translateX(-50%);background:rgba(90,0,0,.6);padding:4px 14px;border-radius:3px;font-size:15px;white-space:nowrap;opacity:0;text-shadow:none}#rmDie.on{animation:rmDie 1.9s}#rmDie b{font-weight:normal}@keyframes rmDie{0%{opacity:0}8%{opacity:1}75%{opacity:1}100%{opacity:0}}
.rmz{display:block!important;padding:2px 6px!important}.rmz>p{margin:0;display:flex;justify-content:space-between;gap:12px}.rmz>u{display:block;height:4px;margin-top:2px;background:rgba(255,255,255,.18);text-decoration:none}.rmz>u>i{display:block;height:100%}`;

// 베드락 리소스팩 소리 (사용자 요청: 베드락에만 있는 소리는 베드락 리소스팩에서): 두 맵의 /playsound 이벤트를 Mojang bedrock-samples의
// resource_pack/sounds/*.fsb에서 받아(번들 안 함, 마인크래프트 리소스팩 '쓰기'일 때만) 통합 캐시 MCPACK('be/sounds/…')에 두고 직접 풀어서 틈.
// FSB5: PCM16(mode 2) · FMOD FADPCM(mode 16)만 (이 이벤트들은 다 이 둘). 못 받으면 자바 팩 소리 / 합성음(FB)
const BESND = {
  SRC: 'https://raw.githubusercontent.com/Mojang/bedrock-samples/main/resource_pack/sounds/',
  // sound_definitions.json: event -> [[file, volume?, pitch?], ...] (one picked at random, like the game)
  DEF: { 'note.hat': [['note/hat']], 'note.pling': [['note/pling']], 'note.harp': [['note/harp']], 'portal.trigger': [['portal/trigger']], 'mob.blaze.shoot': [['mob/ghast/fireball4']],
    'mob.enderdragon.flap': [1, 2, 3, 4, 5, 6].map(i => ['mob/enderdragon/wings' + i, 5]), 'dig.snow': [1, 2, 3, 4].map(i => ['dig/snow' + i]), 'dig.chain': [1, 2, 3, 4].map(i => ['dig/chain' + i]),
    'random.click': [['random/click', .2]], 'random.levelup': [['random/levelup']], 'random.explode': [1, 2, 3, 4].map(i => ['random/explode' + i]), 'tile.piston.in': [['tile/piston/in']], 'tile.piston.out': [['tile/piston/out']],
    'block.bell.hit': [['block/bell/bell_use01', 1, .95], ['block/bell/bell_use02', 1, .95], ['block/bell/bell_use01', 1, .93], ['block/bell/bell_use02', 1, .93], ['block/bell/bell_use01', 1, .97], ['block/bell/bell_use02', 1, .97]],
    'random.screenshot': [['random/happy_cam3']] },
  FB: { 'note.hat': 'hat', 'note.pling': 'pling', 'note.harp': 'harp', 'portal.trigger': 'portal', 'mob.blaze.shoot': 'blaze', 'mob.enderdragon.flap': 'flap', 'dig.snow': 'snowdig', 'dig.chain': 'chain', 'random.click': 'click', 'random.levelup': 'levelup', 'random.explode': 'explode', 'tile.piston.in': 'piston_in', 'tile.piston.out': 'piston_out', 'block.bell.hit': 'bellhit', 'random.screenshot': 'shot' },
  buf: {}, ld: {}, fl: {},
  FREQ: [0, 8000, 11000, 11025, 16000, 22050, 24000, 32000, 44100, 48000, 96000],
  CO: [[0, 0], [60, 0], [122, 60], [115, 52], [98, 55], [0, 0], [0, 0]],
  decode(ab) {
    const v = new DataView(ab); if (ab.byteLength < 0x48 || v.getUint32(0, true) !== 0x35425346) return null; // 'FSB5'
    const ver = v.getUint32(4, true), shs = v.getUint32(12, true), nts = v.getUint32(16, true), ds = v.getUint32(20, true), mode = v.getUint32(24, true), H = ver === 1 ? 0x3C : 0x40;
    let o = H; const lo = v.getUint32(o, true), hi = v.getUint32(o + 4, true); o += 8; // sample header: next flag · frequency · stereo · data offset /32 · samples
    let nx = lo & 1, fr = this.FREQ[(lo >>> 1) & 15] || 44100, ch = (lo >>> 5) & 1 ? 2 : 1; const doff = ((lo >>> 6) + (hi & 3) * 2 ** 26) * 32, ns = hi >>> 2;
    while (nx) { const c = v.getUint32(o, true); o += 4; nx = c & 1; const sz = (c >>> 1) & 0xFFFFFF, ty = c >>> 25; if (ty === 1) ch = v.getUint8(o); if (ty === 2) fr = v.getUint32(o, true); o += sz; }
    const d0 = H + shs + nts + doff, d1 = Math.min(ab.byteLength, H + shs + nts + ds); let out;
    if (mode === 2) { const n = Math.floor((d1 - d0) / 2 / ch); out = [...Array(ch)].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) out[c][i] = v.getInt16(d0 + (i * ch + c) * 2, true) / 32768; }
    else if (mode === 16) { // FMOD FADPCM: 0x8C-byte frames (channels take turns), 8 groups of 32 samples, each with its own predictor + shift
      const FS = 0x8C, nf = Math.floor((d1 - d0) / FS), per = Math.floor(nf / ch); out = [...Array(ch)].map(() => new Float32Array(per * 256));
      for (let f = 0; f < per * ch; f++) { const c = f % ch, q = d0 + f * FS, O = out[c]; let w = Math.floor(f / ch) * 256;
        const co = v.getUint32(q, true), sh = v.getUint32(q + 4, true); let h1 = v.getInt16(q + 8, true), h2 = v.getInt16(q + 10, true);
        for (let i = 0; i < 8; i++) { const [c1, c2] = this.CO[((co >>> i * 4) & 15) % 7], s = 22 - ((sh >>> i * 4) & 15);
          for (let j = 0; j < 4; j++) { const nb = v.getUint32(q + 12 + i * 16 + j * 4, true);
            for (let k = 0; k < 8; k++) { let x = (((nb >>> k * 4) & 15) << 28) >> s; x = (x - h2 * c2 + h1 * c1) >> 6; x = x < -32768 ? -32768 : x > 32767 ? 32767 : x; O[w++] = x / 32768; h2 = h1; h1 = x; } } } }
    } else return null;
    const n = Math.min(out[0].length, ns || 1e9); if (!n) return null;
    const b = new AudioBuffer({ length: n, numberOfChannels: ch, sampleRate: fr }); out.forEach((a, c) => b.copyToChannel(a.subarray(0, n), c)); return b;
  },
  file(f) { return this.fl[f] || (this.fl[f] = (async () => {
    const path = 'be/sounds/' + f + '.fsb'; await MCPACK.load(); let d = MCPACK.files[path];
    if (d) d = d instanceof ArrayBuffer ? d.slice(0) : await d.arrayBuffer();
    else { if (MCPACK.miss.has(path)) return null; try { const r = await fetch(this.SRC + f + '.fsb'); if (!r.ok) { if (r.status === 404) { MCPACK.miss.add(path); MCPACK.save(); } PKUP.done(path, false); return null; } d = await r.arrayBuffer(); MCPACK.files[path] = d.slice(0); MCPACK.save(); PKUP.done(path, true); } catch (e) { PKUP.done(path, false); return null; } }
    try { return this.decode(d); } catch (e) { return null; } })()); },
  again(paths) { const F = paths.map(p => p.slice(10, -4)); for (const f of F) delete this.fl[f]; for (const ev in this.DEF) if (this.DEF[ev].some(d => F.includes(d[0]))) { delete this.ld[ev]; this.load(ev); } }, // PKUP '다시 받기'
  load(ev) { if (this.ld[ev] || !MCPACK.on() || !this.DEF[ev]) return; this.ld[ev] = 1; Promise.all(this.DEF[ev].map(async ([f, v = 1, p = 1]) => { const b = await this.file(f); return b && { b, v, p }; })).then(r => { this.buf[ev] = r.filter(Boolean); }); },
  // volume above 1 only widens how far it's heard in Bedrock, so loudness stops at 1
  play(ev, pitch = 1, vol = 1) { const L = this.buf[ev]; if (!L || !L.length || !RAU.ctx || !MCPACK.on()) { this.load(ev); return false; } const e = L[Math.floor(Math.random() * L.length)]; RAU.src(e.b, Math.min(1, e.v * vol), pitch * e.p); return true; },
};
