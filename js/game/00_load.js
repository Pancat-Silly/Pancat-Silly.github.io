// ===================== 4중인격 로딩 화면 (LOADV) =====================
// index.html에서 가장 먼저 불러서 js 파일이 하나씩 실행될 때마다(<script> load 이벤트) 화면을 그린다. 게임 에셋(단계 칸)과 직업(칸마다 아래에서 위로 차오름)을 따로 보여 줌 (사용자 요청)
//   직업 칸 = 그 직업의 js · 데이터 파일 + 효과음 파일. 실제로 받은 만큼만 차오름 (꾸며 낸 진행도 없음)
// 전체 js 개수는 #boot의 data-n (tools/bump_version.py가 커밋할 때 맞춤)
const LOADV = {
  on: false, st: {}, jb: {}, n: 0, N: 0, pct: 0, fly: new Map(),
  STEPS: [['file', '📦', '게임 파일'], ['map', '🗺️', '맵'], ['gfx', '🎥', '3D 화면'], ['block', '🧱', '블록'], ['pack', '🎨', '리소스팩'], ['snd', '🔊', '공용 효과음']],
  DATA: { frog: 'dude_new', dfrun: 'dude_new', seongjin: 'seryong', scratch_cat: 'scratch', scratch_boom: 'scratch', jeongyeon: 'jeongyeon' }, // js/data/<이름>.js → 직업
  // sounds/apvp/<이름>: 직업 (sounds/jobs/<직업>/ 은 폴더 이름으로 앎, 여기 없는 것은 공용)
  SND: Object.fromEntries(Object.entries({
    360: '360b 360number 360song', randomizer: 'baghakpersonalinformation whatforme', suno: 'runsuno study1b study2b wait', mefab3: 'comeon', viggle: '360degreespin destroyall2b thisdrone',
    summoner: 'aosonggotnie1b aosonggotnie2b ukchuk_1b ukchuk_2b', seryong: 'seryong1 seryong2 seryong_ult', ai: 'ai1 ai2',
    bilcorner: 'chang chang_2b chang_3b chang_5b chang_6b chang_9b chang_12b chang_14b changchan_follower_hurt', dude_new: 'dude_dance dudeshot' }).flatMap(([j, L]) => L.split(' ').map(k => [k, j]))),
  jobOf(u) { const m = /sounds\/jobs\/([^/]+)\//.exec(u); return m ? m[1] : this.SND[u.replace(/^.*\/|\.\w+$/g, '')] || ''; },
  init() {
    const q = new URLSearchParams(location.search), a = window.APVP_DEV || q.get('dev') === '1' ? 'apvp' : window.SITE_APP || q.get('app'), bo = document.getElementById('boot'); if (a !== 'apvp' || !bo) return;
    this.on = true; this.N = +bo.dataset.n || 0; bo.classList.add('ld');
    bo.querySelector('.bootin').innerHTML = '<div class="boott">4중인격 PvP</div>'
      + '<div class="ldnow"><i id="ldIc">📦</i><span><b id="bootMsg">게임 파일 받는 중…</b><small id="ldSub"></small></span><em id="bootPct"></em></div><div class="bootbar"><div id="bootBar"></div></div>'
      + '<div class="ldh">게임 에셋<span id="ldSn"></span></div><div class="ldst">' + this.STEPS.map(([k, ic, n]) => '<div data-k="' + k + '"><i>' + ic + '</i><b>' + n + '</b></div>').join('') + '</div>'
      + '<div class="ldh">직업<span id="ldJn"></span></div><div class="ldjb" id="ldJb"></div>'
      + '<button id="bootBg" class="hide" type="button">⏩ 백그라운드에서 받으면서 바로 시작하기</button><div class="boottip">처음 접속할 때는 게임 파일과 효과음을 전부 받은 뒤에 들어가서 몇 초 걸릴 수 있어요 · 받아 둔 효과음은 사이트가 업데이트될 때까지 다시 받지 않아요</div>';
    this.step('file');
    document.addEventListener('load', this.ev = e => { const s = e.target; if (s.tagName === 'SCRIPT' && s.src) this.file(s.src); }, true);
  },
  el(id) { return document.getElementById(id); },
  bar(p) { this.pct = Math.max(this.pct, Math.min(100, Math.round(p))); const b = this.el('bootBar'), n = this.el('bootPct'); if (b) b.style.width = this.pct + '%'; if (n) n.textContent = this.pct + '%'; },
  now(ic, msg, sub) { const i = this.el('ldIc'), m = this.el('bootMsg'), s = this.el('ldSub'); if (i && i.textContent !== ic) i.textContent = ic; if (m) m.textContent = msg; if (s) s.textContent = sub || ''; },
  // ---------- 게임 에셋 단계 ----------
  step(k) { // k 시작 (앞 단계는 끝난 것으로)
    if (!this.on) return; let past = true; for (const [q] of this.STEPS) { if (q === k) past = false; this.st[q] = q === k ? 1 : past ? 2 : 0; } this.draw();
  },
  draw() {
    let ok = 0; for (const d of document.querySelectorAll('#boot .ldst>div')) { const s = this.st[d.dataset.k]; d.className = s === 2 ? 'ok' : s === 1 ? 'on' : ''; if (s === 2) ok++; } const n = this.el('ldSn'); if (n) n.textContent = ok + ' / ' + this.STEPS.length;
  },
  // ---------- 직업 칸: files = js · 데이터 파일 수, snd = 효과음 수, got = 받은 것, part = 받는 중인 것들의 진행도 ----------
  J(id) { return this.jb[id] = this.jb[id] || { files: 1 + Object.values(this.DATA).filter(j => j === id).length, snd: 0, got: 0, part: 0, act: 0 }; },
  all() { return typeof SOUNDS === 'undefined' ? [] : [...new Set(Object.values(SOUNDS))].filter(v => /\.(mp3|ogg|wav)$/i.test(v)); },
  tiles() { // 04_items.js(JOB_ORDER)를 받은 뒤부터
    if (this.order || typeof JOB_ORDER === 'undefined') return; this.order = JOB_ORDER.slice(); const b = this.el('ldJb'); if (!b) return;
    b.innerHTML = this.order.map(() => '<div><i>❔</i><b>…</b></div>').join(''); this.order.forEach((id, i) => { this.J(id).el = b.children[i]; this.job(id); });
  },
  job(id) {
    const J = this.jb[id], D = typeof JOBS !== 'undefined' && JOBS[id]; if (!J || !J.el) return;
    if (D && !J.named) { J.named = true; J.snd = this.all().filter(u => this.jobOf(u) === id).length; J.el.innerHTML = '<i></i><b></b>'; J.el.children[0].textContent = D.icon; J.el.children[1].textContent = this.name(id); }
    const N = J.files + J.snd; J.ok = J.named && J.got >= N; J.el.style.setProperty('--p', Math.min(1, (J.got + J.part) / N)); J.el.className = J.ok ? J.bad ? 'bad' : 'ok' : J.act ? 'on' : '';
    const n = this.el('ldJn'); if (n) n.textContent = this.order.filter(q => this.jb[q] && this.jb[q].ok).length + ' / ' + this.order.length;
  },
  name(id) { const J = JOBS[id]; return J.name + (J.tag ? ' ' + J.tag : ''); },
  file(src) { // js 파일 하나 받음
    this.n++; this.tiles(); const m = /js\/(jobs|data)\/([^/?]+)\.js/.exec(src), id = m && (m[1] === 'jobs' ? m[2] : this.DATA[m[2]]); if (id) { this.J(id).got++; this.job(id); }
    const N = Math.max(this.N, this.n), D = m && m[1] === 'jobs' && typeof JOBS !== 'undefined' && JOBS[id]; this.now(D ? D.icon : '📦', D ? this.name(id) + ' 직업 불러오는 중…' : '게임 파일 받는 중…', '파일 ' + this.n + ' / ' + N); this.bar(30 * this.n / N);
  },
  ready() { // js를 전부 받음 (한 파일 빌드는 여기서 한 번에) → 받을 효과음 목록: 공용 먼저, 그다음 직업 순서대로
    if (!this.on) return; document.removeEventListener('load', this.ev, true); this.tiles(); for (const id of this.order) { const J = this.J(id); J.got = J.files; this.job(id); }
    const rank = u => this.order.indexOf(this.jobOf(u)); this.urls = this.all().sort((a, b) => rank(a) - rank(b)); this.com = this.urls.filter(u => rank(u) < 0).length;
  },
  // ---------- 효과음 (PRELOAD) ----------
  snd(u, f, got, tot) { // f: 0 시작 ~ 1 다 받음, -1 못 받음
    if (!this.on) return; const q = this.jobOf(u), id = this.jb[q] ? q : '', end = f < 0 || f >= 1; if (end) this.fly.delete(u); else this.fly.set(u, { id, f, got, tot });
    if (id) { const J = this.jb[id], L = [...this.fly.values()].filter(x => x.id === id); J.act = L.length; J.part = L.reduce((s, x) => s + x.f, 0); if (end) J.got++; if (f < 0) J.bad = 1; this.job(id); } else if (end && --this.com <= 0) { this.st.snd = 2; this.draw(); }
    const x = [...this.fly.values()][0]; if (!x) return; // 지금 받는 것 가운데 가장 먼저 시작한 것
    const J = x.id && this.jb[x.id], mb = b => (b / 1048576).toFixed(1);
    if (J) this.now(JOBS[x.id].icon, this.name(x.id) + ' 직업 불러오는 중…', '효과음 ' + (J.got - J.files + 1) + ' / ' + J.snd + (x.tot > 4e5 ? ' · ' + mb(x.got) + ' / ' + mb(x.tot) + 'MB' : '')); else this.now('🔊', '공용 효과음 받는 중…', '남은 파일 ' + this.com + '개');
  },
  sndBar(n, N) { let p = n; for (const x of this.fly.values()) p += x.f; this.bar(50 + 45 * p / Math.max(1, N)); },
  end() { if (!this.on) return; for (const k in this.st) this.st[k] = 2; this.draw(); const bad = this.urls.filter(u => !PRE_BYTES[u] && !this.fly.has(u)).length; this.now('✅', '준비 완료!', bad ? '못 받은 효과음 ' + bad + '개는 게임에서 다시 받아 볼게요' : this.urls.length && PRECACHE.hit >= this.urls.length ? '받아 둔 효과음을 그대로 썼어요' : ''); this.on = false; },
};
LOADV.init();
