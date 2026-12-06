// 빡따빡 튜토리얼 · 게임 인트로 (리듬세상식) — 만드는 도구(채보 제작기 '📖 튜토리얼' / '🎬 인트로' 탭)와 재생
// - 인트로: 게임 시작 전 제목 화면 (제목 · 한 줄 설명 · 그림 · 배경색/글자색 · 등장 방식 · 길이 · 효과음)
// - 튜토리얼: 단계 목록. say = 말(누가 · 말), play = 연습(안내 말 · 곡의 시작~끝 구간 · 성공 횟수: 구간의 노트를 하나도 안 놓치면 성공)
//   처음 그 게임을 시작할 때 한 번(zalza.tutDone) 인트로 다음에 나오고, 게임 설명 창의 '📖 튜토리얼'로 다시 볼 수 있음
// 저장: 이 브라우저 zalza.tut.<게임> / zalza.intro.<게임> (만든 사람 브라우저에서 바로 쓰임)
//       '파일로 저장' → zalza/tutorial.json · zalza/intro.json ({게임 id: 데이터}) 에 덮어쓰면 모두에게 적용
// 연습 화면은 게임 그림 대신 공용 화면(노트가 오른쪽에서 판정선으로 다가옴)이고 판정·싱크는 빡따빡 엔진 그대로(JUDGE, 보정값)
(() => {
  const GAMES = {
    zalza: {
      title: '잘자콘', kinds: { R: '빡', L: '따' }, col: { R: '#ef4444', L: '#3b82f6' }, pads: [['L', '← 따'], ['R', '빡 →']],
      songs: () => SONGS.filter(s => songGame(s) === 'zalza').map(s => ({ id: s.id, title: s.title })),
      async load(sid) {
        const s = SONGS.find(x => x.id === sid) || SONGS.find(x => songGame(x) === 'zalza');
        let ns = store.get('zalza.chart.' + s.id, null);
        if (!ns && s.chart) { const r = await fetch(withVer(s.chart), { cache: 'no-cache' }); ns = (await r.json()).notes; }
        return { src: s.src, hit: s.hit, notes: (ns || []).map(n => ({ t: n[0], k: n[1] })) };
      },
    },
    fanclub: {
      title: '팬클럽', kinds: { C: '박수', J: '점프' }, col: { C: '#ec4899', J: '#f59e0b' }, pads: [['*', '박수 (꾹 눌렀다 떼면 점프)']],
      songs: () => [{ id: 'fanclub', title: '팬클럽 · dude 댄스' }],
      async load() {
        let d = store.get('zalza.fcChart', null);
        if (!d || !Array.isArray(d.notes)) { const r = await fetch(withVer('fanclub/chart.json'), { cache: 'no-cache' }); d = r.ok ? await r.json() : { notes: [] }; }
        const bpm = d.bpm > 0 ? +d.bpm : 143, ph = isFinite(d.phase) ? +d.phase : 0.134;
        return { src: '../sounds/apvp/dude_dance.mp3', notes: d.notes.map(([b, k]) => ({ t: Math.round((ph + b * 60 / bpm) * 1000), k })) };
      },
    },
    alien: {
      title: '듀드 통역', kinds: { P: '통역' }, col: { P: '#22c55e' }, pads: [['*', '누르기']],
      songs: () => [{ id: 'alien', title: '듀드 통역 음악' }],
      async load() {
        const loc = store.get('zalza.gen.gen_alien', null); let ev;
        if (loc && !loc.seed && Array.isArray(loc.ev) && loc.ev.length) ev = loc.ev;
        else { const r = await fetch(withVer('alien/chart.json'), { cache: 'no-cache' }); ev = r.ok ? (await r.json()).events : []; }
        return { src: 'music/alien.mp3', notes: ev.filter(e => e[1] === '2').map(e => ({ t: e[0], k: 'P' })) };
      },
    },
  };
  const FILES = { tut: {}, intro: {} };   // zalza/tutorial.json · zalza/intro.json (모두에게)
  const loadFiles = () => Promise.all([['tut', 'tutorial.json'], ['intro', 'intro.json']].map(async ([k, f]) => {
    try { const r = await fetch(withVer(f), { cache: 'no-cache' }); if (r.ok) FILES[k] = await r.json() || {}; } catch (e) { }
  }));
  const filesP = loadFiles();
  const getTut = g => store.get('zalza.tut.' + g, null) || FILES.tut[g] || null;
  const getIntro = g => store.get('zalza.intro.' + g, null) || FILES.intro[g] || null;
  const srcOf = (k, g) => store.get('zalza.' + k + '.' + g, null) ? 'local' : FILES[k][g] ? 'file' : 'none';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cardOf = g => selCards().find(c => selId(c) === g);
  const cardName = g => { const c = cardOf(g); return c ? c.querySelector('b').textContent : (GAMES[g] || {}).title || g; };
  const bufs = {};
  const getBuf = src => bufs[src] || (bufs[src] = loadBuffer(src).catch(e => { delete bufs[src]; throw e; }));

  // ---------------- 화면 (HTML + CSS) ----------------
  const css = `
  #ztIntro, #ztTut { position: fixed; inset: 0; z-index: 70; font-family: var(--font); user-select: none; -webkit-user-select: none; }
  #ztIntro[hidden], #ztTut[hidden] { display: none; }
  #ztIntro { display: grid; place-items: center; overflow: hidden; background: var(--bg); color: var(--fg); }
  #ztIntro::after { content: ""; position: absolute; inset: 0; background: #000; pointer-events: none; animation: ztBlackIn .45s ease-out forwards; }
  #ztIntro.out::after { animation: ztBlackOut .35s ease-in forwards; }
  @keyframes ztBlackIn { from { opacity: 1; } to { opacity: 0; } }
  @keyframes ztBlackOut { from { opacity: 0; } to { opacity: 1; } }
  #ztIntro .in { display: flex; flex-direction: column; align-items: center; gap: 2.4vmin; text-align: center; padding: 4vmin; max-width: 92vw; }
  #ztiImg { max-width: min(60vw, 520px); max-height: 38vh; border-radius: 2vmin; opacity: 0; }
  #ztiImg[hidden] { display: none; }
  #ztiT { font-size: clamp(34px, 11vmin, 120px); font-weight: 900; line-height: 1.05; letter-spacing: .02em; opacity: 0; text-shadow: 0 .6vmin 0 rgba(0,0,0,.18); }
  #ztiS { font-size: clamp(16px, 3.6vmin, 40px); font-weight: 700; opacity: 0; white-space: pre-line; }
  #ztIntro.go #ztiImg { animation: ztPop .5s .15s cubic-bezier(.3,1.5,.5,1) forwards; }
  #ztIntro.go #ztiS { animation: ztFade .6s .75s ease-out forwards; }
  #ztIntro.stamp.go #ztiT { animation: ztStamp .38s .35s cubic-bezier(.3,1.5,.5,1) forwards; }
  #ztIntro.slide.go #ztiT { animation: ztSlide .55s .3s cubic-bezier(.2,.9,.3,1.1) forwards; }
  #ztIntro.fade.go #ztiT { animation: ztFade .9s .3s ease-out forwards; }
  @keyframes ztStamp { from { opacity: 0; transform: scale(2.6) rotate(-8deg); } to { opacity: 1; transform: none; } }
  @keyframes ztSlide { from { opacity: 0; transform: translateX(-60vw); } to { opacity: 1; transform: none; } }
  @keyframes ztFade { from { opacity: 0; transform: translateY(1.5vmin); } to { opacity: 1; transform: none; } }
  @keyframes ztPop { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
  #ztIntro .skip { position: absolute; right: 2vmin; bottom: 2vmin; font-size: 13px; opacity: .55; }

  #ztTut { background: radial-gradient(circle at 50% 30%, #6fe3f3, #2bb3cf); color: #0d3b4a; display: flex; flex-direction: column; align-items: center; padding: 14px 16px; box-sizing: border-box; gap: 12px; }
  #ztTut .top { width: min(100%, 1000px); display: flex; align-items: center; gap: 10px; }
  #ztTitle { flex: 1; font-size: clamp(18px, 3.2vmin, 30px); font-weight: 900; color: #fff; text-shadow: 0 2px 0 #0d7fa3; }
  #ztTitle small { font-size: .6em; margin-left: 8px; opacity: .85; }
  #ztSkip { border: 3px solid #fff; background: #2a7f95; color: #fff; border-radius: 999px; padding: 6px 16px; font-weight: 900; font-size: 15px; cursor: pointer; }
  #ztSay { width: min(100%, 860px); background: #fff; border-radius: 22px; padding: 16px 24px 18px; box-shadow: 0 6px 0 #0002; position: relative; min-height: 96px; box-sizing: border-box; }
  #ztWho { position: absolute; top: -14px; left: 22px; background: #ff5d8f; color: #fff; font-weight: 900; font-size: 15px; padding: 3px 14px; border-radius: 999px; border: 3px solid #fff; }
  #ztWho:empty { display: none; }
  #ztText { margin: 6px 0 0; font-size: clamp(17px, 3.4vmin, 28px); font-weight: 800; line-height: 1.45; white-space: pre-line; }
  #ztPlay { width: min(100%, 1000px); flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
  #ztPlay[hidden] { display: none; }
  #ztCv { flex: 1; min-height: 120px; width: 100%; background: #0d1b2a; border-radius: 18px; border: 4px solid #fff; box-sizing: border-box; touch-action: none; }
  #ztInfo { display: flex; justify-content: center; gap: 18px; font-weight: 900; font-size: clamp(16px, 3vmin, 24px); color: #fff; text-shadow: 0 2px 0 #0d7fa3; }
  #ztPads { display: flex; gap: 12px; }
  #ztPads button { flex: 1; min-height: 70px; border-radius: 18px; border: 4px solid #fff; font-size: 20px; font-weight: 900; color: #fff; background: #1d4ed8; box-shadow: 0 5px 0 #0003; touch-action: none; cursor: pointer; }
  #ztPads button.down { transform: translateY(4px); box-shadow: none; filter: brightness(1.15); }
  #ztNext { border: 4px solid #fff; background: #ff5d8f; color: #fff; border-radius: 999px; padding: 10px 34px; font-size: 22px; font-weight: 900; box-shadow: 0 4px 0 #b8325c; cursor: pointer; }
  #ztNext[hidden] { display: none; }

  #selDlgTut { margin-top: 2px; align-self: center; border: 3px solid #fff; background: #2a7f95; color: #fff; border-radius: 999px; padding: 4px 16px; font-weight: 900; font-size: 15px; cursor: pointer; }
  #selDlgTut[hidden] { display: none; }

  #tModeRow .btn.on { background: #1d1b22; color: #fff; border-color: #1d1b22; }
  #scr-timing.mTool > :not(.tSrc):not(#tToolSlot) { display: none !important; }
  #tToolSlot { display: contents; }
  .ztEd { gap: 10px; }
  .ztEd h3 { margin: 0; font-size: 16px; }
  .ztEd .muted { font-size: 13px; }
  .ztSteps { display: flex; flex-direction: column; gap: 8px; }
  .ztStep { border: 2px solid var(--line); border-radius: 12px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; background: #fff; }
  .ztStep.play { border-color: #7dd3fc; background: #f0fbff; }
  .ztStep .hd { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .ztStep .hd b { min-width: 26px; }
  .ztStep textarea { width: 100%; min-height: 48px; box-sizing: border-box; font: inherit; font-size: 15px; border: 1px solid var(--line); border-radius: 8px; padding: 6px 8px; resize: vertical; user-select: text; -webkit-user-select: text; }
  .ztStep input[type=text], .ztEd input[type=text] { font: inherit; font-size: 15px; border: 1px solid var(--line); border-radius: 8px; padding: 5px 8px; user-select: text; -webkit-user-select: text; }
  .ztStep input[type=number] { width: 80px; font: inherit; font-size: 15px; border: 1px solid var(--line); border-radius: 8px; padding: 4px 6px; }
  .ztEd .tRow { flex-wrap: wrap; }
  .ztIntroGrid { display: grid; grid-template-columns: minmax(260px, 1fr) minmax(240px, 420px); gap: 12px; align-items: start; }
  @media (max-width: 720px) { .ztIntroGrid { grid-template-columns: 1fr; } }
  .ztIntroGrid .fields { display: flex; flex-direction: column; gap: 8px; }
  .ztIntroGrid label { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; flex-wrap: wrap; }
  .ztIntroGrid label > span { min-width: 64px; }
  .ztIntroGrid input[type=text], .ztIntroGrid textarea { flex: 1; min-width: 160px; }
  .ztIntroGrid textarea { font: inherit; font-size: 15px; border: 1px solid var(--line); border-radius: 8px; padding: 5px 8px; min-height: 44px; resize: vertical; user-select: text; -webkit-user-select: text; }
  #ztiPrev { aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; display: grid; place-items: center; text-align: center; padding: 10px; box-sizing: border-box; border: 2px solid var(--line); }
  #ztiPrev img { max-width: 60%; max-height: 45%; border-radius: 6px; }
  #ztiPrev b { display: block; font-size: 30px; font-weight: 900; line-height: 1.1; }
  #ztiPrev p { margin: 4px 0 0; font-size: 13px; font-weight: 700; white-space: pre-line; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.body.insertAdjacentHTML('beforeend', `
  <div id="ztIntro" hidden><div class="in"><img id="ztiImg" alt="" hidden><b id="ztiT"></b><p id="ztiS"></p></div><span class="skip">누르면 건너뛰기</span></div>
  <div id="ztTut" hidden>
    <div class="top"><b id="ztTitle"></b><button id="ztSkip">건너뛰기 ⏭</button></div>
    <div id="ztSay"><span id="ztWho"></span><p id="ztText"></p></div>
    <div id="ztPlay" hidden><div id="ztInfo"><span id="ztCnt"></span><span id="ztJ"></span></div><canvas id="ztCv"></canvas><div id="ztPads"></div></div>
    <button id="ztNext">다음 ▶</button>
  </div>`);
  // 게임 설명 창에 '📖 튜토리얼' 버튼
  const tb = document.createElement('button'); tb.id = 'selDlgTut'; tb.hidden = true; tb.textContent = '📖 튜토리얼 보기';
  $('selDlgText').appendChild(tb);
  tb.addEventListener('click', () => { const g = selGameOf(selCur); selDlgClose(); runTut(g, () => { }); });

  // ---------------- 인트로 재생 ----------------
  const IN = { on: false, done: null, timer: 0 };
  function jingle(big) {
    const t = ctx.currentTime + 0.05;
    const notes = big ? [[0, 72], [0.12, 76], [0.24, 79], [0.36, 84]] : [[0.3, 79], [0.42, 84]];
    for (const [d, m] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.5);
      o.connect(g).connect(sfxGain); o.start(t + d); o.stop(t + d + 0.55);
    }
  }
  function playIntro(d, done) {
    const el = $('ztIntro'); IN.on = true; IN.done = done;
    el.style.setProperty('--bg', d.bg || '#1d1b22'); el.style.setProperty('--fg', d.fg || '#ffffff');
    $('ztiT').textContent = d.title || ''; $('ztiS').textContent = d.sub || '';
    const im = $('ztiImg'); im.hidden = !d.img; if (d.img) im.src = d.img;
    el.className = d.anim || 'stamp'; el.hidden = false; void el.offsetWidth; el.classList.add('go');
    unlock(); if (d.snd !== false) jingle(true);
    clearTimeout(IN.timer); IN.timer = setTimeout(endIntro, Math.max(1, +d.dur || 2.6) * 1000);
  }
  function endIntro() {
    if (!IN.on) return; IN.on = false; clearTimeout(IN.timer);
    const el = $('ztIntro'); el.classList.add('out');
    setTimeout(() => { el.hidden = true; el.className = ''; const f = IN.done; IN.done = null; if (f) f(); }, 340);
  }
  $('ztIntro').addEventListener('pointerdown', e => { e.preventDefault(); endIntro(); });

  // ---------------- 튜토리얼 재생 ----------------
  const TU = { on: false, g: null, d: null, i: 0, done: null, P: null, raf: 0, tok: 0 };
  async function runTut(g, done, only) {   // only = 이 단계 번호만 (도구의 '이 단계 해 보기')
    const d = getTut(g); if (!d || !(d.steps || []).length) return done();
    unlock(); ZM.pin = false; ZM.stop();
    Object.assign(TU, { on: true, g, d, done, i: only != null ? only : 0, only, tok: TU.tok + 1, src: null });
    $('ztTitle').innerHTML = esc(cardName(g)) + '<small>튜토리얼</small>';
    $('ztTut').hidden = false;
    try { TU.src = await GAMES[g].load(d.song); TU.src.buf = await getBuf(TU.src.src); }
    catch (e) { toast('튜토리얼 음악·채보를 못 불러왔어요'); TU.src = null; }
    step();
  }
  function step() {
    stopPlay();
    const s = TU.d.steps[TU.i];
    if (!s || (TU.only != null && TU.i !== TU.only)) return finish(true);
    $('ztWho').textContent = s.t === 'say' ? (s.who || '') : '';
    $('ztText').textContent = s.text || (s.t === 'play' ? '노트에 맞춰 눌러 보세요!' : '');
    $('ztPlay').hidden = s.t !== 'play';
    if (s.t === 'play') { $('ztNext').hidden = true; startPlay(s); }
    else { $('ztNext').hidden = false; $('ztNext').textContent = TU.i === TU.d.steps.length - 1 && TU.only == null ? '시작하기! ▶' : '다음 ▶'; $('ztNext').focus({ preventScroll: true }); }
  }
  function next() { TU.i++; step(); }
  function finish(ok) {
    stopPlay(); if (!TU.on) return; TU.on = false; $('ztTut').hidden = true;
    if (ok && TU.only == null) { const dn = store.get('zalza.tutDone', {}); dn[TU.g] = 1; store.set('zalza.tutDone', dn); }
    const f = TU.done; TU.done = null; if (f) f(ok);
  }
  $('ztNext').addEventListener('click', () => next());
  $('ztSkip').addEventListener('click', () => finish(true));

  // 연습: 구간 [a, b](초)을 틀고 그 안의 노트를 판정. 다 맞히면 성공, need번 성공하면 다음 단계
  function padsFor(g) {
    const P = $('ztPads'); P.innerHTML = GAMES[g].pads.map(([k, t]) => `<button data-k="${k}">${esc(t)}</button>`).join('');
    P.querySelectorAll('button').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); press(b.dataset.k, e, true); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, e => { if (!b.classList.contains('down')) return; b.classList.remove('down'); press(b.dataset.k, e, false); }));
    });
  }
  function startPlay(s) {
    const g = TU.g; padsFor(g);
    if (!TU.src || !TU.src.buf) { $('ztText').textContent = '음악을 못 불러와서 연습을 건너뛰어요.'; $('ztNext').hidden = false; return; }
    const a = Math.max(0, +s.a || 0), b = Math.max(a + 0.5, +s.b || a + 8);
    TU.P = { s, a, b, need: Math.max(1, +s.need || 1), ok: 0, round: 0, notes: [], src: null, startAt: 0, msg: '', msgT: 0, flash: [] };
    $('ztCnt').textContent = `성공 0 / ${TU.P.need}`; $('ztJ').textContent = '';
    round(0.9);
    const tk = TU.tok, loop = () => { if (TU.tok !== tk || !TU.P) return; draw(); TU.raf = requestAnimationFrame(loop); };
    TU.raf = requestAnimationFrame(loop);
  }
  function round(wait) {
    const P = TU.P; if (!P) return;
    P.round++; P.notes = TU.src.notes.filter(n => n.t >= P.a * 1000 && n.t <= P.b * 1000).map(n => ({ t: n.t / 1000, k: n.k, j: null }));
    const src = ctx.createBufferSource(); src.buffer = TU.src.buf; src.connect(musicGain);
    const when = ctx.currentTime + wait; src.start(when, P.a, P.b - P.a + 0.3);
    P.src = src; P.startAt = when - P.a;   // 곡 0초가 울리는 ctx 시각
    // 노트음 (게임처럼 설정 '노트음'을 따름)
    if (settings.noteSnd !== false) for (const n of P.notes) if (TU.src.hit === 'tick') tick(P.startAt + n.t, n.k);
    const tk = TU.tok;
    P.end = setTimeout(() => { if (TU.tok === tk && TU.P === P) roundEnd(); }, (wait + P.b - P.a + 0.35) * 1000);
  }
  function roundEnd() {
    const P = TU.P; P.notes.forEach(n => { if (!n.j) n.j = 'm'; });
    const good = P.notes.every(n => n.j !== 'm');   // 노트가 없는 구간은 그냥 성공
    if (good) P.ok++;
    $('ztCnt').textContent = `성공 ${P.ok} / ${P.need}`;
    P.msg = good ? '성공!' : '다시 해 봐요'; P.msgT = performance.now();
    if (P.ok >= P.need) { jingle(false); setTimeout(() => { if (TU.P === P) { TU.P = null; next(); } }, 1100); return; }
    round(1.1);
  }
  function stopPlay() {
    cancelAnimationFrame(TU.raf);
    const P = TU.P; TU.P = null; if (!P) return;
    clearTimeout(P.end); try { P.src.stop(); } catch (e) { }
  }
  function judge(n, dms) {
    const jd = JUDGE.find(j => Math.abs(dms) <= j.win) || MISS; n.j = jd.key; n.d = dms;
    $('ztJ').textContent = jd.name; $('ztJ').style.color = jd.color || '#fff';
    TU.P.flash.push({ k: n.k, at: performance.now(), j: jd.key });
  }
  function press(k, e, down) {
    const P = TU.P; if (!P || !TU.on) return;
    const g = TU.g, p = audibleCtxTime(evTime(e)) - settings.offset / 1000 - P.startAt, w = WIN / 1000;
    if (down && settings.noteSnd !== false && TU.src.hit !== 'tick') tick(ctx.currentTime, g === 'zalza' ? k : 'R');
    // 잘자콘: 빡(R)/따(L) 맞는 키 · 팬클럽: 누를 때 박수(C), 뗄 때 점프(J) · 듀드 통역: 누를 때
    const want = g === 'zalza' ? (down ? k : null) : g === 'fanclub' ? (down ? 'C' : 'J') : (down ? 'P' : null);
    if (!want) return;
    let best = null;
    for (const n of P.notes) { if (n.j || n.k !== want) continue; const d = p - n.t; if (Math.abs(d) <= w && (!best || Math.abs(d) < Math.abs(p - best.t))) best = n; }
    if (best) return judge(best, (p - best.t) * 1000);
    if (g === 'zalza') {   // 틀린 키는 그 자리 노트 MISS (게임과 같음)
      const o = P.notes.find(n => !n.j && Math.abs(p - n.t) <= w); if (o) judge(o, NaN);
    }
  }
  function draw() {
    const cv = $('ztCv'), P = TU.P; if (!P) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth * dpr, H = cv.clientHeight * dpr;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d'), now = audibleNow() - P.startAt, hx = W * 0.18, span = 2.2, X = t => hx + (t - now) / span * (W - hx);
    c.clearRect(0, 0, W, H);
    // 박자 줄 (노트 시각 사이 회색 선)
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, H * 0.3, W, H * 0.4);
    c.fillStyle = '#fff'; c.fillRect(hx - 2 * dpr, H * 0.15, 4 * dpr, H * 0.7);
    const G = GAMES[TU.g], kinds = Object.keys(G.kinds), y = k => kinds.length > 1 ? H * (0.5 + (kinds.indexOf(k) - (kinds.length - 1) / 2) * 0.2) : H * 0.5;
    const r = Math.min(H * 0.09, 26 * dpr);
    for (const n of P.notes) if (!n.j) {   // 지나간 노트는 바로 MISS, 개발자 자동 플레이면 PERFECT
      if (typeof DEVF !== 'undefined' && DEVF.auto && now >= n.t) { judge(n, 0); if (settings.noteSnd !== false && TU.src.hit !== 'tick') tick(ctx.currentTime, TU.g === 'zalza' ? n.k : 'R'); }
      else if (now - n.t > WIN / 1000) judge(n, NaN);
    }
    for (const n of P.notes) {
      const x = X(n.t); if (x < -r || x > W + r) continue;
      if (n.j && n.j !== 'm') continue;
      c.globalAlpha = n.j === 'm' ? 0.3 : 1;
      c.fillStyle = G.col[n.k] || '#fff'; c.beginPath(); c.arc(x, y(n.k), r, 0, 7); c.fill();
      c.lineWidth = 3 * dpr; c.strokeStyle = '#fff'; c.stroke();
      c.fillStyle = '#fff'; c.font = `900 ${Math.round(r * 0.75)}px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(G.kinds[n.k] || '', x, y(n.k) + 1);
      c.globalAlpha = 1;
    }
    const t = performance.now();
    P.flash = P.flash.filter(f => t - f.at < 300);
    for (const f of P.flash) { c.globalAlpha = 1 - (t - f.at) / 300; c.strokeStyle = f.j === 'm' ? '#f87171' : '#fde047'; c.lineWidth = 5 * dpr; c.beginPath(); c.arc(hx, y(f.k), r * (1 + (t - f.at) / 300), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    if (P.msg && t - P.msgT < 1000) {
      c.fillStyle = P.msg === '성공!' ? '#fde047' : '#fca5a5'; c.font = `900 ${Math.round(H * 0.16)}px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center';
      c.fillText(P.msg, W / 2, H * 0.2);
    }
    // 진행 막대
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, H - 4 * dpr, W * Math.max(0, Math.min(1, (now - P.a) / (P.b - P.a))), 4 * dpr);
  }
  // 키: 튜토리얼·인트로가 떠 있으면 먼저 가로챔
  const zkey = e => e.key === 'ArrowRight' || e.code === 'KeyK' ? 'R' : e.key === 'ArrowLeft' || e.code === 'KeyD' ? 'L' : null;
  window.addEventListener('keydown', e => {
    if (IN.on) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) endIntro(); return; }
    if (!TU.on) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.key === 'Escape') return finish(true);
    if (!$('ztNext').hidden && (e.key === 'Enter' || e.key === ' ')) return next();
    if (!TU.P) return;
    if (TU.g === 'zalza') { const k = zkey(e); if (k) press(k, e, true); }
    else if (!['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) { TU.held = (TU.held || 0) + 1; press('*', e, true); }
  }, true);
  window.addEventListener('keyup', e => {
    if (!TU.on || !TU.P || TU.g === 'zalza') return;
    if (['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) return;
    TU.held = Math.max(0, (TU.held || 0) - 1); if (!TU.held) press('*', e, false);
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && TU.on) finish(false); });

  // ---------------- 게임 시작 전: 인트로 → (처음이면) 튜토리얼 → 게임 ----------------
  function selGameOf(c) { const id = c ? selId(c) : ''; const s = SONGS.find(x => x.id === id); return s ? songGame(s) : id; }
  function before(g, run) {
    const intro = getIntro(g), tut = getTut(g), first = tut && (tut.steps || []).length && !store.get('zalza.tutDone', {})[g];
    ZM.pin = false; ZM.stop();
    const afterIntro = () => first ? runTut(g, ok => ok ? run() : go('select')) : run();
    if (intro) playIntro(intro, afterIntro); else afterIntro();
  }
  function dlg(c) { const g = selGameOf(c), t = getTut(g); tb.hidden = !(t && (t.steps || []).length); }

  // ================= 만드는 도구 (채보 제작기 안 '📖 튜토리얼' / '🎬 인트로' 탭) =================
  const ED = { mode: store.get('zalza.tMode', 'chart'), g: null };
  const slot = document.createElement('div'); slot.id = 'tToolSlot';
  $('tEdSlot').after(slot);
  $('tGame').closest('.tRow').insertAdjacentHTML('afterend', `<div class="tRow" id="tModeRow">
    <button class="btn small" data-tmode="chart">✏️ 채보</button><button class="btn small" data-tmode="tut">📖 튜토리얼</button><button class="btn small" data-tmode="intro">🎬 인트로</button>
    <span class="muted" id="tModeNote"></span></div>`);
  document.querySelectorAll('[data-tmode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.tmode)));
  $('tGame').addEventListener('change', () => setMode(store.get('zalza.tMode', 'chart')));
  function setMode(m) {
    const g = T.game, ok = !!GAMES[g];
    if (ok) store.set('zalza.tMode', m); else m = 'chart';   // 범용은 채보만 (고른 탭은 기억해 둠)
    ED.mode = m;
    document.querySelectorAll('[data-tmode]').forEach(b => { b.classList.toggle('on', b.dataset.tmode === m); b.disabled = !ok && b.dataset.tmode !== 'chart'; });
    $('tModeNote').textContent = ok ? '' : '범용 게임은 튜토리얼·인트로가 없어요';
    const tool = m !== 'chart';
    $('scr-timing').classList.toggle('mTool', tool);
    [$('tSong').closest('label'), $('tOpen'), $('tStatus')].forEach(el => { if (el) el.style.display = tool ? 'none' : ''; });
    if (tool) { tPause(); ED.g = g; }
    slot.innerHTML = '';
    if (m === 'tut') edTut(g); else if (m === 'intro') edIntro(g);
  }
  function download(name, obj) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1) + '\n'], { type: 'application/json' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  // 파일로 저장할 때: 파일에 있던 다른 게임 것 + 이 브라우저에서 고친 것 전부
  function allOf(k) { const o = Object.assign({}, FILES[k]); for (const g in GAMES) { const v = store.get('zalza.' + k + '.' + g, null); if (v) o[g] = v; } return o; }
  async function pickJson() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => { try { res(JSON.parse(await i.files[0].text())); } catch (e) { toast('JSON을 못 읽었어요'); res(null); } };
      i.click();
    });
  }
  const srcTxt = (k, g) => ({ local: '이 브라우저에 저장된 것 (이 브라우저의 게임에 바로 쓰여요)', file: `zalza/${k === 'tut' ? 'tutorial' : 'intro'}.json 에 있는 것`, none: '아직 없어요 (게임에 안 나와요)' })[srcOf(k, g)];

  // ---- 튜토리얼 편집 ----
  function edTut(g) {
    const G = GAMES[g];
    let d = JSON.parse(JSON.stringify(getTut(g) || { song: G.songs()[0].id, steps: [] }));
    if (!d.song) d.song = G.songs()[0].id;
    let notes = null;
    const save = () => { store.set('zalza.tut.' + g, d); $('ztSrc').textContent = srcTxt('tut', g); };
    const loadNotes = async () => { notes = null; try { notes = (await G.load(d.song)).notes; } catch (e) { notes = []; } list(); };
    slot.innerHTML = `<div class="tCard ztEd">
      <div class="tRow"><h3>📖 ${esc(G.title)} 튜토리얼</h3>
        ${G.songs().length > 1 ? `<label class="tField"><span>채보</span><select id="ztSong">${G.songs().map(s => `<option value="${s.id}">${esc(s.title)}</option>`).join('')}</select></label>` : ''}
        <span class="muted" id="ztSrc"></span></div>
      <p class="muted" style="margin:0">리듬세상처럼 <b>말하기</b>(설명)와 <b>연습</b>(곡의 한 구간을 틀고 그 구간 노트를 하나도 안 놓치면 성공, 정한 횟수만큼 성공하면 다음)을 차례로 쌓아요.
        처음 그 게임을 시작할 때 인트로 다음에 한 번 나오고, 게임 설명 창의 '📖 튜토리얼 보기'로 다시 볼 수 있어요. 연습 화면은 게임 그림 대신 공용 화면이에요.</p>
      <div class="ztSteps" id="ztSteps"></div>
      <div class="tRow"><button class="btn small" id="ztAddSay">＋ 말하기</button><button class="btn small" id="ztAddPlay">＋ 연습</button>
        <button class="btn small primary" id="ztRun">▶ 처음부터 미리보기</button><button class="btn small" id="ztResetDone" title="이 브라우저에서 '처음 시작할 때 튜토리얼'을 다시 나오게">처음 시작 표시 지우기</button></div>
      <details class="tFold"><summary><span class="tLab">📋 저장 · 내보내기</span></summary>
        <div class="tRow"><button class="btn small primary" id="ztSave">파일로 저장 (tutorial.json)</button><button class="btn small" id="ztLoad">tutorial.json 불러오기</button>
          <button class="btn small danger" id="ztDel">이 브라우저에서 고친 것 지우기</button></div>
        <p class="muted" style="margin:0">고친 내용은 이 브라우저에 바로 저장돼요. 모두에게 적용하려면 '파일로 저장'한 tutorial.json(모든 게임이 들어 있음)을 zalza/ 에 덮어쓰면 돼요.</p></details>
    </div>`;
    $('ztSrc').textContent = srcTxt('tut', g);
    if ($('ztSong')) { $('ztSong').value = d.song; $('ztSong').addEventListener('change', e => { d.song = e.target.value; save(); loadNotes(); }); }
    const nIn = (n, a, b) => n ? n.filter(x => x.t >= a * 1000 && x.t <= b * 1000) : null;
    function list() {
      const box = $('ztSteps'); if (!box) return;
      box.innerHTML = d.steps.length ? '' : '<p class="muted" style="margin:0">아직 단계가 없어요. 아래 ＋ 버튼으로 넣어요.</p>';
      d.steps.forEach((s, i) => {
        const el = document.createElement('div'); el.className = 'ztStep ' + s.t;
        const inSeg = s.t === 'play' ? nIn(notes, s.a, s.b) : null;
        const cnt = inSeg ? Object.keys(G.kinds).map(k => [G.kinds[k], inSeg.filter(n => n.k === k).length]).filter(x => x[1]).map(x => x.join(' ')).join(' · ') : '';
        el.innerHTML = `<div class="hd"><b>${i + 1}</b><span>${s.t === 'say' ? '💬 말하기' : '🎯 연습'}</span><span style="flex:1"></span>
          <button class="btn small" data-a="up" ${i ? '' : 'disabled'}>↑</button><button class="btn small" data-a="down" ${i < d.steps.length - 1 ? '' : 'disabled'}>↓</button>
          <button class="btn small" data-a="dup">복제</button><button class="btn small danger" data-a="del">🗑</button></div>
          ${s.t === 'say' ? `<div class="tRow"><label class="tField"><span>누가</span><input type="text" data-f="who" value="${esc(s.who)}" placeholder="(없으면 이름표 없음)"></label></div>
            <textarea data-f="text" placeholder="할 말 (줄바꿈 가능)">${esc(s.text)}</textarea>`
          : `<textarea data-f="text" placeholder="연습할 때 위에 띄울 안내 말 (비우면 '노트에 맞춰 눌러 보세요!')">${esc(s.text)}</textarea>
            <div class="tRow"><label class="tField"><span>시작</span><input type="number" data-f="a" step="0.05" min="0" value="${s.a}"><span class="muted">초</span></label>
              <label class="tField"><span>끝</span><input type="number" data-f="b" step="0.05" min="0" value="${s.b}"><span class="muted">초</span></label>
              <label class="tField"><span>성공</span><input type="number" data-f="need" step="1" min="1" max="20" value="${s.need}"><span class="muted">번</span></label>
              <span class="muted">${notes == null ? '노트 세는 중…' : inSeg.length ? `이 구간 노트 ${inSeg.length}개 (${cnt})` : '⚠ 이 구간엔 노트가 없어요'}</span></div>
            <div class="tRow"><button class="btn small" data-a="hear">🔊 구간 듣기</button><button class="btn small" data-a="first">다음 노트 묶음으로</button><button class="btn small primary" data-a="try">▶ 이 단계 해 보기</button></div>`}`;
        el.querySelectorAll('[data-f]').forEach(inp => inp.addEventListener('change', () => {
          const f = inp.dataset.f; s[f] = inp.type === 'number' ? Math.max(0, +inp.value || 0) : inp.value;
          if (s.t === 'play' && s.b <= s.a) s.b = +(s.a + 1).toFixed(2);
          save(); if (inp.type === 'number') list();
        }));
        el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', async () => {
          const a = b.dataset.a;
          if (a === 'up' || a === 'down') { const j = i + (a === 'up' ? -1 : 1); [d.steps[i], d.steps[j]] = [d.steps[j], d.steps[i]]; }
          else if (a === 'del') { if (!confirm(`${i + 1}번 단계를 지울까요?`)) return; d.steps.splice(i, 1); }
          else if (a === 'dup') d.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(s)));
          else if (a === 'hear') return hear(s);
          else if (a === 'first') { const seg = nextGroup(s.b); if (!seg) return toast('뒤에 노트가 없어요'); s.a = seg[0]; s.b = seg[1]; }
          else if (a === 'try') { save(); return runTut(g, () => { }, i); }
          save(); list();
        }));
        box.appendChild(el);
      });
    }
    // 노트 묶음 찾기: from(초) 뒤 첫 노트부터 2초 넘게 쉬기 전까지, 앞에 1.5초 여유
    function nextGroup(from) {
      if (!notes || !notes.length) return null;
      const ts = notes.map(n => n.t / 1000).filter(t => t > from + 0.01); if (!ts.length) return null;
      let e = ts[0]; for (const t of ts) { if (t - e > 2) break; e = t; }
      return [+Math.max(0, ts[0] - 1.5).toFixed(2), +(e + 0.6).toFixed(2)];
    }
    let hearSrc = null;
    async function hear(s) {
      try { hearSrc && hearSrc.stop(); } catch (e) { }
      unlock(); const src = (await G.load(d.song)).src, buf = await getBuf(src);
      hearSrc = ctx.createBufferSource(); hearSrc.buffer = buf; hearSrc.connect(musicGain); hearSrc.start(ctx.currentTime + 0.05, s.a, Math.max(0.2, s.b - s.a));
    }
    $('ztAddSay').addEventListener('click', () => { d.steps.push({ t: 'say', who: '', text: '' }); save(); list(); });
    $('ztAddPlay').addEventListener('click', () => {
      const last = [...d.steps].reverse().find(s => s.t === 'play'), seg = nextGroup(last ? last.b : -1) || [0, 8];
      d.steps.push({ t: 'play', text: '', a: seg[0], b: seg[1], need: 2 }); save(); list();
    });
    $('ztRun').addEventListener('click', () => { if (!d.steps.length) return toast('단계가 없어요'); save(); runTut(g, () => { }); });
    $('ztResetDone').addEventListener('click', () => { const dn = store.get('zalza.tutDone', {}); delete dn[g]; store.set('zalza.tutDone', dn); toast('다음에 이 게임을 시작하면 튜토리얼이 나와요'); });
    $('ztSave').addEventListener('click', () => { save(); download('tutorial.json', allOf('tut')); toast('tutorial.json 저장 — zalza/ 에 덮어쓰면 모두에게 적용돼요'); });
    $('ztLoad').addEventListener('click', async () => {
      const o = await pickJson(); if (!o) return; const v = o[g] || (o.steps ? o : null);
      if (!v) return toast('이 게임 튜토리얼이 파일에 없어요');
      d = v; save(); edTut(g); toast('불러왔어요');
    });
    $('ztDel').addEventListener('click', () => {
      if (!confirm('이 브라우저에서 고친 튜토리얼을 지울까요? (tutorial.json 에 있는 건 그대로)')) return;
      store.set('zalza.tut.' + g, null); localStorage.removeItem('zalza.tut.' + g); edTut(g);
    });
    list(); loadNotes();
  }

  // ---- 인트로 편집 ----
  function edIntro(g) {
    const c = cardOf(g);
    const def = { title: cardName(g), sub: c ? c.dataset.desc || '' : '', bg: '#1d1b22', fg: '#ffffff', img: '', anim: 'stamp', dur: 2.6, snd: true };
    const d = Object.assign({}, def, getIntro(g) || {});
    const save = () => { store.set('zalza.intro.' + g, d); $('ztSrc').textContent = srcTxt('intro', g); prev(); };
    slot.innerHTML = `<div class="tCard ztEd">
      <div class="tRow"><h3>🎬 ${esc(cardName(g))} 인트로</h3><span class="muted" id="ztSrc"></span></div>
      <p class="muted" style="margin:0">게임을 시작하기 전에 나오는 리듬세상식 제목 화면이에요. 누르거나 아무 키나 누르면 건너뛰어요.</p>
      <div class="ztIntroGrid"><div class="fields">
        <label><span>제목</span><input type="text" data-f="title"></label>
        <label><span>설명</span><textarea data-f="sub" placeholder="한 줄 설명 (줄바꿈 가능)"></textarea></label>
        <label><span>배경색</span><input type="color" data-f="bg"><span>글자색</span><input type="color" data-f="fg"></label>
        <label><span>그림</span><button class="btn small" id="ztImgPick">🖼 그림 고르기</button><button class="btn small" id="ztImgDel">그림 빼기</button><span class="muted">가로 640px로 줄여 넣어요</span></label>
        <label><span>등장</span><select data-f="anim"><option value="stamp">쾅 (도장)</option><option value="slide">미끄러져 들어옴</option><option value="fade">서서히</option></select>
          <span>길이</span><input type="number" data-f="dur" min="1" max="10" step="0.1" style="width:70px"><span class="muted">초</span></label>
        <label><span>효과음</span><input type="checkbox" data-f="snd"><span class="muted">나올 때 짧은 징글</span></label>
      </div><div><div id="ztiPrev"><div><img alt="" hidden><b></b><p></p></div></div></div></div>
      <div class="tRow"><button class="btn small primary" id="ztIRun">▶ 전체 화면으로 미리보기</button><button class="btn small" id="ztIDef">기본값으로</button></div>
      <details class="tFold"><summary><span class="tLab">📋 저장 · 내보내기</span></summary>
        <div class="tRow"><button class="btn small primary" id="ztSave">파일로 저장 (intro.json)</button><button class="btn small" id="ztLoad">intro.json 불러오기</button>
          <button class="btn small danger" id="ztDel">이 브라우저에서 고친 것 지우기</button></div>
        <p class="muted" style="margin:0">고친 내용은 이 브라우저에 바로 저장되고, 게임을 시작하면 이 인트로가 나와요. 모두에게 적용하려면 '파일로 저장'한 intro.json(모든 게임이 들어 있음)을 zalza/ 에 덮어쓰면 돼요.</p></details>
    </div>`;
    $('ztSrc').textContent = srcTxt('intro', g);
    slot.querySelectorAll('[data-f]').forEach(inp => {
      const f = inp.dataset.f;
      if (inp.type === 'checkbox') inp.checked = d[f] !== false; else inp.value = d[f];
      inp.addEventListener(inp.type === 'color' || inp.tagName === 'TEXTAREA' || inp.type === 'text' ? 'input' : 'change', () => {
        d[f] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Math.max(1, Math.min(10, +inp.value || 2.6)) : inp.value; save();
      });
    });
    function prev() {
      const p = $('ztiPrev'); if (!p) return;
      p.style.background = d.bg; p.style.color = d.fg;
      const im = p.querySelector('img'); im.hidden = !d.img; if (d.img) im.src = d.img;
      p.querySelector('b').textContent = d.title; p.querySelector('p').textContent = d.sub;
    }
    $('ztImgPick').addEventListener('click', () => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = () => {
        const f = i.files[0]; if (!f) return; const url = URL.createObjectURL(f), im = new Image();
        im.onload = () => {
          const k = Math.min(1, 640 / im.width), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
          d.img = cv.toDataURL('image/webp', 0.85); if (!d.img.startsWith('data:image/webp')) d.img = cv.toDataURL('image/png');
          save();
        };
        im.src = url;
      };
      i.click();
    });
    $('ztImgDel').addEventListener('click', () => { d.img = ''; save(); });
    $('ztIRun').addEventListener('click', () => { save(); playIntro(d, () => { }); });
    $('ztIDef').addEventListener('click', () => { Object.assign(d, def); save(); edIntro(g); });
    $('ztSave').addEventListener('click', () => { save(); download('intro.json', allOf('intro')); toast('intro.json 저장 — zalza/ 에 덮어쓰면 모두에게 적용돼요'); });
    $('ztLoad').addEventListener('click', async () => {
      const o = await pickJson(); if (!o) return; const v = o[g] || (o.title != null ? o : null);
      if (!v) return toast('이 게임 인트로가 파일에 없어요');
      store.set('zalza.intro.' + g, v); edIntro(g); toast('불러왔어요');
    });
    $('ztDel').addEventListener('click', () => {
      if (!confirm('이 브라우저에서 고친 인트로를 지울까요? (intro.json 에 있는 건 그대로)')) return;
      localStorage.removeItem('zalza.intro.' + g); edIntro(g);
    });
    prev();
  }

  filesP.then(() => { if (screen === 'timing' && ED.mode !== 'chart') setMode(ED.mode); });
  window.ZTUT = { TU, before, dlg, gameOf: selGameOf, runTut, playIntro, setMode, ED, GAMES, FILES, get on() { return TU.on || IN.on; } };
  setMode(ED.mode);
})();
