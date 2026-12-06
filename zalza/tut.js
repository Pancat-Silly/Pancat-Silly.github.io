// 빡따빡 튜토리얼 · 게임 인트로 (리듬세상식) — 만드는 도구(채보 제작기 '📖 튜토리얼' / '🎬 인트로' 탭)와 재생
// 둘 다 장면(scene.js SCN: 그림·글자·상자를 키프레임으로 움직이고 소리·흔들기·번쩍 이벤트)을 씀
// - 인트로 = { scene }: 게임 시작 전 제목 화면, 장면 길이가 끝나면 게임으로 (예전 칸 방식 데이터는 introScene이 장면으로 바꿈)
// - 튜토리얼 = { song, scene }: 장면 하나를 처음부터 끝까지 재생하고, 장면 타임라인의 '트리거' 이벤트를 그 시각에 일으킴
//     say = 대사 { who(이름표), text, speaker(말하는 레이어 id: 한 글자마다 squish), voice(VOICE: 합성 hi/mid/lo · 게임 소리 zz·zzR·zzL·al·alA·alLow·alChang·tickR·tickL · none — 한 글자마다 소리), pitch(반음), cps(글자/초),
//                  wait(기본 true = 누를 수 있을 때까지 기다림), end(멈추는 시각 = 대사 시작 + end초, 그동안 장면은 계속 움직임), len(안 멈출 때 보이는 초) }
//       글자가 한 자씩 나오고, 멈춘 뒤 다 나오면 말풍선 오른쪽 아래 ▼ → 아무 키·클릭 = 다음 (클릭음). 글자가 덜 나왔을 때 누르면 한 번에 다 나옴
//     play = 연습 { bpm, beats(길이 박), grid(한 박 칸 수), count(카운트 박), metro(메트로놈), cue(노트 소리로 알려 주기), guide(아래 채보 가이드),
//                   notes: [[박, 종류]], need(성공 횟수), text } — 곡·곡 채보는 안 쓰고 튜토리얼 안에서 짠 채보. 장면이 그 시각에서 멈추고 카운트 뒤
//       장면의 [t, t + 길이] 구간이 박에 맞춰 움직임. 노트를 하나도 안 놓치면 성공, need번 성공하면 구간 끝부터 장면이 이어짐 (실패하면 구간 처음부터 다시)
//   튜토리얼 곡(game.html ZM 'tutorial')이 내내 흐르고, 연습마다 연습 BPM으로 카운트 첫 박에 맞춰 다시 시작
//   장면이 끝나면 '시작하기!'. 예전 단계 방식({ steps })은 tutData가 장면 하나로 바꿈
//   처음 그 게임을 시작할 때 한 번(zalza.tutDone) 인트로 다음에 나오고, 게임 설명 창의 '📖 튜토리얼 보기'로 다시 봄
// 저장: 이 브라우저 zalza.tut.<게임> / zalza.intro.<게임> (만든 사람 브라우저에서 바로 쓰임)
//       '파일로 저장' → zalza/tutorial.json · zalza/intro.json ({게임 id: 데이터}) 에 덮어쓰면 모두에게 적용
// 연습 화면의 노트 줄은 공용(무대 아래쪽에 노트가 오른쪽에서 판정선으로 다가옴)이고 판정·싱크는 빡따빡 엔진 그대로(JUDGE, 보정값)
(() => {
  const GAMES = {
    zalza: {
      title: '잘자콘', kinds: { R: '빡', L: '따' }, col: { R: '#ef4444', L: '#3b82f6' }, pads: [['L', '← 따'], ['R', '빡 →']],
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
  #ztSay { position: absolute; left: 7%; right: 7%; top: 4%; background: #fff; border-radius: 3.2cqw; padding: 1.6cqw 2.6cqw 2.6cqw; box-shadow: 0 .6cqw 0 #0003; }
  #ztText .rest, .ztOvSay .rest { visibility: hidden; }
  #ztTri, .ztOvTri { position: absolute; right: 2.6cqw; bottom: .9cqw; width: 0; height: 0; border-left: .9cqw solid transparent; border-right: .9cqw solid transparent; border-top: 1.25cqw solid #ff5d8f; animation: ztBob .5s ease-in-out infinite alternate; }
  .ztOvTri { right: 25px; bottom: 9px; border-left-width: 9px; border-right-width: 9px; border-top-width: 12px; }
  #ztTri[hidden] { display: none; }
  @keyframes ztBob { from { transform: translateY(0); } to { transform: translateY(.45cqw); } }
  #ztSay[hidden] { display: none; }
  #ztStage { container-type: inline-size; }
  #ztWho { position: absolute; top: -1.6cqw; left: 2.4cqw; background: #ff5d8f; color: #fff; font-weight: 900; font-size: 1.7cqw; padding: .3cqw 1.4cqw; border-radius: 999px; border: .3cqw solid #fff; }
  #ztWho:empty { display: none; }
  #ztText { margin: .4cqw 0 0; font-size: 2.9cqw; font-weight: 800; line-height: 1.45; white-space: pre-line; color: #0d3b4a; }
  #ztCv { position: absolute; left: 0; right: 0; bottom: 0; height: 34%; width: 100%; touch-action: none; }
  #ztCv[hidden], #ztInfo[hidden] { display: none; }
  #ztStage.noGuide #ztInfo { bottom: 3%; }
  #ztInfo { position: absolute; left: 0; right: 0; bottom: 34%; display: flex; justify-content: center; gap: 2cqw; font-weight: 900; font-size: 2.4cqw; color: #fff; text-shadow: 0 .2cqw .4cqw #000a; padding-bottom: .6cqw; }
  #ztPads { display: flex; gap: 12px; width: 100%; max-width: 1000px; }
  #ztPads[hidden] { display: none; }
  #ztPads button { flex: 1; min-height: 64px; border-radius: 18px; border: 4px solid #fff; font-size: 20px; font-weight: 900; color: #fff; background: #1d4ed8; box-shadow: 0 5px 0 #0003; touch-action: none; cursor: pointer; }
  #ztPads button.down { transform: translateY(4px); box-shadow: none; filter: brightness(1.15); }
  #ztNext { position: absolute; left: 50%; bottom: 7%; transform: translateX(-50%); z-index: 3; border: 4px solid #fff; background: #ff5d8f; color: #fff; border-radius: 999px; padding: 8px 32px; font-size: 20px; font-weight: 900; box-shadow: 0 4px 0 #b8325c; cursor: pointer; }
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
  #ztChart .tField input[type=number] { width: 64px; }
  .ztcWrap { overflow-x: auto; border-radius: 10px; }
  #ztcCv { display: block; touch-action: none; cursor: pointer; }
  .ztOv { position: absolute; inset: 0; pointer-events: none; }
  .ztOvSay { position: absolute; left: 67px; right: 67px; top: 22px; background: #fff; border-radius: 31px; padding: 15px 25px 25px; box-shadow: 0 6px 0 #0003; }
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
      <div id="ztSay"><span id="ztWho"></span><p id="ztText"></p><i id="ztTri" hidden></i></div><button id="ztNext" hidden>시작하기! ▶</button></div></div>
    <div id="ztPads" hidden></div>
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
  const sayLen = e => e.wait === false ? Math.max(0.2, +e.len || 2) : Math.max(0, +e.end || 0);
  // 대사 목소리: 합성음 또는 게임에 들어 있는 소리 (files = 차례로 돌아가며)
  const zzFiles = k => SEQ.map((c, i) => c === k || !k ? `sfx/${i + 1}.wav` : null).filter(Boolean);
  const VOICE = {
    hi: { name: '높은 목소리 (합성)', f: 880 }, mid: { name: '보통 목소리 (합성)', f: 560 }, lo: { name: '낮은 목소리 (합성)', f: 330 },
    zz: { name: '잘자콘 빡·따 목소리 (차례로)', files: zzFiles() }, zzR: { name: '잘자콘 빡 목소리', files: zzFiles('R') }, zzL: { name: '잘자콘 따 목소리', files: zzFiles('L') },
    al: { name: '듀드 통역 사람 목소리 (번갈아)', files: ['alien/sfx/vB.mp3', 'alien/sfx/vC.mp3', 'alien/sfx/vD.mp3'] }, alA: { name: '듀드 통역 목소리 A', files: ['alien/sfx/vA.mp3'] },
    alLow: { name: '듀드 통역 저음 목소리', files: ['alien/sfx/low.mp3'] }, alChang: { name: '듀드 통역 챙', files: ['alien/sfx/chang.mp3'] },
    tickR: { name: '빡 노트음', tick: 'R' }, tickL: { name: '따 노트음', tick: 'L' },
    none: { name: '소리 없음' },
  };
  const VOICE_GROUPS = [['합성', ['hi', 'mid', 'lo']], ['게임 소리', ['zz', 'zzR', 'zzL', 'al', 'alA', 'alLow', 'alChang', 'tickR', 'tickL']], ['', ['none']]];
  const voiceOpts = cur => VOICE_GROUPS.map(([g, ks]) => (g ? `<optgroup label="${g}">` : '') + ks.map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${VOICE[k].name}</option>`).join('') + (g ? '</optgroup>' : '')).join('');
  const vBufs = {};
  const vBuf = src => { if (!(src in vBufs)) { vBufs[src] = null; loadBuffer(withVer(src)).then(b => { vBufs[src] = b; }).catch(() => { }); } return vBufs[src]; };
  const preVoice = v => ((VOICE[v] || {}).files || []).forEach(vBuf);
  const sayCps = e => Math.max(2, Math.min(80, +e.cps || 18));
  const visCh = c => /\S/.test(c) && !/[.,!?…~·'"“”‘’()\-]/.test(c);   // 소리·squish를 낼 글자
  let vSeq = 0, vLast = null;
  function blip(v, pitch) {   // 대사 한 글자 소리 (pitch = 반음)
    const V = VOICE[v || 'mid'] || VOICE.mid, t = ctx.currentTime, k = Math.pow(2, ((+pitch || 0) + Math.random() * 1.2 - 0.6) / 12);
    if (V.files) {   // 게임 소리: 앞 글자 소리를 끊고 다음 것
      const b = vBuf(V.files[vSeq++ % V.files.length]); if (!b) return;
      try { vLast && vLast.stop(t + 0.01); } catch (e) { }
      const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = k; s.connect(sfxGain); s.start(t); vLast = s; return;
    }
    if (V.tick) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = (V.tick === 'R' ? 1500 : 900) * k;
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); o.connect(g).connect(sfxGain); o.start(t); o.stop(t + 0.08); return;
    }
    if (!V.f) return;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = V.f * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    o.connect(g).connect(sfxGain); o.start(t); o.stop(t + 0.07);
  }
  function clickSnd() {   // 대사 넘길 때
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(650, t + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g).connect(sfxGain); o.start(t); o.stop(t + 0.09);
  }
  const typedHTML = (txt, n) => `<span>${esc(txt.slice(0, n))}</span><span class="rest">${esc(txt.slice(n))}</span>`;
  const playLen = e => Math.max(0.25, (+e.beats || 8) * 60 / (+e.bpm || 120));
  // 연습 이벤트 기본값 (예전 곡 구간 a~b는 길이만 남김)
  function normPlay(e) {
    if (!(e.bpm > 0)) e.bpm = 120;
    if (!(e.beats > 0)) e.beats = e.b > e.a ? Math.max(1, Math.round((e.b - e.a) * e.bpm / 60)) : 8;
    delete e.a; delete e.b;
    if (!Array.isArray(e.notes)) e.notes = [];
    if (!(e.grid > 0)) e.grid = 2;
    if (e.count == null) e.count = 4;
    for (const [k, v] of [['metro', true], ['cue', false], ['guide', true]]) if (e[k] == null) e[k] = v;
    e.need = Math.max(1, Math.round(+e.need) || 1);
    return e;
  }
  // 연습 소리 (메트로놈 · 노트 알림): at0 = 0박이 울리는 ctx 시각, from = 이 초 전 소리는 건너뜀. 돌려주는 함수를 부르면 전부 멈춤
  const CUE_F = { R: 1500, L: 900, C: 1200, J: 700, P: 1000 };
  function schedule(e, at0, from, o) {
    const out = ctx.createGain(); out.connect(sfxGain);
    const beep = (t, f, v, d, type) => {
      if (t < ctx.currentTime - 0.01) return;
      const os = ctx.createOscillator(), g = ctx.createGain(); os.type = type || 'sine'; os.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      os.connect(g).connect(out); os.start(t); os.stop(t + d + 0.02);
    };
    const sp = 60 / e.bpm, click = (t, acc) => beep(t, acc ? 1760 : 1320, acc ? 0.35 : 0.22, 0.05);
    if (o.count) for (let i = -e.count; i < 0; i++) click(at0 + i * sp, i === -e.count);
    if (e.metro) for (let b = 0; b < e.beats; b++) if (b * sp >= from - 1e-3) click(at0 + b * sp, b % 4 === 0);
    if (e.cue || o.cueAll) for (const [b, k] of e.notes) if (b * sp >= from - 1e-3) beep(at0 + b * sp, CUE_F[k] || 1000, 0.45, 0.07, 'triangle');
    return () => { try { out.disconnect(); } catch (x) { } };
  }
  // 예전 단계 방식 { steps: [say | scene | play] } → 장면 하나 (단계마다 그 장면의 레이어를 그 구간에만 보이게 이어 붙임)
  function tutData(d, g) {
    if (!d) return null;
    if (d.scene) { d.scene.events.forEach(e => e.type === 'play' && normPlay(e)); return d; }
    d = JSON.parse(JSON.stringify(d));
    const S = SCN.blank(1); S.bg = TUT_BG; let T = 0, first = true;
    for (const st of d.steps || []) {
      const sc = st.scene; let len;
      if (st.t === 'play') { const e = normPlay({ t: r2(T), type: 'play', a: +st.a || 0, b: +st.b || 4, need: st.need, text: st.text || '' }); len = playLen(e); S.events.push(e); }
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
    return { scene: S };
  }

  // ---------------- 튜토리얼 재생 ----------------
  // mode: run = 장면 시계가 감 · wait = 대사에서 누를 때까지 멈춤 · play = 연습 중 · end = 장면 끝 (시작하기!)
  const TU = { on: false, g: null, d: null, sc: null, done: null, P: null, raf: 0, tok: 0, SP: null, mode: '', t: 0, tBase: 0, clk0: 0, tr: [], ti: 0, say: null, test: false };
  async function runTut(g, done, from) {   // from = 이 장면 시각부터 (도구의 '여기서부터 해 보기', 끝나도 해 본 것으로 안 셈)
    const d = tutData(getTut(g), g); if (!hasTut(d)) return done();
    unlock(); ZM.pin = false; stopPlay();
    const tk = TU.tok + 1;
    Object.assign(TU, { on: true, g, d, sc: d.scene, done, test: from != null, tok: tk, src: null, mode: 'load', t: Math.max(0, Math.min(d.scene.dur, from || 0)), say: null });
    $('ztTitle').innerHTML = esc(cardName(g)) + '<small>튜토리얼</small>';
    $('ztTut').hidden = false; fit($('ztBox'), $('ztStage'));
    const host = $('ztScn'); host.innerHTML = ''; $('ztStage').style.background = TU.sc.bg;
    TU.SP = SCN.mount(host, TU.sc); TU.SP.render(TU.t);
    hideSay(); $('ztNext').hidden = true; $('ztCv').hidden = $('ztInfo').hidden = $('ztPads').hidden = true;
    TU.tr = TU.sc.events.filter(e => e.type === 'say' || e.type === 'play');
    TU.tr.forEach(e => e.type === 'say' && preVoice(e.voice));
    TU.ti = TU.tr.findIndex(e => e.t >= TU.t - 1e-6); if (TU.ti < 0) TU.ti = TU.tr.length;
    ZM.start('tutorial');   // 튜토리얼 곡 (game.html ZM_STYLES.tutorial) — 튜토리얼 내내
    TU.SP.reset(TU.t - 0.001); resume(TU.t);
    const loop = () => { if (TU.tok !== tk || !TU.on) return; frame(); TU.raf = requestAnimationFrame(loop); };
    cancelAnimationFrame(TU.raf); TU.raf = requestAnimationFrame(loop);
  }
  function showSay(e, txt) {   // e = 대사 (한 글자씩) · txt = 그냥 띄울 말 (연습 안내)
    TU.say = e || null;
    $('ztWho').textContent = e ? e.who || '' : '';
    const t = txt != null ? txt : e ? e.text || '' : '';
    TU.ty = e && txt == null ? { e, txt: t, n: 0, t0: performance.now() } : null;
    $('ztText').innerHTML = typedHTML(t, TU.ty ? 0 : t.length); $('ztSay').hidden = !t;
  }
  const typedDone = () => !TU.ty || TU.ty.n >= TU.ty.txt.length;
  function typeTick() {   // 글자 한 자씩: 새 글자가 나오면 소리 + 말하는 캐릭터 squish (한 프레임에 한 번)
    const y = TU.ty; if (!y || y.n >= y.txt.length) return;
    const n = Math.min(y.txt.length, Math.floor((performance.now() - y.t0) / 1000 * sayCps(y.e)));
    if (n <= y.n) return;
    const fresh = y.txt.slice(y.n, n); y.n = n;
    $('ztText').innerHTML = typedHTML(y.txt, n);
    if ([...fresh].some(visCh)) { blip(y.e.voice, y.e.pitch); if (TU.SP) TU.SP.squish(y.e.speaker); }
  }
  function hideSay() { showSay(null, ''); }
  function resume(t) {
    TU.mode = 'run'; TU.tBase = t; TU.t = t; TU.clk0 = ctx.currentTime; $('ztNext').hidden = true; TU.pend = null;
  }
  function waitHere() {   // 대사: 누를 때까지 멈춤
    TU.mode = 'wait'; $('ztNext').hidden = true;   // 글자가 다 나오면 말풍선 오른쪽 아래 ▼ (frame)
  }
  function endHere() {
    TU.mode = 'end'; $('ztNext').textContent = TU.test ? '끝 ▶' : '시작하기! ▶'; $('ztNext').hidden = false;
  }
  function advance() {
    if (TU.mode === 'wait') {
      if (!typedDone()) { TU.ty.n = TU.ty.txt.length; $('ztText').innerHTML = typedHTML(TU.ty.txt, TU.ty.n); return; }   // 덜 나왔으면 한 번에 다
      clickSnd(); hideSay(); resume(TU.t);
    }
    else if (TU.mode === 'end') finish(true);
  }
  function frame() {
    fit($('ztBox'), $('ztStage'));
    const SP = TU.SP, sc = TU.sc; if (!SP) return;
    typeTick(); $('ztTri').hidden = !(TU.mode === 'wait' && TU.say && typedDone());
    if (TU.mode === 'run') {
      let t = TU.tBase + (ctx.currentTime - TU.clk0);
      const pendEnd = () => TU.pend.t + sayLen(TU.pend);   // 대사의 멈추는 시각 (그때까지 장면은 계속)
      if (TU.pend) t = Math.min(t, pendEnd());
      while (TU.ti < TU.tr.length && TU.tr[TU.ti].t <= t) {   // 지나간 트리거를 차례로
        const e = TU.tr[TU.ti++];
        if (e.type === 'play') { TU.pend = null; TU.t = e.t; SP.update(e.t); return startPlay(e); }
        showSay(e);
        if (e.wait !== false) { TU.pend = e; t = Math.min(t, pendEnd()); }
      }
      if (TU.pend && t >= pendEnd() - 1e-6) { TU.t = t; SP.update(t); return waitHere(); }
      if (TU.say && TU.say.wait === false && t > TU.say.t + sayLen(TU.say)) hideSay();
      if (t >= sc.dur) { TU.t = sc.dur; SP.update(sc.dur); return endHere(); }
      TU.t = t; SP.update(t);
    } else if (TU.mode === 'play' && TU.P) {
      const P = TU.P, t = P.t0 + Math.max(0, Math.min(P.len, audibleNow() - P.startAt));
      let say = null; for (const e of TU.tr) if (e.type === 'say' && e.t >= P.t0 && e.t <= t && (e.wait !== false || t <= e.t + sayLen(e))) say = e;   // 연습 구간 안 대사는 멈추지 않고 보임
      if (say !== TU.say) say ? showSay(say) : showSay(null, P.e.text || '노트에 맞춰 눌러 보세요!');
      TU.t = t; SP.update(t); judgeTick(); if (P.e.guide !== false) draw();
    } else SP.render(TU.t);
  }
  function finish(ok) {
    stopPlay(); cancelAnimationFrame(TU.raf); if (!TU.on) return; TU.on = false; ZM.stop(true); $('ztTut').hidden = true; $('ztScn').innerHTML = ''; TU.SP = null;
    if (ok && !TU.test) { const dn = store.get('zalza.tutDone', {}); dn[TU.g] = 1; store.set('zalza.tutDone', dn); }
    const f = TU.done; TU.done = null; if (f) f(ok);
  }
  $('ztNext').addEventListener('click', () => advance());
  $('ztSkip').addEventListener('click', () => finish(true));
  $('ztTut').addEventListener('pointerdown', e => {   // 아무 데나 누르면 다음 (건너뛰기·연습 패드 빼고)
    if (e.target.closest('#ztSkip, #ztPads, #ztNext')) return;
    if (TU.mode === 'wait' || TU.mode === 'end') advance();
  });

  // 연습: 구간 [a, b](초)을 틀고 그 안의 노트를 판정. 다 맞히면 성공, need번 성공하면 다음 단계
  function padsFor(g) {
    const P = $('ztPads'); P.innerHTML = GAMES[g].pads.map(([k, t]) => `<button data-k="${k}">${esc(t)}</button>`).join('');
    P.querySelectorAll('button').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); press(b.dataset.k, e, true); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, e => { if (!b.classList.contains('down')) return; b.classList.remove('down'); press(b.dataset.k, e, false); }));
    });
  }
  function startPlay(e) {
    const g = TU.g; padsFor(g); TU.mode = 'play'; normPlay(e);
    const len = playLen(e);
    TU.P = { e, a: 0, b: len, len, t0: e.t, need: e.need, ok: 0, round: 0, notes: [], off: null, startAt: ctx.currentTime + 99, msg: '', msgT: 0, flash: [] };
    $('ztCv').hidden = e.guide === false; $('ztStage').classList.toggle('noGuide', e.guide === false);
    $('ztInfo').hidden = $('ztPads').hidden = false;
    $('ztCnt').textContent = `성공 0 / ${TU.P.need}`; $('ztJ').textContent = '';
    showSay(null, e.text || '노트에 맞춰 눌러 보세요!');
    round(0.6);
  }
  const skipSpan = end => { let i = TU.ti; while (i < TU.tr.length && TU.tr[i].t < end - 1e-6) i++; return i; };   // 연습 구간 안 트리거는 건너뜀
  function round(wait) {
    const P = TU.P; if (!P) return;
    const e = P.e, sp = 60 / e.bpm;
    P.round++; P.notes = e.notes.map(([b, k]) => ({ t: b * sp, k, j: null })).sort((x, y) => x.t - y.t);
    P.startAt = ctx.currentTime + wait + e.count * sp;   // 0박이 울리는 ctx 시각 (카운트 뒤)
    if (P.off) P.off(); P.off = schedule(e, P.startAt, 0, { count: true });
    ZM.start('tutorial', { bpm: e.bpm, t0: P.startAt - e.count * sp });   // 튜토리얼 곡도 연습 BPM으로, 카운트 첫 박 = 곡 첫 박
    if (TU.SP) TU.SP.reset(P.t0);   // 장면 구간도 처음부터 (소리 이벤트 다시)
    const tk = TU.tok;
    P.end = setTimeout(() => { if (TU.tok === tk && TU.P === P) roundEnd(); }, (wait + e.count * sp + P.len + 0.35) * 1000);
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
    clearTimeout(P.end); if (P.off) P.off(); $('ztStage').classList.remove('noGuide');
  }
  function judge(n, dms) {
    const jd = JUDGE.find(j => Math.abs(dms) <= j.win) || MISS; n.j = jd.key; n.d = dms;
    $('ztJ').textContent = jd.name; $('ztJ').style.color = jd.color || '#fff';
    TU.P.flash.push({ k: n.k, at: performance.now(), j: jd.key });
  }
  function press(k, e, down) {
    const P = TU.P; if (!P || !TU.on) return;
    const g = TU.g, p = audibleCtxTime(evTime(e)) - settings.offset / 1000 - P.startAt, w = WIN / 1000;
    if (down && settings.noteSnd !== false && !P.e.cue) tick(ctx.currentTime, g === 'zalza' ? k : 'R');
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
  function judgeTick() {   // 지나간 노트는 바로 MISS, 개발자 자동 플레이면 PERFECT (가이드를 꺼도)
    const P = TU.P; if (!P) return; const now = audibleNow() - P.startAt;
    for (const n of P.notes) if (!n.j) {
      if (typeof DEVF !== 'undefined' && DEVF.auto && now >= n.t) { judge(n, 0); if (settings.noteSnd !== false && !P.e.cue) tick(ctx.currentTime, TU.g === 'zalza' ? n.k : 'R'); }
      else if (now - n.t > WIN / 1000) judge(n, NaN);
    }
  }
  function draw() {   // 무대 아래쪽 노트 줄 (채보 가이드)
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
    if ((TU.mode === 'wait' || TU.mode === 'end') && !['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return advance();   // 아무 키나 = 다음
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

  // ---- 튜토리얼 편집 (장면 하나 + 트리거: 💬 대사 · 🎯 연습, 연습 채보는 아래 '🎯 연습 채보'에서 직접 짬) ----
  const GRID_NAME = { 1: '1박', 2: '1/2박', 3: '셋잇단', 4: '1/4박' };
  function edTut(g) {
    const G = GAMES[g], raw = getTut(g), kinds = Object.keys(G.kinds);
    let d = raw ? JSON.parse(JSON.stringify(tutData(raw, g))) : null;
    if (!d) { const sc = SCN.blank(6); sc.bg = TUT_BG; d = { scene: sc }; }
    delete d.song;
    let E = null;
    const save = () => { put('zalza.tut.' + g, d); $('ztSrc').textContent = srcTxt('tut', g) + ' · ' + kb(d); };
    const plays = () => d.scene.events.filter(e => e.type === 'play');
    d.scene.events.forEach(e => e.type === 'say' && preVoice(e.voice));
    const fitDur = (e, sc) => { const end = e.t + (e.type === 'play' ? playLen(e) : sayLen(e)); if (end > sc.dur) sc.dur = r2(end + 0.2); };
    const fixPlay = (e, sc) => {
      normPlay(e); e.bpm = Math.max(30, Math.min(300, +e.bpm)); e.beats = Math.max(1, Math.min(256, Math.round(e.beats)));
      e.count = Math.max(0, Math.min(16, Math.round(e.count))); e.notes = e.notes.filter(n => n[0] < e.beats).sort((a, b) => a[0] - b[0]); fitDur(e, sc);
    };
    const noteInfo = e => { const c = kinds.map(k => [G.kinds[k], e.notes.filter(n => n[1] === k).length]).filter(x => x[1]); return c.length ? `노트 ${e.notes.length}개 (${c.map(x => x.join(' ')).join(' · ')})` : '⚠ 아직 노트가 없어요'; };
    const TRIG = {
      say: {
        name: '💬 대사', color: '#f472b6', glyph: '“', len: sayLen, fix: (e, sc) => { preVoice(e.voice); fitDur(e, sc); },
        make: () => ({ who: '', text: '', speaker: '', voice: 'mid', cps: 18, wait: true, end: 0 }),
        props: e => `<label><span>이름표</span><input type="text" data-c="who" value="${esc(e.who)}" placeholder="(없으면 이름표 없음)" style="width:120px"></label>
          <label title="글자가 나올 때마다 이 레이어가 squish (눌렸다 돌아옴)"><span>말하는 캐릭터</span><select data-c="speaker"><option value="">(없음)</option>${d.scene.layers.map(L => `<option value="${L.id}" ${L.id === e.speaker ? 'selected' : ''}>${esc(L.name)}</option>`).join('')}</select></label>
          <label><span>목소리</span><select data-c="voice">${voiceOpts(e.voice || 'mid')}</select></label>
          <div class="grid"><label title="반음 단위 (+12 = 한 옥타브 위)"><span>음높이</span><input type="number" data-c="pitch" step="1" min="-24" max="24" value="${+e.pitch || 0}"></label>
            <label title="1초에 나오는 글자 수"><span>속도</span><input type="number" data-c="cps" step="1" min="2" max="80" value="${sayCps(e)}">자/초</label></div>
          <textarea data-c="text" placeholder="할 말 (한 글자씩 나와요, 줄바꿈 가능, 비우면 말풍선 닫기)">${esc(e.text)}</textarea>
          <div class="row"><button class="btn small" data-cb="hear">🔊 읽어 보기</button></div>
          <label><input type="checkbox" data-c="wait" ${e.wait !== false ? 'checked' : ''}>멈추고 누를 때까지 기다림</label>
          ${e.wait !== false ? `<label title="대사가 시작되고 이만큼 뒤에 장면이 멈추고 ▼가 떠서 넘길 수 있어요 (그동안 장면은 계속 움직임)"><span>멈추는 시각</span>+<input type="number" data-c="end" step="0.05" min="0" value="${sayLen(e)}">초</label>`
            : `<label><span>보이는 시간</span><input type="number" data-c="len" step="0.1" min="0.2" value="${sayLen(e)}">초</label>`}
          <div class="row"><button class="btn small" data-cb="endHere" title="타임라인에서 시각을 옮긴 뒤 누르면 그 시각이 끝">⏱ 지금 시각을 끝으로</button></div>
          <p class="muted" style="margin:0">${e.wait !== false ? `대사가 나오는 동안에도 장면(애니메이션)은 계속 움직이다가, 막대 끝(${(e.t + sayLen(e)).toFixed(2)}초)에서 멈추고 말풍선 오른쪽 아래에 ▼가 떠요. 아무 키나 누르면(클릭도) 딸깍 소리와 함께 이어져요. 글자가 덜 나왔을 때 누르면 한 번에 다 나와요.` : '장면을 멈추지 않고 정한 시간만큼 말풍선을 띄워요. 연습 구간 안에 넣으면 연습하는 동안 그 시각에 떠요.'}</p>`,
        act: async (k, e) => {
          if (k === 'hear') { unlock(); preVoice(e.voice); await new Promise(r => setTimeout(r, 250)); const txt = [...(e.text || '')]; txt.forEach((c, i) => setTimeout(() => { if (visCh(c)) { blip(e.voice, e.pitch); E.squish && E.squish(e.speaker); } }, i * 1000 / sayCps(e))); return false; }
          if (k === 'endHere') { const v = r2(Math.max(0, E.t - e.t)); if (e.wait !== false) e.end = v; else e.len = Math.max(0.2, v); return true; }
        },
      },
      play: {
        name: '🎯 연습', color: '#22d3ee', glyph: '♪', len: playLen, fix: fixPlay,
        make: () => normPlay({ need: 2, text: '' }),
        props: e => `<label><span>성공</span><input type="number" data-c="need" step="1" min="1" max="20" value="${e.need}">번</label>
          <textarea data-c="text" placeholder="연습할 때 띄울 안내 말 (비우면 '노트에 맞춰 눌러 보세요!')">${esc(e.text)}</textarea>
          <span class="muted">${noteInfo(e)} · ${e.bpm} BPM ${e.beats}박 = 장면 ${playLen(e).toFixed(2)}초</span>
          <div class="row"><button class="btn small primary" data-cb="try">▶ 여기서 해 보기</button></div>
          <p class="muted" style="margin:0">채보(BPM·길이·노트·메트로놈·가이드)는 아래 <b>🎯 연습 채보</b>에서 짜요. 이 시각에 장면이 멈추고 카운트 뒤 연습이 시작되며, 막대 구간의 장면이 박에 맞춰 움직여요. 노트를 하나도 안 놓치면 성공 — 정한 횟수만큼 성공하면 막대 끝부터 장면이 이어져요.</p>`,
        act: async (k, e) => { if (k === 'try') { E.stop(); runTut(g, () => { }, e.t); } return false; },
      },
    };
    // 편집 화면 무대 위에 대사 말풍선·연습 구간 표시 (게임 화면과 같은 자리)
    let ovKey = '';
    let ovSay = null, ovN = 0;
    function overlay(t, inn, P, playing) {
      let ov = inn.querySelector('.ztOv'); if (!ov) { ov = document.createElement('div'); ov.className = 'ztOv'; inn.appendChild(ov); ovKey = ''; }
      const pl = plays().find(e => t >= e.t - 1e-6 && t <= e.t + playLen(e) + 1e-6);
      let say = null;
      for (const e of d.scene.events) if (e.type === 'say' && e.t <= t + 1e-6 && (!pl || e.t >= pl.t)) say = e;
      if (say && t > say.t + sayLen(say) + (say.wait !== false ? (pl ? playLen(pl) : 0.8) : 0)) say = null;
      const txt = say ? say.text || '' : pl ? pl.text || '노트에 맞춰 눌러 보세요!' : '';
      const n = say ? Math.min(txt.length, Math.max(0, Math.floor((t - say.t) * sayCps(say) + 1e-6))) : txt.length;
      if (playing && say && say === ovSay && n > ovN && [...txt.slice(ovN, n)].some(visCh)) { blip(say.voice, say.pitch); P.squish(say.speaker); }   // 미리보기 재생: 글자 소리 + squish
      ovSay = say; ovN = n;
      const paused = say && say.wait !== false && t >= say.t + sayLen(say) - 1e-6;
      const tag = pl ? `🎯 연습 구간 · 성공 ${pl.need}번${pl.guide === false ? ' · 가이드 끔' : ''}` : paused ? '⏸ 여기서 멈추고 기다림' : '';
      const key = [txt, n, say && say.who, tag, paused].join('|'); if (key === ovKey) return; ovKey = key;
      ov.innerHTML = (txt ? `<div class="ztOvSay">${say && say.who ? `<span class="who">${esc(say.who)}</span>` : ''}<p>${typedHTML(txt, n)}</p>${paused && n >= txt.length ? '<i class="ztOvTri"></i>' : ''}</div>` : '') + (tag ? `<div class="ztOvTag">${tag}</div>` : '');
    }
    slot.innerHTML = `<div class="tCard ztEd">
      <div class="tRow"><h3>📖 ${esc(G.title)} 튜토리얼</h3><span class="muted" id="ztSrc"></span></div>
      <p class="muted" style="margin:0">튜토리얼은 장면 하나가 처음부터 끝까지 흘러가요. 그림·글자를 넣어 움직이고, 타임라인 <b>🎯 트리거</b> 줄에 원하는 시각마다
        <b>💬 대사</b>(그 시각에 말풍선 · 누를 때까지 멈추거나 그냥 띄우기)와 <b>🎯 연습</b>(그 시각에 멈추고 직접 짠 채보로 연습, 정한 횟수만큼 성공하면 이어짐)을 직접 찍어요.
        곡과 곡 채보는 쓰지 않아요 — 연습 채보는 아래에서 BPM·노트를 직접 짜고, 메트로놈·노트 알림 소리·아래 채보 가이드를 켜고 끌 수 있어요. 장면이 끝나면 '시작하기!'로 게임이 시작돼요.</p>
      <div id="ztTEd"></div>
      <div class="tRow"><button class="btn small primary" id="ztRun">▶ 처음부터 해 보기</button><button class="btn small" id="ztRunHere">▶ 지금 시각부터 해 보기</button>
        <button class="btn small" id="ztResetDone" title="이 브라우저에서 '처음 시작할 때 튜토리얼'을 다시 나오게">처음 시작 표시 지우기</button></div>
      <details class="tFold"><summary><span class="tLab">📋 저장 · 내보내기</span></summary>
        <div class="tRow"><button class="btn small primary" id="ztSave">파일로 저장 (tutorial.json)</button><button class="btn small" id="ztLoad">tutorial.json 불러오기</button>
          <button class="btn small danger" id="ztDel">이 브라우저에서 고친 것 지우기</button></div>
        <p class="muted" style="margin:0">고친 내용은 이 브라우저에 바로 저장돼요(그림·소리가 많으면 저장 공간이 모자랄 수 있어요). 모두에게 적용하려면 '파일로 저장'한 tutorial.json(모든 게임이 들어 있음)을 zalza/ 에 덮어쓰면 돼요.</p></details>
    </div>
    <div class="tCard ztEd" id="ztChart"></div>`;
    $('ztSrc').textContent = srcTxt('tut', g) + ' · ' + kb(d);
    if (raw && (!raw.scene || raw.song || raw.scene.events.some(e => e.type === 'play' && (e.a != null || !e.notes)))) { save(); if (!raw.scene) toast('예전 단계 방식 튜토리얼을 장면 하나로 바꿨어요'); }

    // ---- 연습 채보 짜기 ----
    const C = { i: 0, obj: null, pv: null };   // i = 몇 번째 연습, pv = 들어 보기 { at0, off, raf }
    const cur = () => plays()[C.i] || null;
    function pvStop() { if (!C.pv) return; C.pv.off(); ZM.pin = false; ZM.stop(true); cancelAnimationFrame(C.pv.raf); C.pv = null; const b = $('ztcPlay'); if (b) b.textContent = '▶ 들어 보기'; chartDraw(); }
    function chartBuild() {
      pvStop();
      const box = $('ztChart'); if (!box) return;
      const ps = plays(), e = cur(); C.obj = e;
      if (!e) { box.innerHTML = `<h3>🎯 연습 채보</h3><p class="muted" style="margin:0">타임라인에 '＋🎯 연습'을 넣으면 여기서 그 연습의 채보를 짜요.</p>`; return; }
      box.innerHTML = `<div class="tRow"><h3>🎯 연습 채보</h3>
          ${ps.length > 1 ? `<select id="ztcPick">${ps.map((p, i) => `<option value="${i}" ${i === C.i ? 'selected' : ''}>${i + 1}번 연습 (${p.t.toFixed(2)}초)</option>`).join('')}</select>` : `<span class="muted">${e.t.toFixed(2)}초의 연습</span>`}
          <span class="muted" id="ztcInfo"></span></div>
        <div class="tRow">
          <label class="tField"><span>BPM</span><input type="number" data-k="bpm" min="30" max="300" step="1" value="${e.bpm}"></label>
          <label class="tField"><span>길이</span><input type="number" data-k="beats" min="1" max="256" step="1" value="${e.beats}"><span class="muted">박</span></label>
          <label class="tField"><span>칸</span><select data-k="grid">${[1, 2, 3, 4].map(n => `<option value="${n}" ${+e.grid === n ? 'selected' : ''}>${GRID_NAME[n]}</option>`).join('')}</select></label>
          <label class="tField" title="연습이 시작되기 전에 메트로놈으로 세는 박"><span>카운트</span><input type="number" data-k="count" min="0" max="16" step="1" value="${e.count}"><span class="muted">박</span></label></div>
        <div class="tRow">
          <label><input type="checkbox" data-k="metro" ${e.metro ? 'checked' : ''}> 🥁 메트로놈</label>
          <label title="연습할 때 노트 자리에서 알림 소리가 나요"><input type="checkbox" data-k="cue" ${e.cue ? 'checked' : ''}> 🔔 노트 소리로 알려 주기</label>
          <label title="연습 화면 아래쪽에 노트가 다가오는 줄"><input type="checkbox" data-k="guide" ${e.guide !== false ? 'checked' : ''}> 👀 아래 채보 가이드 보이기</label></div>
        <div class="ztcWrap"><canvas id="ztcCv"></canvas></div>
        <div class="tRow"><button class="btn small primary" id="ztcPlay">▶ 들어 보기</button><button class="btn small danger" id="ztcClear">노트 모두 지우기</button>
          <span class="muted">칸 누르기 = 노트 넣기 · 노트 누르기 = 빼기 · 노트 끌기 = 옮기기 · 우클릭 = 빼기 (줄마다 종류${g === 'fanclub' ? ', 점프 = 꾹 눌렀다 그 박에 떼기' : ''})</span></div>`;
      if ($('ztcPick')) $('ztcPick').onchange = ev => { C.i = +ev.target.value; chartBuild(); };
      box.querySelectorAll('[data-k]').forEach(el => el.onchange = () => {
        const b = E.snap(), k = el.dataset.k;
        e[k] = el.type === 'checkbox' ? el.checked : +el.value; fixPlay(e, d.scene); E.commit(b);
      });
      $('ztcPlay').onclick = () => {
        if (C.pv) return pvStop();
        unlock(); const at0 = ctx.currentTime + 0.15, len = playLen(e);
        C.pv = { at0, off: schedule(e, at0, 0, { cueAll: true }), raf: 0 }; $('ztcPlay').textContent = '⏸ 멈춤';
        ZM.pin = true; ZM.start('tutorial', { bpm: e.bpm, t0: at0 });   // 실제처럼 튜토리얼 곡과 같이
        const loop = () => { if (!C.pv) return; if (ctx.currentTime - at0 > len + 0.1) return pvStop(); chartDraw(); C.pv.raf = requestAnimationFrame(loop); };
        C.pv.raf = requestAnimationFrame(loop);
      };
      $('ztcClear').onclick = async () => { if (!e.notes.length || !await askBox('이 연습의 노트를 모두 지울까요?', { ok: '지우기', danger: 1 })) return; const b = E.snap(); e.notes = []; E.commit(b); };
      chartEvents(); chartDraw();
    }
    const CL = { lab: 54, top: 20, rh: 38 };
    const cellW = e => Math.max(16, ($('ztChart').clientWidth - 40 - CL.lab) / (e.beats * e.grid));
    function chartDraw() {
      const e = C.obj, cv = $('ztcCv'); if (!e || !cv) return;
      $('ztcInfo').textContent = noteInfo(e) + ` · 장면 ${playLen(e).toFixed(2)}초`;
      const cw = cellW(e), Wd = Math.ceil(CL.lab + e.beats * e.grid * cw + 12), Hd = CL.top + kinds.length * CL.rh + 6, dpr = Math.min(2, devicePixelRatio || 1);
      cv.style.width = Wd + 'px'; cv.style.height = Hd + 'px'; if (cv.width !== Wd * dpr || cv.height !== Hd * dpr) { cv.width = Wd * dpr; cv.height = Hd * dpr; }
      const c = cv.getContext('2d'), ff = getComputedStyle(document.body).fontFamily, X = b => CL.lab + b * e.grid * cw;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, Wd, Hd); c.fillStyle = '#1d1b22'; c.fillRect(0, 0, Wd, Hd);
      kinds.forEach((k, r) => { const y = CL.top + r * CL.rh; c.fillStyle = r % 2 ? '#25232b' : '#2b2932'; c.fillRect(0, y, Wd, CL.rh - 2); c.fillStyle = G.col[k]; c.font = `900 13px ${ff}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(G.kinds[k], 8, y + CL.rh / 2 - 1); });
      for (let i = 0; i <= e.beats * e.grid; i++) {
        const b = i / e.grid, x = X(b), beat = i % e.grid === 0, bar = beat && b % 4 === 0;
        c.fillStyle = bar ? '#aaa' : beat ? '#666' : '#3a3842'; c.fillRect(x, bar ? 2 : CL.top, bar ? 2 : 1, Hd);
        if (beat && b < e.beats) { c.fillStyle = '#bbb'; c.font = `700 11px ${ff}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(b + 1, x + 3, 10); }
      }
      const r = Math.min(CL.rh * 0.36, cw * e.grid * 0.42);
      for (const [b, k] of e.notes) {
        const ri = kinds.indexOf(k); if (ri < 0) continue;
        const x = X(b), y = CL.top + ri * CL.rh + CL.rh / 2 - 1;
        c.fillStyle = G.col[k]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
        c.fillStyle = '#fff'; c.font = `900 ${Math.round(r * 0.8)}px ${ff}`; c.textAlign = 'center'; c.fillText(G.kinds[k].slice(0, 1), x, y + 1);
      }
      if (C.pv) { const b = (ctx.currentTime - C.pv.at0) * e.bpm / 60; if (b >= 0) { c.fillStyle = '#ff3d3d'; c.fillRect(X(b) - 1, 0, 2, Hd); } }
    }
    function chartEvents() {
      const cv = $('ztcCv'); let dr = null;
      const pos = ev => { const e = C.obj, rc = cv.getBoundingClientRect(), x = ev.clientX - rc.left, y = ev.clientY - rc.top, cw = cellW(e);
        return { e, row: Math.floor((y - CL.top) / CL.rh), b: (x - CL.lab) / (cw * e.grid), cw }; };
      const snapB = (e, b) => Math.max(0, Math.min(e.beats - 1 / e.grid, Math.round(b * e.grid) / e.grid));
      const find = (p, k) => p.e.notes.find(n => n[1] === k && Math.abs(n[0] - p.b) < 0.5 / p.e.grid);
      cv.addEventListener('pointerdown', ev => {
        ev.preventDefault(); if (ev.button === 2) return;
        const p = pos(ev), k = kinds[p.row]; if (!k || p.b < -0.3 / p.e.grid) return;
        const n = find(p, k), before = E.snap();
        if (n) dr = { n, before, moved: false };
        else { const b = snapB(p.e, p.b); if (p.e.notes.some(m => m[1] === k && Math.abs(m[0] - b) < 1e-6)) return; const nn = [b, k]; p.e.notes.push(nn); dr = { n: nn, before, moved: true, added: true }; tickK(k); chartDraw(); }
        cv.setPointerCapture(ev.pointerId);
      });
      cv.addEventListener('pointermove', ev => {
        if (!dr) return; const p = pos(ev), b = snapB(p.e, p.b), k = kinds[p.row] || dr.n[1];
        if (b !== dr.n[0] || k !== dr.n[1]) { dr.n[0] = b; dr.n[1] = k; dr.moved = true; chartDraw(); }
      });
      const up = () => {
        if (!dr) return; const e = C.obj, x = dr; dr = null;
        if (!x.moved) e.notes.splice(e.notes.indexOf(x.n), 1);   // 그냥 누름 = 빼기
        e.notes = e.notes.filter((n, i, a) => a.findIndex(m => m[1] === n[1] && Math.abs(m[0] - n[0]) < 1e-6) === i);
        fixPlay(e, d.scene); E.commit(x.before);
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', ev => {
        ev.preventDefault(); const p = pos(ev), n = find(p, kinds[p.row]); if (!n) return;
        const b = E.snap(); p.e.notes.splice(p.e.notes.indexOf(n), 1); E.commit(b);
      });
    }
    function tickK(k) { unlock(); const now = ctx.currentTime + 0.01; schedule({ bpm: 120, beats: 1, count: 0, metro: false, notes: [[0, k]] }, now, 0, { cueAll: true }); }
    // 타임라인에서 연습을 고르면 그 채보로, 장면이 바뀌면(되돌리기 등) 다시 그림
    function onSel(ev) {
      const ps = plays();
      if (ev && ev.type === 'play') C.i = ps.indexOf(ev);
      if (C.i >= ps.length) C.i = Math.max(0, ps.length - 1);
      if (cur() !== C.obj) chartBuild(); else if (!C.pv) chartDraw();
    }

    E = SCN.editor($('ztTEd'), d.scene, {
      onChange: save, noLoop: true, kit: gameKit(g), evTypes: TRIG, overlay, onSel,
      marks: () => plays().flatMap(e => e.notes.map(([b, k]) => ({ t: e.t + b * 60 / e.bpm, c: G.col[k] }))),
      onPlay: (from, pt0) => { const offs = plays().filter(e => e.t + playLen(e) > from).map(e => schedule(e, pt0 + (e.t - from), Math.max(0, from - e.t), { cueAll: true })); return () => offs.forEach(f => f()); },
      hint: '미리보기 재생은 멈추지 않고 쭉 흘러가요(연습 구간엔 메트로놈·노트 소리) — 실제처럼은 \'해 보기\'로',
    });
    $('ztRun').addEventListener('click', () => { if (!hasTut(d)) return toast('아직 아무것도 없어요'); E.stop(); pvStop(); save(); runTut(g, () => { }, 0); });
    $('ztRunHere').addEventListener('click', () => { if (!hasTut(d)) return toast('아직 아무것도 없어요'); E.stop(); pvStop(); save(); runTut(g, () => { }, E.t); });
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
