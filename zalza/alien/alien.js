'use strict';
// ===================== 빡따빡 · 듀드 통역 (베타) =====================
// 사람이 개구리 말(🐸)로 말하고 손을 옆으로 내밀면(내 차례), 내가 그 말을 박자에 맞춰 통역한다 (외계인 모니터 얼굴이 말함).
// - 음악: music/alien.mp3 (파일 이름·메타데이터 지움)
// - 채보: alien/chart.json = 채보 제작기 '범용' 결과물 그대로. 이벤트 뜻:
//     1 = 사람이 말함(개구리 글자 하나 + 목소리 B·C·D)   2 = 내가 누르는 노트(같은 시각 텍스트 T = 그 노트의 대사)
//     3 = 사람이 손을 옆으로 내밂(내 차례, 챙)            4 = 끄덕임(목소리 A)            5 = 외계인들이 쳐다보는 화면으로 1박 장면 전환
//   채보 제작기 '듀드 통역' 게임의 '듀드 통역 음악'(gen_alien, 편집은 범용 화면 그대로)에서 고치면 그 채보로 함 (처음엔 chart.json을 넣어 둠)
// - 싱크·판정: 빡따빡 엔진 그대로 (audibleCtxTime, settings.offset/visOffset, JUDGE/MISS/WIN)
// - 그림: alien/img (사람 프레임·외계인 모니터 얼굴·모니터 테두리·외계인 무리 장면). 배경(정글)은 임시로 캔버스에 그림
// 조작: 스페이스/K/D/J/F/엔터/방향키 또는 화면 누르기 = 통역
(() => {
  const DIR = 'alien/', CHART = DIR + 'chart.json', SRC = 'music/alien.mp3', LOCAL = 'zalza.gen.gen_alien';
  let BEAT = 60 / 104;
  // 1번 이벤트 목소리: 원본 효과음 타이밍(1:03~1:47)에서 찾은 조각, 없으면 차례로
  const VOICE = { 5771: 'D', 6060: 'B', 6348: 'C', 6637: 'B', 6925: 'C', 10387: 'B', 10675: 'B', 10964: 'C', 11541: 'D', 15002: 'B', 15291: 'C', 15868: 'B', 16156: 'D', 16444: 'D', 20771: 'B', 24233: 'C', 24521: 'B', 24810: 'B', 25098: 'D', 25675: 'C', 28848: 'D', 29425: 'B', 29714: 'C', 30002: 'B', 33464: 'C', 33752: 'B', 34041: 'C', 34618: 'D', 34906: 'D', 39233: 'D' };
  const VSEQ = 'DBCBCDB';
  const GUNG = "'Gungsuh', '궁서', 'GungSeo', '궁서체', 'Batang', '바탕', serif";   // 통역 대사 글꼴 (사용자 요청: 궁서)
  const LANE_NAMES = { 1: '사람 말', 2: '통역(플레이어)', 3: '손 내밀기', 4: '끄덕', 5: '외계인 화면' };

  // ---------------- 화면 ----------------
  const css = `
  #scr-alien { padding: 0; }
  #scr-alien .stage { overflow: hidden; background: #000; touch-action: none; }
  #alBox { position: absolute; overflow: hidden; background: #1c2a2c; }   /* 게임 화면은 16:9 고정, 남는 곳은 검은 레터박스 (resize가 크기·위치를 정함) */
  #alCv { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
  #alExit { position: absolute; z-index: 5; left: 24px; top: 16px; display: flex; flex-direction: column; align-items: center; gap: 2px; background: none; border: none; padding: 0; color: #fff; text-shadow: 0 1px 3px #0006; }
  #alExit i { width: 56px; height: 56px; border: 4px solid #fff; border-radius: 30%; display: grid; place-items: center; font-style: normal; font-weight: 900; font-size: 30px; background: #8b4cc9; box-shadow: 0 3px 0 #0003; }
  #alExit small { font-size: 11px; letter-spacing: .15em; font-weight: 700; }
  #alTitle { position: absolute; z-index: 4; left: 96px; top: 14px; font-size: 32px; font-weight: 900; color: #fff; text-shadow: 2px 0 #4a1d7a, -2px 0 #4a1d7a, 0 2px #4a1d7a, 0 -2px #4a1d7a, 1.5px 1.5px #4a1d7a, -1.5px 1.5px #4a1d7a, 1.5px -1.5px #4a1d7a, -1.5px -1.5px #4a1d7a, 0 4px 0 #4a1d7a; white-space: nowrap; pointer-events: none; }
  #alTitle small { display: block; font-size: 15px; text-shadow: 0 1px 2px #0006; font-variant-numeric: tabular-nums; }
  #alCombo { position: absolute; z-index: 4; right: 26px; top: 18px; font-size: 26px; font-weight: 900; color: #fff; text-shadow: 0 2px 0 #8b4cc9, 0 0 6px #0005; pointer-events: none; }
  #alLoad { position: absolute; z-index: 6; left: 50%; top: 50%; transform: translate(-50%, -50%); color: #fff; font-size: 22px; font-weight: 800; text-shadow: 0 2px 4px #0008; }
  .alCard { position: absolute; z-index: 7; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 400px; text-align: center; background: #fff; color: #1d1b22; border-radius: 18px; padding: 18px 20px; box-shadow: 0 8px 0 #0002, 0 10px 30px #0004; border: 4px solid #8b4cc9; }
  .alCard h3 { margin: 0 0 10px; font-size: 26px; color: #6b2fa8; }
  .alCard p { margin: 6px 0; font-size: 15px; line-height: 1.5; }
  .alCard kbd { display: inline-block; padding: 0 6px; border: 1px solid #ccc; border-bottom-width: 3px; border-radius: 5px; font: 700 13px/20px var(--font); background: #fafafa; }
  .alCard .btn { margin-top: 10px; }
  #alResAcc { font-size: 46px; font-weight: 900; margin: 4px 0; }
  #alResRank { font-size: 20px; font-weight: 900; color: #6b2fa8; }
  #alResRows { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 14px; margin: 10px 0; text-align: left; font-size: 14px; }
  #alResRows div { display: flex; justify-content: space-between; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const sec = document.createElement('section'); sec.className = 'screen'; sec.id = 'scr-alien'; sec.hidden = true;
  sec.innerHTML = `<div class="stageBox"><div class="stage" id="alStage"><div id="alBox">
    <canvas id="alCv"></canvas>
    <button id="alExit" aria-label="나가기 (ESC)"><i>✕</i><small>ESC</small></button>
    <div id="alTitle">듀드 통역<small id="alAcc">100.00%</small></div>
    <div id="alCombo"></div>
    <div id="alLoad" hidden>불러오는 중…</div>
    <div class="alCard" id="alRes" hidden>
      <div class="muted">듀드 통역</div>
      <div id="alResAcc"></div><div id="alResRank"></div>
      <div id="alResRows"></div>
      <button class="btn primary" id="alAgain">다시 하기</button> <button class="btn" id="alClose">나가기</button>
    </div>
  </div></div></div>`;
  $('app').appendChild(sec);
  SCREENS.alien = { title: '듀드 통역', parent: 'select' };
  const card = document.createElement('button'); card.className = 'gameCard'; card.dataset.game = 'alien'; card.dataset.sub = '베타';
  card.dataset.desc = '사람이 개구리 말로 이야기하면, 손을 내밀 때 같은 리듬으로 통역해 주세요!';
  card.innerHTML = '<div class="art"><canvas width="300" height="300"></canvas></div><b>듀드 통역</b><span>베타</span>';
  const grid = $('selGrid'); grid.insertBefore(card, grid.querySelector('.slotEmpty'));
  card.addEventListener('click', () => enter());
  // 채보 제작기 범용 곡 목록에 이 음악
  SONGS.push({ id: 'gen_alien', game: 'alien', gen: true, title: '듀드 통역 음악', src: SRC });

  // ---------------- 그림 · 소리 ----------------
  const IMG = {};
  const imgP = Promise.all(['person', 'creature', 'frame', 'aliens'].map(n => new Promise(ok => {
    const im = new Image(); im.onload = im.onerror = () => ok(); im.src = withVer(DIR + 'img/' + n + '.webp'); IMG[n] = im;
  }))).then(() => cardArt());
  // 관중 실루엣: 사용자가 준 GIF(1920×501, 30ms × 299프레임)를 흰 바탕 검은 실루엣 영상으로 줄인 것(768×202). multiply로 그려 흰색은 투명.
  // 원본은 끝과 처음이 이어지지 않아 루프 때 튀어서, 마지막 45프레임을 처음 45프레임으로 서서히 겹쳐 이어지게 만든 254프레임 영상(끝 → 처음이 자연스럽게 이어짐)
  // 재생 속도는 영상 시간 기준(화면 주사율과 상관없음). 0.8배속 (사용자 요청: 원래 1.6배로 돌던 것의 절반)
  const CROWD = document.createElement('video');
  Object.assign(CROWD, { muted: true, loop: true, playsInline: true, preload: 'auto' }); CROWD.setAttribute('playsinline', ''); CROWD.setAttribute('muted', '');
  CROWD.src = withVer(DIR + 'img/crowd.mp4');
  const crowdRate = () => 0.8;
  const crowdPlay = on => { try { if (on) { CROWD.playbackRate = crowdRate(); const q = CROWD.play(); if (q && q.catch) q.catch(() => { }); } else CROWD.pause(); } catch (e) { } };
  const INTRO = 3, INTRO_Z = 0.72, SQ_T = 0.1;   // 시작 카메라(초, 처음 배율) · 외계인 눌림 시간(초)
  const PW = 290, PH = 305, CW = 434, CH = 256;   // 사람 프레임(front0~3, turned0~3, belly, stand0~3) · 외계인(기본/소리침/물결)
  const SFX = {};
  let sfxP = null;
  const loadSfx = () => sfxP || (sfxP = Promise.all(['vA', 'vB', 'vC', 'vD', 'chang', 'low'].map(n => loadBuffer(withVer(DIR + 'sfx/' + n + '.mp3')).then(b => (SFX[n] = b)).catch(() => { }))));
  const live = [];
  function play(name, at, vol = 1) {
    const b = SFX[name]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol;
    s.connect(g).connect(sfxGain); s.start(Math.max(at, ctx.currentTime)); live.push(s);
    s.onended = () => { const i = live.indexOf(s); if (i >= 0) live.splice(i, 1); };
  }
  const stopLive = () => { live.splice(0).forEach(s => { try { s.stop(); } catch (e) { } }); };

  // 개구리 글자 (frog_emoji.svg, viewBox 100×96)
  const FROG_HEAD = new Path2D('M50 22 C46 12 38 6 29 6 C18 6 10 14 10 25 C10 30 12 33 11 37 C6 45 5 54 5 62 C5 80 25 89 50 89 C75 89 95 80 95 62 C95 54 94 45 89 37 C88 33 90 30 90 25 C90 14 82 6 71 6 C62 6 54 12 50 22 Z');
  const FROG_MOUTH = new Path2D('M6 66 C14 65 20 58 30 53 C38 49 44 47.5 50 47.5 C56 47.5 62 49 70 53 C80 58 86 65 94 66');
  function drawFrog(g, x, y, size) {
    g.save(); g.translate(x - size / 2, y - size * 0.48); g.scale(size / 100, size / 100);
    g.lineCap = g.lineJoin = 'round';
    for (const [col, w, r] of [['#6b5a44', 17, 14], ['#fff', 9.5, 11]]) {
      g.strokeStyle = col; g.lineWidth = w; g.stroke(FROG_HEAD); g.stroke(FROG_MOUTH);
      g.fillStyle = col; for (const [cx, cy, cr] of [[29, 25, r], [71, 25, r], [45.5, 40.5, r - 7.4], [54.5, 40.5, r - 7.4]]) { g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill(); }
    }
    g.restore();
  }

  // 임시 배경 (정글 비슷한 것): 한 번 그려 둠
  let bgCv = null;
  function jungle() {
    if (bgCv) return bgCv;
    const c = document.createElement('canvas'); c.width = 960; c.height = 576; const g = c.getContext('2d');
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const sk = g.createLinearGradient(0, 40, 0, 470); sk.addColorStop(0, '#cfeefa'); sk.addColorStop(0.55, '#e9f7e4'); sk.addColorStop(1, '#9fd38f'); g.fillStyle = sk; g.fillRect(0, 0, 960, 576);
    const tree = (x, y, h, col, lc) => {
      g.strokeStyle = col; g.lineWidth = 7 + h / 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - 0.5) * 30, y - h / 2, x + (rnd() - 0.5) * 16, y - h); g.stroke();
      const tx = x, ty = y - h; g.fillStyle = lc;
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (k - 3) * 0.48 + (rnd() - 0.5) * 0.2, L = h * (0.35 + rnd() * 0.15);
        g.save(); g.translate(tx, ty); g.rotate(a); g.beginPath(); g.ellipse(L / 2, 0, L / 2, L / 7, 0.15 * (k < 3 ? -1 : 1), 0, 7); g.fill(); g.restore();
      }
    };
    for (let i = 0; i < 16; i++) tree(rnd() * 960, 330 + rnd() * 20, 180 + rnd() * 90, '#9db79a', '#86b585');
    for (let i = 0; i < 10; i++) tree(rnd() * 960, 360 + rnd() * 20, 220 + rnd() * 90, '#7a9468', '#4f9a4f');
    g.fillStyle = '#5aa356'; g.fillRect(0, 360, 960, 216);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) {
      const x = rnd() * 980 - 10, y = 365 + r * 30 + rnd() * 18, s = 26 + r * 10 + rnd() * 10;
      g.fillStyle = ['#3d8a41', '#4fa24c', '#6dbb5e', '#2f7a37'][(i + r) % 4];
      g.beginPath(); g.ellipse(x, y, s, s * 0.45, (rnd() - 0.5) * 0.8, 0, 7); g.fill();
    }
    return (bgCv = c);
  }

  // ---------------- 채보 ----------------
  const A = { buf: null, ev: [], notes: [], fgs: [], tgs: [], pev: [], cuts: [], sched: [], src: null, startAt: 0, playing: false, token: 0,
    cnt: { p: 0, g: 0, o: 0, m: 0 }, pts: 0, combo: 0, maxCombo: 0, pops: [], faceAt: -1e9, keys: new Set(), from: 'file' };
  const pos = () => (audibleNow() - A.startAt) * DEVF.rate;   // 배속(개발자 메뉴)이면 × rate
  const pressPos = e => (audibleCtxTime(evTime(e)) - settings.offset / 1000 - A.startAt) * DEVF.rate;
  function parse(d) {
    if (d.bpm > 0) BEAT = 60 / d.bpm;
    A.intro0 = (+d.phaseMs || 0) / 1000;   // 채보 첫 박(phaseMs)이 지난 뒤부터 인트로 줌인·암전 해제
    const ev = (d.events || d.ev || []).filter(a => Array.isArray(a) && isFinite(a[0])).map(a => ({ ms: +a[0], t: a[0] / 1000, k: String(a[1]), txt: a[1] === 'T' ? String(a[2] || '') : null })).sort((a, b) => a.t - b.t);
    // 끄덕(4)은 항상 두 번: 혼자 있는 4는 실수라 반 박 뒤에 하나 더 넣음
    ev.filter(e => e.k === '4').forEach((e, i, a4) => {
      const near = a4.some(o => o !== e && Math.abs(o.t - e.t) < BEAT * 0.75);
      if (!near) ev.push({ ms: e.ms + Math.round(BEAT * 500), t: e.t + BEAT / 2, k: '4', txt: null });
    });
    ev.sort((a, b) => a.t - b.t);
    const texts = ev.filter(e => e.k === 'T'), main = ev.filter(e => e.k !== 'T');
    const notes = [], fgs = [], tgs = [], pev = [], cuts = [];
    let fg = null, tg = null, vi = 0;
    main.forEach((e, i) => {
      const nx = main[i + 1];
      if (e.k === '1') {
        if (!fg) { fg = { t0: e.t, times: [], end: Infinity }; fgs.push(fg); vi = 0; }
        fg.times.push(e.t); e.fg = fg; e.voice = VOICE[e.ms] || VSEQ[vi % VSEQ.length]; vi++;
        if (!nx || nx.k !== '1') { fg.end = nx ? nx.t : e.t + BEAT; fg = null; }
      }
      if (e.k === '2') {
        if (!tg) { tg = { t0: e.t, notes: [], end: Infinity, miss: false }; tgs.push(tg); }
        const tx = texts.find(x => Math.abs(x.t - e.t) < 0.012);
        const n = { t: e.t, txt: tx ? tx.txt : '', j: null, g: tg }; tg.notes.push(n); notes.push(n);
        if (!nx || nx.k !== '2') { tg.end = nx && nx.k === '5' ? nx.t : Math.min(nx ? nx.t : Infinity, e.t + BEAT * 1.5); tg = null; }   // 바로 뒤가 외계인 장면(5)이면 장면이 바뀔 때까지 (마지막 '봉화산 …')
      }
      if (e.k === '1' || e.k === '3' || e.k === '4') pev.push(e);
      if (e.k === '4') { const pv = main[i - 1]; e.second = !!(pv && pv.k === '4' && e.t - pv.t < BEAT * 0.75); }   // 두 번째 끄덕
      if (e.k === '5') { cuts.push(e); e.last = !nx; }   // 채보 마지막 5 = 외계인들이 쳐다보는 화면으로 끝까지
    });
    Object.assign(A, { ev: main, notes, fgs, tgs, pev, cuts });
  }
  async function chartData() {
    let file = null;
    try { const r = await fetch(withVer(CHART), { cache: 'no-cache' }); if (r.ok) file = await r.json(); } catch (e) { }
    const loc = store.get(LOCAL, null);
    // 채보 제작기에서 고친 적이 없으면(비었거나 넣어 둔 것 그대로) chart.json을 넣어 둠 → 제작기에서 바로 고칠 수 있게
    if (file && (!loc || loc.seed || !Array.isArray(loc.ev) || !loc.ev.length)) store.set(LOCAL, { ev: file.events, names: LANE_NAMES, memo: '', seed: 1 });
    if (loc && !loc.seed && Array.isArray(loc.ev) && loc.ev.length) { A.from = 'local'; return { bpm: file && file.bpm, events: loc.ev }; }
    A.from = 'file'; return file || { events: [] };
  }
  chartData().catch(() => { });   // 처음 열 때 제작기용 채보를 넣어 둠

  // ---------------- 진행 ----------------
  async function enter() {
    go('alien'); reset(); fitStages(); resize();
    $('alLoad').hidden = false;
    const tk = ++A.token;
    try {
      const [buf, d] = await Promise.all([A.buf || loadBuffer(SRC), chartData(), loadSfx(), imgP]);
      A.buf = buf; parse(d);
    } catch (e) { $('alLoad').hidden = true; toast('음악을 불러오지 못했어요'); return; }
    if (tk !== A.token || screen !== 'alien') return;
    $('alLoad').hidden = true;
    if (A.from === 'local') toast('채보 제작기에서 고친 채보로 해요');
    start();
  }
  function reset() {
    stop();
    A.cnt = { p: 0, g: 0, o: 0, m: 0 }; A.pts = A.combo = A.maxCombo = 0; A.pops = []; A.keys.clear(); A.faceAt = -1e9;
    A.notes.forEach(n => (n.j = null, n.hs = false)); A.tgs.forEach(g => (g.miss = false)); A.ev.forEach(e => (e.sch = false));
    $('alRes').hidden = true; hud();
  }
  function start() {
    reset(); unlock();
    if (!A.buf) return;
    const s = ctx.createBufferSource(); s.buffer = A.buf; s.connect(musicGain);
    s.playbackRate.value = DEVF.rate; A.startAt = ctx.currentTime + 0.6; s.start(A.startAt);
    s.onended = () => { if (A.src === s) { A.src = null; A.playing = false; A.ended = true; result(); } };
    A.src = s; A.playing = true; A.ended = false; crowdPlay(true);
  }
  function stop() {
    A.token++; stopLive();
    if (A.src) { try { A.src.onended = null; A.src.stop(); } catch (e) { } }
    A.src = null; A.playing = false;
  }
  $('alExit').addEventListener('click', e => { e.stopPropagation(); go('select'); });
  $('alAgain').addEventListener('click', e => { e.stopPropagation(); start(); });
  $('alClose').addEventListener('click', e => { e.stopPropagation(); go('select'); });

  // ---------------- 판정 ----------------
  function judge(n, jd, dms) {
    n.j = jd.key; n.d = dms; A.cnt[jd.key]++;
    if (jd === MISS) { A.combo = 0; n.g.miss = true; }
    else { A.pts += jd.pts; A.combo++; A.maxCombo = Math.max(A.maxCombo, A.combo); }
    A.pops.push({ t0: performance.now(), txt: jd.name, col: jd.color, ms: jd === MISS ? null : dms });
    hud();
  }
  const acc = () => { const n = A.cnt.p + A.cnt.g + A.cnt.o + A.cnt.m; return n ? A.pts / n : 100; };
  function hud() { $('alAcc').textContent = acc().toFixed(2) + '%'; $('alCombo').textContent = A.combo >= 4 ? A.combo + ' COMBO' : ''; }
  function press(e) {
    A.faceAt = performance.now();
    // 마지막 외계인 무리 화면(채보 마지막 5)부터는 눌러도 소리 안 냄 (판정할 노트도 없음)
    const lc = A.cuts[A.cuts.length - 1], fin = A.ended || (A.src && lc && lc.last && pressPos(e) >= lc.t);
    if (settings.noteSnd !== false && !fin) play('low', ctx.currentTime, 0.9);
    if (!A.src || fin) return;
    const p = pressPos(e), w = WIN / 1000 * DEVF.rate;   // 판정 범위·보정은 실제 시간 → 곡 시간으로는 × 배속
    let best = null;
    for (const n of A.notes) { if (n.t - p > w) break; if (n.j || p - n.t > w) continue; if (!best || Math.abs(n.t - p) < Math.abs(best.t - p)) best = n; }
    if (best) { const dms = (p - best.t) * 1000 / DEVF.rate; judge(best, JUDGE.find(j => Math.abs(dms) <= j.win), dms); }
  }
  $('alStage').addEventListener('pointerdown', e => { if (e.target.closest('button,.alCard')) return; e.preventDefault(); press(e); });
  const KEYS = ['Space', 'KeyK', 'KeyD', 'KeyJ', 'KeyF', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  function key(e, isDown) {
    if (!KEYS.includes(e.code)) return false;
    e.preventDefault();
    if (isDown) { if (e.repeat || A.keys.has(e.code)) return true; A.keys.add(e.code); press(e); }
    else A.keys.delete(e.code);
    return true;
  }
  window.addEventListener('keyup', e => { if (screen === 'alien') key(e, false); });
  function result() {
    // 공용 결과 화면 (game.html RES)
    RES.show({ title: '듀드 통역', who: '외계인', notes: A.notes.map(n => ({ t: n.t, j: n.j, d: n.d })),
      onAgain: () => start(), onClose: () => go('select') });
    if (typeof selBest === 'function' && !devNoRec()) selBest('alien', acc());
  }

  // ---------------- 그리기 ----------------
  const R = { W: 960, H: 540, s: 1, dpr: 1, q: 1, done: 0 };
  function resize() {
    const stEl = $('alStage'); if (!stEl || stEl.offsetParent === null) return;
    const s = parseFloat(stEl.style.getPropertyValue('--s')) || 1, SW = stEl.clientWidth || 960, SH = stEl.clientHeight || 540;
    const W = Math.min(SW, SH * 16 / 9), H = W * 9 / 16, box = $('alBox');
    Object.assign(box.style, { left: (SW - W) / 2 + 'px', top: (SH - H) / 2 + 'px', width: W + 'px', height: H + 'px' });
    const dpr = Math.max(0.5, Math.min(isTouch ? 1.5 : 2, window.devicePixelRatio || 1, 1920 / (W * s)));
    if (R.W === W && R.H === H && R.s === s && R.dpr === dpr && R.done) return;
    Object.assign(R, { W, H, s, dpr, done: 1 });
    const c = $('alCv'); c.width = Math.round(W * s * dpr); c.height = Math.round(H * s * dpr);
  }
  const lastOf = (arr, t) => { let r = null; for (const e of arr) { if (e.t > t) break; r = e; } return r; };
  // 사람 프레임 (atlas: 0~3 front, 4~7 turned, 8 belly, 9~12 stand). 에셋 person_anim.json 대로:
  //   stand = 평소 서 있는 모습 4프레임 8fps 반복 · belly = 고개만 옆으로(말할 때, 1장) · turned = 팔을 옆으로 내민 4프레임 12fps(3에서 1박)
  //   front = 끄덕 두 번이 든 4프레임(숙임·듦·숙임·듦): 첫 번째 4 → 0·1, 두 번째 4 → 2·3 (숙인 프레임 0.13초 뒤 든 프레임)
  function personFrame(t) {
    const e = lastOf(A.pev, t);
    if (e) {
      const d = t - e.t;
      if (e.k === '1' && t < e.fg.end) return 8;
      if (e.k === '3' && d < BEAT) return 4 + Math.floor(d * 12) % 4;
      if (e.k === '4' && d < BEAT * 0.75) return (e.second ? 2 : 0) + (d < 0.13 ? 0 : 1);
    }
    return 9 + Math.floor((t < 0 ? performance.now() / 1000 : t) * 8) % 4;   // 시작 전에도 서 있는 동작
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrap(g, txt, maxW) {
    const out = []; let line = '';
    for (const ch of txt) { if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch === ' ' ? '' : ch; } else line += ch; }
    if (line) out.push(line); return out;
  }
  function crowd(g, x0, x1, beat) {
    g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineCap = 'round';
    let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let x = x0 - 40; x < x1 + 40; x += 34 + rnd() * 18) {
      const y = 478 + rnd() * 34, r = 17 + rnd() * 8, ph = rnd() * 6.28, up = rnd() < 0.6;
      const bob = Math.abs(Math.sin((beat + ph) * Math.PI)) * 6;
      g.beginPath(); g.arc(x, y - bob, r, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x, y + r * 2.4 - bob, r * 1.6, r * 1.9, 0, 0, 7); g.fill();
      if (up) {
        g.lineWidth = 8; const sw = Math.sin((beat + ph) * Math.PI) * 0.25, s2 = rnd() < 0.5 ? -1 : 1;
        const ax = x + s2 * r * 0.9, ay = y + r * 0.9 - bob, L = 60 + rnd() * 25, a = -Math.PI / 2 + s2 * 0.35 + sw;
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); g.stroke();
        g.beginPath(); g.arc(ax + Math.cos(a) * L, ay + Math.sin(a) * L, 7, 0, 7); g.fill();
      }
    }
  }
  function draw(g, t) {
    const W = R.W, H = R.H, k = R.s * R.dpr, fk = W / 960, ox = (W - 960 * fk) / 2, oy = (H - 576 * fk) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1c2a2c'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(k * fk, 0, 0, k * fk, k * ox, k * oy);
    if (A.ended && A.cuts.length && A.cuts[A.cuts.length - 1].last) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); return; }   // 끝난 뒤(결과 창)도 검은 화면
    // 5: 외계인들이 쳐다보는 화면 (1박)
    const cut = lastOf(A.cuts, t);
    if (cut && cut.last && t >= cut.t) {   // 마지막: 확대된 외계인들이 4박 동안 뒤로 물러나듯 축소되며 서서히 검게 → 검은 화면
      const u = (t - cut.t) / (BEAT * 4);
      if (u >= 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); return; }
      const z = 1 + 0.45 * Math.pow(1 - u, 3);   // 1.45배 → 1배 (처음엔 빠르게, 끝엔 천천히)
      if (IMG.aliens.complete) g.drawImage(IMG.aliens, 480 - 480 * z, 288 - 288 * z, 960 * z, 576 * z);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(0,0,0,${u})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height);   // 검은색이 0 → 100%로 서서히
      return;
    }
    if (cut && t - cut.t < BEAT) { if (IMG.aliens.complete) g.drawImage(IMG.aliens, 0, 0, 960, 576); drawPops(g); return; }
    // 시작 카메라: 원작처럼 더 멀리서(0.72배) 지금 화면까지 천천히 다가감 (음악 시작 버튼 뒤 0.6초 + 2.4초, easeOutCubic). 시작 전엔 먼 화면
    const ti = A.playing ? t - (A.intro0 || 0) : A.ended ? 9 : 0, zu = Math.min(1, Math.max(0, ti / INTRO)), zc = INTRO_Z + (1 - INTRO_Z) * (1 - Math.pow(1 - zu, 3));
    g.save();
    if (zc < 1) { g.translate(480, 250); g.scale(zc, zc); g.translate(-480, -250); }
    // 모니터 안: 배경 + 외계인 + 사람
    g.save(); roundRect(g, 38, 42, 892, 424, 70); g.clip();
    g.drawImage(jungle(), 0, 0);
    const beat = t / BEAT, now = performance.now();
    if (IMG.creature.complete) {
      // 누르면(말하면) reference처럼: 얼굴 소리침 → 물결 → 기본, 몸은 아래로 눌렸다(squish) 돌아옴
      // (reference 24fps 분석: 누른 프레임에 약 화면 높이 4%만큼 내려가고 살짝 넓어짐, 다음 프레임 절반, 그다음 원래대로)
      const fd = (now - A.faceAt) / 1000, face = fd < 0.06 ? 1 : fd < 0.12 ? 2 : 0;
      const q = fd < SQ_T ? Math.pow(1 - fd / SQ_T, 1.5) : 0, sw = 330 * (1 + 0.05 * q), sh = 195 * (1 - 0.07 * q);
      g.drawImage(IMG.creature, face * CW, 0, CW, CH, 260 - sw / 2, 242 + 22 * q + (195 - sh) * 0.3, sw, sh);
    }
    if (IMG.person.complete) {
      // 사람이 말할 때(이벤트 1)마다 외계인과 같은 squish, 세기는 절반 (말하는 사진이 한 장뿐이라 허전해서)
      const e = lastOf(A.pev, t), d = e && e.k === '1' ? t - e.t : 9;
      const q = d >= 0 && d < SQ_T ? Math.pow(1 - d / SQ_T, 1.5) * 0.5 : 0, pw = 340 * (1 + 0.05 * q), ph = 358 * (1 - 0.07 * q);
      g.drawImage(IMG.person, personFrame(t) * PW, 0, PW, PH, 690 - pw / 2, 92 + 22 * q + (358 - ph) * 0.3, pw, ph);
    }
    g.restore();
    if (IMG.frame.complete) g.drawImage(IMG.frame, 0, 0, 960, 576);
    if (CROWD.readyState >= 2) {   // 박스 아래쪽에 GIF 비율 그대로, reference처럼 아래로 조금 내려 아랫부분은 화면 밖
      g.globalCompositeOperation = 'multiply'; g.drawImage(CROWD, 0, 352, 960, 252);
      if (zc < 1) {   // 멀리서 볼 때 양옆도 관중 (뒤집어 이어 붙임)
        g.save(); g.scale(-1, 1); g.drawImage(CROWD, 0, 352, 960, 252); g.drawImage(CROWD, -1920, 352, 960, 252); g.restore();
      }
      g.globalCompositeOperation = 'source-over';
    } else crowd(g, -ox / fk - 400, (W - ox) / fk + 400, t >= 0 ? beat : 0);   // 영상이 아직이면 그려 둔 관중
    g.restore();
    // 사람 말풍선 (개구리 글자)
    const fg = A.fgs.find(x => t >= x.t0 - 0.02 && t < x.end);
    if (fg) {
      const n = fg.times.filter(x => x <= t + 0.02).length;
      g.fillStyle = 'rgba(236,228,186,.94)'; g.strokeStyle = '#7d3c98'; g.lineWidth = 5;
      g.beginPath(); g.ellipse(470, 462, 330, 46, 0, 0, 7); g.moveTo(690, 428); g.lineTo(735, 392); g.lineTo(735, 430); g.fill(); g.stroke();
      g.fillStyle = 'rgba(236,228,186,1)'; g.beginPath(); g.ellipse(470, 462, 326, 42, 0, 0, 7); g.fill();
      // 원작처럼 리듬대로 놓음: 8분음표 하나 = 한 칸, 쉬는 자리는 비워 둠 (더 촘촘하면 칸을 좁힘)
      const slot = q => (q - fg.t0) / (BEAT / 2), span = slot(fg.times[fg.times.length - 1]) + 1;
      const sz = Math.min(50, 580 / span);
      for (let i = 0; i < n; i++) {
        const d = t - fg.times[i], s = d < 0.08 ? 0.6 + d / 0.08 * 0.55 : d < 0.16 ? 1.15 - (d - 0.08) / 0.08 * 0.15 : 1;
        drawFrog(g, 470 + (slot(fg.times[i]) - (span - 1) / 2) * sz * 1.08, 464, sz * 0.9 * s);
      }
    }
    // 통역 말풍선 (맞힌 대사)
    const tg = A.tgs.find(x => t >= x.t0 - 0.02 && t < x.end);
    if (tg) {
      const txt = tg.notes.filter(n => n.j).map(n => (n.j === 'm' ? '?' : n.txt)).join('');   // 놓친 대사는 ?
      // 말풍선 크기는 그대로. 말풍선보다 길면 말풍선 밖으로 나가 화면 너비 안에서 줄을 바꾸고, 마지막 줄을 말풍선 가운데에 두고 앞 줄들은 위로 넘쳐 나감 (reference 영상처럼)
      const bw = 420, bh = 76, bx = 480 - bw / 2, byy = 424, fs = 38, lh = fs * 1.2;
      g.font = `${fs}px ${GUNG}`;
      const lines = g.measureText(txt).width <= bw - 44 ? [txt] : wrap(g, txt, 900);   // 말풍선을 넘으면 화면 너비(양옆 30px 남김) 안에서 줄바꿈
      g.fillStyle = 'rgba(240,240,240,.95)'; g.strokeStyle = '#9a9a9a'; g.lineWidth = 4;
      roundRect(g, bx, byy, bw, bh, 22); g.fill(); g.stroke();
      // 꼬리: 통역하는 외계인 쪽(왼쪽 위)
      g.beginPath(); g.moveTo(bx + 70, byy + 2); g.lineTo(bx + 52, byy - 30); g.lineTo(bx + 104, byy + 2); g.fill(); g.stroke();
      g.fillRect(bx + 66, byy + 2, 42, 6);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      lines.forEach((l, i) => {
        const y = byy + bh / 2 - (lines.length - 1 - i) * lh;
        if (y < byy + 8 || g.measureText(l).width > bw - 44) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.strokeText(l, 480, y); }   // 말풍선 밖으로 넘친 줄은 흰 테두리
        g.fillStyle = '#111'; g.fillText(l, 480, y);
      });
    }
    drawPops(g);
    if (zu < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(0,0,0,${1 - zu})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }   // 인트로: 검은색 100% → 0% (줌인과 함께)
  }
  function drawPops(g) {
    const now = performance.now();
    A.pops = A.pops.filter(p => now - p.t0 < 650);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    A.pops.forEach((p, i) => {
      const d = (now - p.t0) / 650; g.globalAlpha = 1 - d * d;
      g.font = '900 30px sans-serif'; g.lineWidth = 6; g.strokeStyle = '#000a'; const y = 225 - d * 34;
      g.strokeText(p.txt, 260, y); g.fillStyle = p.col; g.fillText(p.txt, 260, y);
      if (p.ms != null) { g.font = '700 15px sans-serif'; const s = (p.ms > 0 ? '+' : '') + Math.round(p.ms) + 'ms'; g.strokeText(s, 260, y + 24); g.fillStyle = '#fff'; g.fillText(s, 260, y + 24); }
    });
    g.globalAlpha = 1;
  }
  function tick() {
    resize();
    const tj = A.playing ? pos() - settings.offset / 1000 * DEVF.rate : -1, t = tj + (settings.visOffset || 0) / 1000 * DEVF.rate;
    if (A.playing) {
      const late = WIN / 1000 * DEVF.rate;
      if (DEVF.auto) for (const n of A.notes) { if (n.t > tj) break; if (n.j) continue;   // 개발자: 자동 플레이
        A.faceAt = performance.now(); if (settings.noteSnd !== false) play('low', ctx.currentTime, 0.9); judge(n, JUDGE[0], 0); }
      for (const n of A.notes) { if (n.t > tj) break; if (!n.j && tj - n.t > late) judge(n, MISS); }
      // 사람 목소리(1)·챙(3)·끄덕(4) 예약
      const now = ctx.currentTime;
      for (const e of A.ev) {
        if (e.sch) continue; const at = A.startAt + e.t / DEVF.rate; if (at > now + 0.3) break; e.sch = true; if (at < now - 0.02) continue;
        if (e.k === '1') play('v' + e.voice, at, 0.9); else if (e.k === '3') play('chang', at, 0.9); else if (e.k === '4') play('vA', at, 0.9);
      }
      // 노트음을 껐으면 내 저음 목소리를 채보대로
      if (settings.noteSnd === false) for (const n of A.notes) { if (n.hs) continue; const at = A.startAt + n.t / DEVF.rate; if (at > now + 0.3) break; n.hs = true; if (at >= now - 0.02) play('low', at, 0.9); }
    }
    draw($('alCv').getContext('2d'), t);
  }
  function onGo(name, prev) { if (prev === 'alien' && name !== 'alien') { stop(); crowdPlay(false); } if (name === 'alien') crowdPlay(true); }
  function cardArt() {
    const c = card.querySelector('canvas'), g = c.getContext('2d');
    g.drawImage(jungle(), 180, 40, 600, 520, 0, 0, 300, 300);
    if (IMG.creature.complete) g.drawImage(IMG.creature, CW, 0, CW, CH, -10, 120, 320, 189);
    g.fillStyle = 'rgba(236,228,186,1)'; g.strokeStyle = '#7d3c98'; g.lineWidth = 5; g.beginPath(); g.ellipse(150, 62, 120, 40, 0, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 3; i++) drawFrog(g, 90 + i * 60, 64, 44);
  }

  // 튜토리얼·인트로 장면용 게임 화면 조각 (tut.js 🎮 게임 화면). 무대 960×540 좌표(게임은 960×576을 위아래 18px 잘라 보임 → y - 18)
  // 사람·외계인은 그림 한 장에 든 여러 모습(cells: 키마다 모습 번호), 정글·관중·말풍선은 지금 그린 그림(dataURL)
  async function kit() {
    await imgP;
    const Y = -18, src = n => withVer(DIR + 'img/' + n + '.webp'), url = c => { const u = c.toDataURL('image/webp', 0.88); return u.startsWith('data:image/webp') ? u : c.toDataURL('image/png'); };
    const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const L = [];
    const jc = cvs(892, 424), jg = jc.getContext('2d'); jg.translate(-38, -42); roundRect(jg, 38, 42, 892, 424, 70); jg.clip(); jg.drawImage(jungle(), 0, 0);
    L.push({ type: 'img', name: '정글 배경', src: url(jc), w: 892, h: 424, keys: [{ x: 484, y: 254 + Y }] });
    const PN = ['앞 1', '앞 2 (끄덕)', '앞 3', '앞 4 (끄덕)', '손 내밂 1', '손 내밂 2', '손 내밂 3', '손 내밂 4', '고개 돌림 (말함)', '서 있음 1', '서 있음 2', '서 있음 3', '서 있음 4'];
    L.push({ type: 'img', name: '외계인 (나)', src: src('creature'), w: 330, h: 195, sheet: { W: CW * 3, H: CH }, cells: ['기본', '소리침', '물결'].map((n, i) => ({ x: i * CW, y: 0, w: CW, h: CH, n })), keys: [{ x: 260, y: 242 + 97.5 + Y, f: 0 }] });
    L.push({ type: 'img', name: '사람', src: src('person'), w: 340, h: 358, sheet: { W: PW * 13, H: PH }, cells: PN.map((n, i) => ({ x: i * PW, y: 0, w: PW, h: PH, n })), keys: [{ x: 690, y: 92 + 179 + Y, f: 9 }] });
    L.push({ type: 'img', name: '모니터 테두리', src: src('frame'), w: 960, h: 576, keys: [{ x: 480, y: 288 + Y }] });
    if (CROWD.readyState >= 2) {   // 관중: 흰 바탕 검은 실루엣 → 흰색을 투명하게
      const cc = cvs(768, 202), cg = cc.getContext('2d'); cg.drawImage(CROWD, 0, 0, 768, 202);
      const d = cg.getImageData(0, 0, 768, 202); for (let i = 0; i < d.data.length; i += 4) { const a = 255 - (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; d.data[i + 3] = a; } cg.putImageData(d, 0, 0);
      L.push({ type: 'img', name: '관중', src: url(cc), w: 960, h: 252, keys: [{ x: 480, y: 352 + 126 + Y }] });
    }
    // 사람 말풍선 (개구리 글자 칸)
    const fb = cvs(680, 120), fg = fb.getContext('2d'); fg.translate(-130, -380);
    fg.fillStyle = 'rgba(236,228,186,.94)'; fg.strokeStyle = '#7d3c98'; fg.lineWidth = 5;
    fg.beginPath(); fg.ellipse(470, 462, 330, 46, 0, 0, 7); fg.moveTo(690, 428); fg.lineTo(735, 392); fg.lineTo(735, 430); fg.fill(); fg.stroke();
    fg.fillStyle = 'rgba(236,228,186,1)'; fg.beginPath(); fg.ellipse(470, 462, 326, 42, 0, 0, 7); fg.fill();
    for (let i = 0; i < 4; i++) drawFrog(fg, 470 + (i - 1.5) * 62, 464, 52);
    L.push({ type: 'img', name: '사람 말풍선', src: url(fb), w: 680, h: 120, keys: [{ x: 470, y: 440 + Y }] });
    // 통역 말풍선
    const tb = cvs(430, 120), tg = tb.getContext('2d'); tg.translate(-265, -390);
    const bw = 420, bh = 76, bx = 480 - bw / 2, byy = 424;
    tg.fillStyle = 'rgba(240,240,240,.95)'; tg.strokeStyle = '#9a9a9a'; tg.lineWidth = 4;
    roundRect(tg, bx, byy, bw, bh, 22); tg.fill(); tg.stroke();
    tg.beginPath(); tg.moveTo(bx + 70, byy + 2); tg.lineTo(bx + 52, byy - 30); tg.lineTo(bx + 104, byy + 2); tg.fill(); tg.stroke(); tg.fillRect(bx + 66, byy + 2, 42, 6);
    L.push({ type: 'img', name: '통역 말풍선', src: url(tb), w: 430, h: 120, keys: [{ x: 480, y: 450 + Y }] });
    L.push({ type: 'text', name: '통역 대사', text: '안녕하세요', size: 38, color: '#111111', weight: 400, stroke: '', font: GUNG, keys: [{ x: 480, y: 462 + Y }] });
    L.push({ type: 'img', name: '외계인 무리 화면', src: src('aliens'), w: 960, h: 576, keys: [{ x: 480, y: 288 + Y, o: 0 }] });
    return { bg: '#1c2a2c', layers: L };
  }
  window.AL = { tick, key, onGo, enter, A, kit };
})();
