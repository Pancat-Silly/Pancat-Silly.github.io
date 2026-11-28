'use strict';
// ===================== 빡따빡 · 팬클럽 (초안) =====================
// 리듬 세상 "팬클럽" 같은 박수 리듬 게임. 아이돌이 노래하고, 관객 개구리들이 "호이!"에 박수, "허이!"에 점프한다.
// - 곡·가사: 4중인격 dude New 댄스 노래(../sounds/apvp/dude_dance.mp3) + 가사(../js/game/06b_lyrics.js의 DUDE_LRC, 확장 LRC)를 그대로 받아 씀
// - 채보: 가사에서 자동으로 만든다 (BPM 143, 첫 박 0.134초 = 곡 분석값). "호이!" 4번 = 박수 4번(정박), "허이!"(괄호 안 "호이!") = 점프
// - 싱크: 빡따빡 엔진 그대로 (audibleCtxTime 입력 시각, 설정의 오디오 보정 settings.offset · 화면 보정 settings.visOffset, 판정 JUDGE/MISS/WIN)
// - 관객: 4중인격 개구리 모델 (python tools/mkfrog.py --elbow → fanclub/frog.js FROG8: 팔을 위팔 + 아래팔로 나눠 팔꿈치 관절이 있음)
//   이 게임에서는 팔을 길게 늘리고(원숭이처럼) 손을 흰 장갑으로 칠해서 머리 위에서 박수 칠 수 있게 함
// - 아이돌: 캔버스 2D로 그림 (파란 머리 · 파란 롱코트 · 수정 날개 캐릭터)
// 조작: 스페이스/K/D/J/F/엔터 또는 화면 누르기 = 박수, 꾹 누르고 있다가 "허이!"에 떼기 = 점프
(() => {
  const BPM = 143, BEAT = 60 / BPM, PH = 0.134;           // 곡 분석값 (박 길이, 0번 박 시각)
  const bAt = b => PH + b * BEAT, beatOf = t => (t - PH) / BEAT;
  const SONG = { title: 'dude 댄스', src: '../sounds/apvp/dude_dance.mp3', lrc: '../js/game/06b_lyrics.js' };
  const HOLD_MIN = 0.15;                                      // 이만큼은 꾹 눌러야 점프로 침 (초)
  const LEAD = 0.12;                                          // 가사를 음악보다 조금 먼저

  // ---------------- 화면 (HTML + CSS) ----------------
  const css = `
  #scr-fanclub { padding: 0; }
  #scr-fanclub .stage { overflow: hidden; background: #8fdcff; touch-action: none; }
  #scr-fanclub canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
  #fcExit { position: absolute; z-index: 5; left: 24px; top: 16px; display: flex; flex-direction: column; align-items: center; gap: 2px; background: none; border: none; padding: 0; color: #fff; text-shadow: 0 1px 3px #0006; }
  #fcExit i { width: 56px; height: 56px; border: 4px solid #fff; border-radius: 30%; display: grid; place-items: center; font-style: normal; font-weight: 900; font-size: 30px; background: #ff6b9a; box-shadow: 0 3px 0 #0003; }
  #fcExit small { font-size: 11px; letter-spacing: .15em; font-weight: 700; }
  #fcTitle { position: absolute; z-index: 4; left: 96px; top: 14px; font-size: 32px; font-weight: 900; color: #fff; -webkit-text-stroke: 1px #2a2fc9; text-shadow: 0 3px 0 #2a2fc9; white-space: nowrap; pointer-events: none; }
  #fcTitle small { display: block; font-size: 15px; -webkit-text-stroke: 0; text-shadow: 0 1px 2px #0006; font-variant-numeric: tabular-nums; }
  #fcLy { position: absolute; z-index: 4; left: 0; right: 0; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 4px; pointer-events: none; }
  #fcLyCur { min-height: 46px; padding: 4px 26px; border-radius: 6px; background: #000a; color: #fff; font-size: 30px; font-weight: 900; line-height: 38px; white-space: pre; }
  #fcLyCur:empty { visibility: hidden; }
  #fcLyCur span.on { color: #ffe14d; }
  #fcLyBg { min-height: 26px; font-size: 19px; font-weight: 800; color: #fff; text-shadow: 0 0 4px #000, 0 2px 2px #000; white-space: pre; }
  #fcLyBg span.on { color: #ff9ad5; }
  #fcCombo { position: absolute; z-index: 4; right: 26px; top: 18px; font-size: 26px; font-weight: 900; color: #fff; text-shadow: 0 2px 0 #e0457b, 0 0 6px #0005; pointer-events: none; }
  #fcLoad { position: absolute; z-index: 6; left: 50%; top: 50%; transform: translate(-50%, -50%); color: #fff; font-size: 22px; font-weight: 800; text-shadow: 0 2px 4px #0008; }
  .fcCard { position: absolute; z-index: 7; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 400px; text-align: center; background: #fff; color: #1d1b22; border-radius: 18px; padding: 18px 20px; box-shadow: 0 8px 0 #0002, 0 10px 30px #0004; border: 4px solid #ff6b9a; }
  .fcCard h3 { margin: 0 0 10px; font-size: 26px; color: #e0457b; }
  .fcCard p { margin: 6px 0; font-size: 15px; line-height: 1.5; }
  .fcCard kbd { display: inline-block; padding: 0 6px; border: 1px solid #ccc; border-bottom-width: 3px; border-radius: 5px; font: 700 13px/20px var(--font); background: #fafafa; }
  .fcCard .btn { margin-top: 10px; }
  #fcResAcc { font-size: 46px; font-weight: 900; margin: 4px 0; }
  #fcResRank { font-size: 20px; font-weight: 900; color: #e0457b; }
  #fcResRows { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 14px; margin: 10px 0; text-align: left; font-size: 14px; }
  #fcResRows div { display: flex; justify-content: space-between; }
  .gameCard canvas { width: 100%; height: 150px; display: block; border-radius: 10px; background: linear-gradient(#8fdcff, #d6f6ff); }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const sec = document.createElement('section'); sec.className = 'screen'; sec.id = 'scr-fanclub'; sec.hidden = true;
  sec.innerHTML = `<div class="stageBox"><div class="stage" id="fcStage">
    <canvas id="fcBg"></canvas><canvas id="fcGl"></canvas><canvas id="fcFx"></canvas>
    <button id="fcExit" aria-label="나가기 (ESC)"><i>✕</i><small>ESC</small></button>
    <div id="fcTitle">팬클럽<small id="fcAcc">100.00%</small></div>
    <div id="fcCombo"></div>
    <div id="fcLy"><div id="fcLyCur"></div><div id="fcLyBg"></div></div>
    <div id="fcLoad" hidden>불러오는 중…</div>
    <div class="fcCard" id="fcHow" hidden>
      <h3>팬클럽</h3>
      <p>아이돌의 노래에 맞춰 응원해요! 노란 화살표가 <b>나</b>예요.</p>
      <p><b>"호이!"</b>에 맞춰 박수 👏<br><kbd>Space</kbd> <kbd>K</kbd> <kbd>D</kbd> 또는 화면 누르기</p>
      <p><b>"허이!"</b>에는 점프 🙌<br>꾹 누르고 있다가 <b>"허이!"</b>에 손 떼기</p>
      <button class="btn primary" id="fcGo">시작하기</button>
    </div>
    <div class="fcCard" id="fcRes" hidden>
      <div class="muted" id="fcResSong"></div>
      <div id="fcResAcc"></div><div id="fcResRank"></div>
      <div id="fcResRows"></div>
      <button class="btn primary" id="fcAgain">다시 하기</button> <button class="btn" id="fcClose">나가기</button>
    </div>
  </div></div>`;
  $('app').appendChild(sec);
  SCREENS.fanclub = { title: '팬클럽', parent: 'select' };
  // 게임 선택 카드 (그림은 아이돌을 직접 그림)
  const card = document.createElement('button'); card.className = 'gameCard'; card.innerHTML = '<canvas width="300" height="300"></canvas><b>팬클럽</b><span>베타 · dude 댄스</span>';
  document.querySelector('#scr-select .grid').appendChild(card);
  card.addEventListener('click', () => enter());

  // ---------------- 가사 → 채보 ----------------
  function parseLrc(txt) {
    const om = txt.match(/\[offset:(-?\d+)\]/), off = om ? +om[1] / 1000 : 0;   // [offset:250] = 가사가 0.25초 늦게 찍혀 있음
    const lines = [];
    for (const raw of txt.split(/\r?\n/)) {
      const h = raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\](bg:)?(.*)$/); if (!h) continue;
      const segs = [...h[4].matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g)].map(m => ({ t: +m[1] * 60 + +m[2] - off, s: m[3] }));
      let end = null; if (segs.length > 1 && !segs[segs.length - 1].s.trim()) end = segs.pop().t;
      if (!segs.length) continue;
      const chars = [], words = []; let cur = null;
      segs.forEach((g, gi) => {
        [...g.s].forEach(ch => chars.push({ t: g.t, ch }));
        // 단어: 앞 조각이 공백으로 끝났으면 새 단어. 한 조각 안의 공백 뒤 단어는 시간 없음(t: null)
        const parts = g.s.split(' ');
        parts.forEach((p, k) => {
          if (k === 0 && cur && gi && !/\s$/.test(segs[gi - 1].s)) { cur.s += p; return; }
          if (!p) return;
          cur = { t: k === 0 ? g.t : null, s: p }; words.push(cur);
        });
      });
      while (chars.length && chars[chars.length - 1].ch === ' ') chars.pop();
      const last = chars[chars.length - 1].t;
      if (end == null || end < last || end > last + 3) end = last + 0.5;
      lines.push({ t: chars[0].t, end, bg: !!h[3], chars, words });
    }
    return lines.sort((a, b) => a.t - b.t);
  }
  function buildChart(lines) {
    const byBeat = new Map();
    const add = (k, b) => { if (!byBeat.has(b)) byBeat.set(b, { k, b, t: bAt(b), j: null }); };
    for (const L of lines) {
      let grp = [];
      const flush = () => {
        const timed = grp.filter(w => w.t != null); if (!timed.length) { grp = []; return; }
        const b0 = Math.round(timed.reduce((s, w) => s + beatOf(w.t) - w.i, 0) / timed.length);   // 4번이 1박 간격이라 묶음 전체로 맞춤
        grp.forEach(w => add('C', b0 + w.i)); grp = [];
      };
      for (const w of L.words) {
        const jump = /허이/.test(w.s) || (/호이/.test(w.s) && /\)$/.test(w.s));
        if (!jump && /호이/.test(w.s)) { grp.push({ t: w.t, i: grp.length }); continue; }
        flush();
        if (jump && w.t != null) add('J', Math.round(beatOf(w.t)));
      }
      flush();
    }
    const notes = [...byBeat.values()].sort((a, b) => a.t - b.t);
    // 묶음: 박수 묶음(연속한 박수) · 점프 하나씩. 관객 자세·아이돌 동작에 씀
    const groups = [];
    for (const n of notes) {
      const g = groups[groups.length - 1];
      if (n.k === 'C' && g && g.k === 'C' && n.b - g.b1 <= 1) { g.b1 = n.b; g.notes.push(n); }
      else groups.push({ k: n.k, b0: n.b, b1: n.b, notes: [n] });
    }
    return { notes, groups };
  }

  // ---------------- 상태 ----------------
  const F = { ready: false, loading: false, buf: null, lines: null, notes: [], groups: [], src: null, startAt: 0, token: 0, playing: false,
    cnt: { p: 0, g: 0, o: 0, m: 0 }, combo: 0, maxCombo: 0, pts: 0, held: false, heldAt: 0, keys: new Set(),
    me: { clapAt: -9, jumpAt: -9, flash: -9, flashCol: '' }, sched: 0, pops: [], stars: [], lyIdx: -2, bgIdx: -2, spans: [], bgSpans: [] };
  const pos = () => audibleNow() - F.startAt;                 // 지금 들리는 음악 위치 (초)
  const pressPos = e => audibleCtxTime(evTime(e)) - settings.offset / 1000 - F.startAt;

  async function load() {
    if (F.ready) return true;
    const [buf, txt] = await Promise.all([loadBuffer(SONG.src), fetch(SONG.lrc).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })]);
    const m = txt.match(/const DUDE_LRC = `([\s\S]*?)`;/); if (!m) throw new Error('lrc');
    F.buf = buf; F.lines = parseLrc(m[1]);
    const c = buildChart(F.lines); F.chart = c; F.ready = true;
    return true;
  }
  async function enter() {
    go('fanclub'); reset(); fitStages(); resize();
    $('fcHow').hidden = true; $('fcLoad').hidden = false;
    const tk = ++F.token;
    try { await load(); } catch (e) { $('fcLoad').hidden = true; toast('곡/가사를 불러오지 못했어요'); return; }
    if (tk !== F.token || screen !== 'fanclub') return;
    $('fcLoad').hidden = true;
    if (!store.get('zalza.fcHow', false)) $('fcHow').hidden = false; else start();
  }
  $('fcGo').addEventListener('click', e => { e.stopPropagation(); store.set('zalza.fcHow', true); $('fcHow').hidden = true; start(); });
  function reset() {
    stop();
    F.cnt = { p: 0, g: 0, o: 0, m: 0 }; F.combo = F.maxCombo = F.pts = 0; F.held = false; F.keys.clear();
    F.me = { clapAt: -9, jumpAt: -9, crouch: 0, flash: -9, flashCol: '' }; F.pops = []; F.stars = []; F.sched = 0;
    F.lyIdx = F.bgIdx = -2; $('fcLyCur').textContent = ''; $('fcLyBg').textContent = ''; $('fcRes').hidden = true; hud();
  }
  function start() {
    reset(); unlock();
    if (!F.ready) return;
    F.notes = F.chart.notes.map(n => Object.assign({}, n, { j: null, sch: false }));
    F.groups = F.chart.groups;
    const s = ctx.createBufferSource(); s.buffer = F.buf; s.connect(musicGain);
    F.startAt = ctx.currentTime + 0.6; s.start(F.startAt);
    s.onended = () => { if (F.src === s) { F.src = null; F.playing = false; result(); } };
    F.src = s; F.playing = true;
  }
  function stop() {
    F.token++;
    if (F.src) { try { F.src.onended = null; F.src.stop(); } catch (e) { } }
    F.src = null; F.playing = false;
  }
  $('fcExit').addEventListener('click', e => { e.stopPropagation(); go('select'); });
  $('fcAgain').addEventListener('click', e => { e.stopPropagation(); start(); });
  $('fcClose').addEventListener('click', e => { e.stopPropagation(); go('select'); });

  // ---------------- 소리 (합성) ----------------
  function clapSnd(t, vol, pan) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1300 + Math.random() * 300; f.Q.value = 0.9; hp.type = 'highpass'; hp.frequency.value = 500;
    let out = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    out.connect(sfxGain);
    // 손바닥이 여러 번 부딪히는 소리: 짧은 잡음 3번
    g.gain.setValueAtTime(0, t);
    [0, 0.009, 0.019].forEach((d, k) => { g.gain.setValueAtTime(vol * (k === 2 ? 1 : 0.7), t + d); g.gain.exponentialRampToValueAtTime(vol * 0.08, t + d + 0.008); });
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16);
    const s = ctx.createBufferSource(); s.buffer = noise(); s.connect(hp).connect(f).connect(g); s.start(t); track(s, t + 0.18);
  }
  function crowdClap(t) { for (let k = 0; k < 4; k++) clapSnd(t + (Math.random() - 0.5) * 0.014, 0.22, (Math.random() - 0.5) * 1.4); }
  function cheerSnd(t, vol) {   // 점프 "허이!" 환호: 위로 올라가는 잡음 + 반짝 화음
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(); s.loop = true; f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.25);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    s.connect(f).connect(g).connect(sfxGain); s.start(t); track(s, t + 0.5);
    [1318, 1661, 1976].forEach((fr, k) => {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle'; o.frequency.value = fr;
      og.gain.setValueAtTime(0.001, t + k * 0.04); og.gain.exponentialRampToValueAtTime(vol * 0.25, t + k * 0.04 + 0.01); og.gain.exponentialRampToValueAtTime(0.001, t + k * 0.04 + 0.3);
      o.connect(og).connect(sfxGain); o.start(t + k * 0.04); track(o, t + k * 0.04 + 0.32);
    });
  }
  function boo(t) {   // 미스: 낮게 떨어지는 소리
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square';
    o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(sfxGain); o.start(t); track(o, t + 0.24);
  }

  // ---------------- 판정 ----------------
  function judge(n, jd, dms) {
    n.j = jd.key; F.cnt[jd.key]++;
    if (jd === MISS) { F.combo = 0; F.me.flash = pos(); F.me.flashCol = 'miss'; boo(ctx.currentTime); }
    else { F.pts += jd.pts; F.combo++; F.maxCombo = Math.max(F.maxCombo, F.combo); if (jd === JUDGE[0]) F.me.flash = pos(), F.me.flashCol = 'ok'; }
    F.pops.push({ t0: performance.now(), txt: jd.name, col: jd.color, ms: jd === MISS ? null : dms });
    hud();
  }
  const acc = () => { const n = F.cnt.p + F.cnt.g + F.cnt.o + F.cnt.m; return n ? F.pts / n : 100; };
  function hud() { $('fcAcc').textContent = acc().toFixed(2) + '%'; $('fcCombo').textContent = F.combo >= 4 ? F.combo + ' COMBO' : ''; }
  function nextJ(p) { return F.notes.find(n => n.k === 'J' && !n.j && n.t - p > -WIN / 1000 && n.t - p < BEAT * 3); }
  function down(e) {
    if (F.held) return;
    F.held = true; const p = F.src ? pressPos(e) : 0; F.heldAt = p;
    if (!F.src) { clapSnd(ctx.currentTime, 0.6); F.me.clapAt = 1e9; return; }
    const w = WIN / 1000;
    let best = null;
    for (const n of F.notes) { if (n.t - p > w) break; if (n.j || n.k !== 'C' || p - n.t > w) continue; if (!best || Math.abs(n.t - p) < Math.abs(best.t - p)) best = n; }
    // 점프 준비(다음이 점프)면 웅크리기만, 아니면 박수
    if (!best && nextJ(p)) return;
    F.me.clapAt = p; clapSnd(ctx.currentTime, 0.75);
    if (best) { const dms = (p - best.t) * 1000; judge(best, JUDGE.find(j => Math.abs(dms) <= j.win), dms); }
  }
  function up(e) {
    if (!F.held) return;
    F.held = false; if (!F.src) return;
    const p = pressPos(e), dur = p - F.heldAt, w = WIN / 1000;
    const n = F.notes.find(q => q.k === 'J' && !q.j && Math.abs(q.t - p) <= w);
    if (n && dur >= HOLD_MIN) { const dms = (p - n.t) * 1000; F.me.jumpAt = p; cheerSnd(ctx.currentTime, 0.18); judge(n, JUDGE.find(j => Math.abs(dms) <= j.win), dms); return; }
    // 너무 일찍 뗌: 혼자 점프 + 미스
    const early = F.notes.find(q => q.k === 'J' && !q.j && q.t - p > w && q.t - p < BEAT * 2.5);
    if (early && dur >= 0.25) { F.me.jumpAt = p; judge(early, MISS); }
  }
  // 화면 누르기 (버튼·카드 제외)
  const stageEl = $('fcStage');
  stageEl.addEventListener('pointerdown', e => { if (e.target.closest('button,.fcCard')) return; e.preventDefault(); down(e); });
  ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, e => { if (screen === 'fanclub') up(e); }));
  const KEYS = ['Space', 'KeyK', 'KeyD', 'KeyJ', 'KeyF', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  function key(e, isDown) {
    if (!KEYS.includes(e.code)) return false;
    e.preventDefault();
    if (isDown) { if (e.repeat || F.keys.has(e.code)) return true; F.keys.add(e.code); if (F.keys.size === 1) down(e); }
    else { F.keys.delete(e.code); if (!F.keys.size) up(e); }
    return true;
  }
  window.addEventListener('keyup', e => { if (screen === 'fanclub') key(e, false); });

  function result() {
    const c = F.cnt, a = acc();
    $('fcResSong').textContent = '팬클럽 · ' + SONG.title;
    $('fcResAcc').textContent = a.toFixed(2) + '%';
    $('fcResRank').textContent = a >= 90 ? '최고의 팬이에요! 💖' : a >= 70 ? '괜찮은 응원이었어요 👏' : '조금 더 힘내서 응원해 줘요…';
    $('fcResRows').innerHTML = [...JUDGE, MISS].map(j => `<div><b style="color:${j.color}">${j.name}</b><span>${c[j.key]}</span></div>`).join('') + `<div><b>최대 콤보</b><span>${F.maxCombo}</span></div>`;
    $('fcRes').hidden = false;
  }

  // ---------------- 가사 표시 ----------------
  function lyShow(el, line, store2) {
    el.textContent = ''; const spans = [];
    if (line) line.chars.forEach(c => { const s = document.createElement('span'); s.textContent = c.ch; el.appendChild(s); spans.push(s); });
    F[store2] = spans;
  }
  function lyTick(t) {
    const L = F.lines; if (!L) return;
    let mi = -1, bi = -1;
    for (let i = 0; i < L.length; i++) { if (L[i].t > t) break; if (L[i].bg) bi = i; else mi = i; }
    // 다음 줄이 곧 나오면 미리, 끝난 지 오래면 지움
    const vis = (i, sp) => { if (i < 0) return -1; const ln = L[i]; return t > ln.end + 1.2 ? -1 : i; };
    mi = vis(mi); bi = vis(bi);
    if (mi !== F.lyIdx) { F.lyIdx = mi; lyShow($('fcLyCur'), L[mi], 'spans'); }
    if (bi !== F.bgIdx) { F.bgIdx = bi; lyShow($('fcLyBg'), L[bi], 'bgSpans'); }
    if (mi >= 0) L[mi].chars.forEach((c, j) => F.spans[j] && F.spans[j].classList.toggle('on', t >= c.t));
    if (bi >= 0) L[bi].chars.forEach((c, j) => F.bgSpans[j] && F.bgSpans[j].classList.toggle('on', t >= c.t));
  }

  // ---------------- 행렬 (열 우선 4×4) ----------------
  const M = {
    id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    T(m, x, y, z) { const t = M.id(); t[12] = x; t[13] = y; t[14] = z; return M.mul(m, t); },
    S(m, x, y, z) { const t = M.id(); t[0] = x; t[5] = y; t[10] = z; return M.mul(m, t); },
    RX(m, a) { const c = Math.cos(a), s = Math.sin(a), t = M.id(); t[5] = c; t[6] = s; t[9] = -s; t[10] = c; return M.mul(m, t); },
    RY(m, a) { const c = Math.cos(a), s = Math.sin(a), t = M.id(); t[0] = c; t[2] = -s; t[8] = s; t[10] = c; return M.mul(m, t); },
    RZ(m, a) { const c = Math.cos(a), s = Math.sin(a), t = M.id(); t[0] = c; t[1] = s; t[4] = -s; t[5] = c; return M.mul(m, t); },
    persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    lookAt(e, c, u) {
      let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
      let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    },
  };
  const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k);

  // ---------------- 개구리 (WebGL) ----------------
  const ARM_UP = 2.0, ARM_LO = 1.75;   // 팔 길이 배율 (위팔, 아래팔) — 원숭이처럼 길게
  const GL = { gl: null, ok: false };
  function glInit() {
    if (GL.ok || GL.fail) return GL.ok;
    if (typeof FROG8 === 'undefined') { GL.fail = 1; return false; }
    const cv = $('fcGl'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) { GL.fail = 1; return false; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec3 aP; attribute vec2 aU; attribute float aS; attribute float aG; uniform mat4 uVP; varying vec2 vU; varying float vS; varying float vG;
      void main(){ vU = aU; vS = aS; vG = aG; gl_Position = uVP * vec4(aP, 1.0); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float; uniform sampler2D uT; uniform vec4 uTint; varying vec2 vU; varying float vS; varying float vG;
      void main(){ vec4 c = texture2D(uT, vU); if (c.a < 0.5) discard; vec3 col = mix(c.rgb, vec3(0.97), vG) * vS; col = mix(col, uTint.rgb, uTint.a); gl_FragColor = vec4(col, 1.0); }`));
    gl.linkProgram(pr); gl.useProgram(pr);
    const loc = n => gl.getAttribLocation(pr, n);
    GL.u = { vp: gl.getUniformLocation(pr, 'uVP'), tint: gl.getUniformLocation(pr, 'uTint') };
    GL.a = { p: loc('aP'), u: loc('aU'), s: loc('aS'), g: loc('aG') };
    // 모델: 정점마다 [x,y,z, nx,ny,nz, u,v] (모델 공간, 발 y0, 단위 = 모델 픽셀), 부위 2개 가중치
    const v = FROG8.v, n = v.length / 8, mv = new Float32Array(n * 8);
    for (let i = 0; i < n * 8; i++) mv[i] = v[i] / ((i % 8) < 6 ? 100 : 10000);
    const PN = FROG8.pn, ix = Object.fromEntries(PN.map((k, i) => [k, i]));
    const parts = PN.map(k => { const P = FROG8.parts[k], f = P.f; return { k, p: P.p, a: P.a, F: new Float32Array([f[0], f[3], f[6], 0, f[1], f[4], f[7], 0, f[2], f[5], f[8], 0, 0, 0, 0, 1]) }; });
    // 흰 장갑: 아래팔 부위에서 팔꿈치로부터 먼 쪽(손) 정점
    const glove = new Float32Array(n);
    for (const side of ['rfore', 'lfore']) {
      const P = parts[ix[side]], Fm = P.F; let lo = 0; const ys = [];
      for (let i = 0; i < n; i++) if (FROG8.w[i * 3] === ix[side]) {
        const x = mv[i * 8] - P.a[0], y = mv[i * 8 + 1] - P.a[1], z = mv[i * 8 + 2] - P.a[2];
        const ly = Fm[1] * x + Fm[5] * y + Fm[9] * z; ys.push([i, ly]); lo = Math.min(lo, ly);
      }
      for (const [i, ly] of ys) glove[i] = ly < lo * 0.66 ? 1 : 0;
    }
    GL.m = { v: mv, n, w: FROG8.w, i: FROG8.i, parts, ix, glove };
    const NF = CROWD.length;
    GL.vb = new Float32Array(n * NF * 7); GL.buf = gl.createBuffer(); GL.ib = gl.createBuffer();
    const I = new Uint16Array(FROG8.i.length * NF); for (let f = 0; f < NF; f++) for (let k = 0; k < FROG8.i.length; k++) I[f * FROG8.i.length + k] = FROG8.i[k] + f * n;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GL.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, GL.buf); gl.bufferData(gl.ARRAY_BUFFER, GL.vb.byteLength, gl.DYNAMIC_DRAW);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 160, 70, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }; im.src = FROG8.tex;
    gl.enable(gl.DEPTH_TEST);
    GL.gl = gl; GL.ok = true; return true;
  }
  // 관객 배치: 무대(-z 쪽)를 보고 선 개구리들. me = 나 (앞줄 오른쪽에서 두 번째)
  const CROWD = [];
  [[2.7, [-3.3, -1.1, 1.1, 3.3]], [1.15, [-4.4, -2.2, 0, 2.2, 4.4]], [-0.4, [-3.3, -1.1, 1.1, 3.3]]].forEach(([z, xs], row) => xs.forEach((x, i) => {
    CROWD.push({ x: x + (row ? (i % 2 ? 0.12 : -0.12) : 0), z, row, jit: row === 0 && i === 2 ? 0 : (Math.sin(x * 7.1 + z * 3.3) * 0.018), seed: x * 1.7 + z, me: row === 0 && i === 2 });
  }));
  const ME = CROWD.findIndex(c => c.me);
  // 팔 자세 [어깨 z회전, 팔꿈치 z회전, 앞으로 x회전] (오른팔 기준, 왼팔은 거울)
  const POSE = {
    down: [-12, -18, 12], ready: [-168, -32, -8], clapOpen: [-160, -42, -6], clapShut: [-190, -26, -6], v: [-148, -6, -4], crouch: [-16, 28, 34],
  };
  const mixP = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  // 개구리 한 마리 자세: { y, lean, bob, arm:[...], head }
  function frogPose(f, t, isMe) {
    const bp = beatOf(t), bf = bp - Math.floor(bp);
    let arm = POSE.down, y = 0, crouch = 0, head = 0;
    const bob = Math.max(0, 1 - bf * 3) * 0.06;                                 // 박마다 살짝 끄덕
    // 지금/곧 나올 묶음
    const b = bp + f.jit / BEAT; let g = null;
    for (const q of F.groups) { if (q.b0 - (q.k === 'J' ? 2.2 : 1.2) > b) break; if (b < q.b1 + (q.k === 'J' ? 1.6 : 0.8)) { g = q; break; } }
    if (g && g.k === 'C') {
      const into = clamp((b - (g.b0 - 1.2)) / 0.5, 0, 1), out = clamp((g.b1 + 0.8 - b) / 0.4, 0, 1);
      // 박수: 손이 닫힘(0~0.08초) → 열림
      let ca = isMe ? t - F.me.clapAt : 9;
      if (!isMe) for (const n of g.notes) { const d = t - (n.t + f.jit); if (d >= -0.03 && d < ca) ca = d; }
      const shut = ca >= -0.03 && ca < 0.07 ? 1 : ca >= 0.07 && ca < 0.17 ? 1 - (ca - 0.07) / 0.1 : 0;
      const up = mixP(POSE.clapOpen, POSE.clapShut, shut);
      arm = mixP(POSE.down, up, ease(Math.min(into, out)));
    } else if (g && g.k === 'J') {
      const n = g.notes[0], jt = isMe ? F.me.jumpAt : n.t + f.jit;
      const dj = t - jt;
      if (dj >= 0 && dj < 0.62) { const k = dj / 0.62; y = Math.sin(k * Math.PI) * 0.75; arm = POSE.v; }
      else if (dj >= 0.62 && dj < 1.3) arm = mixP(POSE.v, POSE.down, ease((dj - 0.62) / 0.68));
      else {
        const pre = isMe ? (F.held && n.t - t < BEAT * 3 ? 1 : 0) : clamp((t - (n.t - BEAT * 1.6)) / (BEAT * 0.5), 0, 1);
        crouch = isMe ? lerp(F.me.crouch || 0, pre, 0.25) : pre; if (isMe) F.me.crouch = crouch;
        arm = mixP(POSE.down, POSE.crouch, ease(crouch));
      }
    }
    if (isMe && (!g || g.k === 'C')) { F.me.crouch = 0; const ca = t - F.me.clapAt; if (ca >= 0 && ca < 0.17 && (!g)) { const s = ca < 0.07 ? 1 : 1 - (ca - 0.07) / 0.1; arm = mixP(POSE.ready, POSE.clapShut, s); } }
    if (isMe && g && g.k === 'J' && F.me.jumpAt > -9 && t - F.me.jumpAt >= 0 && t - F.me.jumpAt < 0.62 && Math.abs(F.me.jumpAt - g.notes[0].t) > 0.5) { const k = (t - F.me.jumpAt) / 0.62; y = Math.sin(k * Math.PI) * 0.75; arm = POSE.v; }
    return { y: y - crouch * 0.18 - bob, crouch, arm, head: Math.sin(bp * Math.PI) * 4 + head };
  }
  function skinFrog(fi, f, P) {
    const m = GL.m, pi = m.parts, ix = m.ix, k = 1.95 / 30;   // 개구리 키 약 1.95
    let base = M.T(M.id(), f.x, P.y, f.z); base = M.RY(base, Math.PI); base = M.S(base, k, k, k);
    const at = (mm, p) => M.T(mm, p[0], p[1], p[2]);
    const pose = {};
    let body = at(base, pi[ix.body].p); body = M.RX(body, P.crouch * 22 * D);
    pose.body = body;
    for (const s of ['rleg', 'lleg']) { let L = at(base, pi[ix[s]].p); L = M.RX(L, -P.crouch * 30 * D); pose[s] = L; }
    let hd = at(body, pi[ix.head].p); hd = M.RZ(hd, P.head * D); hd = M.RX(hd, -P.crouch * 15 * D); pose.head = hd;
    const A = P.arm;
    for (const [s, fo, sg] of [['rarm', 'rfore', 1], ['larm', 'lfore', -1]]) {
      let ua = at(body, pi[ix[s]].p); ua = M.RZ(ua, sg * A[0] * D); ua = M.RX(ua, A[2] * D); pose[s] = ua;
      const ep = pi[ix[fo]].p; let fa = M.T(ua, ep[0], ep[1] * ARM_UP, ep[2]); fa = M.RZ(fa, sg * A[1] * D); pose[fo] = fa;
    }
    // 부위 행렬 = 자세 × (팔 늘리기) × 기준 자세 고정 F × T(-관절)
    const W = pi.map(q => { let pm = pose[q.k]; if (q.k === 'rarm' || q.k === 'larm') pm = M.S(pm, 1, ARM_UP, 1); if (q.k === 'rfore' || q.k === 'lfore') pm = M.S(pm, 1, ARM_LO, 1); return M.T(M.mul(pm, q.F), -q.a[0], -q.a[1], -q.a[2]); });
    const v = m.v, w = m.w, out = GL.vb; let o = fi * m.n * 7;
    for (let i = 0; i < m.n; i++) {
      const j = i * 8, x0 = v[j], y0 = v[j + 1], z0 = v[j + 2], nx0 = v[j + 3], ny0 = v[j + 4], nz0 = v[j + 5], Am = W[w[i * 3]], Bm = W[w[i * 3 + 1]], wa = w[i * 3 + 2] / 100, wb = 1 - wa;
      out[o++] = wa * (Am[0] * x0 + Am[4] * y0 + Am[8] * z0 + Am[12]) + wb * (Bm[0] * x0 + Bm[4] * y0 + Bm[8] * z0 + Bm[12]);
      out[o++] = wa * (Am[1] * x0 + Am[5] * y0 + Am[9] * z0 + Am[13]) + wb * (Bm[1] * x0 + Bm[5] * y0 + Bm[9] * z0 + Bm[13]);
      out[o++] = wa * (Am[2] * x0 + Am[6] * y0 + Am[10] * z0 + Am[14]) + wb * (Bm[2] * x0 + Bm[6] * y0 + Bm[10] * z0 + Bm[14]);
      out[o++] = v[j + 6]; out[o++] = v[j + 7];
      const nx = wa * (Am[0] * nx0 + Am[4] * ny0 + Am[8] * nz0) + wb * (Bm[0] * nx0 + Bm[4] * ny0 + Bm[8] * nz0), ny = wa * (Am[1] * nx0 + Am[5] * ny0 + Am[9] * nz0) + wb * (Bm[1] * nx0 + Bm[5] * ny0 + Bm[9] * nz0), nz = wa * (Am[2] * nx0 + Am[6] * ny0 + Am[10] * nz0) + wb * (Bm[2] * nx0 + Bm[6] * ny0 + Bm[10] * nz0), nl = Math.hypot(nx, ny, nz) || 1;
      out[o++] = 0.6 + 0.45 * Math.max(0, (nx * 0.3 + ny * 0.85 + nz * 0.45) / nl);
      out[o++] = m.glove[i];
    }
    return { head: [f.x, P.y + 2.15, f.z], hands: W };
  }
  const CAM = { eye: [0, 3.7, 8.6], at: [0, 1.85, -4] };
  function drawFrogs(t, Wd, Hd) {
    if (!glInit()) return null;
    const gl = GL.gl, cv = $('fcGl');
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const VP = M.mul(M.persp(40 * D, Wd / Hd, 0.1, 60), M.lookAt(CAM.eye, CAM.at, [0, 1, 0])); GL.VP = VP;
    const info = CROWD.map((f, i) => skinFrog(i, f, frogPose(f, t, f.me)));
    gl.bindBuffer(gl.ARRAY_BUFFER, GL.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, GL.vb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GL.ib);
    const A = GL.a, S = 28;
    gl.enableVertexAttribArray(A.p); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(A.u); gl.vertexAttribPointer(A.u, 2, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(A.s); gl.vertexAttribPointer(A.s, 1, gl.FLOAT, false, S, 20);
    gl.enableVertexAttribArray(A.g); gl.vertexAttribPointer(A.g, 1, gl.FLOAT, false, S, 24);
    gl.uniformMatrix4fv(GL.u.vp, false, VP);
    const ni = GL.m.i.length;
    for (let i = 0; i < CROWD.length; i++) {
      let tint = [0, 0, 0, 0];
      if (i === ME) { const d = t - F.me.flash; if (d >= 0 && d < 0.35) tint = F.me.flashCol === 'miss' ? [0.9, 0.1, 0.1, 0.45 * (1 - d / 0.35)] : [1, 1, 0.7, 0.35 * (1 - d / 0.35)]; }
      else if (CROWD[i].row === 2) tint = [0.55, 0.7, 1, 0.18];   // 뒷줄은 살짝 흐리게(멀리)
      gl.uniform4f(GL.u.tint, ...tint);
      gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, i * ni * 2);
    }
    return info;
  }
  function project(p, Wd, Hd) {
    const m = GL.VP; if (!m) return null;
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    if (w <= 0.01) return null; return { x: (x / w * 0.5 + 0.5) * Wd, y: (1 - (y / w * 0.5 + 0.5)) * Hd };
  }

  // ---------------- 아이돌 (캔버스 2D) ----------------
  // 자세: 팔 [어깨 각(아래=0, 바깥쪽 +), 아래팔 절대 각] (도). R = 화면 왼쪽 팔(마이크 든 손), L = 화면 오른쪽 팔
  const IP = {
    idle: { R: [12, 200], L: [14, 26], mic: 1 },
    sing: { R: [8, 212], L: [24, 60], mic: 1 },
    sing2: { R: [8, 212], L: [62, 120], mic: 1 },
    point: { R: [64, 92], L: [150, 172], mic: 0 },
    raise: { R: [158, 178], L: [158, 178], mic: 0 },
  };
  const IDOL = { cur: { R: [12, 200], L: [14, 26] }, blink: 0 };
  function idolState(t) {
    const b = beatOf(t);
    let key = 'idle', mouth = 0;
    for (const g of F.groups) {
      if (g.k === 'C' && b >= g.b0 - 1 && b < g.b1 + 0.6) key = 'point';
      if (g.k === 'J' && b >= g.b0 - 2.2 && b < g.b0 + 1.2) key = 'raise';
      if (g.b0 - 3 > b) break;
    }
    if (key === 'idle' && F.lines) for (const L of F.lines) { if (L.t > t) break; if (!L.bg && t <= L.end + 0.2) { key = Math.floor(b / 4) % 2 ? 'sing2' : 'sing'; const c = L.chars.filter(c => c.t <= t).pop(); mouth = c ? Math.max(0, 1 - (t - c.t) / 0.25) : 0; } }
    return { key, mouth };
  }
  function drawIdol(g, x, y, u, t, S) {
    const P = IP[S.key], cur = IDOL.cur, k = 0.22;
    for (const s of ['R', 'L']) for (let i = 0; i < 2; i++) cur[s][i] = lerp(cur[s][i], P[s][i], k);
    const bp = beatOf(t), bob = Math.abs(Math.sin(bp * Math.PI)) * 1.6, sway = Math.sin(bp * Math.PI / 2) * 2.5 * D;
    const jumpUp = S.key === 'raise' ? Math.max(0, Math.sin(clamp((bp - (Math.round(bp + 0.3) - 0.2)) / 0.9, 0, 1) * Math.PI)) * 0 : 0;
    g.save(); g.translate(x, y - jumpUp * u); g.scale(u, u); g.rotate(sway); g.translate(0, bob);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const OUT = '#141633', BLUE = '#2b2fcf', BLUE2 = '#1d22a6', NAVY = '#13174d', SKIN = '#fde3cf', WHITE = '#f4f5fb';
    // 수정 날개 (뒤)
    const flap = Math.sin(t * 3.2) * 3 * D;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      g.save(); g.translate(sd * 12, -66 + i * 7); g.rotate(sd * ((-28 + i * 14) * D + flap));
      const L = [34, 26, 17][i], hgt = [5.5, 4.5, 3.5][i];
      const gr = g.createLinearGradient(0, 0, sd * L, 0); gr.addColorStop(0, '#7f7cf2'); gr.addColorStop(1, '#b9dcff');
      g.fillStyle = gr; g.globalAlpha = 0.92; g.beginPath(); g.moveTo(sd * 6, -hgt * 0.3); g.lineTo(sd * (L + 6), -hgt - 2); g.lineTo(sd * (L + 4), 1); g.lineTo(sd * 6, hgt * 0.6); g.closePath(); g.fill();
      g.globalAlpha = 0.7; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sd * (L * 0.6), -hgt * 0.9); g.lineTo(sd * (L * 0.75), -hgt * 1.05); g.lineTo(sd * (L * 0.72), -hgt * 0.2); g.lineTo(sd * (L * 0.57), -hgt * 0.1); g.fill();
      g.globalAlpha = 1; g.restore();
    }
    // 다리 + 신발
    g.fillStyle = NAVY; g.strokeStyle = OUT; g.lineWidth = 0.8;
    rr(g, -10.5, -40, 9.5, 36, 2); rr(g, 1, -40, 9.5, 36, 2);
    g.fillStyle = '#16161c'; for (const sx of [-6, 6]) { g.beginPath(); g.ellipse(sx, -3, 7, 3.6, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    // 코트 (뒷자락 + 앞판 두 쪽, 가운데는 셔츠·바지가 보임)
    g.fillStyle = BLUE2; g.beginPath(); g.moveTo(-15, -62); g.lineTo(15, -62); g.lineTo(21, -8); g.lineTo(-21, -8); g.closePath(); g.fill();
    g.fillStyle = WHITE; g.beginPath(); g.moveTo(-6, -64); g.lineTo(6, -64); g.lineTo(5, -40); g.lineTo(-5, -40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#7a4a2a'; g.fillRect(-5, -41.5, 10, 2);
    g.fillStyle = BLUE; g.strokeStyle = BLUE2; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -61); g.lineTo(2.2, -58); g.lineTo(1.4, -45); g.lineTo(0, -43.5); g.lineTo(-1.4, -45); g.lineTo(-2.2, -58); g.closePath(); g.fill();
    g.fillStyle = '#9aa0b5'; g.fillRect(-2.2, -51, 4.4, 0.8);
    g.lineWidth = 0.8; g.strokeStyle = OUT;
    for (const sd of [-1, 1]) {
      g.fillStyle = BLUE; g.beginPath(); g.moveTo(sd * 6, -64); g.lineTo(sd * 16, -63); g.lineTo(sd * 22, -8); g.lineTo(sd * 8, -6); g.lineTo(sd * 5.5, -40); g.lineTo(sd * 4.5, -54); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = WHITE; g.lineWidth = 1; g.beginPath(); g.moveTo(sd * 6.3, -62); g.lineTo(sd * 5.2, -54); g.lineTo(sd * 6.4, -40); g.lineTo(sd * 9, -8.5); g.stroke();
      g.beginPath(); g.moveTo(sd * 9.5, -11); g.quadraticCurveTo(sd * 15, -13, sd * 20.5, -12); g.stroke();
      g.strokeStyle = OUT; g.lineWidth = 0.8;
      // 어깨 패드
      g.fillStyle = '#8d91a6'; g.beginPath(); g.moveTo(sd * 7, -64.5); g.lineTo(sd * 18, -63); g.lineTo(sd * 16, -60); g.lineTo(sd * 8, -61.5); g.closePath(); g.fill();
    }
    // 배지
    [[-11, -50, '#f6c945'], [-12, -45, '#3d7be0'], [11, -52, '#d8dbe6'], [12, -43, '#d8dbe6']].forEach(([bx, by, c]) => { g.fillStyle = c; g.beginPath(); g.arc(bx, by, 1.2, 0, Math.PI * 2); g.fill(); });
    // 팔
    const arm = (sd, A, mic) => {
      const sx = sd * 15.5, sy = -60, a1 = A[0] * D, a2 = A[1] * D;
      const ex = sx + sd * Math.sin(a1) * 13, ey = sy + Math.cos(a1) * 13, hx = ex + sd * Math.sin(a2) * 12, hy = ey + Math.cos(a2) * 12;
      g.strokeStyle = OUT; g.lineWidth = 8.4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
      g.strokeStyle = BLUE; g.lineWidth = 6.8; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
      const cx = lerp(ex, hx, 0.82), cy = lerp(ey, hy, 0.82); g.strokeStyle = NAVY; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(lerp(ex, hx, 0.95), lerp(ey, hy, 0.95)); g.stroke();
      const nx = hx + sd * Math.sin(a2) * 2.6, ny = hy + Math.cos(a2) * 2.6;
      if (mic) {   // 마이크: 손에서 입 쪽으로
        const mx = 0 - nx, my = -70 - ny, ml = Math.hypot(mx, my) || 1, ux = mx / ml, uy = my / ml;
        g.strokeStyle = '#2a2a33'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(nx - ux * 2, ny - uy * 2); g.lineTo(nx + ux * 5, ny + uy * 5); g.stroke();
        g.fillStyle = '#c9ccd8'; g.beginPath(); g.arc(nx + ux * 7, ny + uy * 7, 2.6, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (S.key === 'point' && sd < 0) {   // 관객 쪽으로 내민 마이크
        g.strokeStyle = '#2a2a33'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + sd * 4, ny + 4); g.stroke();
        g.fillStyle = '#c9ccd8'; g.beginPath(); g.arc(nx + sd * 6, ny + 6, 2.6, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.fillStyle = SKIN; g.strokeStyle = OUT; g.lineWidth = 0.8; g.beginPath(); g.arc(nx, ny, 3.3, 0, Math.PI * 2); g.fill(); g.stroke();
    };
    arm(1, cur.L, 0); arm(-1, cur.R, P.mic);
    // 머리
    g.save(); g.translate(0, -66); g.rotate(-sway * 0.6);
    g.fillStyle = SKIN; g.fillRect(-3, -2, 6, 4);
    const HAIR = '#0f1f96', HAIR2 = '#06125e';
    g.fillStyle = HAIR; g.strokeStyle = HAIR2; g.lineWidth = 1;
    g.beginPath(); g.ellipse(0, -16, 16.5, 16, 0, 0, Math.PI * 2); g.fill();   // 뒷머리
    g.fillStyle = SKIN; g.strokeStyle = OUT; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, -13, 13.2, 13.6, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(-13.3, -11, 2.2, 3, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.ellipse(13.3, -11, 2.2, 3, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    // 앞머리 (뾰족)
    g.fillStyle = HAIR; g.strokeStyle = HAIR2;
    g.beginPath(); g.moveTo(-16, -12); g.quadraticCurveTo(-17, -31, 0, -32.5); g.quadraticCurveTo(17, -31, 16.5, -12);
    g.lineTo(13.5, -15); g.lineTo(12.5, -9); g.lineTo(9, -18); g.lineTo(6, -14); g.lineTo(3.5, -21); g.lineTo(0, -16); g.lineTo(-3, -22); g.lineTo(-6, -15.5); g.lineTo(-9, -19); g.lineTo(-12, -10); g.lineTo(-13.2, -15); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-1, -32); g.quadraticCurveTo(1, -38, 6, -38); g.quadraticCurveTo(2, -36, 2, -32); g.fill();   // 바보털
    // 눈
    IDOL.blink -= 1 / 60; if (IDOL.blink < -0.12) IDOL.blink = 2 + Math.random() * 3;
    const shut = IDOL.blink < 0;
    for (const sd of [-1, 1]) {
      const ex = sd * 5.6, ey = -10;
      if (shut) { g.strokeStyle = OUT; g.lineWidth = 0.9; g.beginPath(); g.moveTo(ex - 2.6, ey); g.quadraticCurveTo(ex, ey + 1.2, ex + 2.6, ey); g.stroke(); continue; }
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, 3, 3.8, 0, 0, Math.PI * 2); g.fill();
      const ig = g.createLinearGradient(0, ey - 3.5, 0, ey + 3.5); ig.addColorStop(0, '#0d2b9a'); ig.addColorStop(1, '#3f8bff');
      g.fillStyle = ig; g.beginPath(); g.ellipse(ex, ey + 0.3, 2.4, 3.3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#06103d'; g.beginPath(); g.ellipse(ex, ey + 0.4, 1.1, 1.7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 0.9, ey - 1.3, 0.8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = OUT; g.lineWidth = 0.9; g.beginPath(); g.moveTo(ex - 3.1, ey - 3.6); g.quadraticCurveTo(ex, ey - 4.8, ex + 3.1, ey - 3.6); g.stroke();
    }
    g.fillStyle = 'rgba(255,120,140,.35)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 8.2, -5.2, 2.6, 1.4, 0, 0, Math.PI * 2); g.fill(); }
    // 입: 노래할 때 벌림
    g.fillStyle = '#7a1f2b'; g.strokeStyle = OUT; g.lineWidth = 0.7;
    const mo = S.key === 'raise' ? 1 : S.mouth;
    if (mo > 0.1) { g.beginPath(); g.ellipse(0, -3.2, 1.6 + mo * 0.6, 0.6 + mo * 1.6, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(-1.2, -3.4); g.lineTo(1.2, -3.4); g.stroke(); }
    g.restore();
    g.restore();
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); g.stroke(); }

  // ---------------- 배경 (캔버스 2D) ----------------
  function drawBg(g, Wd, Hd, t, S) {
    const bp = beatOf(t), pulse = Math.max(0, 1 - (bp - Math.floor(bp)) * 2.5);
    const sky = g.createLinearGradient(0, 0, 0, Hd * 0.7); sky.addColorStop(0, '#6fd0ff'); sky.addColorStop(1, '#d4f6ff');
    g.fillStyle = sky; g.fillRect(0, 0, Wd, Hd);
    // 픽셀 구름
    g.fillStyle = '#fff';
    [[0.08, 0.16, 1], [0.86, 0.12, 1.2], [0.04, 0.48, 0.8], [0.93, 0.44, 0.9], [0.5, 0.06, 0.7]].forEach(([cx, cy, s], i) => {
      const x = ((cx * Wd + t * 6 * (i % 2 ? 1 : -1)) % (Wd + 200) + Wd + 200) % (Wd + 200) - 100, y = cy * Hd, q = 14 * s;
      [[0, 0, 6, 2], [1, -1, 4, 1], [-1, 1, 8, 1]].forEach(([dx, dy, w, h]) => g.fillRect(x + dx * q - q * 3, y + dy * q, w * q, h * q));
    });
    // 큰 화면 (초록 테두리, 분홍 바탕, 노란 물방울) — 박자에 맞춰 반짝
    const sw = Math.min(Wd * 0.62, 640), sh = Hd * 0.5, sx = (Wd - sw) / 2, sy = Hd * 0.05;
    g.fillStyle = '#1aa84a'; g.fillRect(sx + sw * 0.1, 0, 10, sy + 4); g.fillRect(sx + sw * 0.9 - 10, 0, 10, sy + 4);
    g.fillStyle = '#17b04b'; g.fillRect(sx - 12, sy - 12, sw + 24, sh + 24);
    g.fillStyle = '#9ef0b8'; g.fillRect(sx - 6, sy - 6, sw + 12, sh + 12);
    g.fillStyle = '#17b04b'; g.fillRect(sx - 3, sy - 3, sw + 6, sh + 6);
    const J = S.key === 'raise';
    g.fillStyle = J ? '#ff9bd0' : '#f7a79f'; g.fillRect(sx, sy, sw, sh);
    g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
    const step = sw / 7.5, off = (t * 12) % step;
    for (let yy = 0; yy < 5; yy++) for (let xx = -1; xx < 9; xx++) {
      const cx = sx + xx * step + (yy % 2 ? step / 2 : 0) + off, cy = sy + sh * 0.13 + yy * sh * 0.2, r = step * (0.24 + pulse * 0.05);
      g.fillStyle = J ? '#fff27a' : '#f7c66a'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // 잔디 + 무대
    const gy = Hd * 0.6;
    g.fillStyle = '#2fbf5a'; g.fillRect(0, gy - Hd * 0.04, Wd, Hd);
    g.fillStyle = '#5fd67c'; g.fillRect(0, gy + Hd * 0.02, Wd, Hd);
    g.fillStyle = '#a7a7ad'; g.beginPath(); g.ellipse(Wd / 2, gy + Hd * 0.12, Wd * 0.3, Hd * 0.12, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e7fbff'; g.beginPath(); g.ellipse(Wd / 2, gy + Hd * 0.03, Wd * 0.2, Hd * 0.065, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b5ecf7'; g.beginPath(); g.ellipse(Wd / 2, gy + Hd * 0.03, Wd * 0.17, Hd * 0.045, 0, 0, Math.PI * 2); g.fill();
    // 조명 (점프 때)
    if (J) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 + pulse * 0.12;
      for (const sd of [-1, 1]) { const lg = g.createLinearGradient(0, 0, 0, gy); lg.addColorStop(0, '#fff'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(Wd / 2 + sd * Wd * 0.45, 0); g.lineTo(Wd / 2 + sd * Wd * 0.03, gy); g.lineTo(Wd / 2 + sd * Wd * 0.13, gy); g.lineTo(Wd / 2 + sd * Wd * 0.5, 0); g.fill(); }
      g.restore(); }
    // 아이돌 그림자 + 아이돌
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(Wd / 2, gy + Hd * 0.035, Hd * 0.06, Hd * 0.014, 0, 0, Math.PI * 2); g.fill();
    drawIdol(g, Wd / 2, gy + Hd * 0.035, Hd * 0.0034, t, S);
  }

  // ---------------- 별·판정 (앞 캔버스) ----------------
  function star(g, x, y, r, rot) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
  function burst(x, y, n, big) {
    const cols = ['#ffd23f', '#ff5a5a', '#ff9f1c', '#fff27a'];
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = (big ? 260 : 150) * (0.5 + Math.random());
      F.stars.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: (big ? 9 : 6) * (0.6 + Math.random() * 0.6), rot: Math.random() * 6, c: cols[i % 4], t0: performance.now() }); }
  }
  function drawFx(g, Wd, Hd, t, info) {
    const now = performance.now();
    // 점프 별: 모두가 점프하는 순간
    for (const gp of F.groups) if (gp.k === 'J' && !gp.fx && t >= gp.notes[0].t) { gp.fx = 1; if (info) info.forEach((h, i) => { if (CROWD[i].row < 2 && Math.random() < 0.7) { const p = project(h.head, Wd, Hd); if (p) burst(p.x, p.y - 30, 3, true); } }); }
    F.stars = F.stars.filter(s => now - s.t0 < 900);
    for (const s of F.stars) { const d = (now - s.t0) / 1000; g.globalAlpha = 1 - d / 0.9; g.fillStyle = s.c; star(g, s.x + s.vx * d, s.y + s.vy * d + 220 * d * d, s.r, s.rot + d * 5); }
    g.globalAlpha = 1;
    // 내 표시 (노란 화살표 "나")
    const me = info && info[ME], hp = me && project(me.head, Wd, Hd), p = hp && { x: hp.x, y: hp.y - 34 };
    if (p) {
      const by = p.y - 6 + Math.sin(now / 160) * 4;
      g.fillStyle = '#ffe14d'; g.strokeStyle = '#7a4b00'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(p.x, by + 16); g.lineTo(p.x - 14, by); g.lineTo(p.x - 6, by); g.lineTo(p.x - 6, by - 14); g.lineTo(p.x + 6, by - 14); g.lineTo(p.x + 6, by); g.lineTo(p.x + 14, by); g.closePath(); g.stroke(); g.fill();
      g.font = '900 15px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; g.fillStyle = '#7a4b00'; g.fillText('나', p.x, by - 1);
      // 판정 글자
      F.pops = F.pops.filter(q => now - q.t0 < 700);
      for (const q of F.pops) {
        const d = (now - q.t0) / 700, y = by - 44 - d * 30;
        g.globalAlpha = d < 0.7 ? 1 : 1 - (d - 0.7) / 0.3;
        g.font = `900 ${Math.round(30 * (d < 0.1 ? 0.8 + d * 2 : 1))}px ` + getComputedStyle(document.body).fontFamily;
        g.lineWidth = 6; g.strokeStyle = '#1d1b22'; g.strokeText(q.txt, p.x, y); g.fillStyle = q.col; g.fillText(q.txt, p.x, y);
        if (q.ms != null) { g.font = '800 14px ' + getComputedStyle(document.body).fontFamily; g.lineWidth = 4; const s = (q.ms > 0 ? '+' : '') + Math.round(q.ms) + 'ms'; g.strokeText(s, p.x, y + 18); g.fillStyle = '#fff'; g.fillText(s, p.x, y + 18); }
        if (!q.b && q.txt !== 'MISS') { q.b = 1; burst(p.x, by + 40, q.txt === 'PERFECT' ? 5 : 3, false); }
      }
      g.globalAlpha = 1;
    }
  }

  // ---------------- 크기 · 매 프레임 ----------------
  const R = { W: 960, H: 540, s: 1, dpr: 1 };
  function resize() {
    const stEl = $('fcStage'); if (!stEl || stEl.offsetParent === null) return;
    const s = parseFloat(stEl.style.getPropertyValue('--s')) || 1, W = stEl.clientWidth || 960, H = stEl.clientHeight || 540, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (R.W === W && R.H === H && R.s === s && R.dpr === dpr && R.done) return;
    Object.assign(R, { W, H, s, dpr, done: 1 });
    for (const id of ['fcBg', 'fcGl', 'fcFx']) { const c = $(id); c.width = Math.round(W * s * dpr); c.height = Math.round(H * s * dpr); }
  }
  function tick() {
    resize();
    const tj = F.playing ? pos() - settings.offset / 1000 : -1, t = tj + (settings.visOffset || 0) / 1000;
    if (F.playing) {
      // 놓친 노트
      const late = WIN / 1000;
      for (const n of F.notes) { if (n.t > tj) break; if (!n.j && tj - n.t > late) judge(n, MISS); }
      // 관객 박수·환호 소리 예약 (음악 시각 그대로 → 오디오 출력 지연도 같이 받음)
      const now = ctx.currentTime;
      for (const n of F.notes) { if (n.sch) continue; const at = F.startAt + n.t; if (at > now + 0.3) break; n.sch = true; if (at < now - 0.02) continue; if (n.k === 'C') crowdClap(at); else cheerSnd(at, 0.12); }
      lyTick(tj + LEAD);
    }
    const S = idolState(t), k = R.s * R.dpr;
    const bg = $('fcBg').getContext('2d'); bg.setTransform(k, 0, 0, k, 0, 0); drawBg(bg, R.W, R.H, t, S);
    const info = drawFrogs(t, R.W, R.H);
    const fx = $('fcFx').getContext('2d'); fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fx.canvas.width, fx.canvas.height); fx.setTransform(k, 0, 0, k, 0, 0); drawFx(fx, R.W, R.H, t, info);
  }
  function onGo(name, prev) { if (prev === 'fanclub' && name !== 'fanclub') { stop(); F.token++; } }
  // 게임 선택 카드 그림
  function cardArt() {
    const c = card.querySelector('canvas'), g = c.getContext('2d');
    const sk = g.createLinearGradient(0, 0, 0, 300); sk.addColorStop(0, '#6fd0ff'); sk.addColorStop(1, '#d4f6ff'); g.fillStyle = sk; g.fillRect(0, 0, 300, 300);
    g.fillStyle = '#f7a79f'; g.fillRect(40, 20, 220, 120); g.fillStyle = '#f7c66a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(65 + i * 56, 45 + j * 38, 11, 0, 7); g.fill(); }
    g.strokeStyle = '#17b04b'; g.lineWidth = 8; g.strokeRect(40, 20, 220, 120);
    g.fillStyle = '#5fd67c'; g.fillRect(0, 230, 300, 70);
    IDOL.cur = { R: [158, 178], L: [158, 178] }; drawIdol(g, 150, 285, 2.55, 0, { key: 'raise', mouth: 1 });
    IDOL.cur = { R: [12, 200], L: [14, 26] };
  }
  cardArt();
  window.FC = { tick, key, onGo, enter, F, CROWD, POSE };
})();
