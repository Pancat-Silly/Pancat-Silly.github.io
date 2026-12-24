// ===================== UI / HUD / input =====================
const $ = id => document.getElementById(id);
// job picker categories: 오리지널 = the original map's jobs (러셔 … 비글); New = everything else, incl. jobs added from now on
const ORIG_JOBS = new Set(['rusher', 'policer', 'spider', '360', 'ice_wizard', 'randomizer', 'suno', 'mefab3', 'slime', 'viggle', 'dude']); // dude = old dude (dude_new is in New)
const JOB_CATS = [
  ['orig', '오리지널', '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>'],
  ['new', 'New', '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 1.5l2.6 6.9 6.9 2.6-6.9 2.6L12 20.5l-2.6-6.9L2.5 11l6.9-2.6zM19.5 16l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></svg>'],
];
const DEV_JOBS = new Set(['seryong', 'ai', 'dude', 'dude_new', 'jemwenti', 'yuntomman', 'susu', 'jeongyeon', 'gudayun_chayeongju', 'mole_bonchan']); // shown under the 개발중 divider
const MCC = { '0': '#000', '1': '#00A', '2': '#0A0', '3': '#0AA', '4': '#A00', '5': '#A0A', '6': '#FA0', '7': '#AAA', '8': '#555', '9': '#55F', 'a': '#5F5', 'b': '#5FF', 'c': '#F55', 'd': '#F5F', 'e': '#FF5', 'f': '#FFF' };
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function mcfmt(s, user) {
  let out = '', col = null, bold = false, buf = '';
  const flush = () => { if (buf) { out += '<span style="' + (col ? 'color:' + col + ';' : '') + (bold ? 'font-weight:800;' : '') + '">' + esc(buf) + '</span>'; buf = ''; } };
  s = String(s);
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '§' && i + 1 < s.length) {
      const c = s[i + 1].toLowerCase();
      if (c === 'x' && s[i + 2] === '#' && !user) { flush(); col = s.substr(i + 2, 7); i += 8; continue; }
      if (MCC[c] && !user) { flush(); col = MCC[c]; bold = false; i++; continue; }
      if (c === 'l' && !user) { flush(); bold = true; i++; continue; }
      if (c === 'r' && !user) { flush(); col = null; bold = false; i++; continue; }
    }
    buf += s[i];
  }
  flush(); return out;
}
const UI = {
  name: '', persona: 0, job: null, mobile: false, deathMode: 'simple', pcLock: true, assist: true, ASSIST: { grow: .4, cone: .3 }, sens: 1, bob: true, showHp: true, resScale: 1, keys: {}, menuDirty: true,
  mouse: { l: false, r: false }, touch: { f: 0, s: 0, use: false, jump: false, sneak: false, attackHold: false }, sneakToggle: false, sprintToggle: false, lastW: 0,
  titleS: null, abS: null, chatLines: [], tagPool: [], botCount: 3, botLv: 1,
  init() {
    this.kbLoad(); setTimeout(() => this.mcPause(), 0);
    this.mobile = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    document.body.classList.toggle('mobile', this.mobile);
    try { const s = JSON.parse(localStorage.getItem('apvp') || '{}'); this.name = s.name || ''; this.skinName = s.skin || ''; this.deathMode = s.death || 'simple'; this.persona = s.persona | 0; this.sens = s.sens || 1; this.pcLock = s.pcLock !== false; R.fov = clamp(+s.fov || 70, 30, 110); this.vol = s.vol === undefined ? .8 : s.vol; AU.vSfx = s.vSfx === undefined ? 1 : +s.vSfx; AU.vAb = s.vAb === undefined ? 1 : +s.vAb; this.room = s.room || 'main'; this.botLv = s.botLv === undefined ? 1 : clamp(s.botLv | 0, 0, 2); this.botJobs = Array.isArray(s.botJobs) ? s.botJobs.filter(j => typeof j === 'string').slice(0, this.BOT_MAX) : null; } catch (e) { this.room = 'main'; this.vol = .8; }
    if (!this.name) this.name = '플레이어' + randi(100, 999);
    $('nick').value = this.name; $('skinName').value = this.skinName || ''; $('room').value = this.room; $('sens').value = this.sens; $('pFov').value = R.fov; $('fovv').textContent = R.fov; $('vol').value = this.vol; $('vSfx').value = AU.vSfx; $('vAb').value = AU.vAb;
    this.buildMenu(); this.bindInput(); this.buildHotbar(); this.layout();
    { const sb = $('specBar'), f = e => { const t = e.target.closest('[data-si]'); if (!t) return; e.preventDefault(); e.stopPropagation(); this.specJump(+t.dataset.si); }; sb.addEventListener('pointerdown', f); }
    setInterval(() => { if (G.phase === 'menu' && this.menuDirty) { this.menuDirty = false; this.refreshMenu(); } this.votePop(); this.roomPopTick(); }, 300);
    NET.onChange = () => { this.menuDirty = true; };
  },
  modeUI() { this.modeSync(); this.menuDirty = true; },
  upStatus() { const el = $('upList'); if (!el) return; const L = [...UPJ.files.values()].filter(f => f.ok); el.textContent = L.length ? '업로드된 직업: ' + L.map(f => f.name).join(', ') : ''; },
  modeSync() {
    const host = G.isHost(); { const u = $('upBtn'); if (u) u.classList.toggle('dis', NET.mode !== 'off' && !host); }
    for (const k of ['mode', 'pMode', 'rpMode']) { const el = $(k); if (el) { el.value = G.ffa ? 'ffa' : 'team'; el.disabled = !host; } }
    for (const k of ['uniq', 'pUniq', 'rpUniq']) { const el = $(k); if (el) { el.value = G.uniq ? '1' : '0'; el.disabled = !host; } }
    for (const k of ['roomNote', 'pRoomNote']) { const el = $(k); if (el) el.textContent = host ? '👑 방장: 내가 정해요' : '방장만 바꿀 수 있어요'; }
  },
  pickRoom(ffa, uniq) {
    if (!G.isHost()) { this.modeUI(); return; }
    G.setMode(ffa, 0, uniq); NET.emit({ k: 'mode', ffa: G.ffa, uniq: G.uniq, t: G.modeT });
    UI.chat('§e방 설정: ' + (G.ffa ? '개인전 (모두가 적)' : '팀전 (같은 인격끼리 아군)') + ' · ' + (G.uniq ? '직업당 1명' : '직업 중복 가능'));
  },
  jobCat: null, // 'orig' | 'new': last tab opened in 능력 선택 (로비 화면·능력 선택·능력 정보는 11g_lobby.js)
  // ---------- 봇전 설정 화면 (#botSetup): bot squares (job per bot, duplicates ok) + ＋ / ✕ / 🎲 일괄 랜덤 + 난이도 ----------
  BOT_MAX: 15, botJobs: null,
  botPool() { return this.jobIds.filter(id => JOBS[id]); }, // every job of 능력 선택 (JOB_ORDER + custom · uploaded · dev-tool jobs)
  botRandJobs(n) { const pool = this.botPool(); let bag = []; const out = []; for (let i = 0; i < n; i++) { if (!bag.length) bag = pool.slice().sort(() => Math.random() - .5); out.push(bag.pop()); } return out; },
  botSetup(on) {
    if (!on) { this.page('home'); return; }
    const pool = this.botPool(); if (!this.botJobs) this.botJobs = this.botRandJobs(3);
    this.botJobs = this.botJobs.map(j => JOBS[j] ? j : this.botRandJobs(1)[0]).filter(Boolean); // a saved job that no longer exists (mod job …) -> random
    if (!pool.length) this.botJobs = [];
    this.page('bot');
  },
  renderBotSetup() {
    const L = this.botJobs, lvT = ['쉬움', '보통', '어려움'];
    document.querySelectorAll('#botSetup .bslv .mcbtn').forEach(b => b.classList.toggle('sel', +b.dataset.lv === this.botLv));
    $('bsLvNote').textContent = ['판단 · 조준 · 공격 · 스킬 사용이 많이 느려요', '판단 · 조준 · 공격 · 스킬 사용이 조금 느려요', '봇이 가장 빠르게 판단하고 싸워요'][this.botLv];
    $('bsN').textContent = L.length + '/' + this.BOT_MAX + '명';
    let h = L.map((id, i) => { const J = JOBS[id]; return '<div class="bsbot" data-i="' + i + '" title="눌러서 능력 바꾸기"><span class="bsx" data-x="' + i + '" title="이 봇 빼기">✕</span><small>' + esc(this.botName(i)) + '</small><span class="bsic">' + J.icon + '</span><b>' + esc(J.name) + '</b>' + (J.tag ? '<small class="bstag">' + esc(J.tag) + '</small>' : '') + '</div>'; }).join('');
    if (L.length < this.BOT_MAX) h += '<button class="mcbtn bsadd" title="봇 추가">＋</button>';
    $('bsList').innerHTML = h;
    $('bsGo').disabled = !L.length; $('bsSub').textContent = L.length ? '내 능력 ' + this.myJobText() + ' · 봇 ' + L.length + '명 · ' + lvT[this.botLv] : '봇을 한 명 이상 넣어 주세요';
  },
  botName(i) { const n = BOT_NAMES[i % BOT_NAMES.length]; return i < BOT_NAMES.length ? n : n + (1 + (i / BOT_NAMES.length | 0)); },
  botPickOpen(i) { this.jobPick({ title: this.botName(i) + '의 능력', cur: this.botJobs[i], done: id => { this.botJobs[i] = id || this.botRandJobs(1)[0]; this.save(); this.renderBotSetup(); } }); },
  bindBotSetup() {
    document.querySelectorAll('#botSetup .bslv .mcbtn').forEach(b => b.onclick = () => { AU.sfx('click'); this.botLv = +b.dataset.lv; this.save(); this.renderBotSetup(); });
    $('bsList').onclick = e => {
      const x = e.target.closest('.bsx'); if (x) { AU.sfx('click'); this.botJobs.splice(+x.dataset.x, 1); this.save(); this.renderBotSetup(); return; }
      if (e.target.closest('.bsadd')) { AU.sfx('click'); if (this.botJobs.length < this.BOT_MAX) { const j = this.botRandJobs(1)[0]; if (j) this.botJobs.push(j); } this.save(); this.renderBotSetup(); return; }
      const c = e.target.closest('.bsbot'); if (c) { AU.sfx('click'); this.botPickOpen(+c.dataset.i); }
    };
    $('bsRand').onclick = () => { AU.sfx('click'); this.botJobs = this.botRandJobs(this.botJobs.length || 3); this.save(); this.renderBotSetup(); };
    $('bsBack').onclick = () => { AU.sfx('click'); this.botSetup(false); };
    $('bsGo').onclick = () => { if (!this.botJobs.length) return; this.save(); this.enter(true, this.botJobs.slice()); };
  },
  // practice / dev tool test options: 무적 (I take no damage) and 봇 AI 끄기 (bots stand still as training dummies)
  god: false, botAI: true, noCd: false,
  setTest(k, v) {
    if (k === 'god') this.god = !!v; if (k === 'noai') this.botAI = !v; if (k === 'nocd') { this.noCd = !!v; if (v && G.me) G.me.cds = {}; }
    for (const id of ['devGod', 'pGod']) { const c = $(id); if (c) c.checked = this.god; } for (const id of ['devNoAI', 'pNoAI']) { const c = $(id); if (c) c.checked = !this.botAI; } for (const id of ['devNoCd', 'pNoCd']) { const c = $(id); if (c) c.checked = this.noCd; }
    if (G.phase === 'game') this.chat('§e테스트 옵션: 무적 ' + (this.god ? '켜짐' : '꺼짐') + ' · 봇 AI ' + (this.botAI ? '켜짐' : '꺼짐') + ' · 쿨타임 ' + (this.noCd ? '없음' : '있음'));
  },
  packStatus(msg) {
    const st = $('packSt'); if (!st) return; const on = $('packOn'), del = $('packDel'), get = $('packGet'); get.disabled = PACK.busy; get.textContent = PACK.has ? '🔄 바닐라 리소스팩 다시 받기' : '⬇️ 바닐라 리소스팩 받아서 적용';
    on.disabled = !PACK.has || PACK.busy; on.checked = PACK.on; del.disabled = !PACK.has || PACK.busy;
    const upd = $('packUpd'), nm = PACK.missing().length; if (upd) { upd.style.display = nm ? '' : 'none'; upd.disabled = PACK.busy; upd.textContent = '✨ 리소스팩 업데이트 (새 텍스처 ' + nm + '개)'; }
    if (msg) { st.textContent = msg; return; }
    st.textContent = PACK.has ? ('저장됨: ' + (PACK.data.name || 'ZIP') + ' · 텍스처 ' + PACK.data.nt + '개 · 소리 ' + PACK.data.ns + '개 · ' + (PACK.on ? '사용 중' : '꺼짐')) : '불러온 리소스팩 없음 · 기본 텍스처/효과음 사용 중';
  },
  initPack() {
    $('packGet').onclick = () => PACK.download();
    $('packUpd').onclick = () => PACK.update();
    $('packOn').onchange = e => { AU.init(); PACK.setOn(e.target.checked); };
    $('packDel').onclick = () => { askBox('저장된 리소스팩을 지울까요?', { ok: '지우기', danger: 1 }).then(y => { if (y) PACK.clear(); }); };
    PACK.boot().then(() => APDL.show()); // 첫 실행: 외부 다운로드(리소스팩) 묻기
  },
  // ---------- PC key bindings (조작 설정): action -> KeyboardEvent.code or Mouse0/1/2 ----------
  BINDS: [['attack', '공격', 'Mouse0'], ['use', '사용', 'Mouse2'], ['fwd', '앞으로', 'KeyW'], ['back', '뒤로', 'KeyS'], ['left', '왼쪽', 'KeyA'], ['right', '오른쪽', 'KeyD'], ['jump', '점프', 'Space'], ['sneak', '웅크리기', 'ShiftLeft'], ['sprint', '달리기', 'ControlLeft'],
    ['spawn', '스폰 설정', 'KeyE'], ['swap', '보조손 교체', 'KeyF'], ['view', '시점 전환', 'KeyV'], ['list', '점수판', 'Tab'], ['chat', '채팅', 'KeyT']],
  kb: null,
  kbLoad() { this.kb = {}; for (const [a, , d] of this.BINDS) this.kb[a] = d; try { Object.assign(this.kb, JSON.parse(localStorage.getItem('apvp_keys') || '{}')); } catch (e) { } },
  kbSave() { try { localStorage.setItem('apvp_keys', JSON.stringify(this.kb)); } catch (e) { } },
  kd(a) { return !!this.keys[this.kb[a]]; },
  keyName(c) { if (!c) return '없음'; const M = { Mouse0: '왼쪽 클릭', Mouse1: '휠 클릭', Mouse2: '오른쪽 클릭', Mouse3: '마우스 4', Mouse4: '마우스 5', Space: '스페이스', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: '왼쪽 Alt', AltRight: '오른쪽 Alt', Tab: 'Tab', CapsLock: 'Caps Lock', Enter: 'Enter', Backquote: '`', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
    if (M[c]) return M[c]; if (/^Key[A-Z]$/.test(c)) return c.slice(3); if (/^Digit\d$/.test(c)) return c.slice(5); if (/^Numpad/.test(c)) return '숫자패드 ' + c.slice(6); return c; },
  // pressing / releasing a bound key or mouse button
  press(c) { const b = this.kb, me = G.me;
    if (c === b.attack) { this.mouse.l = true; me && me.attack(); }
    if (c === b.use) { this.mouse.r = true; me && me.usePress(); }
    if (c === b.list) { this.tabOpen = true; $('tab').classList.remove('hide'); }
    if (c === b.view) R.third = (R.third + 1) % 3;
    if (c === b.spawn) this.setSpawn();
    if (c === b.swap && me) { const t = me.off; me.off = me.inv[me.sel]; me.inv[me.sel] = t; }
    if (c === b.chat) { this.openChat(); return true; }
    if (c === b.fwd) { const n = performance.now(); if (n - this.lastW < 280) this.sprintW = true; this.lastW = n; }
  },
  release(c) { const b = this.kb; if (c === b.attack) this.mouse.l = false; if (c === b.use) this.mouse.r = false; if (c === b.list) { this.tabOpen = false; $('tab').classList.add('hide'); } },
  save() { try { localStorage.setItem('apvp', JSON.stringify({ name: this.name, skin: this.skinName, death: this.deathMode, persona: this.persona, sens: this.sens, pcLock: this.pcLock, botLv: this.botLv, botJobs: this.botJobs, fov: R.fov, vol: this.vol, vSfx: AU.vSfx, vAb: AU.vAb, room: this.room })); } catch (e) { } },
  // ---------- menu ----------
  buildMenu() {
    const pe = $('personas'); pe.innerHTML = '';
    PERSONAS.forEach((P, i) => { const b = document.createElement('button'); b.className = 'mcbtn persona'; b.style.setProperty('--c', P.color); b.innerHTML = '<i></i><b>' + P.name + '</b><small></small>'; b.onclick = () => { this.persona = i; AU.init(); AU.play(P.snd); this.refreshMenu(); NET.connected && 0; }; b.dataset.i = i; pe.appendChild(b); });
    JOB_ORDER.forEach(id => this.addJobButton(id)); this.bindLobby();
    $('njDown').onclick = () => { const ok = SITE.openDev(); $('njMsg').textContent = !ok ? '✔ apvp4_devtool.html 을 저장했어요 (다운로드 폴더). 그 파일을 열면 개발 도구가 켜져요.' : SITE.inFrame ? '✔ 바탕화면에 개발 도구 창을 열었어요' : '✔ 새 탭에 개발 도구를 열었어요'; };
    $('njClose').onclick = () => $('newJobPop').classList.add('hide');
    $('nick').oninput = e => { this.name = e.target.value.slice(0, 16); this.save(); };
    $('skinName').oninput = e => { clearTimeout(this._skT); this._skT = setTimeout(() => { this.skinName = e.target.value.trim().slice(0, 16); SKIN.retry(this.skinName); this.save(); if (G.me) G.me.skin = this.skinName; SKIN.get(this.skinName); this.onSkin(this.skinName); }, 500); };
    setTimeout(() => { if (this.skinName) { SKIN.get(this.skinName); this.onSkin(this.skinName); } }, 300);
    $('room').onchange = e => { this.room = e.target.value.trim().toLowerCase() || 'main'; this.save(); this.connect(); };
    this.bindBotSetup();
    $('sens').oninput = e => { this.sens = +e.target.value; this.save(); };
    for (const k of ['mode', 'pMode', 'rpMode']) $(k).onchange = e => this.pickRoom(e.target.value === 'ffa', G.uniq);
    for (const k of ['uniq', 'pUniq', 'rpUniq']) $(k).onchange = e => this.pickRoom(G.ffa, e.target.value === '1');
    $('upFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; await UPJ.upload(f); this.refreshMenu(); };
    $('pGod').onchange = e => this.setTest('god', e.target.checked); $('pNoAI').onchange = e => this.setTest('noai', e.target.checked); $('pNoCd').onchange = e => this.setTest('nocd', e.target.checked);
    $('pFov').oninput = e => { R.fov = +e.target.value; $('fovv').textContent = R.fov; this.save(); };
    $('vol').oninput = e => { this.vol = +e.target.value; AU.setVol('vol', this.vol); this.save(); };
    for (const k of ['vSfx', 'vAb']) $(k).oninput = e => { AU.setVol(k, +e.target.value); this.save(); };
    $('pResume').onclick = () => this.resume();
    $('pStart').onclick = () => { if (!G.practice && !G.isHost()) { this.chat('§c게임 ' + (G.match ? '종료' : '시작') + '는 방장만 할 수 있어요'); return; } if (G.match && !G.practice) G.endMatch(true); else G.startMatch(true); this.resume(); }; // 자유대전이어도 방장만
    $('pLobby').onclick = () => this.toLobby();
    $('pRes').onchange = e => { this.resScale = +e.target.value; };
    $('pDeath').value = this.deathMode; $('pDeath').onchange = e => { this.deathMode = e.target.value; this.save(); };
    $('pHp').onchange = e => { this.showHp = e.target.checked; };
    $('pBob').onchange = e => { this.bob = e.target.checked; };
    $('pAssist').onchange = e => { this.assist = e.target.checked; };
    this.pcLock = SITE.autoFs(); $('pLock').checked = this.pcLock; $('pLock').onchange = e => this.setAutoFs(e.target.checked);
    // 자동 전체화면: entering the game goes browser-fullscreen + keyboard lock (Ctrl+W protection). Off: never forced
    this.setAutoFs = v => { this.pcLock = !!v; SITE.setAutoFs(this.pcLock); this.save(); for (const id of ['pLock', 'setFs']) { const c = $(id); if (c) c.checked = this.pcLock; } if (typeof DESK !== 'undefined') DESK.refreshStart(); if (!this.pcLock) { try { navigator.keyboard && navigator.keyboard.unlock(); } catch (x) { } if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { }); } };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { navigator.keyboard && navigator.keyboard.unlock(); } catch (x) { } } });
    $('pHelp').onclick = () => $('help2').classList.toggle('hide');
    // settings from the job selection screen (⚙️) reuse the pause panel without the in-game rows
    $('mGear').onclick = () => this.openSettings(); $('pClose').onclick = () => this.closeSettings();
    $('pP2P').checked = SITE.p2pNow(); $('pP2P').onchange = e => { SITE.setP2PNow(e.target.checked); if (DEV.on) return; if (e.target.checked) { if (!G.practice) this.connect(); } else { NET.disconnect(); NET.status = '🔒 P2P 멀티플레이 꺼짐 · ⚙️ 설정에서 켤 수 있어요 (연습 모드는 가능)'; G.remotes.clear(); this.menuDirty = true; } };
    document.body.classList.toggle('inframe', SITE.inFrame);
    $('pWinMode').onclick = () => { this.resume(); SITE.toParent({ t: 'win' }); };
    const toDesk = () => { try { document.exitPointerLock(); } catch (x) { } SITE.toParent({ t: 'close' }); }; $('btnDesk').onclick = toDesk; $('pDeskX').onclick = toDesk;
    addEventListener('message', e => { const m = e.data; if (!m || !m.site) return; if (m.t === 'blur' && G.phase === 'game' && !this.paused) { this.pause(); try { document.exitPointerLock(); } catch (x) { } } });
  },
  // a remote holds a job if it is in the arena with it, or picked it before me (ties: lower id wins)
  onSkin(n) {
    if (n !== this.skinName) return; const st = SKIN.state(n), el = $('skinStat'), pv = $('skinPrev'), g = pv.getContext('2d'); g.clearRect(0, 0, 32, 32);
    el.textContent = !n ? '비우면 기본 모습' : st === 'ok' ? '✔ 적용됨' : st === 'fail' ? '✖ 찾을 수 없음 (기본 모습)' : '불러오는 중…';
    const s = SKIN.cache.get((n || '').toLowerCase()); if (st === 'ok' && s) { g.imageSmoothingEnabled = false; g.drawImage(s.cv, 8, 8, 8, 8, 0, 0, 32, 32); g.drawImage(s.cv, 40, 8, 8, 8, 0, 0, 32, 32); }
  },
  takenJobs() {
    const t = {}; if (!G.uniq) return t; // host allowed duplicate jobs
    // 아레나(경기장)에 있는 사람만 능력을 차지함: 로비에서 고른 건 봇전용일 수도 있어서 안 셈. 둘 다 아레나에 있으면 먼저 고른 사람 (같으면 id 작은 쪽)
    const meIn = G.phase === 'game' && !G.practice;
    for (const r of G.remotes.values()) {
      if (!r.job || r.ph !== 'game') continue;
      if (meIn && r.job === this.job) { const rt = r.jt || 0, mt = this.jobT || 0; const mine = mt && (mt < rt || (mt === rt && G.nid < r.id)); if (mine) continue; }
      t[r.job] = r.name;
    }
    return t;
  },
  refreshMenu() {
    document.querySelectorAll('.persona').forEach(b => b.classList.toggle('sel', +b.dataset.i === this.persona));
    const taken = NET.mode !== 'off' ? this.takenJobs() : {};
    if (this.JP) { const k = JSON.stringify(taken) + this.jobIds.length; if (k !== this._jpK) { this._jpK = k; this.jobPickDraw(); } }
    $('netstat').textContent = NET.status; this.modeSync();
    this.plistDraw();
    this.homeUI(); if (this.pgNow === 'bot' && this.botJobs) this.renderBotSetup();
  },
  // 멀티플레이 설정 → 접속 상태: 나 포함 모든 사람 + 핑 + 방장 이전 투표
  plistDraw() {
    const el = $('plist'), list = [...G.remotes.values()], on = NET.mode !== 'off' && NET.online; if (!on && !list.length) { el.innerHTML = ''; return; }
    const V = G.voteInfo(), jb = j => j ? JOBS[j] ? JOBS[j].icon + ' ' + esc(JOBS[j].name) : '' : '🎲 랜덤';
    const rows = [{ id: G.nid, name: this.name, persona: this.persona, job: this.job, ph: G.phase === 'game' && !G.practice ? 'game' : 'menu', me: 1, H: G.isHost(), pg: NET.pingMe() }, ...list.map(r => ({ id: r.id, name: r.name, persona: r.persona, job: r.job, ph: r.ph, H: G.isRemoteHost(r), pg: NET.pingOf(r.peer) }))];
    el.innerHTML = rows.map(r => { const vs = (V.tally[r.id] || []).length, mine = G.myVote && G.myVote[0] === r.id, canV = V.can && !r.H && !G.isHost();
      return '<div class="prow' + (r.me ? ' me' : '') + '">' + mcfmt('§x' + PERSONAS[r.persona].color + '■ ') + (r.H ? '👑 ' : '') + '<b>' + esc(r.name) + '</b>' + (r.me ? ' <small>(나)</small>' : '') + ' <small>' + jb(r.job) + ' · ' + (r.ph === 'game' ? '경기 중' : '로비') + '</small> ' + NET.pingHTML(r.pg)
        + (canV ? '<button class="mcbtn pvote' + (mine ? ' on' : '') + '" data-vote="' + esc(r.id) + '" title="' + (mine ? '투표 취소' : (r.me ? '나를' : esc(r.name) + ' 님을') + ' 방장으로 투표') + '">👑 ' + (mine ? '투표함' : '투표') + (vs ? ' ' + vs + '/' + V.need : '') + '</button>' : '') + '</div>'; }).join('')
      + (!list.length ? '<small>아직 같은 방에 아무도 없어요. 이 페이지를 공유한 사람이 같은 방 코드로 들어오면 여기에 표시돼요.</small>'
        : '<small class="pvnote">' + (V.can ? (G.isHost() ? '👑 내가 방장이에요 · 방장이 잠수면 다른 사람들이 투표로 방장을 넘길 수 있어요' : '방장이 잠수면 👑 투표 · 방장을 뺀 ' + (V.n - 1) + '명 중 ' + V.need + '명이 같은 사람을 찍으면 방장이 넘어가요 (' + G.VOTE_MS / 1000 + '초 동안 유효)') : '방장 이전 투표는 ' + G.VOTE_MIN + '명 이상일 때 할 수 있어요') + '</small>');
    for (const b of el.querySelectorAll('[data-vote]')) b.onclick = () => { AU.init(); AU.sfx('click'); G.vote(b.dataset.vote); this.plistDraw(); };
  },
  // 투표가 열려 있으면 오른쪽 아래 작은 알림 (로비 · 경기 중, 사용자 요청: 거슬리지 않게)
  votePop() {
    let el = $('hvPop'); const V = NET.mode !== 'off' ? G.voteInfo() : null, ids = V ? Object.keys(V.tally) : [];
    if (!V || !V.can || !ids.length) { if (el) el.classList.add('hide'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'hvPop'; el.className = 'hide'; document.body.appendChild(el); el.onclick = e => { const b = e.target.closest('[data-vote]'); if (!b) return; AU.init(); AU.sfx('click'); G.vote(b.dataset.vote); el._k = null; this.votePop(); }; }
    const tgt = ids.sort((a, b) => V.tally[b].length - V.tally[a].length)[0], L = V.tally[tgt], left = Math.max(0, Math.ceil((G.VOTE_MS - (Date.now() - Math.min(...L.map(x => x[1])))) / 1000));
    const mine = G.myVote && G.myVote[0] === tgt, can = !G.isHost() && !mine, locked = !!document.pointerLockElement;
    const k = tgt + L.length + V.need + left + mine + can + locked + G.phase; el.classList.remove('hide'); if (k === el._k) return; el._k = k;
    el.innerHTML = '<span class="hvt">👑 방장 이전 투표</span><span class="hvb"><b>' + esc(tgt === G.nid ? '나' : G.plainName(tgt)) + '</b> ' + L.length + '/' + V.need + '표 · ' + left + '초</span>'
      + (mine ? '<small>✔ 투표했어요</small>' : !can ? '<small>' + (G.isHost() ? '내가 방장이에요' : '') + '</small>' : locked ? '<small>' + (this.mobile ? '☰' : 'Esc') + ' → 호스트 설정에서 투표</small>' : '<button class="mcbtn" data-vote="' + esc(tgt) + '">찬성</button>');
  },
  // ESC → 호스트 설정 → 방장 이전 투표 (경기 중에도)
  voteDraw() {
    const el = this.voteBox; if (!el) return; const V = G.voteInfo(), rows = [{ id: G.nid, name: this.name, me: 1, H: G.isHost(), pg: NET.pingMe() }, ...[...G.remotes.values()].map(r => ({ id: r.id, name: r.name, H: G.isRemoteHost(r), pg: NET.pingOf(r.peer) }))];
    const k = rows.map(r => r.id + r.H + (V.tally[r.id] || []).length + r.pg).join() + (G.myVote && G.myVote[0]) + V.can; if (k === el._k) return; el._k = k;
    el.innerHTML = '<p>' + (!V.can ? '방장 이전 투표는 ' + G.VOTE_MIN + '명 이상 있는 방에서만 할 수 있어요' : G.isHost() ? '👑 지금 내가 방장이에요' : '방장이 잠수면 새 방장으로 할 사람을 찍어요 · 방장을 뺀 ' + (V.n - 1) + '명 중 ' + V.need + '명이 같은 사람을 찍으면 넘어가요') + '</p>'
      + rows.map(r => { const vs = (V.tally[r.id] || []).length, mine = G.myVote && G.myVote[0] === r.id, ok = V.can && !r.H && !G.isHost();
        return '<button class="mcbtn' + (mine ? ' on' : '') + (ok ? '' : ' dis') + '" data-vote="' + esc(r.id) + '">' + (r.H ? '👑 ' : '') + esc(r.name) + (r.me ? ' (나)' : '') + (r.H ? ' · 방장' : vs ? ' · ' + vs + '/' + V.need + '표' : '') + (mine ? ' · ✔ 투표함' : '') + ' ' + NET.pingHTML(r.pg) + '</button>'; }).join('');
    for (const b of el.querySelectorAll('[data-vote]')) b.onclick = () => { if (b.classList.contains('dis')) return; AU.sfx('click'); G.vote(b.dataset.vote); el._k = null; this.voteDraw(); };
  },
  async connect() { if (!DEV.on && !SITE.p2pNow()) { NET.disconnect(); NET.status = '🔒 P2P 멀티플레이 꺼짐 · ⚙️ 설정에서 켤 수 있어요 (연습 모드는 가능)'; this.menuDirty = true; return; } if (DEV.on) { NET.disconnect(); NET.status = '🛠 개발 도구: 오프라인 (연습 모드만)'; this.menuDirty = true; return; } NET.status = '연결 중…'; this.menuDirty = true; G.hov = G.myVote = null; CHEAT.reset(); G.remotes.clear(); G.rmobs.clear(); await NET.connect(this.room); this.menuDirty = true; },
  enter(practice, botJobs) {
    if (!practice && this.job && NET.mode !== 'off' && this.takenJobs()[this.job]) { this.toast('이미 <b>' + esc(this.takenJobs()[this.job]) + '</b> 님이 쓰고 있는 능력이에요 · 능력을 바꿔 주세요 (한 능력당 1명)'); this.menuDirty = true; return; }
    document.body.classList.toggle('practice', !!practice || DEV.on);
    if (!this.job || !JOBS[this.job]) { this.job = this.randomJob(); this.jobT = Date.now(); } /* 🎲 랜덤 */ if (this.JP) this.jobPickClose(); AU.init(); this.name = ($('nick').value || this.name).slice(0, 16); this.save();
    if (!this.jobT) this.jobT = Date.now();
    this.resetInput();
    if (practice) CHEAT.reset(); CHEAT.f = {};
    G.practice = practice; G.winCut = null; G.bots = []; G.mobs = []; G.arrows = []; G.drops = []; G.chains = []; G.vigs = []; G.match = false; G.kills = {};
    if (practice) { NET.disconnect(); NET.status = '연습 모드'; G.remotes.clear(); G.rmobs.clear(); }
    G.resetWorld();
    const me = new Player(G.nid, this.name, this.persona, this.job); me.skin = this.skinName; G.me = me; me.respawn();
    if (practice) {
      // 봇전 설정 화면: the chosen job per bot. Dev tool (devPlay): botCount random jobs other than mine
      const pool = JOB_ORDER.filter(j => j !== this.job).sort(() => Math.random() - .5);
      const jobs = botJobs && botJobs.length ? botJobs.filter(j => JOBS[j]) : Array.from({ length: this.botCount }, (_, i) => pool[i % pool.length]); this.botCount = jobs.length;
      for (let i = 0; i < jobs.length; i++) { const b = new Player('bot' + i, this.botName(i), randi(0, 4), jobs[i], true); b.skin = BOT_SKINS[i % BOT_SKINS.length]; b.pad = (me.pad + 1 + i) % 4; b.respawn(); G.bots.push(b); }
      G.match = true; G.matchT0 = Date.now(); G.winShown = false;
    }
    G.phase = 'game'; $('menu').classList.add('hide'); $('hud').classList.remove('hide'); this.layout();
    this.buildHotbar(); this.chat('§e[' + JOBS[this.job].name + '] §f직업으로 입장했습니다. ' + (practice ? '봇 ' + this.botCount + '명과 대전합니다.' : '바닥의 색 콘크리트 위에서 §e' + (this.mobile ? '[스폰]' : '[E]') + '§f로 스폰포인트를 찍을 수 있어요.'));
    if (!practice) { this.chat('§7메뉴(' + (this.mobile ? '☰' : 'Esc') + ') → 방장이 "게임 시작"을 누르면 모두의 사망 수가 초기화되고 15분 경기가 시작돼요. 경기 중에 들어온 사람은 관전, 끝나면 다시 자유대전이에요.'); if (!G.match) this.title('§b자유대전 모드', '§7게임 시작을 기다리는 중...'); }
    if (!this.mobile) this.lock();
  },
  resetInput() { this.paused = false; this.keys = {}; this.mouse.l = this.mouse.r = false; Object.assign(this.touch, { f: 0, s: 0, use: false, jump: false, sprint: false, attackHold: false, sneak: false }); this.sneakToggle = false; this.sprintW = false; const ts = $('tSneak'); if (ts) ts.classList.remove('lock'); const j = $('joy'); if (j) j.style.display = 'none'; if (this.chatOpen) this.closeChat(); if (this.resetTouch) this.resetTouch(); if (this.closeMenu) this.closeMenu(); },
  toLobby() {
    this.resetInput();
    G.phase = 'menu'; G.me = null; G.bots = []; G.mobs = []; G.arrows = []; G.match = false; G.winCut = null; AU.loop('360song', false);
    $('pause').classList.add('hide'); $('hud').classList.add('hide'); $('menu').classList.remove('hide'); if (this.JP) this.jobPickClose(); else this.jobInfoClose(); this.job = this.jobSel && JOBS[this.jobSel] ? this.jobSel : null; this.page(DEV.on ? 'dev' : 'home'); if (DEV._up) DEV.sync(); this.layout();
    if (document.exitPointerLock) document.exitPointerLock();
    try { navigator.keyboard && navigator.keyboard.unlock(); } catch (x) { } if (!this.mobile && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { }); if (!this.mobile) SITE.toParent({ t: 'unfs' });
    if (G.practice) { G.practice = false; this.connect(); }
  },
  openSettings() { this.modeSync(); $('pP2P').checked = SITE.p2pNow(); document.body.classList.add('setmenu'); $('pause').classList.remove('hide'); this.mcPage('set'); },
  // Minecraft-style options: every row becomes one stone button — toggles read "이름: 켜짐", choices cycle on click, sliders fill the button
  mcPause() {
    const pct = new Set(['vol', 'vSfx', 'vAb']);
    for (const lb of document.querySelectorAll('#pause .inner > label')) {
      const inp = lb.querySelector('input,select'); if (!inp) continue;
      const name = [...lb.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
      const nm0 = inp.id === 'sens' ? (this.mobile ? '터치 감도' : '마우스 감도') : null;
      const sp = document.createElement('span'); sp.className = 'mcl'; lb.prepend(sp); [...lb.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); });
      lb.classList.add('mcw'); const kind = inp.tagName === 'SELECT' ? 'sel' : inp.type === 'range' ? 'rng' : 'chk'; if (kind === 'rng') lb.classList.add('mcr');
      const show = () => { let v; if (kind === 'chk') v = inp.checked ? '켜짐' : '꺼짐'; else if (kind === 'sel') v = inp.options[inp.selectedIndex] ? inp.options[inp.selectedIndex].text : ''; else { const x = +inp.value; v = pct.has(inp.id) ? Math.round(x * 100) + '%' : inp.step && +inp.step < 1 ? x.toFixed(2) : String(Math.round(x)); }
        sp.textContent = (nm0 || name) + ': ' + v; lb.classList.toggle('dis', !!inp.disabled); };
      inp.addEventListener('input', show); inp.addEventListener('change', show);
      if (kind === 'sel') lb.addEventListener('click', e => { if (inp.disabled || e.target === inp) return; e.preventDefault(); inp.selectedIndex = (inp.selectedIndex + 1) % inp.options.length; inp.dispatchEvent(new Event('change', { bubbles: true })); show(); try { AU && AU.click && AU.click(); } catch (_) { } });
      lb._mcShow = show; show();
    }
    // staged screens like Minecraft: 게임 메뉴 -> 설정... -> 화면 설정... / 조작 설정... ; 완료 is pinned at the bottom and goes back one step
    const inner = document.querySelector('#pause .inner'); const mid = document.createElement('div'); mid.className = 'pmid'; const grid = document.createElement('div'); grid.className = 'pgrid'; mid.appendChild(grid);
    inner.insertBefore(mid, $('pClose')); inner.appendChild($('pClose'));
    const byIn = id => { const e = $(id); return e && (e.closest('label') || e); };
    const nav = (txt, pg, cls) => { const b = document.createElement('button'); b.className = 'mcbtn' + (cls ? ' ' + cls : ''); b.textContent = txt; b.onclick = () => this.mcPage(pg); return b; };
    $('help2').remove(); $('pHelp').remove(); // 조작법 is gone: the key list lives in 조작 설정
    const sensL = byIn('sens'); if (sensL && sensL._mcShow) { sensL.dataset.nm = 1; }
    const kbBox = []; if (!this.mobile) { for (const [a, nm] of this.BINDS) { const bt = document.createElement('button'); bt.className = 'mcbtn mckb pconly'; bt.dataset.act = a; bt.onclick = () => this.kbAsk(bt); kbBox.push(bt); }
      const rs = document.createElement('button'); rs.className = 'mcbtn pconly'; rs.textContent = '키 설정 초기화'; rs.onclick = () => { localStorage.removeItem('apvp_keys'); this.kbLoad(); this.kbShow(); }; kbBox.push([rs, 'pfull']); }
    // 랜덤블록처럼 간단하게: 게임 메뉴는 돌아가기 · 능력 바꾸기 · 경기 설정 · 시점 · 설정 · 로비 · 바탕화면만, 나머지는 한 단계 안쪽
    const jobNav = this.pjNav = nav('능력 바꾸기...', 'main'); jobNav.onclick = () => { if (!G.match || CHEAT.ok()) this.pauseJobs(); };
    const specB = this.specBtn = document.createElement('button'); specB.className = 'mcbtn'; specB.onclick = () => this.toggleSpec();
    $('pView').onclick = () => { R.third = (R.third + 1) % 3; this.mcRefresh(); };
    $('pView').classList.add('gameonly'); $('pStart').textContent = '게임 시작'; $('pLobby').textContent = DEV.on ? '개발 도구로 돌아가기' : '로비로 돌아가기';
    const infoB = nav('내 능력 보기...', 'main'); infoB.onclick = () => { if (G.me) this.jobInfo(G.me.job); }; // 경기 중 · 봇전에서도 지금 능력의 설명과 시범
    this.PAGES = {
      // [게임으로 돌아가기] / [내 능력 보기] / [게임 시작] / [관전하기][능력 바꾸기] / [호스트 설정][설정] / [로비로 돌아가기] (사용자 배치)
      main: { t: '게임 메뉴', up: null, el: [[$('pResume'), 'pfull'], [infoB, 'pfull gameonly'], [$('pStart'), 'pfull'], specB, jobNav, nav('호스트 설정...', 'match', 'gameonly'), nav('설정...', 'set'), [$('pLobby'), 'pfull']] },
      log: { t: '채팅 로그', up: null, /* 채팅창 📜로만 열고, 닫으면 바로 게임으로 (사용자 요청: ESC 메뉴에는 없음) */ el: [CHLOG.page()] },
      match: { t: '호스트 설정', up: 'main', el: [byIn('pMode'), byIn('pUniq'), byIn('pGod'), byIn('pNoAI'), byIn('pNoCd'), [this.voteNav = nav('👑 방장 이전 투표...', 'vote'), 'pfull'], [CHEAT.btn(), 'pfull']] },
      ...CHEAT.pages(nav),
      vote: { t: '방장 이전 투표', up: 'match', el: [[this.voteBox = Object.assign(document.createElement('div'), { id: 'pVote' }), 'pfull']] },
      set: { t: '설정', up: 'main', el: [[$('pView'), 'pfull'], byIn('pP2P'), nav('볼륨 설정...', 'sound'), nav('화면 설정...', 'video'), nav('조작 설정...', 'ctrl'), nav('리소스팩...', 'pack'), nav('조작법 · 규칙...', 'help'), [$('pDeskX'), 'pfull gameonly']] },
      pack: { t: '리소스팩', up: 'set', el: [[$('packBox'), 'pfull']] },
      help: { t: '조작법 · 규칙', up: 'set', el: [[$('helpBox'), 'pfull']] },
      sound: { t: '볼륨 설정', up: 'set', el: [[byIn('vol'), 'pfull'], byIn('vSfx'), byIn('vAb')] },
      video: { t: '화면 설정', up: 'set', el: [byIn('pFov'), byIn('pRes'), byIn('pHp'), byIn('pBob'), byIn('pDeath'), byIn('pLock'), $('pWinMode')] },
      ctrl: { t: '조작 설정', up: 'set', el: [[sensL, this.mobile ? '' : 'pfull'], byIn('pAssist'), byIn('pCtl'), byIn('pMove'), byIn('pSneakM'), $('pEdit'), ...kbBox] },
    };
    for (const k in this.PAGES) this.PAGES[k].el = this.PAGES[k].el.map(e => { const [el, cls] = Array.isArray(e) ? e : [e]; if (!el) return null; if (cls) el.classList.add(...cls.split(' ')); el.dataset.pg = k; grid.appendChild(el); return el; }).filter(Boolean);
    for (const el of [...inner.children]) if (el !== mid && el !== $('pClose') && el !== $('pTitle')) el.remove(); // nothing left outside the pages
    $('pClose').onclick = () => { const P = this.PAGES[this.pg]; const top = document.body.classList.contains('setmenu') ? 'set' : 'main'; if (!P || this.pg === top) { if (top === 'set') this.closeSettings(); else this.resume(); } else if (P.up) this.mcPage(P.up); else this.resume(); };
  },
  mcPage(pg) { CHEAT.onPage(pg); this.pg = pg; const P = this.PAGES[pg]; $('pTitle').textContent = P.t; for (const k in this.PAGES) for (const el of this.PAGES[k].el) el.classList.toggle('pon', k === pg);
    const top = document.body.classList.contains('setmenu') ? 'set' : 'main'; $('pClose').classList.toggle('phide', pg === 'main'); $('pClose').textContent = '완료'; this.mcRefresh(); const g = document.querySelector('#pause .pgrid'); if (g) g.scrollTop = 0; if (pg === 'log') CHLOG.draw(true); },
  mcRefresh() { for (const lb of document.querySelectorAll('#pause .mcw')) if (lb._mcShow) lb._mcShow(); this.kbShow();
    const v = $('pView'); if (v) v.textContent = '시점: ' + ['1인칭', '3인칭 (뒤)', '3인칭 (앞)'][R.third | 0];
    if (this.voteBox && this.pg === 'vote') this.voteDraw();
    CHEAT.refresh(); const jlk = G.match && !CHEAT.ok();
    const jn = this.pjNav; if (jn) { jn.classList.toggle('dis', !!jlk); jn.textContent = jlk ? '능력 바꾸기 (경기 중에는 못 바꿔요)' : '능력 바꾸기...'; jn.title = jlk ? '경기 시작 전(사망 수를 세지 않는 동안)에만 바꿀 수 있어요' : ''; }
    { const st = $('pStart'), host = G.isHost(), end = G.match && !G.practice, hostGo = !G.match && !G.practice && host; if (st) { st.classList.toggle('hostgo', hostGo); st.classList.toggle('dis', !G.practice && !host); st.innerHTML = end ? (host ? '<span class="hgi">👑</span> 게임 종료 <span class="hgi">■</span>' : '게임 종료 (방장만)') : hostGo ? '<span class="hgi">👑</span> 게임 시작 <span class="hgi">▶</span>' : !G.practice && !host ? '게임 시작 (방장만)' : '게임 시작'; st.title = end ? '경기를 끝내고 자유대전 모드로 돌아가요 (탈락·관전하던 사람도 다시 참가)' : hostGo ? '방장인 내가 눌러서 모두의 경기를 시작해요 (사망 수 초기화 · 이후 능력 변경 불가)' : ''; } } // 방장에게 게임 시작/종료 강조
    const sb = this.specBtn, me = G.me; if (sb && me) { const out = G.match && (me.deaths >= 11 || me.lateSpec); sb.textContent = me.spectator ? (out ? (me.lateSpec ? '관전 중 (경기 끝나면 참가)' : '관전 중 (탈락)') : '관전 끝내기') : '관전하기'; sb.classList.toggle('dis', !!(me.spectator && out)); }
    if (this.JP && this.JP.now && jlk) this.jobPickClose(); }, // the match started while 능력 바꾸기 was open
  // 관전하기: fly around and watch (nobody can hit you). 관전 끝내기 = back at the spawn pad (not after being knocked out of a match)
  toggleSpec() { const me = G.me; if (!me || G.phase !== 'game') return; if (me.spectator) { if (G.match && (me.deaths >= 11 || me.lateSpec)) return; me.spectator = false; me.respawn(); this.chat('§7관전을 끝냈어요'); } else { SK.onDeath(me); me.spectator = true; me.alive = true; me.hp = me.maxHp(); me.vx = me.vy = me.vz = 0; this.chat('§7관전 중 · 메뉴에서 관전 끝내기'); if (G.match) G.checkWin(); } this.resume(); },
  kbShow() { for (const bt of document.querySelectorAll('#pause .mckb')) { const a = bt.dataset.act; const nm = this.BINDS.find(x => x[0] === a)[1]; const c = this.kb[a]; const dup = c && Object.entries(this.kb).some(([k, v]) => k !== a && v === c);
    bt.innerHTML = this.kbWait === bt ? '<span style="color:#ffff60">&gt; ' + nm + ': 키를 누르세요 &lt;</span>' : '<span>' + nm + ': <span style="color:' + (dup ? '#ff5555' : '#fff') + '">' + this.keyName(c) + '</span></span>'; } },
  // MC style: click a binding, then press any key or mouse button (Esc = 없음 / cancel)
  kbAsk(bt) { if (this.kbWait) return; this.kbWait = bt; this.kbShow();
    const done = c => { removeEventListener('keydown', kd, true); removeEventListener('mousedown', md, true); setTimeout(() => { this.kbWait = null; this.kbShow(); }, 0); if (c !== undefined) { this.kb[bt.dataset.act] = c; this.kbSave(); } this.keys = {}; };
    const kd = e => { e.preventDefault(); e.stopPropagation(); done(e.code === 'Escape' ? '' : e.code); };
    const md = e => { if (e.target === bt && e.button === 0 && !this._kbArm) return; e.preventDefault(); e.stopPropagation(); done('Mouse' + e.button); };
    this._kbArm = false; setTimeout(() => { this._kbArm = true; addEventListener('mousedown', md, true); }, 0); addEventListener('keydown', kd, true); },
  // ESC → 능력 바꾸기: the lobby's 능력 선택 screen (changeJob swaps it). 바꾸면 스폰 지점에서 새 능력으로 다시 시작 (사망 횟수 그대로)
  pauseJobs() { const me = G.me; if (!me || (G.match && !CHEAT.ok())) return; this.jobPick({ title: '능력 바꾸기', cur: me.job, now: me.job, taken: () => NET.mode !== 'off' ? this.takenJobs() : {}, note: '바꾸면 스폰 지점에서 새 능력으로 다시 시작해요', done: id => this.changeJob(id || this.randomJob(me.job), !id) }); },
  changeJob(id, rnd) {
    const me = G.me; if (!me || !JOBS[id] || id === me.job || G.phase !== 'game') return;
    if (G.match && !CHEAT.ok()) { this.chat('§c경기 중에는 능력을 바꿀 수 없어요 (경기 시작 전에만 가능)'); return; }
    if (me.spectator) { this.chat('§c관전 중에는 능력을 바꿀 수 없어요'); return; }
    SK.onDeath(me); // job leftovers: 360 song, dude 댄스 …
    me.job = id; this.job = id; this.jobSel = rnd ? null : id; this.jobT = Date.now(); me.cds = {}; me.cdLen = {}; me.effects = {}; me.fire = 0; me.vx = me.vy = me.vz = 0; me.fallDist = 0; me.blockT = 0; me.drawT = 0; me.lastAtk = null; me.sel = 0;
    me.giveKit(true); me.updAttr(); me.respawn();
    this.buildHotbar(); this.chat('§e[' + JOBS[id].name + '] §f능력으로 바꿨어요'); if (JOBS[id].uploaded) this.chat('§b' + JOBS[id].name + '§f: 방장이 임의로 업로드한 직업이며, 원활하게 작동되지 않을 수도 있어요');
    this.resume();
  },
  closeSettings() { document.body.classList.remove('setmenu'); $('pause').classList.add('hide'); },
  pause() { if (G.phase !== 'game') return; document.body.classList.remove('setmenu'); setTimeout(() => this.mcPage('main'), 0); this.modeSync(); $('pause').classList.remove('hide'); this.paused = true; this.keys = {}; this.mouse.l = this.mouse.r = false; },
  resume() { if (this.JP) this.jobPickClose(); else this.jobInfoClose(); $('pause').classList.add('hide'); this.paused = false; if (!this.mobile) this.lock(); },
  lock() { const cv = $('cv'); this.keyLock(); try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } },
  keyLock() {
    if (SITE.inFrame) { if (!this.mobile && SITE.autoFs()) SITE.toParent({ t: 'fs', lock: true, auto: 1 }); return; } // the top page goes browser-fullscreen + keyboard lock (Ctrl+W protection); the window keeps its size
    if (this.mobile || !SITE.autoFs() || !(navigator.keyboard && navigator.keyboard.lock)) return;
    const keys = [...new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyT', 'KeyN', 'KeyR', 'KeyQ', 'KeyE', 'KeyF', 'KeyV', 'Tab', 'Space', 'ControlLeft', 'ControlRight', 'Escape', ...Object.values(this.kb || {}).filter(c => !c.startsWith('Mouse'))])];
    const doLock = () => { try { const q = navigator.keyboard.lock(keys); if (q && q.catch) q.catch(() => { }); } catch (e) { } };
    const d = document, el = d.documentElement;
    if (d.fullscreenElement) { doLock(); return; }
    try { const p = el.requestFullscreen && el.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(doLock).catch(() => { }); } catch (e) { }
  },
  // ---------- HUD ----------
  chat(t, user) { const d = document.createElement('div'); d.innerHTML = user ? mcfmt(t.split('§f> ')[0] + '§f> ') + esc(t.split('§f> ').slice(1).join('§f> ')) : mcfmt(t); CHLOG.add(d.innerHTML, user); d.dataset.t = performance.now(); $('chat').appendChild(d); while ($('chat').children.length > 8) $('chat').firstChild.remove(); },
  title(t, s, o = {}) { const fi = (o.fi ?? 10) * 50, st = (o.st ?? 70) * 50, fo = (o.fo ?? 20) * 50; this.titleS = { t0: performance.now(), fi, st, fo }; $('tt').innerHTML = mcfmt(t || ''); $('ts').innerHTML = mcfmt(s || ''); },
  folPop(n, txt, cls) { // 창찬: "+n 팔로워" (or txt, e.g. "출혈이 있다" in red) at a random spot on screen, rising and fading out
    const hud = $('hud'); if (!hud || hud.querySelectorAll('.folpop').length > 30) return;
    const e = document.createElement('div'); e.className = 'folpop' + (cls ? ' ' + cls : ''); e.textContent = txt || '+' + n + ' 팔로워';
    e.style.left = (8 + Math.random() * 78) + '%'; e.style.top = (15 + Math.random() * 60) + '%';
    hud.appendChild(e); setTimeout(() => e.remove(), 1300);
  },
  actionbar(t) { $('actionbar').innerHTML = mcfmt(t); this.abS = performance.now(); this._abArmed = false; },
  hurtFlash() { const h = $('hurt'); h.style.transition = 'none'; h.style.opacity = .55; requestAnimationFrame(() => { h.style.transition = 'opacity .5s'; h.style.opacity = 0; }); },
  buildHotbar() {
    const hb = $('hotbar'); hb.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('div'); s.className = 'slot'; s.innerHTML = '<span class="ic"></span><span class="cnt"></span><span class="cd"></span><span class="dur"><i></i></span><span class="key">' + (i + 1) + '</span><span class="cdn"></span>';
      let lastTap = 0;
      s.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!G.me) return; const now = performance.now(); if (G.me.sel === i && now - lastTap < 350) { G.me.usePress(); } G.me.sel = i; this.equip = 1; lastTap = now; });
      hb.appendChild(s);
    }
  },
  // 관전 핫바 (랜덤블록 #rbSpecBar처럼): 경기에 있는 플레이어 머리, 누르거나 숫자 키 = 그 플레이어에게 이동. 9명 넘으면 9번 칸 = 다음 페이지
  specPage: 0,
  specList() { const me = G.me; return G.players().filter(p => p !== me && !p.spectator && p.alive !== false); },
  specSlots() { const L = this.specList(); if (L.length <= 9) { this.specPage = 0; return { items: L, more: false, pages: 1 }; } const pages = Math.ceil(L.length / 8); this.specPage %= pages; return { items: L.slice(this.specPage * 8, this.specPage * 8 + 8), more: true, pages }; },
  specJump(i) { const me = G.me; if (!me || !me.spectator) return; const S = this.specSlots(); if (S.more && i === 8) { this.specPage = (this.specPage + 1) % S.pages; this._sbs = ''; return; }
    const p = S.items[i]; if (!p) return; me.x = me.px = p.x; me.y = me.py = p.y; me.z = me.pz = p.z; me.yaw = p.yaw || 0; me.pitch = p.pitch || 0; me.vx = me.vy = me.vz = 0; this.specAt = p.id; this._sbs = ''; this.actionbar('§7' + p.name + ' 님에게 이동했어요'); },
  specBar(me) {
    const on = !!(me && me.spectator); document.body.classList.toggle('apspec', on); if (!on) { this._sbs = ''; return; }
    const S = this.specSlots(); const sig = S.items.map(p => p.id + SKIN.state(p.skin)).join('|') + '/' + this.specAt + '/' + S.more + this.specPage; if (sig === this._sbs) return; this._sbs = sig;
    let h = ''; for (let i = 0; i < 9; i++) { const p = S.items[i];
      if (S.more && i === 8) h += '<div class="slot spg" data-si="8" title="다음 페이지">▶<small>' + (this.specPage + 1) + '/' + S.pages + '</small></div>';
      else h += '<div class="slot' + (p && p.id === this.specAt ? ' sel' : '') + '" data-si="' + i + '"' + (p ? ' title="' + esc(p.name) + '"><img src="' + RUI.headURL(p) + '"><span class="key">' + (i + 1) + '</span>' : '>') + '</div>'; }
    $('specBar').innerHTML = '<div class="sbn">' + (S.items.length ? '👁 관전 중 · 머리를 누르면 그 플레이어에게 이동' : '👁 관전 중 · 경기에 있는 플레이어가 없어요') + '</div><div class="sbh">' + h + '</div>';
  },
  drawHearts(me) {
    const cv = $('heartsC'); const max = me.maxHp(), hp = me.hp > 0 ? Math.ceil(me.hp) : 0; /* rounded up like MC: alive = at least half a heart */ const n0 = Math.ceil(max / 2), ab = Math.ceil(me.st.abs || 0), n = n0 + Math.ceil(ab / 2); /* ab: 흡수 보호막 = 노란 하트 */ const rows = Math.ceil(n / 10);
    const key = Math.ceil(hp) + '/' + ab + '/' + max + '/' + me.eff('poison') + '/' + (me.hurtTime > 0 ? 1 : 0) + '/' + (G.tick >> 2 & 1) * (hp <= 4 ? 1 : 0); if (key === this._hk) return; this._hk = key;
    const S = this.mobile ? 2 : 3, P = 8; cv.width = 10 * P * S + S; cv.height = (rows * (P + 1) + 1) * S; const g = cv.getContext('2d');
    const H = ['.XX.XX.', 'XrwXrrX', 'XwrrrrX', 'XrrrrrX', '.XrrrX.', '..XrX..', '...X...'];
    const red = me.eff('poison') ? '#8A9A1E' : '#E01818';
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 10), col = i % 10; const ox = col * P * S, oy = (rows - 1 - row) * (P + 1) * S + ((hp <= 4 && (G.tick + i) % 4 < 2) ? -S : 0);
      const au = i >= n0, v = au ? clamp(ab - (i - n0) * 2, 0, 2) : clamp(hp - i * 2, 0, 2);
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const c = H[y][x]; if (c === '.') continue; let f;
        if (c === 'X') f = me.hurtTime > 0 ? '#fff' : '#111';
        else { const filled = v >= 2 || (v >= 1 && x <= 3); f = filled ? (au ? (c === 'w' ? '#FFF6B0' : '#F0C020') : c === 'w' ? '#FFB0B0' : red) : au ? '#3a3010' : '#3a1010'; }
        g.fillStyle = f; g.fillRect(ox + x * S, oy + y * S, S, S);
      }
    }
  },
  // on fire: MC first-person fire (same as 랜덤블록 RUI.fireOv): two flame sprites in the bottom 30 %, tilted -5 / +5 deg, under the HUD.
  // Pack on: the vanilla block/fire_0 strip (fetched with the item textures), one frame per tick; off: a drawn fire sprite
  fireOv(me) {
    const on = me.fire > 0 && me.alive && !me.spectator && !R.third; let el = this._fov;
    if (!el) { if (!on) return; el = this._fov = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;display:none'; el.innerHTML = '<i></i><i></i>'; const H = $('hud'); H.insertBefore(el, H.firstChild); }
    el.style.display = on ? '' : 'none'; if (!on) return;
    const src = PACK.on && PACK.data && PACK.data.itex && PACK.data.itex['block/fire_0'];
    if (this._fovSrc !== (src || 'x')) { this._fovSrc = src || 'x';
      const set = (url, n) => { for (const [i, f] of [...el.children].entries()) f.style.cssText = 'position:absolute;bottom:-2.5vw;width:50vw;height:30vh;transform-origin:50% 100%;opacity:.9;image-rendering:pixelated;background:url(' + url + ') 0 0/100% ' + n * 100 + '% no-repeat;' + (i ? 'right:0;transform:rotate(5deg) scaleX(-1)' : 'left:0;transform:rotate(-5deg)') + (n > 1 ? ';animation:apFireA ' + (n - 1) * .05 + 's steps(' + (n - 1) + ') infinite' : '');
        if (n > 1 && !document.getElementById('apFireK')) { const s = document.createElement('style'); s.id = 'apFireK'; s.textContent = '@keyframes apFireA{to{background-position:0 100%}}'; document.head.appendChild(s); } };
      if (src) createImageBitmap(src).then(b => set(URL.createObjectURL(src), Math.max(1, Math.round(b.height / b.width)))).catch(() => { });
      else { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); for (let x = 0; x < 16; x++) { const h = 6 + Math.sin(x * 1.3) * 3 + Math.random() * 4; for (let y = 0; y < 16; y++) if (y > 16 - h) { g.fillStyle = y > 16 - h * .5 ? '#ff7814' : '#ffd23c'; g.fillRect(x, y, 1, 1); } } set(c.toDataURL(), 1); } }
  },
  burnFx() { // flames on every burning body (others: presence flag 64) - local particles, so everyone sees them without extra traffic
    if (G.tick === this._bfT) return; this._bfT = G.tick; if (G.tick % 2) return;
    for (const p of G.players()) { if (!p || p.spectator || p.alive === false) continue; const burning = p.local ? p.fire > 0 : p.burning; if (!burning) continue; if (p === G.me && !R.third) continue; G.particles('burn', p.x, p.y, p.z, 2); }
  },
  // 높이 읽기 (offsetHeight는 읽을 때마다 레이아웃을 다시 계산하게 함): ResizeObserver가 바뀔 때만 알려 줌. now = 방금 내용을 바꿨으니 바로 읽기
  hOf(el, now) {
    if (!window.ResizeObserver) return el.offsetHeight; if (!this._ro) this._ro = new ResizeObserver(L => { for (const e of L) e.target._oh = e.target.offsetHeight; });
    if (!el._ro) { el._ro = true; this._ro.observe(el); } return now || el._oh === undefined ? (el._oh = el.offsetHeight) : el._oh;
  },
  hud(dt) {
    const me = G.me; if (!me) return; const now = performance.now();
    this.fireOv(me); this.burnFx();
    document.body.classList.toggle('apwin', !!G.winCut); // 승리 컷씬: 제목·이름표 말고 HUD 숨김
    this.drawHearts(me); this.specBar(me);
    { const el = $('mtimer'), on = G.match && G.matchT0 && !G.winCut && !G.winShown; el.style.display = on ? '' : 'none'; if (on) { const left = Math.max(0, G.MATCH_MS - (Date.now() - G.matchT0)), sec = Math.ceil(left / 1000), t = '⏱ ' + (sec / 60 | 0) + ':' + String(sec % 60).padStart(2, '0'); if (el.textContent !== t) el.textContent = t; el.classList.toggle('low', sec <= 60); } } // 경기 남은 시간 (15분)
    TCTL.hotSync(me);
    { const bh = this.hOf($('bottom')), k = bh + ':' + this.mobile; if (k !== this._abk) { this._abk = k; const ab = bh + 18; $('actionbar').style.bottom = ab + 'px'; this._lyb = ab + 26; } }
    { const el = $('jobHud'), h = me.spectator || !me.alive ? '' : SK.jobBadges(me, true); let nw = false; if (el._h !== h) { nw = true; el._h = h; el.innerHTML = h; el.style.display = h ? 'block' : 'none'; } if (el._b !== this._lyb) { el._b = this._lyb; el.style.bottom = this._lyb + 'px'; } const lb = this._lyb + (h ? this.hOf(el, nw) + 4 : 0) + 'px'; if ($('lyrics').style.bottom !== lb) $('lyrics').style.bottom = lb; } // 내 직업 상태 (#jobHud) · 가사는 그 위 // actionbar · 가사는 언제나 하트·핫바 위 (체력 40이면 하트가 2줄)
    // hotbar
    const hb = $('hotbar').children;
    for (let i = 0; i < 9; i++) {
      const s = me.inv[i], el = hb[i]; const D = s ? ITEMS[s.id] : null;
      el.classList.toggle('sel', me.sel === i);
      const ic = D ? ART.iconHTML(s.id) : ''; if (el._ic !== ic) { el._ic = ic; el.children[0].innerHTML = ic; el.title = D ? D.name : ''; }
      { const n = s && (s.count > 1 || D.stack) ? s.count : ''; if (el._n !== n) { el._n = n; el.children[1].textContent = n; } }
      const cd = D && D.group ? me.cdLeft(D.group) : 0; const cl = D && D.group ? me.cdLen[D.group] || 1 : 1; { const v = cd > 0 ? cd / cl * 100 : 0; if (el._cd !== v) { el._cd = v; el.children[2].style.height = v + '%'; } }
      { const n = me.cdSec(D) || ''; if (el._cn !== n) { el._cn = n; el.children[5].textContent = n; } } // 남은 쿨타임(초)
      el.children[3].style.display = s && s.dur !== undefined ? 'block' : 'none'; if (s && s.dur !== undefined) { const f = s.dur / s.max; el.children[3].firstChild.style.width = f * 100 + '%'; el.children[3].firstChild.style.background = f > .5 ? '#3f3' : f > .2 ? '#fd2' : '#f33'; }
    }
    const off = $('offhand'); const oi = me.off ? ART.iconHTML(me.off.id) : ''; off.style.visibility = me.off ? 'visible' : 'hidden'; if (off._ic !== oi) { off._ic = oi; off.firstChild.innerHTML = oi; }
    const sd = me.inv[me.sel]; const sn = sd ? ITEMS[sd.id].name : ''; if (sn !== this._sn) { this._sn = sn; this._snT = now; $('itemname').innerHTML = sd ? itemNameHTML(sd.id) : ''; } $('itemname').style.opacity = now - this._snT < 1500 ? 1 : Math.max(0, 1 - (now - this._snT - 1500) / 500);
    this.equip = Math.max(0, (this.equip || 0) - dt / 150);
    // armed abilities: persistent actionbar (other messages still show first, then it comes back)
    const armed = me.job === 'bilcorner' && !me.spectator ? (me.st.awaken ? '§6쉰팝 모드 §f· 팔로워 : ' + (me.st.fol || 0) + ' 명' : (me.st.follow100 ? '§c' : '§f') + '팔로워 : ' + (me.st.fol || 0) + ' 명') : me.st.spinArmed ? '§d360도 회전 활성화됨' : me.st.grabArmed ? '§a그랩 폭발 활성화됨' : !me.spectator && !me.st.dance && (me.job === 'dude_new' || me.frogs || me.frogF) ? SK.dfBar(me) : null;
    if (armed && (this._abArmed || !this.abS || now - this.abS > 1800)) { if (this._abTxt !== armed || !this._abArmed) { $('actionbar').innerHTML = mcfmt(armed); this._abTxt = armed; } this.abS = now; this._abArmed = true; }
    else if (!armed) this._abArmed = false;
    // attack indicator
    const ch = me.charge(); $('atkind').style.display = ch < 1 && !me.spectator ? 'block' : 'none'; $('atkind').firstChild.style.width = ch * 100 + '%';
    // title
    const T = this.titleS; let op = 0; if (T) { const e = now - T.t0; if (e < T.fi) op = e / T.fi; else if (e < T.fi + T.st) op = 1; else if (e < T.fi + T.st + T.fo) op = 1 - (e - T.fi - T.st) / T.fo; else this.titleS = null; } $('title').style.opacity = op;
    $('actionbar').style.opacity = this.abS && now - this.abS < 2000 ? 1 : this.abS && now - this.abS < 2500 ? 1 - (now - this.abS - 2000) / 500 : 0;
    // chat fade
    for (const c of $('chat').children) { const age = now - +c.dataset.t; c.style.opacity = this.chatOpen ? 1 : age < 9000 ? 1 : Math.max(0, 1 - (age - 9000) / 1000); }
    // effects
    const ef = Object.entries(me.effects).filter(([n]) => EFF[n]); const ek = ef.map(([n, e]) => n + e.amp + (e.t > 72000 ? '∞' : Math.ceil(e.t / 20))).join(); if (ek !== this._ek) { this._ek = ek; $('effects').innerHTML = ef.map(([n, e]) => '<div style="border-color:' + EFF[n][1] + '"><b style="color:' + EFF[n][1] + '">' + EFF[n][0] + (e.amp > 0 ? ' ' + roman(e.amp) : '') + '</b> ' + (e.t > 72000 ? '∞' : Math.floor(Math.ceil(e.t / 20) / 60) + ':' + String(Math.ceil(e.t / 20) % 60).padStart(2, '0')) + '</div>').join(''); }
    // info
    const ik = JOBS[me.job].name + me.deaths + me.spectator + G.match + NET.status + (G.practice ? '' : NET.netLine()) + (me.st.grabArmed ? 1 : 0) + (me.st.spinArmed ? 1 : 0) + Math.max(0, Math.ceil(((me.prot || 0) - G.tick) / 20)); if (ik !== this._ik) { this._ik = ik; $('info').innerHTML = mcfmt('§e' + JOBS[me.job].icon + ' ' + JOBS[me.job].name + '§r  ·  사망 ' + me.deaths + (G.match ? '/10' : '  §b[자유대전]§r') + (me.spectator ? ' §c(관전)' : '') + (me.st.grabArmed ? '  §a[그랩 폭발 준비]' : '') + (me.st.spinArmed ? '  §d[360도 회전 준비]' : '') + (G.tick < (me.prot || 0) ? '  §b[스폰 보호 ' + Math.ceil((me.prot - G.tick) / 20) + '초 · 공격하면 해제]' : '')) + '<br><small>' + esc(G.practice ? '연습 모드 (봇)' : NET.status) + (!G.practice && NET.netLine() ? '<br>' + esc(NET.netLine()) : '') + '</small>'; }
    // pad prompt
    const pr = $('prompt'); if (me.onPad && !me.spectator) { const k = PAD_ORDER.indexOf(me.onPad); pr.style.display = 'block'; pr.innerHTML = me.pad === k ? mcfmt('§a✔ ' + PAD_KO[me.onPad] + ' 스폰포인트') : mcfmt((this.mobile ? '' : '§e[E] ') + '§f' + PAD_KO[me.onPad] + ' 스폰포인트 설정'); pr.onclick = () => this.setSpawn(); } else pr.style.display = 'none';
    $('tSpawn') && ($('tSpawn').style.display = me.onPad && PAD_ORDER.indexOf(me.onPad) !== me.pad ? 'flex' : 'none');
    // crosshair
    const hIt = me.inv[me.sel] && ITEMS[me.inv[me.sel].id], gun = hIt && hIt.use === 'gun'; // 권총 in hand: crosshair even in PE (it fires straight where you look)
    const aimIt = hIt && (hIt.aim || hIt.use === 'crossbow'); // 보는 방향으로 쏘는 능력(ITEMS.aim: 투사체 · 레이저 · 조준 대상) · 쇠뇌: PE 에서도 십자선
    const bowAim = me.drawT > 0 && !me.drawGun; // drawing a bow (랜더마이저 활 …): crosshair in PE too while aiming
    $('cross').style.display = me.spectator || !me.alive || (this.mobile && TCTL.scheme === 'pe' && !gun && !bowAim && !aimIt) ? 'none' : 'block'; // PE touch mode: no crosshair (Bedrock)
    if (G.tick !== this._ct) { this._ct = G.tick; const on = me.spectator ? false : gun || bowAim ?!!SK.aimTarget(me, 80) : !!me.findTarget(this.atkOpt()).t; $('cross').classList.toggle('on', on); }
    // dude 댄스 가사 (mine, above the actionbar)
    { const h = LYR.mine(me), el = $('lyrics'); if (el._h !== h) { el._h = h; el.innerHTML = h; } el.style.display = h ? 'block' : 'none'; }
    // tags (hp above head)
    this.tags();
    if (this.tabOpen) this.drawTab();
    if (this.paused && this.pg === 'vote') this.voteDraw();
    if (this.debug) $('debug').textContent = `XYZ: ${(me.x + MAPDATA.origin[0]).toFixed(2)} / ${(me.y + MAPDATA.origin[1]).toFixed(2)} / ${(me.z + MAPDATA.origin[2]).toFixed(2)}  fps ${this.fps | 0}  ent ${G.players().length + G.mobs.length + G.rmobs.size}`;
  },
  tags() {
    let n = 0; const wrap = $('tags');
    for (const p of G.players()) { // job above every head; hp + bar with the 체력 표시 setting
      const spH = p.spectator && G.me && G.me.spectator; // 관전자끼리는 관전자 이름표도 보임 (머리 위)
      if (p === G.me || (p.spectator && !spH) || p.dcF || (isHid(p) && !G.sameTeam(p.id, G.me.id))) continue; const sc = p.scale || 1; const hp = p.local ? p.hp : p.hp; const mx = p.local ? p.maxHp() : p.maxHp;
      const pr = R.project(p.x, p.y + (spH ? 2.05 * sc : p.h + .35 * sc), p.z); if (!pr || pr.d > 48) continue;
      const glow = p.local ? p.eff('glowing') : p.glowing;
      if (!glow) { const e = G.camPos; const d = { x: p.x - e.x, y: p.y + p.h - e.y, z: p.z - e.z }; const l = Math.hypot(d.x, d.y, d.z); if (G.world.ray(e, { x: d.x / l, y: d.y / l, z: d.z / l }, l - .3)) continue; }
      let el = this.tagPool[n]; if (!el) { el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<u></u><s></s><em></em><span></span><i><b></b></i>'; wrap.appendChild(el); this.tagPool[n] = el; [el._u, el._s, el._em, el._hs, el._hb] = el.children; }
      n++; el.style.display = 'block'; el.classList.toggle('ally', G.sameTeam(p.id, G.me.id)); el.style.transform = `translate(${pr.x}px,${pr.y}px) translate(-50%,-100%) scale(${clamp(8 / pr.d, .55, 1.2)})`;
      { const t = G.dancers.has(p.id) ? LYR.of(p.id) : null, h = t === null ? '' : LYR.html(t), u = el._u; if (u._h !== h) { u._h = h; u.innerHTML = h; } u.style.display = h ? '' : 'none'; } // dude 댄스 가사 above the head
      const J = JOBS[p.job], jt = spH ? '👁 ' + (p.name || '') : J ? J.icon + ' ' + J.name : ''; const em = el._em; if (em.textContent !== jt) em.textContent = jt; em.style.display = jt ? '' : 'none';
      { const bh = spH ? '' : SK.jobBadges(p, false), bs = el._s; if (bs._h !== bh) { bs._h = bh; bs.innerHTML = bh; } bs.style.display = bh ? '' : 'none'; } // 직업 상태 (윤톰맨 자폭 시간 · 젬웬티 표식 …)
      const hs = el._hs, hb = el._hb; hs.style.display = hb.style.display = this.showHp && !spH ? '' : 'none';
      { const t = ((p.local ? G.tick < (p.prot || 0) : p.protF) ? '🛡 ' : '') + (p.alive !== false ? Math.max(1, Math.ceil(hp)) : 0) + ' ❤', w = clamp(p.alive !== false ? Math.max(hp, mx * .03) / mx : 0, 0, 1) * 100; if (hs._t !== t) { hs._t = t; hs.textContent = t; } if (hb._w !== w) { hb._w = w; hb.firstChild.style.width = w + '%'; } } // alive never reads 0 (hp is sent rounded to .1)
    }
    for (let i = n; i < this.tagPool.length; i++) this.tagPool[i].style.display = 'none';
  },
  drawTab() {
    const rows = G.players().map(p => ({ n: p.name, pe: p.persona, j: p.job, d: p.deaths, k: G.kills[p.id] || 0, sp: p.spectator, me: p === G.me, pg: p === G.me ? NET.pingMe() : p.peer ? NET.pingOf(p.peer) : null, H: p === G.me ? G.isHost() : G.isRemoteHost(p) })); const png = NET.mode !== 'off' && !G.practice; const nl = G.practice ? '' : NET.netLine();
    $('tab').innerHTML = '<div class="th">4중인격 PvP' + (G.match ? ' · 경기 중' : ' · 자유 대전') + '</div>' + (nl ? '<div class="th" style="font-size:.85em;opacity:.85">' + esc(nl) + '</div>' : '') + '<table><tr><th>플레이어</th><th>직업</th><th>처치</th><th>사망</th>' + (png ? '<th>핑</th>' : '') + '</tr>' + rows.map(r => '<tr' + (r.me ? ' class="me"' : '') + '><td>' + mcfmt('§x' + PERSONAS[r.pe].color + '[' + PERSONAS[r.pe].name + '] §f') + (r.H && NET.mode !== 'off' && !G.practice ? '👑 ' : '') + esc(r.n) + (r.sp ? ' <small>(관전)</small>' : '') + '</td><td>' + (JOBS[r.j] ? JOBS[r.j].name : '') + '</td><td>' + r.k + '</td><td>' + r.d + '</td>' + (png ? '<td>' + NET.pingHTML(r.pg) + '</td>' : '') + '</tr>').join('') + '</table>';
  },
  setSpawn() { const me = G.me; if (!me || !me.onPad) return; me.pad = PAD_ORDER.indexOf(me.onPad); this.chat('§a' + PAD_KO[me.onPad] + ' 패드에 스폰포인트를 설정했습니다'); AU.sfx('levelup', null, .5); },
  atkOpt() { return this.mobile && this.assist ? this.ASSIST : {}; },
  // Bedrock-style touch attack: hit what is under the finger, else assisted crosshair attack
  tapAttack(x, y) {
    const me = G.me; if (!me) return;
    const pe = TCTL.scheme === 'pe';
    if (this.assist || pe) { const p = G.pickAt(x, y, this.ASSIST.grow) || (pe ? G.pickNear(x, y) : null); if (p) { me.attack(Object.assign({}, this.ASSIST, p)); if (p.target) this.tapMark(x, y); return; } }
    if (pe) { me.swing++; me.swingT = 6; me.attackTimer = 0; AU.sfx('swing', me, .4); return; } // PE: a tap on nothing is just a swing (no crosshair attack)
    me.attack(this.atkOpt());
  },
  tapMark(x, y) { const m = $('tapmark'); m.style.left = x + 'px'; m.style.top = y + 'px'; m.classList.remove('go'); void m.offsetWidth; m.classList.add('go'); },
  // ---------- landscape / fullscreen ----------
  toggleLand() { SITE.setLand(!SITE.land, true); }, // fullscreen + orientation lock: SITE (11e_desk.js)
  layout() {
    if (typeof DESK !== 'undefined' && DESK.active()) { DESK.sync(); return; }
    const rot = G.phase === 'game' && SITE.landCss();
    this.rot = rot; document.body.classList.toggle('rot', rot); document.body.classList.toggle('land', SITE.land);
    const a = $('app'); if (rot) { a.style.width = innerHeight + 'px'; a.style.height = innerWidth + 'px'; a.style.left = innerWidth + 'px'; } else { a.style.width = a.style.height = a.style.left = ''; }
    $('btnLand').classList.toggle('sel', SITE.land);
    $('tLand').classList.toggle('lock', SITE.land);
  },
  pt(e) { return this.rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; },
  // ---------- input ----------
  applyInput(me) {
    const k = this.keys, t = this.touch, i = me.inp;
    if (this.paused || this.chatOpen) { i.f = i.s = 0; i.jump = false; i.use = false; i.sprint = false; return; }
    const kb = this.kb, bound = c => Object.values(kb).includes(c);
    i.f = ((this.kd('fwd') || k.ArrowUp) ? 1 : 0) - ((this.kd('back') || k.ArrowDown) ? 1 : 0) + t.f;
    i.s = ((this.kd('right') || k.ArrowRight) ? 1 : 0) - ((this.kd('left') || k.ArrowLeft) ? 1 : 0) + t.s;
    i.jump = this.kd('jump') || t.jump; i.sneak = this.kd('sneak') || (kb.sneak === 'ShiftLeft' && !!k.ShiftRight) || this.sneakToggle || !!t.sneak;
    i.sprint = this.kd('sprint') || (kb.sprint === 'ControlLeft' && !!k.ControlRight) || (!bound('KeyR') && !!k.KeyR) || this.sprintW || t.sprint || (!!this.sprintLock && i.f > 0);
    if (i.f <= 0) this.sprintW = false;
    i.use = this.mouse.r || t.use;
    { const hs = me.inv[me.sel], hn = hs && ITEMS[hs.id] && ITEMS[hs.id].holdThrow; // holdThrow(정연집합 백학 공격): 오른쪽 클릭을 꾹 누르면 hn틱마다 계속 던짐 (마크 눈덩이처럼 4틱)
      if (this.mouse.r && hn) { this.htN = (this.htN || 0) + 1; if (this.htN >= hn) { this.htN = 0; me.usePress(); } } else this.htN = 0; }
    if (t.attackHold && me.charge() >= 1 && G.tick % 2 === 0) me.attack(this.atkOpt());
  },
  bindInput() {
    const cv = $('cv');
    addEventListener('keydown', e => {
      if (this.kbWait) return;
      if (this.chatOpen) { if (e.code === 'Escape') this.closeChat(); return; }
      if (DESK.hidden()) return; // game window minimised / closed on the virtual desktop
      if (e.target.tagName === 'INPUT') return;
      if (G.phase !== 'game') return;
      if (['Tab', 'Space', 'F3', 'F5', 'ArrowUp', 'ArrowDown'].includes(e.code) || e.ctrlKey || e.metaKey) e.preventDefault();
      if (e.repeat) return;
      this.keys[e.code] = true; const me = G.me;
      if (e.code !== 'Escape' && !this.paused && this.press(e.code)) { e.preventDefault(); return; }
      if (/^Digit[1-9]$/.test(e.code) && me) { if (me.spectator) this.specJump(+e.code[5] - 1); else { me.sel = +e.code[5] - 1; this.equip = 1; } }
      if (e.code === 'F5') R.third = (R.third + 1) % 3;
      if (e.code === 'F3') { this.debug = !this.debug; $('debug').style.display = this.debug ? 'block' : 'none'; }
      if (e.code === 'Enter') { e.preventDefault(); this.openChat(); }
      if (e.code === 'Escape') { if (this.paused && this.PAGES && this.pg && this.PAGES[this.pg] && this.PAGES[this.pg].up) this.mcPage(this.PAGES[this.pg].up); else if (this.paused) this.resume(); else { this.pause(); if (document.exitPointerLock) document.exitPointerLock(); } }
    });
    addEventListener('keyup', e => { if (this.kbWait) return; this.keys[e.code] = false; this.release(e.code); });
    addEventListener('blur', () => { this.keys = {}; this.mouse.l = this.mouse.r = false; });
    // ask before leaving mid-game (accidental Ctrl+W / back gesture)
    addEventListener('beforeunload', e => { if (G.phase === 'game') { e.preventDefault(); e.returnValue = ''; return ''; } });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.phase === 'game' && !this.chatOpen && !this.mobile && !RECON.on) this.pause(); });
    cv.addEventListener('mousedown', e => {
      if (G.phase !== 'game' || this.mobile) return; AU.init();
      if (!document.pointerLockElement) { this.lock(); return; }
      const c = 'Mouse' + e.button; this.keys[c] = true; this.press(c);
    });
    addEventListener('mouseup', e => { const c = 'Mouse' + e.button; this.keys[c] = false; this.release(c); });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (!document.pointerLockElement || !G.me || this.paused) return; this.look(e.movementX, e.movementY, .0022); });
    // Ctrl+wheel / Ctrl +,-,0 would zoom the page: in game they are blocked and the wheel still scrolls the hotbar (Ctrl = sprint)
    addEventListener('wheel', e => { if (G.phase !== 'game' || !G.me) return; if (e.ctrlKey) e.preventDefault(); if (this.paused) return; G.me.sel = (G.me.sel + (e.deltaY > 0 ? 1 : 8)) % 9; this.equip = 1; }, { passive: false });
    addEventListener('keydown', e => { if (G.phase === 'game' && (e.ctrlKey || e.metaKey) && ['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0'].includes(e.code)) e.preventDefault(); }, { capture: true });
    $('pauseBtn').onclick = () => this.pause();
    $('btnLand').onclick = () => { AU.init(); this.toggleLand(); };
    SITE.onLand.push(() => this.layout()); SITE.autoLand(); // 모바일: 처음 터치하면 가로 전체화면
    addEventListener('resize', () => this.layout()); addEventListener('orientationchange', () => setTimeout(() => this.layout(), 200));
    document.addEventListener('fullscreenchange', () => this.layout()); document.addEventListener('webkitfullscreenchange', () => this.layout());
    $('chatbar').addEventListener('submit', e => { e.preventDefault(); this.sendChat(); });
    $('chatTo').addEventListener('change', e => { WHIS.pick(e.target.value); $('chatin').focus(); });
    $('chatL').addEventListener('click', e => { e.preventDefault(); CHLOG.open(); });
    $('chatX').addEventListener('click', e => { e.preventDefault(); this.closeChat(); });
    for (const ev of ['pointerdown', 'touchstart', 'keyup']) $('chatbar').addEventListener(ev, e => e.stopPropagation(), { passive: true });
    $('chatbar').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') this.closeChat(); });
    this.bindTouch();
  },
  look(dx, dy, k) { const me = G.me; if (!me || me.st.pulled || me.st.frz > G.tick) return; const zs = this.sens * (R.zoomS || 1); me.yaw += dx * k * zs; me.pitch = clamp(me.pitch + dy * k * zs, -Math.PI / 2 + .01, Math.PI / 2 - .01); },
  openChat() { if (NET.mode === 'off') { this.chat('§7(연습 모드에서는 채팅이 혼자 보여요)'); } this.chatOpen = true; document.body.classList.add('chatting'); $('chatbar').classList.remove('hide'); WHIS.fill(); $('chatin').value = ''; try { $('chatin').focus({ preventScroll: true }); } catch (e) { $('chatin').focus(); } if (document.exitPointerLock) document.exitPointerLock(); this.keys = {}; },
  closeChat() { if (!this.chatOpen) return; this.chatOpen = false; document.body.classList.remove('chatting'); $('chatbar').classList.add('hide'); $('chatin').blur(); if (!this.mobile && G.phase === 'game') this.lock(); },
  sendChat() { if (!G.me) return this.closeChat(); const m = $('chatin').value.trim().slice(0, 120); if (m && !WHIS.send(m)) { NET.emit({ k: 'chat', m }); this.chat('<' + G.nameOf(G.me.id) + '§f> ' + m, true); } this.closeChat(); },
  bindTouch() {
    const btn = (id, down, up) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); el.classList.add('on'); down && down(); el.setPointerCapture && el.setPointerCapture(e.pointerId); }); const u = e => { el.classList.remove('on'); up && up(); }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); };
    btn('tSpawn', () => this.setSpawn());
    const menu = $('tMenu');
    const closeMenu = () => { menu.classList.add('hide'); for (const e of TCTL.copies('more')) e.classList.remove('on'); clearTimeout(TCTL.menuT); };
    this.closeMenu = closeMenu;
    for (const el of menu.children) el.addEventListener('pointerup', () => setTimeout(closeMenu, 120));
    btn('tTab', () => { this.tabOpen = !this.tabOpen; $('tab').classList.toggle('hide', !this.tabOpen); });
    btn('tView', () => { R.third = (R.third + 1) % 3; });
    $('tChat').addEventListener('pointerdown', e => e.stopPropagation());
    $('tChat').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); this.openChat(); });
    btn('tLand', () => this.toggleLand());
    btn('tSwap', () => { const me = G.me; if (me) { const t = me.off; me.off = me.inv[me.sel]; me.inv[me.sel] = t; } });
    btn('tEditM', () => { this.pause(); TCTL.openEditor(); });
    TCTL.init();
  },
};
