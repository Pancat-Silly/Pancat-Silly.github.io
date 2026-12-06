// 빡따빡 튜토리얼 · 게임 인트로 (리듬세상식) — 만드는 도구(채보 제작기 '📖 튜토리얼' / '🎬 인트로' 탭)와 재생
// 둘 다 장면(scene.js SCN: 그림·글자·상자를 키프레임으로 움직이고 소리·흔들기·번쩍 이벤트)을 씀
// - 인트로 = { scene }: 게임 시작 전 제목 화면, 장면 길이가 끝나면 게임으로 (예전 칸 방식 데이터는 introScene이 장면으로 바꿈)
// - 튜토리얼 = { song, scene }: 장면 하나를 처음부터 끝까지 재생하고, 장면 타임라인의 '트리거' 이벤트를 그 시각에 일으킴
//     say = 대사 { who, text, wait(기본 true = 누를 때까지 장면이 멈춤), len(안 멈출 때 보이는 초) }
//     play = 연습 { a, b(곡의 초 구간), need(성공 횟수), text } — 장면이 그 시각에서 멈추고 곡 a~b를 틀며, 장면의 [t, t + (b - a)] 구간이 곡에 맞춰 움직임.
//       그 구간 노트를 하나도 안 놓치면 성공, need번 성공하면 구간 끝부터 장면이 이어짐 (실패하면 구간 처음부터 다시)
//   장면이 끝나면 '시작하기!'. 예전 단계 방식({ steps })은 tutData가 장면 하나로 바꿈
//   처음 그 게임을 시작할 때 한 번(zalza.tutDone) 인트로 다음에 나오고, 게임 설명 창의 '📖 튜토리얼 보기'로 다시 봄
// 저장: 이 브라우저 zalza.tut.<게임> / zalza.intro.<게임> (만든 사람 브라우저에서 바로 쓰임)
//       '파일로 저장' → zalza/tutorial.json · zalza/intro.json ({게임 id: 데이터}) 에 덮어쓰면 모두에게 적용
// 연습 화면의 노트 줄은 공용(무대 아래쪽에 노트가 오른쪽에서 판정선으로 다가옴)이고 판정·싱크는 빡따빡 엔진 그대로(JUDGE, 보정값)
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
      // 게임 화면 구성요소 (게임 무대와 같은 자리): 제목 · 댄서 · 빡/따 말풍선과 네모
      async kit() {
        const L = [
          { type: 'text', name: '제목', text: '잘자콘', size: 36, color: '#f2f3f5', weight: 900, stroke: '', keys: [{ x: 150, y: 37 }] },
          { type: 'img', name: '댄서', src: 'img/dancer.gif', w: 227, h: 324, keys: [{ x: 818, y: 366 }] },
          { type: 'box', name: '말풍선 꼬리', w: 26, h: 26, color: '#383a40', radius: 0, bw: 4, bc: '#8e9297', keys: [{ x: 755, y: 197, r: 45 }] },
          { type: 'box', name: '말풍선', w: 480, h: 180, color: '#383a40', radius: 48, bw: 4, bc: '#8e9297', keys: [{ x: 704, y: 106 }] },
        ];
        ['R', 'L', 'R', 'L'].forEach((k, i) => {
          const x = 554 + i * 100, R = k === 'R';
          L.push({ type: 'box', name: (R ? '빡' : '따') + ' 네모 ' + (i + 1), w: 70, h: 70, color: '#383a40', radius: 11, bw: 5, bc: R ? '#ff6b6b' : '#6fa8ff', keys: [{ x, y: 112 }] });
          L.push({ type: 'text', name: (R ? '빡' : '따') + ' 글자 ' + (i + 1), text: R ? '빡' : '따', size: 29, color: R ? '#ffb4b4' : '#b9d3ff', weight: 900, stroke: '', keys: [{ x, y: 112 }] });
        });
        return { bg: '#313338', layers: L };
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
      // 게임 화면 구성요소: 배경(하늘·큰 화면·무대) · 아이돌 · 관객 개구리 (게임이 그린 그림을 그대로 찍음)
      async kit() {
        if (!window.FC || !FC.snap) return null;
        const p = FC.snap(), L = [], add = (k, name) => p[k] && L.push({ type: 'img', name, src: p[k].src, w: p[k].w, h: p[k].h, keys: [{ x: p[k].x, y: p[k].y }] });
        add('bg', '배경'); add('idol', '아이돌'); add('frogs', '관객 개구리');
        return { bg: '#6fd0ff', layers: L };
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
      // 게임 화면 구성요소: 정글 · 외계인(모습 3개) · 사람(모습 13개) · 모니터 · 관중 · 말풍선 둘 · 외계인 무리 화면(숨김)
      async kit() { return window.AL && AL.kit ? AL.kit() : null; },
    },
  };
  // 장면 편집기의 '＋🎮 게임 화면' 버튼: 그 게임의 메인 화면 구성요소를 실제 자리에 레이어로 넣음 (따로 움직이고 지울 수 있음)
  const gameKit = g => GAMES[g] && GAMES[g].kit ? { label: GAMES[g].title + ' 화면', title: '게임 화면의 구성요소(배경·캐릭터·말풍선 …)를 게임과 같은 자리에 레이어로 넣어요', make: () => GAMES[g].kit() } : null;
  const FILES = { tut: {}, intro: {} };   // zalza/tutorial.json · zalza/intro.json (모두에게)
  const loadFiles = () => Promise.all([['tut', 'tutorial.json'], ['intro', 'intro.json']].map(async ([k, f]) => {
    try { const r = await fetch(withVer(f), { cache: 'no-cache' }); if (r.ok) FILES[k] = await r.json() || {}; } catch (e) { }
  }));
  const filesP = loadFiles();
  const getTut = g => store.get('zalza.tut.' + g, null) || FILES.tut[g] || null;
  const hasTut = d => !!(d && (d.scene ? d.scene.events.some(e => e.type === 'say' || e.type === 'play') || d.scene.layers.length : (d.steps || []).length));
  const getIntro = g => store.get('zalza.intro.' + g, null) || FILES.intro[g] || null;
  const srcOf = (k, g) => store.get('zalza.' + k + '.' + g, null) ? 'local' : FILES[k][g] ? 'file' : 'none';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cardOf = g => selCards().find(c => selId(c) === g);
  const cardName = g => { const c = cardOf(g); return c ? c.querySelector('b').textContent : (GAMES[g] || {}).title || g; };
  const bufs = {};
  const getBuf = src => bufs[src] || (bufs[src] = loadBuffer(src).catch(e => { delete bufs[src]; throw e; }));

  // 저장 (그림·소리가 들어가면 커서 localStorage가 꽉 찰 수 있음 → 알림)
  function put(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { toast('저장 공간이 꽉 찼어요 — 그림·소리를 줄이거나 빼 주세요 (파일로 저장은 돼요)'); return false; }
  }

  // ---------------- 장면 기본값 ----------------
  // 예전 인트로(제목·설명·색·그림·등장·길이·징글 칸)를 장면으로 바꿈. 새 인트로도 이 모양으로 시작
  function introScene(d, g) {
    if (d && d.scene) return d.scene;
    const c = cardOf(g);
    d = Object.assign({ title: cardName(g), sub: c ? c.dataset.desc || '' : '', bg: '#1d1b22', fg: '#ffffff', img: '', anim: 'stamp', dur: 2.6, snd: true }, d || {});
    const S = SCN.blank(d.dur), id = SCN.uid; S.bg = d.bg;
    const hasImg = !!d.img, ty = hasImg ? 330 : 250, sy = hasImg ? 430 : 360;
    if (hasImg) S.layers.push({ id: id(), type: 'img', name: '그림', src: d.img, w: 300, h: 180, keys: [{ t: 0.15, x: 480, y: 150, s: 0.6, r: 0, o: 0, e: 'smooth' }, { t: 0.65, x: 480, y: 150, s: 1, r: 0, o: 1, e: 'back' }] });
    const tk = d.anim === 'slide' ? [{ t: 0.3, x: -400, y: ty, s: 1, r: 0, o: 0 }, { t: 0.85, x: 480, y: ty, s: 1, r: 0, o: 1, e: 'out' }]
      : d.anim === 'fade' ? [{ t: 0.3, x: 480, y: ty + 15, s: 1, r: 0, o: 0 }, { t: 1.2, x: 480, y: ty, s: 1, r: 0, o: 1, e: 'out' }]
      : [{ t: 0.35, x: 480, y: ty, s: 2.6, r: -8, o: 0 }, { t: 0.73, x: 480, y: ty, s: 1, r: 0, o: 1, e: 'back' }];
    S.layers.push({ id: id(), type: 'text', name: '제목', text: d.title, size: 110, color: d.fg, weight: 900, stroke: '', keys: tk.map(k => Object.assign({ e: 'smooth' }, k)) });
    if (d.sub) S.layers.push({ id: id(), type: 'text', name: '설명', text: d.sub, size: 32, color: d.fg, weight: 700, stroke: '', keys: [{ t: 0.75, x: 480, y: sy + 15, s: 1, r: 0, o: 0, e: 'smooth' }, { t: 1.35, x: 480, y: sy, s: 1, r: 0, o: 1, e: 'out' }] });
    if (d.snd !== false) S.events.push({ t: 0.05, type: 'snd', snd: 'jingle' });
    if (d.anim === 'stamp' || !d.anim) S.events.push({ t: 0.73, type: 'snd', snd: 'boom' }, { t: 0.73, type: 'shake', p: 0.6 });
    return S;
  }
  const TUT_BG = '#38c6e0';

  // ---------------- 화면 (HTML + CSS) ----------------
  const css = `
  #ztIntro, #ztTut { position: fixed; inset: 0; z-index: 70; font-family: var(--font); user-select: none; -webkit-user-select: none; }
  #ztIntro[hidden], #ztTut[hidden] { display: none; }
  #ztIntro { display: grid; place-items: center; overflow: hidden; }
  #ztIntro::after { content: ""; position: absolute; inset: 0; background: #000; pointer-events: none; animation: ztBlackIn .45s ease-out forwards; }
  #ztIntro.out::after { animation: ztBlackOut .35s ease-in forwards; }
  @keyframes ztBlackIn { from { opacity: 1; } to { opacity: 0; } }
  @keyframes ztBlackOut { from { opacity: 0; } to { opacity: 1; } }
  #ztIntro .scHost, #ztStage { position: relative; flex: none; }
  #ztIntro .skip { position: absolute; right: 2vmin; bottom: 2vmin; font-size: 13px; opacity: .55; color: #fff; mix-blend-mode: difference; }

  #ztTut { background: #12202b; color: #0d3b4a; display: flex; flex-direction: column; align-items: center; padding: 10px 12px; box-sizing: border-box; gap: 8px; }
  #ztTut .top { width: 100%; display: flex; align-items: center; gap: 10px; }
  #ztTitle { flex: 1; font-size: clamp(16px, 3vmin, 26px); font-weight: 900; color: #fff; }
  #ztTitle small { font-size: .6em; margin-left: 8px; opacity: .75; }
  #ztSkip { border: 3px solid #fff; background: #2a7f95; color: #fff; border-radius: 999px; padding: 5px 14px; font-weight: 900; font-size: 14px; cursor: pointer; }
  #ztBox { flex: 1; min-height: 0; width: 100%; display: grid; place-items: center; }
  #ztStage { overflow: hidden; border-radius: 12px; }
  #ztScn { position: absolute; inset: 0; }
  #ztScn .scHost { position: absolute; inset: 0; aspect-ratio: auto; height: 100%; }
  #ztSay { position: absolute; left: 7%; right: 7%; top: 4%; background: #fff; border-radius: 3.2cqw; padding: 1.6cqw 2.6cqw 1.8cqw; box-shadow: 0 .6cqw 0 #0003; }
  #ztSay[hidden] { display: none; }
  #ztStage { container-type: inline-size; }
  #ztWho { position: absolute; top: -1.6cqw; left: 2.4cqw; background: #ff5d8f; color: #fff; font-weight: 900; font-size: 1.7cqw; padding: .3cqw 1.4cqw; border-radius: 999px; border: .3cqw solid #fff; }
  #ztWho:empty { display: none; }
  #ztText { margin: .4cqw 0 0; font-size: 2.9cqw; font-weight: 800; line-height: 1.45; white-space: pre-line; color: #0d3b4a; }
  #ztCv { position: absolute; left: 0; right: 0; bottom: 0; height: 34%; width: 100%; touch-action: none; }
  #ztCv[hidden], #ztInfo[hidden] { display: none; }
  #ztInfo { position: absolute; left: 0; right: 0; bottom: 34%; display: flex; justify-content: center; gap: 2cqw; font-weight: 900; font-size: 2.4cqw; color: #fff; text-shadow: 0 .2cqw .4cqw #000a; padding-bottom: .6cqw; }
  #ztPads { display: flex; gap: 12px; width: 100%; max-width: 1000px; }
  #ztPads[hidden] { display: none; }
  #ztPads button { flex: 1; min-height: 64px; border-radius: 18px; border: 4px solid #fff; font-size: 20px; font-weight: 900; color: #fff; background: #1d4ed8; box-shadow: 0 5px 0 #0003; touch-action: none; cursor: pointer; }
  #ztPads button.down { transform: translateY(4px); box-shadow: none; filter: brightness(1.15); }
  #ztNext { border: 4px solid #fff; background: #ff5d8f; color: #fff; border-radius: 999px; padding: 8px 32px; font-size: 20px; font-weight: 900; box-shadow: 0 4px 0 #b8325c; cursor: pointer; }
  #ztNext[hidden] { display: none; }

  #selDlgTut { margin-top: 2px; align-self: center; border: 3px solid #fff; background: #2a7f95; color: #fff; border-radius: 999px; padding: 4px 16px; font-weight: 900; font-size: 15px; cursor: pointer; }
  #selDlgTut[hidden] { display: none; }

  #tModeRow .btn.on { background: #1d1b22; color: #fff; border-color: #1d1b22; }
  #scr-timing.mTool > :not(.tSrc):not(#tToolSlot) { display: none !important; }
  #tToolSlot { display: contents; }
  .ztEd { gap: 10px; }
  .ztEd h3 { margin: 0; font-size: 16px; }
  .ztEd .muted { font-size: 13px; }
  .ztEd .tRow { flex-wrap: wrap; }
  .ztOv { position: absolute; inset: 0; pointer-events: none; }
  .ztOvSay { position: absolute; left: 67px; right: 67px; top: 22px; background: #fff; border-radius: 31px; padding: 15px 25px 17px; box-shadow: 0 6px 0 #0003; }
  .ztOvSay .who { position: absolute; top: -15px; left: 23px; background: #ff5d8f; color: #fff; font-weight: 900; font-size: 16px; padding: 3px 13px; border-radius: 999px; border: 3px solid #fff; }
  .ztOvSay p { margin: 4px 0 0; font-size: 28px; font-weight: 800; line-height: 1.45; white-space: pre-line; color: #0d3b4a; }
  .ztOvTag { position: absolute; right: 12px; bottom: 12px; background: #000a; color: #fff; font-weight: 900; font-size: 20px; padding: 4px 14px; border-radius: 999px; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.body.insertAdjacentHTML('beforeend', `
  <div id="ztIntro" hidden><span class="skip">누르면 건너뛰기</span></div>
  <div id="ztTut" hidden>
    <div class="top"><b id="ztTitle"></b><button id="ztSkip">건너뛰기 ⏭</button></div>
    <div id="ztBox"><div id="ztStage"><div id="ztScn"></div><canvas id="ztCv" hidden></canvas><div id="ztInfo" hidden><span id="ztCnt"></span><span id="ztJ"></span></div>
      <div id="ztSay"><span id="ztWho"></span><p id="ztText"></p></div></div></div>
    <div id="ztPads" hidden></div>
    <button id="ztNext">다음 ▶</button>
  </div>`);
  // 16:9 무대를 남는 칸에 꼭 맞춤
  function fit(box, el) { const w = box.clientWidth, h = box.clientHeight, k = Math.min(w / 16, h / 9); el.style.width = Math.floor(k * 16) + 'px'; el.style.height = Math.floor(k * 9) + 'px'; }
  // 게임 설명 창에 '📖 튜토리얼' 버튼
  const tb = document.createElement('button'); tb.id = 'selDlgTut'; tb.hidden = true; tb.textContent = '📖 튜토리얼 보기';
  $('selDlgText').appendChild(tb);
  tb.addEventListener('click', () => { const g = selGameOf(selCur); selDlgClose(); runTut(g, () => { }); });

  // ---------------- 인트로 재생 ----------------
  const IN = { on: false, done: null, raf: 0, P: null };
  function playIntro(d, done, g) {
    const sc = introScene(d, g), el = $('ztIntro');
    IN.on = true; IN.done = done;
    el.querySelectorAll('.scHost').forEach(x => x.remove());
    const host = document.createElement('div'); el.prepend(host);
    el.style.background = sc.bg; el.className = ''; el.hidden = false;
    IN.P = SCN.mount(host, sc); unlock();
    const t0 = ctx.currentTime + 0.05; IN.P.reset(-1);
    const loop = () => {
      if (!IN.on) return;
      fit(el, host);
      const t = ctx.currentTime - t0;
      IN.P.update(Math.max(0, Math.min(sc.dur, t)));
      if (t >= sc.dur) return endIntro();
      IN.raf = requestAnimationFrame(loop);
    };
    IN.raf = requestAnimationFrame(loop);
  }
  function endIntro() {
    if (!IN.on) return; IN.on = false; cancelAnimationFrame(IN.raf);
    const el = $('ztIntro'); el.classList.add('out');
    setTimeout(() => { el.hidden = true; el.className = ''; el.querySelectorAll('.scHost').forEach(x => x.remove()); const f = IN.done; IN.done = null; if (f) f(); }, 340);
  }
  $('ztIntro').addEventListener('pointerdown', e => { e.preventDefault(); endIntro(); });

  // ---------------- 튜토리얼 데이터 ----------------
  const r2 = v => Math.round(v * 100) / 100;
  const sayLen = e => e.wait === false ? Math.max(0.2, +e.len || 2) : 0;
  const playLen = e => Math.max(0.5, (+e.b || 0) - (+e.a || 0));
  // 예전 단계 방식 { steps: [say | scene | play] } → 장면 하나 (단계마다 그 장면의 레이어를 그 구간에만 보이게 이어 붙임)
  function tutData(d, g) {
    if (!d) return null;
    if (d.scene) return d;
    d = JSON.parse(JSON.stringify(d));
    const S = SCN.blank(1); S.bg = TUT_BG; let T = 0, first = true;
    for (const st of d.steps || []) {
      const sc = st.scene; let len;
      if (st.t === 'play') { const a = Math.max(0, +st.a || 0), b = Math.max(a + 0.5, +st.b || a + 8); len = b - a; S.events.push({ t: r2(T), type: 'play', a, b, need: Math.max(1, +st.need || 1), text: st.text || '' }); }
      else if (st.t === 'scene') { len = sc ? sc.dur : 1; if (st.text) S.events.push({ t: r2(T), type: 'say', who: '', text: st.text, wait: false, len }); }
      else { len = sc ? Math.min(sc.dur, 1.5) : 0.3; S.events.push({ t: r2(T + len), type: 'say', who: st.who || '', text: st.text || '', wait: true }); len += 0.1; }
      if (sc) {
        if (first) S.bg = sc.bg; else if (sc.bg !== S.bg) sc.layers.unshift({ type: 'box', name: '배경', w: 960, h: 540, color: sc.bg, radius: 0, keys: [{ t: 0, x: 480, y: 270, s: 1, r: 0, o: 1 }] });
        for (const L0 of sc.layers) {
          const L = JSON.parse(JSON.stringify(L0)); L.id = SCN.uid();
          const v0 = SCN.at(L0, 0), v1 = SCN.at(L0, len), ks = [];
          if (T > 0) ks.push(Object.assign({}, v0, { t: r2(T - 0.02), o: 0, e: 'step' }));
          ks.push(Object.assign({}, v0, { t: r2(T), e: 'step' }));
          for (const k of L0.keys) if (k.t > 0.001 && k.t < len - 0.001) ks.push(Object.assign({}, k, { t: r2(T + k.t) }));
          ks.push(Object.assign({}, v1, { t: r2(T + len), e: 'line' }), Object.assign({}, v1, { t: r2(T + len + 0.02), o: 0, e: 'step' }));
          L.keys = ks; S.layers.push(L);
        }
        for (const e of sc.events) if (e.t <= len) S.events.push(Object.assign({}, e, { t: r2(T + e.t) }));
      }
      first = false; T += len;
    }
    S.dur = r2(Math.max(1, T + 0.5)); S.events.sort((a, b) => a.t - b.t);
    return { song: d.song, scene: S };
  }

  // ---------------- 튜토리얼 재생 ----------------
  // mode: run = 장면 시계가 감 · wait = 대사에서 누를 때까지 멈춤 · play = 연습 중 · end = 장면 끝 (시작하기!)
  const TU = { on: false, g: null, d: null, sc: null, done: null, P: null, raf: 0, tok: 0, SP: null, mode: '', t: 0, tBase: 0, clk0: 0, tr: [], ti: 0, say: null, test: false };
  async function runTut(g, done, from) {   // from = 이 장면 시각부터 (도구의 '여기서부터 해 보기', 끝나도 해 본 것으로 안 셈)
    const d = tutData(getTut(g), g); if (!hasTut(d)) return done();
    unlock(); ZM.pin = false; ZM.stop(); stopPlay();
    const tk = TU.tok + 1;
    Object.assign(TU, { on: true, g, d, sc: d.scene, done, test: from != null, tok: tk, src: null, mode: 'load', t: Math.max(0, Math.min(d.scene.dur, from || 0)), say: null });
    $('ztTitle').innerHTML = esc(cardName(g)) + '<small>튜토리얼</small>';
    $('ztTut').hidden = false; fit($('ztBox'), $('ztStage'));
    const host = $('ztScn'); host.innerHTML = ''; $('ztStage').style.background = TU.sc.bg;
    TU.SP = SCN.mount(host, TU.sc); TU.SP.render(TU.t);
    hideSay(); $('ztNext').hidden = true; $('ztCv').hidden = $('ztInfo').hidden = $('ztPads').hidden = true;
    try { TU.src = await GAMES[g].load(d.song); TU.src.buf = await getBuf(TU.src.src); }
    catch (e) { if (TU.d && d.scene.events.some(e => e.type === 'play')) toast('튜토리얼 음악·채보를 못 불러왔어요'); TU.src = null; }
    if (!TU.on || TU.tok !== tk) return;
    TU.tr = TU.sc.events.filter(e => e.type === 'say' || e.type === 'play');
    TU.ti = TU.tr.findIndex(e => e.t >= TU.t - 1e-6); if (TU.ti < 0) TU.ti = TU.tr.length;
    TU.SP.reset(TU.t - 0.001); resume(TU.t);
    const loop = () => { if (TU.tok !== tk || !TU.on) return; frame(); TU.raf = requestAnimationFrame(loop); };
    cancelAnimationFrame(TU.raf); TU.raf = requestAnimationFrame(loop);
  }
  function showSay(e, txt) {
    TU.say = e || null;
    $('ztWho').textContent = e ? e.who || '' : '';
    const t = txt != null ? txt : e ? e.text || '' : '';
    $('ztText').textContent = t; $('ztSay').hidden = !t;
  }
  function hideSay() { showSay(null, ''); }
  function resume(t) {
    TU.mode = 'run'; TU.tBase = t; TU.t = t; TU.clk0 = ctx.currentTime; $('ztNext').hidden = true;
  }
  function waitHere() {   // 대사: 누를 때까지 멈춤
    TU.mode = 'wait'; $('ztNext').textContent = '다음 ▶'; $('ztNext').hidden = false; $('ztNext').focus({ preventScroll: true });
  }
  function endHere() {
    TU.mode = 'end'; $('ztNext').textContent = TU.test ? '끝 ▶' : '시작하기! ▶'; $('ztNext').hidden = false; $('ztNext').focus({ preventScroll: true });
  }
  function advance() {
    if (TU.mode === 'wait') { hideSay(); resume(TU.t); }
    else if (TU.mode === 'end') finish(true);
  }
  function frame() {
    fit($('ztBox'), $('ztStage'));
    const SP = TU.SP, sc = TU.sc; if (!SP) return;
    if (TU.mode === 'run') {
      let t = TU.tBase + (ctx.currentTime - TU.clk0);
      while (TU.ti < TU.tr.length && TU.tr[TU.ti].t <= t) {   // 지나간 트리거를 차례로
        const e = TU.tr[TU.ti++];
        if (e.type === 'play') { TU.t = e.t; SP.update(e.t); return startPlay(e); }
        showSay(e);
        if (e.wait !== false) { TU.t = e.t; SP.update(e.t); return waitHere(); }
      }
      if (TU.say && TU.say.wait === false && t > TU.say.t + sayLen(TU.say)) hideSay();
      if (t >= sc.dur) { TU.t = sc.dur; SP.update(sc.dur); return endHere(); }
      TU.t = t; SP.update(t);
    } else if (TU.mode === 'play' && TU.P) {
      const P = TU.P, t = P.t0 + Math.max(0, Math.min(P.len, audibleNow() - P.startAt - P.a));
      let say = null; for (const e of TU.tr) if (e.type === 'say' && e.t >= P.t0 && e.t <= t && (e.wait !== false || t <= e.t + sayLen(e))) say = e;   // 연습 구간 안 대사는 멈추지 않고 보임
      if (say !== TU.say) say ? showSay(say) : showSay(null, P.e.text || '노트에 맞춰 눌러 보세요!');
      TU.t = t; SP.update(t); draw();
    } else SP.render(TU.t);
  }
  function finish(ok) {
    stopPlay(); cancelAnimationFrame(TU.raf); if (!TU.on) return; TU.on = false; $('ztTut').hidden = true; $('ztScn').innerHTML = ''; TU.SP = null;
    if (ok && !TU.test) { const dn = store.get('zalza.tutDone', {}); dn[TU.g] = 1; store.set('zalza.tutDone', dn); }
    const f = TU.done; TU.done = null; if (f) f(ok);
  }
  $('ztNext').addEventListener('click', () => advance());
  $('ztSkip').addEventListener('click', () => finish(true));
  $('ztStage').addEventListener('pointerdown', () => { if (TU.mode === 'wait' || TU.mode === 'end') advance(); });

  // 연습: 구간 [a, b](초)을 틀고 그 안의 노트를 판정. 다 맞히면 성공, need번 성공하면 다음 단계
  function padsFor(g) {
    const P = $('ztPads'); P.innerHTML = GAMES[g].pads.map(([k, t]) => `<button data-k="${k}">${esc(t)}</button>`).join('');
    P.querySelectorAll('button').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); press(b.dataset.k, e, true); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, e => { if (!b.classList.contains('down')) return; b.classList.remove('down'); press(b.dataset.k, e, false); }));
    });
  }
  function startPlay(e) {
    const g = TU.g; padsFor(g); TU.mode = 'play';
    if (!TU.src || !TU.src.buf) { showSay(null, '음악을 못 불러와서 연습을 건너뛰어요.'); TU.mode = 'wait'; TU.t = e.t + playLen(e); TU.ti = skipSpan(e.t + playLen(e)); return waitHere(); }
    const a = Math.max(0, +e.a || 0), b = Math.max(a + 0.5, +e.b || a + 8);
    TU.P = { e, a, b, len: b - a, t0: e.t, need: Math.max(1, +e.need || 1), ok: 0, round: 0, notes: [], src: null, startAt: ctx.currentTime + 99, msg: '', msgT: 0, flash: [] };
    $('ztCv').hidden = $('ztInfo').hidden = $('ztPads').hidden = false;
    $('ztCnt').textContent = `성공 0 / ${TU.P.need}`; $('ztJ').textContent = '';
    showSay(null, e.text || '노트에 맞춰 눌러 보세요!');
    round(0.9);
  }
  const skipSpan = end => { let i = TU.ti; while (i < TU.tr.length && TU.tr[i].t < end - 1e-6) i++; return i; };   // 연습 구간 안 트리거는 건너뜀
  function round(wait) {
    const P = TU.P; if (!P) return;
    P.round++; P.notes = TU.src.notes.filter(n => n.t >= P.a * 1000 && n.t <= P.b * 1000).map(n => ({ t: n.t / 1000, k: n.k, j: null }));
    const src = ctx.createBufferSource(); src.buffer = TU.src.buf; src.connect(musicGain);
    const when = ctx.currentTime + wait; src.start(when, P.a, P.b - P.a + 0.3);
    P.src = src; P.startAt = when - P.a;   // 곡 0초가 울리는 ctx 시각
    if (TU.SP) TU.SP.reset(P.t0);   // 장면 구간도 처음부터 (소리 이벤트 다시)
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
    if (P.ok >= P.need) {
      SCN.sound({ snd: 'jingle' });
      const tk = TU.tok;
      setTimeout(() => {
        if (TU.tok !== tk || TU.P !== P) return;
        stopPlay(); $('ztCv').hidden = $('ztInfo').hidden = $('ztPads').hidden = true; hideSay();
        TU.ti = skipSpan(P.t0 + P.len); if (TU.SP) TU.SP.reset(P.t0 + P.len); resume(P.t0 + P.len);
      }, 1100);
      return;
    }
    round(1.1);
  }
  function stopPlay() {
    const P = TU.P; TU.P = null; if (!P) return;
    clearTimeout(P.end); try { P.src && P.src.stop(); } catch (e) { }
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
  function draw() {   // 무대 아래쪽 노트 줄
    const cv = $('ztCv'), P = TU.P; if (!P) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth * dpr, H = cv.clientHeight * dpr;
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d'), now = audibleNow() - P.startAt, hx = W * 0.16, span = 2.2, X = t => hx + (t - now) / span * (W - hx);
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(8,14,24,.72)'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.fillRect(hx - 2 * dpr, H * 0.08, 4 * dpr, H * 0.84);
    const G = GAMES[TU.g], kinds = Object.keys(G.kinds), y = k => kinds.length > 1 ? H * (0.5 + (kinds.indexOf(k) - (kinds.length - 1) / 2) * 0.42) : H * 0.5;
    const r = Math.min(H * (kinds.length > 1 ? 0.17 : 0.24), 30 * dpr);
    for (const n of P.notes) if (!n.j) {   // 지나간 노트는 바로 MISS, 개발자 자동 플레이면 PERFECT
      if (typeof DEVF !== 'undefined' && DEVF.auto && now >= n.t) { judge(n, 0); if (settings.noteSnd !== false && TU.src.hit !== 'tick') tick(ctx.currentTime, TU.g === 'zalza' ? n.k : 'R'); }
      else if (now - n.t > WIN / 1000) judge(n, NaN);
    }
    const ff = getComputedStyle(document.body).fontFamily;
    for (const n of P.notes) {
      const x = X(n.t); if (x < -r || x > W + r) continue;
      if (n.j && n.j !== 'm') continue;
      c.globalAlpha = n.j === 'm' ? 0.3 : 1;
      c.fillStyle = G.col[n.k] || '#fff'; c.beginPath(); c.arc(x, y(n.k), r, 0, 7); c.fill();
      c.lineWidth = 3 * dpr; c.strokeStyle = '#fff'; c.stroke();
      c.fillStyle = '#fff'; c.font = `900 ${Math.round(r * 0.75)}px ${ff}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(G.kinds[n.k] || '', x, y(n.k) + 1);
      c.globalAlpha = 1;
    }
    const t = performance.now();
    P.flash = P.flash.filter(f => t - f.at < 300);
    for (const f of P.flash) { c.globalAlpha = 1 - (t - f.at) / 300; c.strokeStyle = f.j === 'm' ? '#f87171' : '#fde047'; c.lineWidth = 5 * dpr; c.beginPath(); c.arc(hx, y(f.k), r * (1 + (t - f.at) / 300), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    if (P.msg && t - P.msgT < 1000) {
      c.fillStyle = P.msg === '성공!' ? '#fde047' : '#fca5a5'; c.font = `900 ${Math.round(H * 0.3)}px ${ff}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(P.msg, W * 0.6, H * 0.5);
    }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, H - 4 * dpr, W * Math.max(0, Math.min(1, (now - P.a) / (P.b - P.a))), 4 * dpr);
  }
  // 키: 튜토리얼·인트로가 떠 있으면 먼저 가로챔
  const zkey = e => e.key === 'ArrowRight' || e.code === 'KeyK' ? 'R' : e.key === 'ArrowLeft' || e.code === 'KeyD' ? 'L' : null;
  window.addEventListener('keydown', e => {
    if (IN.on) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) endIntro(); return; }
    if (!TU.on) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.key === 'Escape') return finish(true);
    if ((TU.mode === 'wait' || TU.mode === 'end') && (e.key === 'Enter' || e.key === ' ')) return advance();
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
    const intro = getIntro(g), first = hasTut(getTut(g)) && !store.get('zalza.tutDone', {})[g];
    ZM.pin = false; ZM.stop();
    const afterIntro = () => first ? runTut(g, ok => ok ? run() : go('select')) : run();
    if (intro) playIntro(intro, afterIntro, g); else afterIntro();
  }
  function dlg(c) { tb.hidden = !hasTut(getTut(selGameOf(c))); }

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
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj) + '\n'], { type: 'application/json' }));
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
  const kb = o => (JSON.stringify(o).length / 1024).toFixed(0) + 'KB';

  // ---- 튜토리얼 편집 (장면 하나 + 트리거: 💬 대사 · 🎯 연습) ----
  function edTut(g) {
    const G = GAMES[g], raw = getTut(g);
    let d = raw ? JSON.parse(JSON.stringify(tutData(raw, g))) : null;
    if (!d) { const sc = SCN.blank(6); sc.bg = TUT_BG; d = { song: G.songs()[0].id, scene: sc }; }
    if (!d.song) d.song = G.songs()[0].id;
    let notes = null, src = null, E = null;
    const save = () => { put('zalza.tut.' + g, d); $('ztSrc').textContent = srcTxt('tut', g) + ' · ' + kb(d); };
    const loadNotes = async () => { notes = null; try { const L = await G.load(d.song); notes = L.notes; src = L.src; } catch (e) { notes = []; } E && E.redraw(); };
    const nIn = (a, b) => notes ? notes.filter(x => x.t >= a * 1000 && x.t <= b * 1000) : null;
    const plays = () => d.scene.events.filter(e => e.type === 'play');
    // 노트 묶음 찾기: from(곡 초) 뒤 첫 노트부터 2초 넘게 쉬기 전까지, 앞에 1.5초 여유
    function nextGroup(from) {
      if (!notes || !notes.length) return null;
      const ts = notes.map(n => n.t / 1000).filter(t => t > from + 0.01); if (!ts.length) return null;
      let e = ts[0]; for (const t of ts) { if (t - e > 2) break; e = t; }
      return [+Math.max(0, ts[0] - 1.5).toFixed(2), +(e + 0.6).toFixed(2)];
    }
    let hearSrc = null;
    async function hear(e) {
      try { hearSrc && hearSrc.stop(); } catch (x) { }
      unlock(); const buf = await getBuf(src || (await G.load(d.song)).src);
      hearSrc = ctx.createBufferSource(); hearSrc.buffer = buf; hearSrc.connect(musicGain); hearSrc.start(ctx.currentTime + 0.05, e.a, playLen(e));
    }
    const fitDur = (e, sc) => { const end = e.t + (e.type === 'play' ? playLen(e) : sayLen(e)); if (end > sc.dur) sc.dur = r2(end + 0.2); };
    const TRIG = {
      say: {
        name: '💬 대사', color: '#f472b6', glyph: '“', len: sayLen, fix: fitDur,
        make: () => ({ who: '', text: '', wait: true, len: 2 }),
        props: e => `<label><span>누가</span><input type="text" data-c="who" value="${esc(e.who)}" placeholder="(없으면 이름표 없음)" style="width:120px"></label>
          <textarea data-c="text" placeholder="할 말 (줄바꿈 가능, 비우면 말풍선 닫기)">${esc(e.text)}</textarea>
          <label><input type="checkbox" data-c="wait" ${e.wait !== false ? 'checked' : ''}>누를 때까지 장면 멈춤</label>
          ${e.wait === false ? `<label><span>보이는 시간</span><input type="number" data-c="len" step="0.1" min="0.2" value="${e.len || 2}">초</label>` : ''}
          <p class="muted" style="margin:0">${e.wait !== false ? '이 시각에 장면이 멈추고 말풍선이 떠요. 누르면(Enter·Space·클릭) 말풍선이 닫히고 장면이 이어져요.' : '장면을 멈추지 않고 정한 시간만큼 말풍선을 띄워요. 연습 구간 안에 넣으면 연습하는 동안 그 시각에 떠요.'}</p>`,
      },
      play: {
        name: '🎯 연습', color: '#22d3ee', glyph: '♪', len: playLen, fix: (e, sc) => { if (e.b <= e.a) e.b = r2(e.a + 1); e.need = Math.max(1, Math.round(e.need) || 1); fitDur(e, sc); },
        make: t => {
          const prev = plays().filter(e => e.t <= t).pop(), seg = nextGroup(prev ? prev.b : -1) || [0, 8];
          return { a: seg[0], b: seg[1], need: 2, text: '' };
        },
        props: e => {
          const inSeg = nIn(e.a, e.b), cnt = inSeg ? Object.keys(G.kinds).map(k => [G.kinds[k], inSeg.filter(n => n.k === k).length]).filter(x => x[1]).map(x => x.join(' ')).join(' · ') : '';
          return `<div class="grid"><label><span>곡 시작</span><input type="number" data-c="a" step="0.05" min="0" value="${e.a}"></label><label><span>곡 끝</span><input type="number" data-c="b" step="0.05" min="0" value="${e.b}"></label>
            <label><span>성공</span><input type="number" data-c="need" step="1" min="1" max="20" value="${e.need}">번</label></div>
            <textarea data-c="text" placeholder="연습할 때 띄울 안내 말 (비우면 '노트에 맞춰 눌러 보세요!')">${esc(e.text)}</textarea>
            <span class="muted">${notes == null ? '노트 세는 중…' : inSeg.length ? `이 구간 노트 ${inSeg.length}개 (${cnt}) · 장면 ${playLen(e).toFixed(2)}초 차지` : '⚠ 이 구간엔 노트가 없어요'}</span>
            <div class="row"><button class="btn small" data-cb="hear">🔊 구간 듣기</button><button class="btn small" data-cb="nextg">다음 노트 묶음으로</button><button class="btn small primary" data-cb="try">▶ 여기서 해 보기</button></div>
            <p class="muted" style="margin:0">이 시각에 장면이 멈추고 곡의 이 구간을 틀어요. 장면의 막대 구간이 곡에 맞춰 움직이고(위 눈금 = 노트), 노트를 하나도 안 놓치면 성공 — 정한 횟수만큼 성공하면 막대 끝부터 장면이 이어져요.</p>`;
        },
        act: async (k, e) => {
          if (k === 'hear') { hear(e); return false; }
          if (k === 'try') { E.stop(); runTut(g, () => { }, e.t); return false; }
          if (k === 'nextg') { const seg = nextGroup(e.b); if (!seg) { toast('뒤에 노트가 없어요'); return false; } e.a = seg[0]; e.b = seg[1]; return true; }
        },
      },
    };
    // 편집 화면 무대 위에 대사 말풍선·연습 구간 표시 (게임 화면과 같은 자리)
    let ovKey = '';
    function overlay(t, inn) {
      let ov = inn.querySelector('.ztOv'); if (!ov) { ov = document.createElement('div'); ov.className = 'ztOv'; inn.appendChild(ov); ovKey = ''; }
      const pl = plays().find(e => t >= e.t - 1e-6 && t <= e.t + playLen(e) + 1e-6);
      let say = null;
      for (const e of d.scene.events) if (e.type === 'say' && e.t <= t + 1e-6 && (!pl || e.t >= pl.t)) say = e;
      if (say && t > say.t + (say.wait !== false ? (pl ? playLen(pl) : 0.8) : sayLen(say))) say = null;
      const txt = say ? say.text : pl ? pl.text || '노트에 맞춰 눌러 보세요!' : '';
      const tag = pl ? `🎯 연습 구간 · 성공 ${pl.need}번` : say && say.wait !== false ? '⏸ 누를 때까지 멈춤' : '';
      const key = [txt, say && say.who, tag].join('|'); if (key === ovKey) return; ovKey = key;
      ov.innerHTML = (txt ? `<div class="ztOvSay">${say && say.who ? `<span class="who">${esc(say.who)}</span>` : ''}<p>${esc(txt)}</p></div>` : '') + (tag ? `<div class="ztOvTag">${tag}</div>` : '');
    }
    slot.innerHTML = `<div class="tCard ztEd">
      <div class="tRow"><h3>📖 ${esc(G.title)} 튜토리얼</h3>
        ${G.songs().length > 1 ? `<label class="tField"><span>채보</span><select id="ztSong">${G.songs().map(s => `<option value="${s.id}">${esc(s.title)}</option>`).join('')}</select></label>` : ''}
        <span class="muted" id="ztSrc"></span></div>
      <p class="muted" style="margin:0">튜토리얼은 장면 하나가 처음부터 끝까지 흘러가요. 그림·글자를 넣어 움직이고, 타임라인 <b>🎯 트리거</b> 줄에 원하는 시각마다
        <b>💬 대사</b>(그 시각에 말풍선 · 누를 때까지 멈추거나 그냥 띄우기)와 <b>🎯 연습</b>(그 시각에 멈추고 곡의 한 구간을 연습, 정한 횟수만큼 성공하면 이어짐)을 직접 찍어요.
        소리·흔들기·번쩍 이벤트도 같은 타임라인에. 장면이 끝나면 '시작하기!'로 게임이 시작돼요. 처음 그 게임을 시작할 때 인트로 다음에 한 번 나와요.</p>
      <div id="ztTEd"></div>
      <div class="tRow"><button class="btn small primary" id="ztRun">▶ 처음부터 해 보기</button><button class="btn small" id="ztRunHere">▶ 지금 시각부터 해 보기</button>
        <button class="btn small" id="ztResetDone" title="이 브라우저에서 '처음 시작할 때 튜토리얼'을 다시 나오게">처음 시작 표시 지우기</button></div>
      <details class="tFold"><summary><span class="tLab">📋 저장 · 내보내기</span></summary>
        <div class="tRow"><button class="btn small primary" id="ztSave">파일로 저장 (tutorial.json)</button><button class="btn small" id="ztLoad">tutorial.json 불러오기</button>
          <button class="btn small danger" id="ztDel">이 브라우저에서 고친 것 지우기</button></div>
        <p class="muted" style="margin:0">고친 내용은 이 브라우저에 바로 저장돼요(그림·소리가 많으면 저장 공간이 모자랄 수 있어요). 모두에게 적용하려면 '파일로 저장'한 tutorial.json(모든 게임이 들어 있음)을 zalza/ 에 덮어쓰면 돼요.</p></details>
    </div>`;
    if (raw && !raw.scene) { save(); toast('예전 단계 방식 튜토리얼을 장면 하나로 바꿨어요'); }
    $('ztSrc').textContent = srcTxt('tut', g) + ' · ' + kb(d);
    if ($('ztSong')) { $('ztSong').value = d.song; $('ztSong').addEventListener('change', e => { d.song = e.target.value; save(); loadNotes(); }); }
    E = SCN.editor($('ztTEd'), d.scene, {
      onChange: save, noLoop: true, kit: gameKit(g), evTypes: TRIG, overlay,
      marks: () => plays().flatMap(e => (nIn(e.a, e.b) || []).map(n => ({ t: e.t + n.t / 1000 - e.a, c: G.col[n.k] }))),
      audioAt: async () => { if (!plays().length) return []; const buf = await getBuf(src || (await G.load(d.song)).src); return plays().map(e => ({ buf, at: e.t, off: e.a, dur: playLen(e) })); },
      hint: '미리보기 재생은 멈추지 않고 쭉 흘러가요(연습 구간엔 곡이 나옴) — 실제처럼은 \'해 보기\'로',
    });
    $('ztRun').addEventListener('click', () => { if (!hasTut(d)) return toast('아직 아무것도 없어요'); E.stop(); save(); runTut(g, () => { }, 0); });
    $('ztRunHere').addEventListener('click', () => { if (!hasTut(d)) return toast('아직 아무것도 없어요'); E.stop(); save(); runTut(g, () => { }, E.t); });
    $('ztResetDone').addEventListener('click', () => { const dn = store.get('zalza.tutDone', {}); delete dn[g]; store.set('zalza.tutDone', dn); toast('다음에 이 게임을 시작하면 튜토리얼이 나와요'); });
    $('ztSave').addEventListener('click', () => { save(); download('tutorial.json', allOf('tut')); toast('tutorial.json 저장 — zalza/ 에 덮어쓰면 모두에게 적용돼요'); });
    $('ztLoad').addEventListener('click', async () => {
      const o = await pickJson(); if (!o) return; const v = o[g] || (o.steps || o.scene ? o : null);
      if (!v) return toast('이 게임 튜토리얼이 파일에 없어요');
      put('zalza.tut.' + g, tutData(v, g)); edTut(g); toast('불러왔어요');
    });
    $('ztDel').addEventListener('click', async () => {
      if (!await askBox('이 브라우저에서 고친 튜토리얼을 지울까요? (tutorial.json 에 있는 건 그대로)', { ok: '지우기', danger: 1 })) return;
      localStorage.removeItem('zalza.tut.' + g); edTut(g);
    });
    loadNotes();
  }

  // ---- 인트로 편집 (장면 하나) ----
  function edIntro(g) {
    const cur = getIntro(g), d = { scene: introScene(cur, g) };
    const save = () => { put('zalza.intro.' + g, d); $('ztSrc').textContent = srcTxt('intro', g) + ' · ' + kb(d); };
    slot.innerHTML = `<div class="tCard ztEd">
      <div class="tRow"><h3>🎬 ${esc(cardName(g))} 인트로</h3><span class="muted" id="ztSrc"></span></div>
      <p class="muted" style="margin:0">게임을 시작하기 전에 나오는 리듬세상식 제목 화면이에요. 그림(GIF도 됨)·글자·상자를 넣고 키로 움직이고, 소리·흔들기·번쩍 이벤트를 찍어요. 장면 길이가 끝나면 게임으로 넘어가고, 누르면 건너뛰어요.
        ${cur ? '' : '<b>아직 저장 안 됨</b> — 고치면 저장되고 게임에 나와요.'}</p>
      <div id="ztIEd"></div>
      <div class="tRow"><button class="btn small primary" id="ztIRun">▶ 전체 화면으로 미리보기</button><button class="btn small" id="ztIDef">기본 장면으로 (제목·설명)</button></div>
      <details class="tFold"><summary><span class="tLab">📋 저장 · 내보내기</span></summary>
        <div class="tRow"><button class="btn small primary" id="ztSave">파일로 저장 (intro.json)</button><button class="btn small" id="ztLoad">intro.json 불러오기</button>
          <button class="btn small danger" id="ztDel">이 브라우저에서 고친 것 지우기</button></div>
        <p class="muted" style="margin:0">고친 내용은 이 브라우저에 바로 저장되고, 게임을 시작하면 이 인트로가 나와요. 모두에게 적용하려면 '파일로 저장'한 intro.json(모든 게임이 들어 있음)을 zalza/ 에 덮어쓰면 돼요.</p></details>
    </div>`;
    $('ztSrc').textContent = srcTxt('intro', g) + (cur ? ' · ' + kb(d) : '');
    SCN.editor($('ztIEd'), d.scene, { onChange: save, kit: gameKit(g) });
    $('ztIRun').addEventListener('click', () => { playIntro(d, () => { }, g); });
    $('ztIDef').addEventListener('click', async () => { if (!await askBox('지금 장면을 지우고 기본 장면(제목·설명)으로 바꿀까요?', { ok: '바꾸기', danger: 1 })) return; put('zalza.intro.' + g, { scene: introScene(null, g) }); edIntro(g); });
    $('ztSave').addEventListener('click', () => { save(); download('intro.json', allOf('intro')); toast('intro.json 저장 — zalza/ 에 덮어쓰면 모두에게 적용돼요'); });
    $('ztLoad').addEventListener('click', async () => {
      const o = await pickJson(); if (!o) return; const v = o[g] || (o.scene || o.title != null ? o : null);
      if (!v) return toast('이 게임 인트로가 파일에 없어요');
      put('zalza.intro.' + g, v); edIntro(g); toast('불러왔어요');
    });
    $('ztDel').addEventListener('click', async () => {
      if (!await askBox('이 브라우저에서 고친 인트로를 지울까요? (intro.json 에 있는 건 그대로)', { ok: '지우기', danger: 1 })) return;
      localStorage.removeItem('zalza.intro.' + g); edIntro(g);
    });
  }

  filesP.then(() => { if (screen === 'timing' && ED.mode !== 'chart') setMode(ED.mode); });
  window.ZTUT = { TU, before, dlg, gameOf: selGameOf, runTut, playIntro, introScene, setMode, ED, GAMES, FILES, get on() { return TU.on || IN.on; } };
  setMode(ED.mode);
})();
