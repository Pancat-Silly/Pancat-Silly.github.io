// ===================== site shell: the virtual desktop is the main page (PC + mobile) =====================
// Each game runs in its own window as an iframe of this same page (?app=apvp | ?app=rbs), so both games can be open
// at once without sharing globals. Opening a game first shows the P2P consent screen (allow / deny / don't ask again).
// Games talk to the desktop with postMessage ({site:1, t:...}): fullscreen requests, window mode, focus.
const SITE = {
  inFrame: (() => { try { return window.parent !== window; } catch (e) { return true; } })(),
  q: new URLSearchParams(location.search),
  // P2P consent: {allow: bool, remember: bool} in localStorage (shared by both games, same origin)
  getP2P() { try { return JSON.parse(localStorage.getItem('site_p2p') || 'null'); } catch (e) { return null; } },
  setP2P(allow, remember) { const o = this.getP2P() || {}; o.allow = !!allow; if (remember !== undefined) o.remember = !!remember; try { localStorage.setItem('site_p2p', JSON.stringify(o)); } catch (e) { } },
  // inside a game frame: the answer given on the consent screen (URL), changed later by the in-game toggle
  p2pNow() { const v = window.SITE_P2PQ !== undefined ? String(window.SITE_P2PQ) : this.q.get('p2p'); if (this._p2p !== undefined) return this._p2p; if (v === '0' || v === '1') return v === '1'; const s = this.getP2P(); return s ? s.allow !== false : true; },
  setP2PNow(v) { this._p2p = !!v; this.setP2P(!!v); },
  // 자동 전체화면 (PC): clicking into a game makes the BROWSER fullscreen (+ keyboard lock against Ctrl+W); the game window keeps
  // its own size. One site-wide switch (localStorage site_autofs, default on) shared by the desktop settings and both games.
  autoFs() { try { return localStorage.getItem('site_autofs') !== '0'; } catch (e) { return true; } },
  setAutoFs(v) { try { localStorage.setItem('site_autofs', v ? '1' : '0'); } catch (e) { } },
  // 캐시 초기화 (desktop settings): close the game windows (they hold the IndexedDB open), delete everything the site keeps in this
  // browser — IndexedDB (all: 'apvp4' = vanilla packs + RBS BGM …), Cache Storage, service workers, localStorage + sessionStorage
  // (every setting of every app: 4중인격 · 랜덤블록 · 빡따빡 채보/보정 · P2P 동의 · 데스크톱 창 배치 …) — then re-fetch the
  // page's own files and the 빡따빡 pages past the HTTP cache and reload.
  // keep = 유저 데이터는 남김 (localStorage 의 설정 · 조작법 · 빡따빡 기록 · 채보, 개발 도구 작업 apvp_dev*, 가사 맞추기 lyrtool): 받아 둔 파일과 사이트 파일 캐시만 지움
  async clearCache(msg, keep) {
    const say = t => { if (msg) msg.textContent = t; }; say('지우는 중…');
    try { if (typeof DESK !== 'undefined') for (const id in DESK.wins) DESK.close(id); } catch (e) { }
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { }
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { }
    let names = ['apvp4']; try { if (indexedDB.databases) names = [...new Set(names.concat((await indexedDB.databases()).map(d => d.name).filter(Boolean)))]; } catch (e) { }
    if (keep) { // apvp4 안에서 받은 것만 (리소스팩 캐시 · 게임별 팩 · 랜덤블록 BGM), 다른 DB(가사 맞추기 …)는 그대로
      if (typeof IDB !== 'undefined') for (const k of ['mcpack', 'pack', 'rbs_pack', 'rbs_bgm']) try { await IDB.del(k); } catch (e) { }
      names = [];
    }
    if (typeof IDB !== 'undefined' && IDB._db) try { (await IDB._db).close(); IDB._db = null; } catch (e) { }
    await Promise.all(names.map(n => new Promise(res => { try { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = () => res(); r.onblocked = () => setTimeout(res, 1500); } catch (e) { res(); } })));
    if (!keep) try { localStorage.clear(); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    say('사이트 파일을 새로 받는 중…');
    const zalza = ['zalza/game.html', 'zalza/fanclub/fanclub.js', 'zalza/fanclub/frog.js', 'zalza/fanclub/chart.json', 'zalza/charts/zalza.json', 'zalza/charts/zalza_remix.json', 'zalza/index.html', 'zalza/nodesktop/index.html'].map(u => new URL(u, document.baseURI).href);
    const urls = [location.href, 'version.json', ...zalza, ...[...document.querySelectorAll('script[src], link[rel=stylesheet][href]')].map(e => e.src || e.href)];
    await Promise.all(urls.map(u => fetch(u, { cache: 'reload' }).catch(() => { })));
    location.reload();
  },
  toParent(m) { if (this.inFrame) try { parent.postMessage(Object.assign({ site: 1 }, m), '*'); } catch (e) { } },
  // ---------- 가로 전체화면 (phones) ----------
  // One owner: the top page holds the state (land), fullscreen and the orientation lock. Game windows ask with {t:'land', on} and get {t:'landst', on} back.
  // Everything delayed checks landN, so an older 'off' can never turn the screen back to portrait after a newer 'on' (the old flip-back bug).
  land: false, autoT: -1e9, landN: 0, landT: 0, onLand: [],
  isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  setLand(on, user) {
    on = !!on; if (user && !on && performance.now() - this.autoT < 800) return; // the very first tap was on the 가로 button itself: autoLand just turned it on
    if (user) try { localStorage.setItem('site_land', on ? '1' : '0'); } catch (e) { } // a person who turned it off isn't rotated again by autoLand
    this.land = on; this.landT = performance.now(); const n = ++this.landN;
    if (this.inFrame) this.toParent({ t: 'land', on }); else if (on) this.landOn(n); else this.landOff(n);
    this.landSay(); if (on) setTimeout(() => { if (n === this.landN) this.landSay(); }, 1500); // landCss() may be true from now on
  },
  landSay() { for (const f of this.onLand) try { f(this.land); } catch (e) { } },
  // the page itself is drawn turned only when the phone couldn't be turned (iOS …), decided 1.4 s after the tap: earlier both turns would show one after the other
  landCss() { return this.land && performance.now() - this.landT > 1400 && innerHeight > innerWidth; },
  lockLand(n) { try { const q = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (q && q.catch) q.catch(() => { }); } catch (e) { } },
  landOn(n) { // fullscreen first, then the lock. The browser only allows it once the finger is lifted, so it is tried again for a moment
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    const go = () => { if (n !== this.landN) return; if (this.isFs() || !rq) { if (innerHeight > innerWidth || !this._lk) { this._lk = true; this.lockLand(); } return; } if (this._fsq) return; this._fsq = true; const end = () => { this._fsq = false; };
      try { const p = rq.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { end(); if (n === this.landN) this.lockLand(); }, end); else end(); } catch (e) { end(); } };
    this._lk = false; go(); for (const t of [150, 400, 800, 1300, 2200]) setTimeout(go, t);
  },
  // off: leave fullscreen right away, inside the tap (waiting for the rotation first left some phones turned portrait but still fullscreen), retry the exit once, then release the lock
  landOff(n) {
    const d = document, o = screen.orientation; const exit = () => { if (n !== this.landN || !this.isFs()) return; try { const ex = d.exitFullscreen || d.webkitExitFullscreen; const p = ex && ex.call(d); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
    try { const q = o && o.lock && this.isFs() && o.lock('portrait'); if (q && q.catch) q.catch(() => { }); } catch (e) { }
    exit(); setTimeout(exit, 500); setTimeout(() => { if (n === this.landN) try { o && o.unlock && o.unlock(); } catch (e) { } }, 700);
  },
  // 처음 터치할 때 한 번 가로 전체화면으로 (4중인격 · 빡따빡, 사용자 요청). 가로를 직접 끈 사람(site_land = '0')은 그대로 둠
  autoLand() {
    if (!this.isMobile()) return; try { if (localStorage.getItem('site_land') === '0') return; } catch (e) { } this.landAuto = true;
    addEventListener('touchend', () => { setTimeout(() => { this.landAuto = false; }, 0); if (!this.land) { this.autoT = performance.now(); this.setLand(true); } }, { once: true, capture: true });
  },
  landInit() {
    if (this.inFrame) { addEventListener('message', e => { const m = e.data; if (!m || !m.site || m.t !== 'landst' || e.source !== parent || this.land === !!m.on) return; this.land = !!m.on; this.landT = performance.now(); this.landN++; this.landSay(); }); this.toParent({ t: 'landq' }); return; }
    const ch = () => { if (!this.land) return; if (this.isFs()) { this.lockLand(); return; } if (this._fsq || performance.now() - this.landT < 1500) return; this.land = false; this.landN++; this.landSay(); }; // left fullscreen with the back gesture: landscape is off too
    document.addEventListener('fullscreenchange', ch); document.addEventListener('webkitfullscreenchange', ch);
  },
  isMobile() { return matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); },
  // ---------- site version ----------
  // SITE_VER (js/data/version.js) = the version this page was loaded with; version.json on the site is bumped on every commit
  // (tools/bump_version.py). Top pages poll it and show a refresh notice when it changes; game windows inside the desktop don't poll.
  VER: typeof SITE_VER !== 'undefined' ? SITE_VER : '',
  // 4중인격 '개발 도구 창 열기': inside the desktop -> a dev tool window next to the game; alone -> 사이트주소/ability_pvp_dev in a new tab
  openDev() {
    if (this.inFrame) { this.toParent({ t: 'dev' }); return true; }
    if (window.SITE_MULTI && /^https?:$/.test(location.protocol)) { window.open(new URL('ability_pvp_dev/nodesktop/', document.baseURI).href, '_blank'); return true; }
    devDownload(); return false; // single file opened from disk: no site to open, save the dev tool copy instead
  },
  verLabel() { return this.VER ? 'v' + this.VER : ''; },
  // 지금 사이트에 올라가 있는 버전 (못 받으면 '')
  liveVer() {
    if (!window.SITE_MULTI || !/^https?:$/.test(location.protocol)) return Promise.resolve('');
    return fetch(new URL('version.json?t=' + Date.now(), document.baseURI), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => j && typeof j.ver === 'string' ? j.ver : '').catch(() => '');
  },
  watchVer() {
    if (this.inFrame || !this.VER || !window.SITE_MULTI || !/^https?:$/.test(location.protocol)) return;
    let shown = '';
    const check = () => this.liveVer().then(v => { if (!v || v === this.VER || v === shown) return; shown = v; this.verNotice(v); this.verTell(v); });
    setTimeout(check, 20000); setInterval(check, 180000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  },
  // ---------- patch notes ----------
  // localStorage site_lastver = the last version this browser opened. When the site has moved past it, show the
  // patchnotes.json entries in between (newest first). First visit (nothing saved) just records the version.
  verCmp(a, b) { const A = String(a).split(/[.-]/).map(Number), B = String(b).split(/[.-]/).map(Number); for (let i = 0; i < 5; i++) { const d = (A[i] || 0) - (B[i] || 0); if (d) return d; } return 0; },
  patchNotes() {
    if (this.inFrame || !this.VER || !window.SITE_MULTI || !/^https?:$/.test(location.protocol)) return;
    let last = null; try { last = localStorage.getItem('site_lastver'); localStorage.setItem('site_lastver', this.VER); } catch (e) { return; }
    if (!last || this.verCmp(this.VER, last) <= 0) return;
    fetch(new URL('patchnotes.json?v=' + this.VER, document.baseURI), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(list => {
      if (!Array.isArray(list)) return;
      const news = list.filter(e => e && e.ver && e.ver !== 'next' && this.verCmp(e.ver, last) > 0 && this.verCmp(e.ver, this.VER) <= 0 && Array.isArray(e.items) && e.items.length)
        .sort((a, b) => this.verCmp(b.ver, a.ver));
      if (news.length) this.showPatchNotes(news, last);
    }).catch(() => { });
  },
  // 바탕화면 '패치노트' 앱: 지금까지 나온 모든 패치노트
  allPatchNotes() {
    fetch(new URL('patchnotes.json?v=' + (this.VER || Date.now()), document.baseURI), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(list => {
      if (!Array.isArray(list)) throw 0;
      this.showPatchNotes(list.filter(e => e && e.ver && e.ver !== 'next' && Array.isArray(e.items) && e.items.length).sort((a, b) => this.verCmp(b.ver, a.ver)), null);
    }).catch(() => askBox('패치노트를 불러오지 못했어요.', { cancel: null }));
  },
  showPatchNotes(news, last) {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    let d = document.getElementById('sitePatch'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'sitePatch';
    // 게임별로 나눔(게임 제목을 눌러서 펼침, 게임이 하나면 펼친 채): 항목 앞의 "4중인격: / 랜덤블록: / 빡따빡 …:"로 고르고 그 말은 떼서 보여 줌, 나머지는 그 외. 게임마다 버전을 눌러서 펼침(가장 새 버전만 펼친 채)
    const G = [['4중인격 PvP', /^4중인격(?:\s*PvP)?\s*:\s*/], ['랜덤블록 서바이벌', /^랜덤블록(?:\s*서바이벌)?\s*:\s*/], ['빡따빡', /^빡따빡\s*(?::\s*)?/], ['경찰과 도둑', /^경찰과 도둑\s*:\s*/], ['크리스마스 눈싸움', /^크리스마스 눈싸움\s*:\s*/], ['그 외', null]];
    const groups = G.map(([name]) => ({ name, vers: [] }));
    for (const e of news) { const per = G.map(() => []); for (const it of e.items) { const s = String(it); const gi = G.findIndex(([, re]) => !re || re.test(s)); per[gi].push(G[gi][1] ? s.replace(G[gi][1], '') : s); }
      per.forEach((L, i) => { if (L.length) groups[i].vers.push({ ver: e.ver, date: e.date, items: L }); }); }
    d.innerHTML = '<div class="spin"><div class="spt">패치노트</div><div class="sps">' + (last ? 'v' + esc(last) + ' → <b>v' + esc(this.VER) + '</b> · 마지막으로 접속한 뒤 바뀐 것들' : '지금까지의 모든 패치노트 · 지금 버전 <b>v' + esc(this.VER || '?') + '</b>') + ' · 게임 · 버전을 누르면 펼쳐져요</div><div class="spl">'
      + groups.filter(g => g.vers.length).map((g, _, A) => '<details class="spg"' + (A.length === 1 ? ' open' : '') + '><summary class="spgh">' + esc(g.name) + ' <small>· 버전 ' + g.vers.length + '개</small></summary>'
        + g.vers.map((v, i) => '<details class="spv"' + (i ? '' : ' open') + '><summary class="spvh">v' + esc(v.ver) + (v.date ? ' <small>' + esc(v.date) + '</small>' : '') + ' <small>· ' + v.items.length + '개</small></summary><ul>' + v.items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></details>').join('') + '</details>').join('')
      + '</div><button class="spok">확인</button></div>';
    document.body.appendChild(d);
    const close = () => { d.remove(); removeEventListener('keydown', key, true); };
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true);
    d.querySelector('.spok').onclick = close; d.onmousedown = e => { if (e.target === d) close(); };
  },
  // 새 버전을 게임 창들(같은 페이지의 게임이면 바로)에 알림 → P2P 방 모두에게 알리고 5초 뒤 새로고침 (NET.newVer)
  verTell(ver) {
    for (const fr of document.querySelectorAll('iframe')) { try { fr.contentWindow.postMessage({ site: 1, t: 'nv', ver }, '*'); } catch (e) { } }
    if (typeof APP !== 'undefined' && APP !== 'desk' && typeof NET !== 'undefined') NET.newVer(ver);
  },
  verNotice(ver) {
    let d = document.getElementById('siteVerNote'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'siteVerNote';
    d.innerHTML = '<div class="svt">새 버전이 나왔어요! <b>v' + ver + '</b></div><div class="svs">지금 버전 v' + this.VER + ' · 새로고침하면 적용돼요 (진행 중인 게임은 끊겨요)</div>'
      + '<div class="svb"><button class="svy">새로고침</button><button class="svn">나중에</button></div>';
    document.body.appendChild(d);
    d.querySelector('.svy').onclick = () => location.reload(); d.querySelector('.svn').onclick = () => d.remove();
  },
};
SITE.landInit(); // 가로 전체화면 상태
if (SITE.inFrame && SITE.isMobile()) { const fs = () => { if (!SITE.landAuto) SITE.toParent({ t: 'fs', lock: false }); }; addEventListener('touchend', fs, { once: true, capture: true }); }
// 경찰과 도둑 · 크리스마스 눈싸움 (?app=cnr | snow): 랜덤블록 엔진 위의 다른 맵 -> APP은 'rbs', 맵은 RMODE_ID (35_rmode.js)
const RMODE_ID = (() => { if (window.APVP_DEV) return ''; const a = window.SITE_APP || SITE.q.get('app'); return a === 'cnr' || a === 'snow' ? a : ''; })();
const APP = (() => { if (window.APVP_DEV) return 'apvp'; const a = window.SITE_APP || SITE.q.get('app'); return a === 'apvp' || a === 'rbs' ? a : RMODE_ID ? 'rbs' : 'desk'; })();

const DESK = {
  TB: 48, TITLE: 32, z: 10, wins: {}, APPS: [], mobile: false,
  addApp(a) { this.APPS.push(Object.assign({ w: 640, h: 440 }, a)); },
  load() { try { const s = JSON.parse(localStorage.getItem('apvp_desk3') || 'null') || {}; this.saved = s.wins || {}; this.wall = s.wall || null; } catch (e) { this.saved = {}; } },
  save() { try { const wins = {}; for (const id in this.wins) { const w = this.wins[id]; wins[id] = { x: w.x, y: w.y, w: w.w, h: w.h, mode: w.mode === 'full' ? 'normal' : w.mode }; } localStorage.setItem('apvp_desk3', JSON.stringify({ wins: Object.assign({}, this.saved, wins), wall: this.wall })); } catch (e) { } },
  // old in-game hooks (apvp code asks these): the desktop only exists in the top page now
  active() { return APP === 'desk'; }, hidden() { return false; }, game() { return null; }, refreshStart() { if ($('dkStartMenu') && !$('dkStartMenu').classList.contains('hide')) this.startMenu(true); },
  init() {
    this.mobile = SITE.isMobile(); this.load(); document.body.classList.add('desk', 'deskonly'); document.body.classList.toggle('dkmob', this.mobile);
    const d = document.createElement('div'); d.id = 'desk';
    d.innerHTML = '<div id="dkWall"></div><div id="dkIcons"></div><div id="dkWins"></div>'
      + '<div id="dkBar"><button id="dkStart"><i class="dkst"><b></b><b></b><b></b><b></b></i><span>시작</span></button><div id="dkStartMenu" class="hide"></div><div id="dkTasks"></div><div id="dkClock"></div><button id="dkExit">⛶</button></div>';
    document.body.insertBefore(d, document.body.firstChild);
    this.setWall(this.wall);
    this.icons();
    $('dkWall').onmousedown = () => { for (const o of document.querySelectorAll('.dkIcon')) o.classList.remove('sel'); this.startMenu(false); this.folder(null); };
    $('dkExit').onclick = () => this.toggleFs();
    $('dkStart').onclick = e => { e.stopPropagation(); this.folder(null); this.startMenu(); };
    // 시작 메뉴: 바깥을 누르거나 Esc로 닫힘 (폴더도 Esc로 닫힘)
    document.addEventListener('pointerdown', e => { if (e.target.closest && !e.target.closest('#dkStartMenu, #dkStart')) this.startMenu(false); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sitePatch')) { this.startMenu(false); this.folder(null); } });
    SITE.onLand.push(on => { for (const w of Object.values(this.wins)) if (w.frame && w.frame.contentWindow) try { w.frame.contentWindow.postMessage({ site: 1, t: 'landst', on }, '*'); } catch (e) { } });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { navigator.keyboard && navigator.keyboard.unlock(); } catch (x) { } } this.sync(); });
    addEventListener('resize', () => this.sync());
    // clicking into a game iframe doesn't bubble to us: the top window blurs and activeElement becomes that iframe
    addEventListener('blur', () => setTimeout(() => { const f = document.activeElement; if (f && f.tagName === 'IFRAME') { const w = Object.values(this.wins).find(W => W.frame === f); if (w) this.focus(w.id); } }, 0));
    addEventListener('message', e => this.onMsg(e));
    // 자동 전체화면 (PC): any click on the desktop itself also goes browser-fullscreen (game windows ask through {t:'fs', auto:1})
    // skipped on the controls that toggle fullscreen / the setting themselves
    document.addEventListener('mousedown', e => { if (this.mobile || !SITE.autoFs() || document.fullscreenElement) return; const t = e.target; if (!t.closest || t.closest('#dkExit, #dkStartMenu [data-a="fs"], #setFs')) return; const lb = t.closest('label'); if (lb && lb.querySelector('#setFs')) return; this.goFs(false); }, true);
    const tick = () => { const n = new Date(); $('dkClock').innerHTML = n.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) + '<small>' + (n.getMonth() + 1) + '월 ' + n.getDate() + '일 (' + '일월화수목금토'[n.getDay()] + ')</small>'; };
    tick(); setInterval(tick, 5000);
    this.sync();
    // the plain site address shows just the desktop; 바로 들어가기 pages (사이트주소/ability_pvp, /randomblock -> SITE_OPEN) open that game maximised
    const first = window.SITE_OPEN; if (first && this.APPS.some(a => a.id === first)) { this.open(first); this.setMode(first, 'max'); }
  },
  // ---------- desktop icons (apps with `in` live inside a folder app: { folder: true }) ----------
  ico(a) { return a.img ? '<img src="' + a.img + '">' : a.icon; },
  iconHTML(a) {
    const inner = a.folder ? '<div class="dkfgrid">' + this.APPS.filter(b => b.in === a.id).slice(0, 4).map(b => '<span style="background:' + (b.bg || '#3c6a24') + '">' + this.ico(b) + '</span>').join('') + '</div>' : this.ico(a);
    return '<div class="dkIcon' + (a.folder ? ' dkfold' : '') + '" data-app="' + a.id + '" title="' + (a.folder || this.mobile ? '' : '더블클릭해서 열기') + '"><div class="dkimg"' + (a.folder ? '' : ' style="background:' + (a.bg || '#3c6a24') + '"') + '>' + inner + '</div><div class="dklbl">' + a.label + '</div></div>';
  },
  bindIcon(el, inFolder) {
    const go = () => { const A = this.APPS.find(a => a.id === el.dataset.app); if (!A) return; if (A.folder) return this.folder(A.id, el); this.folder(null); this.open(A.id); if (this.mobile && A.game) { this.setMode(A.id, 'full'); this.goFs(false); } };
    el.onclick = e => { e.stopPropagation(); const A = this.APPS.find(a => a.id === el.dataset.app); if (this.mobile || inFolder || (A && A.folder)) return go(); for (const o of document.querySelectorAll('.dkIcon')) o.classList.remove('sel'); el.classList.add('sel'); };
    el.ondblclick = () => { if (!this.mobile && !inFolder) { const A = this.APPS.find(a => a.id === el.dataset.app); if (A && !A.folder) go(); } };
  },
  icons() {
    $('dkIcons').innerHTML = this.APPS.filter(a => !a.hidden && !a.in).map(a => this.iconHTML(a)).join('');
    for (const el of document.querySelectorAll('#dkIcons .dkIcon')) this.bindIcon(el, false);
  },
  // Android-style folder: a rounded panel grows out of the folder icon and shows the apps inside; tap outside closes it
  folder(id, from) {
    let P = $('dkFolder');
    if (!id) { if (P && !P.classList.contains('closing')) { P.classList.add('closing'); P.classList.remove('open'); setTimeout(() => P.remove(), 220); } return; }
    if (P) P.remove();
    const F = this.APPS.find(a => a.id === id), apps = this.APPS.filter(a => a.in === id);
    P = document.createElement('div'); P.id = 'dkFolder';
    P.innerHTML = '<div class="dkfpan"><div class="dkfttl">' + F.title + '</div><div class="dkfapps">' + apps.map(a => this.iconHTML(a)).join('') + '</div></div>';
    $('desk').appendChild(P);
    const pan = P.querySelector('.dkfpan'), r = from.querySelector('.dkimg').getBoundingClientRect(), pr = pan.getBoundingClientRect();
    pan.style.transformOrigin = (r.left + r.width / 2 - pr.left) + 'px ' + (r.top + r.height / 2 - pr.top) + 'px';
    pan.style.setProperty('--s0', Math.min(r.width / pr.width, r.height / pr.height).toFixed(3));
    for (const el of P.querySelectorAll('.dkIcon')) this.bindIcon(el, true);
    P.addEventListener('mousedown', e => { if (e.target === P) this.folder(null); });
    P.addEventListener('touchstart', e => { if (e.target === P) { e.preventDefault(); this.folder(null); } }, { passive: false });
    requestAnimationFrame(() => requestAnimationFrame(() => P.classList.add('open')));
  },
  onMsg(e) {
    const m = e.data; if (!m || !m.site) return; const W = Object.values(this.wins).find(w => w.frame && w.frame.contentWindow === e.source); if (!W) return;
    if (m.t === 'fs') {
      if (m.auto && !this.mobile) { if (!SITE.autoFs()) return; if (!document.fullscreenElement) this.goFs(m.lock); else if (m.lock) this.kLock(); return; } // browser only, window untouched
      this.setMode(W.id, 'full'); if (!document.fullscreenElement) this.goFs(m.lock); else if (m.lock) this.kLock(); }
    else if (m.t === 'unfs') { if (W.mode === 'full') this.setMode(W.id, this.mobile ? 'max' : 'normal'); if (document.fullscreenElement) try { document.exitFullscreen(); } catch (x) { } }
    else if (m.t === 'win') { this.setMode(W.id, this.mobile ? 'max' : 'normal'); }
    else if (m.t === 'land') { if (m.on) this.setMode(W.id, 'full'); SITE.setLand(!!m.on); }
    else if (m.t === 'landq') { try { e.source.postMessage({ site: 1, t: 'landst', on: SITE.land }, '*'); } catch (x) { } }
    else if (m.t === 'dev') { const D = this.wins.apvp_dev, fresh = !D || D.closed; if (fresh && !this.mobile && !this.saved.apvp_dev) { const r = this.defRect(this.APPS.find(a => a.id === 'apvp_dev')); const w = this.mkWin('apvp_dev'); Object.assign(w, r, { mode: 'normal', x: (W.mode === 'normal' ? W.x : r.x) + 48, y: (W.mode === 'normal' ? W.y : r.y) + 36 }); } this.open('apvp_dev'); } // a new window like any app (no side-by-side tiling)
    else if (m.t === 'reload') { location.reload(); }
    else if (m.t === 'title') { W.el.querySelector('.dktt').textContent = m.title; }
    else if (m.t === 'close') { this.close(W.id); if (document.fullscreenElement && !Object.values(this.wins).some(w => !w.closed && w.mode === 'full')) try { document.exitFullscreen(); } catch (x) { } }
  },
  kLock() { if (!(navigator.keyboard && navigator.keyboard.lock)) return; try { const q = navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyT', 'KeyN', 'KeyR', 'KeyQ', 'KeyE', 'KeyF', 'KeyV', 'Tab', 'Space', 'ControlLeft', 'ControlRight', 'Escape']); if (q && q.catch) q.catch(() => { }); } catch (x) { } },
  goFs(lock) { const el = document.documentElement; try { const p = el.requestFullscreen && el.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(() => { if (lock) this.kLock(); }).catch(() => { }); } catch (x) { } },
  // ---------- windows ----------
  mkWin(id) {
    const A = this.APPS.find(a => a.id === id); if (!A) return null; if (this.wins[id]) return this.wins[id];
    const el = document.createElement('div'); el.className = 'dkWin'; el.dataset.app = id;
    el.innerHTML = '<div class="dkTitle"><span class="dkti">' + (A.img ? '<img src="' + A.img + '">' : A.icon) + '</span><span class="dktt">' + A.title + '</span><span class="dkbtns"><button class="bMin" title="최소화">─</button><button class="bMax" title="최대화">▢</button>' + (A.game ? '<button class="bFull" title="꽉 찬 화면">⛶</button>' : '') + '<button class="bClose" title="닫기">✕</button></span></div><div class="dkBody"></div>'
      + ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(k => '<div class="dkrz dk-' + k + '" data-k="' + k + '"></div>').join('');
    $('dkWins').appendChild(el);
    const sv = this.saved[id] || {}; const W = { id, A, el, body: el.querySelector('.dkBody'), x: sv.x, y: sv.y, w: sv.w, h: sv.h, mode: this.mobile ? (A.game ? 'full' : 'max') : (sv.mode || 'normal'), min: false, closed: true, z: ++this.z };
    if (!W.w) Object.assign(W, this.defRect(A));
    this.wins[id] = W;
    el.querySelector('.bMin').onclick = () => this.minimize(id); el.querySelector('.bMax').onclick = () => this.setMode(id, W.mode === 'max' ? 'normal' : 'max'); el.querySelector('.bClose').onclick = () => this.close(id);
    if (A.game) el.querySelector('.bFull').onclick = () => { this.setMode(id, 'full'); this.goFs(false); };
    const tt = el.querySelector('.dkTitle'); tt.ondblclick = e => { if (e.target.tagName !== 'BUTTON') this.setMode(id, W.mode === 'max' ? 'normal' : 'max'); };
    el.addEventListener('mousedown', () => this.focus(id), true); el.addEventListener('touchstart', () => this.focus(id), { capture: true, passive: true });
    tt.addEventListener('mousedown', e => { if (e.target.tagName !== 'BUTTON') this.drag(W, e, 'move'); });
    for (const h of el.querySelectorAll('.dkrz')) h.addEventListener('mousedown', e => this.drag(W, e, h.dataset.k));
    const tb = document.createElement('button'); tb.className = 'dkTask'; tb.innerHTML = '<span class="dkti">' + this.ico(A) + '</span><span class="dktn">' + A.title + '</span>'; tb.title = A.title; tb.onclick = () => { if (W.closed || W.min || this.top() !== W) this.open(id); else this.minimize(id); }; $('dkTasks').appendChild(tb); W.task = tb;
    return W;
  },
  defRect(A) { const SW = innerWidth, SH = innerHeight - this.TB; const w = Math.round(Math.min(A.w || 1280, SW * (A.game ? .78 : .62))), h = Math.round(Math.min(A.h || 800, SH * (A.game ? .8 : .78))); return { x: Math.round((SW - w) / 2), y: Math.round((SH - h - this.TITLE) / 2), w, h }; },
  top() { let b = null; for (const id in this.wins) { const w = this.wins[id]; if (w.closed || w.min) continue; if (!b || w.z > b.z) b = w; } return b; },
  focus(id) { const W = this.wins[id]; if (!W || this.top() === W) return; const prev = this.top(); W.z = ++this.z; if (prev && prev !== W) this.blurApp(prev); this.sync(); },
  open(id) {
    const L = this.APPS.find(a => a.id === id); if (L && L.url) { window.open(L.url, '_blank', 'noopener'); this.startMenu(false); return; } // link apps
    const W = this.wins[id] || this.mkWin(id); if (!W) return; const was = W.closed; const prev = this.top(); W.min = false; W.closed = false; if (W.mode === 'full' && !(this.mobile && W.A.game)) W.mode = this.mobile ? 'max' : 'normal'; if (this.mobile && W.A.game) W.mode = 'full'; W.z = ++this.z; if (prev && prev !== W) this.blurApp(prev);
    this.startMenu(false); this.sync(); this.save();
    if (was) { if (W.A.frame) this.loadFrame(W); else if (W.A.game) this.gameStart(W); else if (W.A.build) W.A.build(W.body, W); }
    else if (W.A.onOpen) W.A.onOpen(W.body, W);
  },
  minimize(id) { const W = this.wins[id]; W.min = true; this.blurApp(W); this.sync(); },
  close(id) { const W = this.wins[id]; if (!W) return; W.closed = true; W.min = false; if (W.frame) { try { W.frame.src = 'about:blank'; } catch (e) { } W.frame.remove(); W.frame = null; } W.body.innerHTML = ''; if (W.mode === 'full') { W.mode = this.mobile && W.A.game ? 'full' : this.mobile ? 'max' : 'normal'; if (document.fullscreenElement) try { document.exitFullscreen(); } catch (e) { } } this.sync(); },
  setMode(id, m) { const W = this.wins[id]; if (!W) return; if (this.mobile && m === 'normal') m = 'max'; if (this.mobile && W.A.game) m = 'full'; W.mode = m; W.min = W.closed = false; W.z = ++this.z; this.sync(); this.save(); },
  blurApp(W) { if (W && W.frame) try { W.frame.contentWindow.postMessage({ site: 1, t: 'blur' }, '*'); } catch (e) { } },
  clampWin(W) { const SW = innerWidth, SH = innerHeight - this.TB; W.w = clamp(W.w, 320, SW); W.h = clamp(W.h, 200, SH - this.TITLE); W.x = clamp(W.x, -W.w + 120, SW - 120); W.y = clamp(W.y, 0, SH - this.TITLE); },
  sync() {
    if (!$('dkWins')) return;
    const SW = innerWidth, SH = innerHeight, top = this.top(); let full = false;
    for (const id in this.wins) {
      const W = this.wins[id], el = W.el; this.clampWin(W); const hide = W.min || W.closed;
      let r; if (W.mode === 'full') r = { x: 0, y: -this.TITLE, w: SW, h: SH + this.TITLE }; else if (W.mode === 'max') r = { x: 0, y: 0, w: SW, h: SH - this.TB }; else r = { x: W.x, y: W.y, w: W.w, h: W.h + this.TITLE };
      if (W.mode === 'full' && !hide) full = true;
      el.style.display = hide ? 'none' : 'block'; Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', zIndex: W.mode === 'full' ? 99990 : W.z * 2 });
      el.classList.toggle('max', W.mode !== 'normal'); el.classList.toggle('full', W.mode === 'full'); el.classList.toggle('act', W === top);
      el.querySelector('.bMax').textContent = W.mode === 'max' ? '❐' : '▢';
      W.task.classList.toggle('on', !hide && W === top); W.task.style.display = W.closed ? 'none' : '';
    }
    document.body.classList.toggle('deskfull', full);
    const fs = !!document.fullscreenElement; $('dkExit').classList.toggle('on', fs); $('dkExit').title = fs ? '브라우저 전체화면 나가기' : '브라우저 전체화면';
  },
  drag(W, e, kind) {
    if (e.button !== 0 || this.mobile) return; e.preventDefault(); this.focus(W.id);
    if (kind === 'move' && W.mode === 'max') { const fx = e.clientX / innerWidth; W.mode = 'normal'; this.clampWin(W); W.x = Math.round(e.clientX - W.w * fx); W.y = 0; this.sync(); }
    if (W.mode !== 'normal') return; const x0 = e.clientX, y0 = e.clientY, r0 = { x: W.x, y: W.y, w: W.w, h: W.h }; document.body.classList.add('dkdrag');
    const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (kind === 'move') { W.x = r0.x + dx; W.y = r0.y + dy; }
      else { if (kind.includes('e')) W.w = r0.w + dx; if (kind.includes('s')) W.h = r0.h + dy; if (kind.includes('w')) { W.w = Math.max(320, r0.w - dx); W.x = r0.x + r0.w - W.w; } if (kind.includes('n')) { W.h = Math.max(200, r0.h - dy); W.y = r0.y + r0.h - W.h; } }
      this.sync(); };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); document.body.classList.remove('dkdrag'); this.sync(); this.save(); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up);
  },
  // ---------- game windows: consent screen -> iframe ----------
  gameStart(W) {
    if (W.A.offline) { this.loadGame(W, false); return; } // the dev tool is offline practice only: no P2P question
    const s = SITE.getP2P();
    if (s && s.remember) { this.loadGame(W, s.allow !== false); return; }
    W.body.innerHTML = '<div class="p2pask"><div class="p2pin">'
      + (W.A.img ? '<img class="p2plogo" src="' + W.A.img + '">' : '<div class="p2pico">' + W.A.icon + '</div>')
      + '<div class="p2pq">P2P 멀티플레이를 허용할까요?</div>'
      + '<div class="p2pd">허용하면 같은 방에 들어온 다른 플레이어의 브라우저와 직접 연결해서 함께 플레이해요 (PeerJS · WebRTC).<br>상대방에게 내 IP 주소가 보일 수 있어요. 허용하지 않으면 혼자(연습 · 봇)만 플레이할 수 있어요.</div>'
      + '<div class="p2pb"><button class="p2pyes">허용</button><button class="p2pno">허용 안 함</button></div>'
      + '<label class="p2pr"><input type="checkbox"> 다시 물어보지 않음</label>'
      + '<div class="p2pn">나중에 게임 설정에서 다시 바꿀 수 있어요.</div></div></div>';
    const go = allow => { const rem = W.body.querySelector('.p2pr input').checked; SITE.setP2P(allow, rem); this.loadGame(W, allow); };
    W.body.querySelector('.p2pyes').onclick = () => go(true); W.body.querySelector('.p2pno').onclick = () => go(false);
  },
  loadGame(W, allow) {
    W.body.innerHTML = '<div class="dkload">불러오는 중…</div>';
    const f = document.createElement('iframe'); f.className = 'dkFrame'; f.setAttribute('allow', 'fullscreen; autoplay; keyboard-map; gamepad');
    // the window gets a copy of this very page (already in memory) with the app flag injected: no second request, so it also
    // works when the file is opened from disk or inside a preview where ?app=... can't be loaded (Chrome's broken-page icon)
    const app = W.A.app || W.id, dev = W.A.dev ? 1 : 0;
    const flag = '<script>window.SITE_APP=' + JSON.stringify(app) + ';window.SITE_P2PQ=' + (allow ? 1 : 0) + ';' + (dev ? 'window.APVP_DEV=1;' : '') + '<\/script>';
    if (SELF_HTML && SELF_HTML.length > 1000) f.srcdoc = SELF_HTML.replace(/<head([^>]*)>/i, m => m + flag); else f.src = new URL('index.html', document.baseURI).pathname + '?app=' + app + (dev ? '&dev=1' : '') + '&p2p=' + (allow ? 1 : 0) + (SITE.VER ? '&v=' + encodeURIComponent(SITE.VER) : '');
    f.onload = () => { const l = W.body.querySelector('.dkload'); if (l) l.remove(); };
    W.body.appendChild(f); W.frame = f; setTimeout(() => { try { f.focus(); } catch (e) { } }, 300);
  },
  // plain page apps (`frame`: a page of this site, e.g. lyrics/) in an iframe
  loadFrame(W) { const f = document.createElement('iframe'); f.className = 'dkFrame'; f.setAttribute('allow', 'fullscreen; autoplay; clipboard-write'); const u = new URL(W.A.frame, document.baseURI); if (SITE.VER) u.searchParams.set('v', SITE.VER); f.src = u.href; /* ?v= : 커밋마다 게임 페이지를 새로 받음 (Pages 10분 캐시) */ W.body.appendChild(f); W.frame = f; },
  // ---------- start menu ----------
  startMenu(show) {
    const m = $('dkStartMenu'); if (show === false) { m.classList.add('hide'); return; } if (show === undefined && !m.classList.contains('hide')) { m.classList.add('hide'); return; }
    const fs = !!document.fullscreenElement, A = this.APPS.filter(a => !a.hidden);
    const tile = a => '<div class="smt" data-a="open" data-app="' + a.id + '"><div class="dkimg" style="background:' + (a.bg || '#3c6a24') + '">' + this.ico(a) + '</div><div class="dklbl">' + a.label + '</div></div>';
    const sec = (t, L) => L.length ? '<div class="smh">' + t + '</div><div class="smg">' + L.map(tile).join('') + '</div>' : '';
    // 폴더마다 한 묶음 (게임 · 도구), 나머지 앱은 '바로가기'
    m.innerHTML = '<div class="smtop"><b>팬캣실리의 프로젝트</b><small>' + SITE.verLabel() + '</small></div><div class="sml">' + A.filter(a => a.folder).map(f => sec(f.title, A.filter(a => a.in === f.id))).join('') + sec('바로가기', A.filter(a => !a.folder && !a.in)) + '</div>'
      + '<div class="smf"><button data-a="patch">📜 패치노트</button><button data-a="fs">⛶ ' + (fs ? '전체화면 나가기' : '전체화면') + '</button></div>';
    m.onclick = e => { const t = e.target.closest('[data-a]'); if (!t) return; e.stopPropagation(); if (t.dataset.a === 'open') { this.open(t.dataset.app); const A = this.APPS.find(a => a.id === t.dataset.app); if (this.mobile && A && A.game) { this.setMode(A.id, 'full'); this.goFs(false); } } if (t.dataset.a === 'patch') { this.startMenu(false); SITE.allPatchNotes(); } if (t.dataset.a === 'fs') { this.toggleFs(); this.startMenu(false); } };
    m.classList.remove('hide');
  },
  toggleFs() { if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { } return; } this.goFs(false); },
  setWall(d) { this.wall = d || null; const w = $('dkWall'); if (w) w.style.backgroundImage = 'url(' + (this.wall || WALLPAPER) + ')'; },
};
// ---------- apps ----------
// 게임 폴더 (안드로이드식): in: 'games' 앱들은 바탕화면 대신 이 폴더 안에 보인다 (시작 메뉴에는 그대로)
DESK.addApp({ id: 'games', folder: true, icon: '📁', label: '게임', title: '게임' });
DESK.addApp({ id: 'apvp', in: 'games', icon: '⚔️', label: '4중인격<br>PvP', title: '4중인격 PvP', game: true, w: 1280, h: 800, bg: 'linear-gradient(#5b8a3a,#3c6a24)' });
DESK.addApp({ id: 'rbs', in: 'games', icon: '🧱', img: (typeof RB_ICON !== 'undefined' ? RB_ICON : ''), label: '랜덤블록<br>서바이벌', title: '랜덤블록 서바이벌', game: true, w: 1280, h: 800, bg: 'linear-gradient(#3a7bd5,#22427a)' });
// LemonyMEF의 Bedrock 맵 두 개 (랜덤블록 엔진 위의 모드, 35_rmode.js): 경찰과 도둑 V1.1 · 크리스마스 눈싸움
DESK.addApp({ id: 'cnr', in: 'games', icon: '🚓', label: '경찰과<br>도둑 <b class="dkbeta">베타</b>', title: '경찰과 도둑 · 베타', game: true, w: 1280, h: 800, bg: 'linear-gradient(#3a6fd8,#d8a33a)' });
DESK.addApp({ id: 'snow', in: 'games', icon: '☃️', label: '크리스마스<br>눈싸움 <b class="dkbeta">베타</b>', title: '크리스마스 눈싸움 · 베타', game: true, w: 1280, h: 800, bg: 'linear-gradient(#c8302c,#2c8a3c)' });
// 빡따빡 (베타): 리듬 게임 (zalza/game.html, 따로인 한 파일 페이지 + music·charts·lyrics·sfx·img). game: 창은 게임처럼(모바일 꽉 찬 화면, ⛶), frame: P2P 동의 없이 그 페이지를 띄움
DESK.addApp({ id: 'zalza', in: 'games', icon: '🌙', label: '빡따빡 <b class="dkbeta">베타</b>', title: '빡따빡 · 베타', frame: 'zalza/game.html', game: true, w: 1280, h: 800, bg: 'linear-gradient(#ff9a5c,#2563eb)' });
// 개발 도구: the 4중인격 game with APVP_DEV, offline only. No icon; opened from the game's '개발 도구 창 열기' or 사이트주소/ability_pvp_dev
DESK.addApp({ id: 'apvp_dev', app: 'apvp', dev: true, offline: true, hidden: true, icon: '🛠', title: '4중인격 개발 도구', game: true, w: 1280, h: 800 });
// 가사 맞추기 (베타): 노래 가사를 문장·단어·글자 단위로 TAP해서 시간을 찍는 도구 (lyrics/index.html, 게임과 따로인 한 파일) -> 확장 LRC
DESK.addApp({ id: 'lyrics', in: 'tools', icon: '🎵', label: '가사 맞추기 <b class="dkbeta">베타</b>', title: '가사 맞추기 · 베타', frame: 'lyrics/index.html', w: 900, h: 760, bg: 'linear-gradient(#b05cff,#5a2a9a)' });
// 도구 폴더: 사이트에 넣은 분석 도구 (원래 로컬 Python 도구 bpmtool/bpm.py · melody_tool/melody_tool.py를 브라우저로 옮긴 한 파일 페이지, 파일은 브라우저 안에서만 분석).
// 결과마다 'AI 에이전트용 프롬프트 복사' (정밀 분석이 필요하면 에이전트에 붙여 넣음)
DESK.addApp({ id: 'tools', folder: true, icon: '📁', label: '도구', title: '도구' });
DESK.addApp({ id: 'bpm', in: 'tools', icon: '🥁', label: 'BPM 측정', title: 'BPM 측정', frame: 'bpm/index.html', w: 900, h: 760, bg: 'linear-gradient(#ffb74a,#b8631a)' });
DESK.addApp({ id: 'melody', in: 'tools', icon: '🎼', label: '멜로디 분석', title: '멜로디 분석', frame: 'melody/index.html', w: 1000, h: 800, bg: 'linear-gradient(#f5c26b,#7a4fd0)' });
// 내 정보: a link app — opens pancat-silly.carrd.co in a new browser tab (Carrd can't be shown inside a window: X-Frame-Options: deny)
DESK.addApp({ id: 'me', icon: '🥞', label: '내 정보', title: '내 정보', url: 'https://pancat-silly.carrd.co/', bg: 'linear-gradient(#ffb347,#f0801c)' });
DESK.addApp({ id: 'github', icon: '🐙', img: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTggMEMzLjU4IDAgMCAzLjU4IDAgOGMwIDMuNTQgMi4yOSA2LjUzIDUuNDcgNy41OS40LjA3LjU1LS4xNy41NS0uMzggMC0uMTktLjAxLS44Mi0uMDEtMS40OS0yLjAxLjM3LTIuNTMtLjQ5LTIuNjktLjk0LS4wOS0uMjMtLjQ4LS45NC0uODItMS4xMy0uMjgtLjE1LS42OC0uNTItLjAxLS41My42My0uMDEgMS4wOC41OCAxLjIzLjgyLjcyIDEuMjEgMS44Ny44NyAyLjMzLjY2LjA3LS41Mi4yOC0uODcuNTEtMS4wNy0xLjc4LS4yLTMuNjQtLjg5LTMuNjQtMy45NSAwLS44Ny4zMS0xLjU5LjgyLTIuMTUtLjA4LS4yLS4zNi0xLjAyLjA4LTIuMTIgMCAwIC42Ny0uMjEgMi4yLjgyLjY0LS4xOCAxLjMyLS4yNyAyLS4yNy42OCAwIDEuMzYuMDkgMiAuMjcgMS41My0xLjA0IDIuMi0uODIgMi4yLS44Mi40NCAxLjEuMTYgMS45Mi4wOCAyLjEyLjUxLjU2LjgyIDEuMjcuODIgMi4xNSAwIDMuMDctMS44NyAzLjc1LTMuNjUgMy45NS4yOS4yNS41NC43My41NCAxLjQ4IDAgMS4wNy0uMDEgMS45My0uMDEgMi4yIDAgLjIxLjE1LjQ2LjU1LjM4QTguMDEzIDguMDEzIDAgMDAxNiA4YzAtNC40Mi0zLjU4LTgtOC04eiIvPjwvc3ZnPg==', label: 'GitHub', title: 'GitHub', url: 'https://github.com/Pancat-Silly/Pancat-Silly.github.io', bg: 'linear-gradient(#3b4250,#161b22)' }); // link app: this site's repository in a new tab
DESK.addApp({ id: 'settings', icon: '⚙️', label: '설정', title: '설정', w: 560, h: 620, bg: 'linear-gradient(#6a7480,#3f4650)',
  build(body) { body.classList.add('dkApp'); this.onOpen(body); },
  onOpen(body) {
    const p = SITE.getP2P();
    // 카드 묶음: 한 줄 = 이름 · 설명 (왼쪽) + 스위치 / 버튼 (오른쪽)
    const row = (t, d, c, id) => '<div class="dkrow"><div class="dkrt"><b>' + t + '</b>' + (d ? '<small' + (id ? ' id="' + id + '"' : '') + '>' + d + '</small>' : '') + '</div><div class="dkrc">' + c + '</div></div>';
    const sw = (id, on, t, d) => '<label class="dkrow"><span class="dkrt"><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</span><input type="checkbox" class="dksw" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
    const btn = (id, t, cls = '') => '<button class="dkbtn ' + cls + '" id="' + id + '">' + t + '</button>', card = (t, h) => '<h3>' + t + '</h3><div class="dkcard">' + h + '</div>';
    body.innerHTML = card('🌐 멀티플레이',
        sw('setP2P', !p || p.allow !== false, 'P2P 멀티플레이 허용', '새로 여는 게임 창부터 적용돼요. 이미 열린 게임은 게임 안 설정에서 바꿔 주세요.')
        + sw('setAsk', !p || !p.remember, '게임을 열 때마다 물어보기', 'P2P를 허용할지 게임을 열 때마다 확인해요.'))
      + card('🖥️ 화면',
        (DESK.mobile ? '' : sw('setFs', SITE.autoFs(), '자동 전체화면', '바탕화면이나 게임 화면을 클릭하면 브라우저가 전체화면이 돼요. 게임 창 크기는 그대로예요.'))
        + row('바탕화면 그림', '', '<label class="dkbtn">사진 고르기<input type="file" id="setWallF" accept="image/*" style="display:none"></label>' + btn('setWallR', '기본 그림'))
        + (DESK.mobile ? '' : row('창 위치 · 크기', '모든 창을 처음 자리로 되돌려요.', btn('setWinR', '초기화'))))
      + card('🧱 마인크래프트 리소스팩',
        sw('setPack', MCPACK.on(), '리소스팩 쓰기', '4중인격 · 랜덤블록 · 경찰과 도둑 · 눈싸움이 함께 써요. 한 번만 받으면 되고, 새로 여는 게임 창부터 적용돼요.')
        + row('받아 둔 리소스팩', '확인 중…', btn('setPackDel', '지우기'), 'setPackMsg'))
      + card('📜 사이트 정보', row('패치노트', SITE.VER ? '지금 버전 ' + SITE.verLabel() : '', btn('setPatch', '모두 보기')))
      + card('🧹 초기화', row('캐시 초기화', '리소스팩, 배경음악, 사이트 파일과 모든 설정(빡따빡 채보 · 보정값 포함)을 지우고 새로 불러와요. 열려 있는 게임 창은 닫혀요.', btn('setCache', '초기화', 'danger'), 'setCacheMsg')
        + row('다운로드 파일만 지우기', '받아 둔 리소스팩 · 배경음악과 사이트 파일 캐시만 지우고 새로 불러와요. 설정 · 조작법 · 버튼 배치 · 빡따빡 기록 · 채보 · 보정값 · 개발 도구 작업은 그대로 남아요.', btn('setCacheK', '지우기', 'danger'), 'setCacheKMsg'))
      + '<p class="dkhint">' + (DESK.mobile ? '아이콘을 누르면 앱이 열려요.' : '아이콘을 더블클릭하면 창이 열려요. 게임 창 제목줄의 ⛶를 누르면 화면을 꽉 채워요.') + '</p>';
    body.querySelector('#setP2P').onchange = e => SITE.setP2P(e.target.checked);
    if (body.querySelector('#setFs')) body.querySelector('#setFs').onchange = e => { SITE.setAutoFs(e.target.checked); if (!e.target.checked && document.fullscreenElement) try { document.exitFullscreen(); } catch (x) { } };
    body.querySelector('#setAsk').onchange = e => SITE.setP2P((SITE.getP2P() || {}).allow !== false, !e.target.checked);
    body.querySelector('#setWallF').onchange = e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), k = Math.min(1, 1600 / img.width); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); DESK.setWall(c.toDataURL('image/jpeg', .6)); DESK.save(); }; img.src = URL.createObjectURL(f); };
    const pkMsg = () => { const m = body.querySelector('#setPackMsg'); if (!m) return; m.textContent = MCPACK.has() ? '받아 둔 파일 ' + MCPACK.count() + '개 · ' + (MCPACK.bytes() / 1048576).toFixed(1) + 'MB (1.21.4 바닐라 텍스처 · 사운드)' : '아직 받지 않았어요. 게임 안 설정에서 받을 수 있어요.'; };
    MCPACK.load().then(pkMsg);
    body.querySelector('#setPack').onchange = e => MCPACK.setOn(e.target.checked);
    body.querySelector('#setPackDel').onclick = () => { askBox('받아 둔 마인크래프트 리소스팩을 지울까요?\n모든 게임에서 지워지고, 다시 쓰려면 게임 안 설정에서 다시 받아야 해요.', { ok: '지우기', danger: 1 }).then(async y => { if (!y) return; for (const id in DESK.wins) if (DESK.wins[id].A.game) DESK.close(id); await MCPACK.clear(); pkMsg(); }); };
    body.querySelector('#setPatch').onclick = () => SITE.allPatchNotes();
    body.querySelector('#setWallR').onclick = () => { DESK.setWall(null); DESK.save(); };
    body.querySelector('#setCache').onclick = () => { askBox('캐시를 전부 초기화할까요?\n받아 둔 리소스팩 · 배경음악, 사이트 파일, 모든 설정(빡따빡 채보 · 보정값 포함)을 지우고 사이트를 새로 불러와요. 되돌릴 수 없어요.', { ok: '초기화', danger: 1 }).then(y => { if (y) SITE.clearCache(body.querySelector('#setCacheMsg')); }); };
    body.querySelector('#setCacheK').onclick = () => { askBox('다운로드 파일만 지울까요?\n받아 둔 리소스팩 · 배경음악과 사이트 파일 캐시를 지우고 사이트를 새로 불러와요. 설정 · 조작법 · 빡따빡 기록 · 채보 · 보정값 · 개발 도구 작업은 그대로예요.', { ok: '지우기', danger: 1 }).then(y => { if (y) SITE.clearCache(body.querySelector('#setCacheKMsg'), true); }); };
    if (body.querySelector('#setWinR')) body.querySelector('#setWinR').onclick = () => { DESK.saved = {}; for (const id in DESK.wins) { const W = DESK.wins[id]; Object.assign(W, DESK.defRect(W.A), { mode: DESK.mobile ? 'max' : 'normal' }); } DESK.sync(); DESK.save(); };
  } });
