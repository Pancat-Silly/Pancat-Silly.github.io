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
  // 박자: 곡 분석값 BPM 143, 0번 박 0.134초. 채보(chart.json / 채보 제작기에서 고친 것)에 bpm·phase가 있으면 그걸 씀
  const DEF_BPM = 143, DEF_PH = 0.134;
  let BPM = DEF_BPM, BEAT = 60 / BPM, PH = DEF_PH;
  const setTempo = (bpm, ph) => { BPM = bpm > 0 ? +bpm : DEF_BPM; BEAT = 60 / BPM; PH = isFinite(ph) ? +ph : DEF_PH; };
  const bAt = b => PH + b * BEAT, beatOf = t => (t - PH) / BEAT;
  const SONG = { title: 'dude 댄스', src: '../sounds/apvp/dude_dance.mp3', lrc: '../js/game/06b_lyrics.js', chart: 'fanclub/chart.json' };
  const LOCAL = 'zalza.fcChart';                              // 채보 제작기에서 고친 채보 (이 브라우저에만)
  const CHARGE = 0.8;                                         // 꾹 누르고 이만큼(박, 143BPM에서 약 0.34초) 지나면 차징 완료 → 떼면 점프. 웅크리기는 그 절반부터 서서히, 완료되면 몸을 좌우로 떪
  const LEAD = 0.12;                                          // 가사를 음악보다 조금 먼저

  // ---------------- 화면 (HTML + CSS) ----------------
  const css = `
  #scr-fanclub { padding: 0; }
  #scr-fanclub .stage { overflow: hidden; background: #8fdcff; touch-action: none; }
  #scr-fanclub canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
  #fcExit { position: absolute; z-index: 5; left: 24px; top: 16px; display: flex; flex-direction: column; align-items: center; gap: 2px; background: none; border: none; padding: 0; color: #fff; text-shadow: 0 1px 3px #0006; }
  #fcExit i { width: 56px; height: 56px; border: 4px solid #fff; border-radius: 30%; display: grid; place-items: center; font-style: normal; font-weight: 900; font-size: 30px; background: #ff6b9a; box-shadow: 0 3px 0 #0003; }
  #fcExit small { font-size: 11px; letter-spacing: .15em; font-weight: 700; }
  #fcTitle { position: absolute; z-index: 4; left: 96px; top: 14px; font-size: 32px; font-weight: 900; color: #fff; text-shadow: 2px 0 #2a2fc9, -2px 0 #2a2fc9, 0 2px #2a2fc9, 0 -2px #2a2fc9, 1.5px 1.5px #2a2fc9, -1.5px 1.5px #2a2fc9, 1.5px -1.5px #2a2fc9, -1.5px -1.5px #2a2fc9, 0 4px 0 #2a2fc9; white-space: nowrap; pointer-events: none; }
  #fcTitle small { display: block; font-size: 15px; text-shadow: 0 1px 2px #0006; font-variant-numeric: tabular-nums; }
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
  const card = document.createElement('button'); card.className = 'gameCard'; card.dataset.game = 'fanclub'; card.dataset.sub = '번외 · dude 댄스';
  card.dataset.desc = '아이돌의 노래에 맞춰 "호이!"에는 박수, "허이!"에는 점프! 최고의 팬이 되어 봐요.';
  card.innerHTML = '<div class="art"><canvas width="300" height="300"></canvas></div><b>팬클럽</b><span>번외</span>';
  const grid = $('selGrid'); grid.insertBefore(card, grid.querySelector('.slotEmpty'));   // 빈 칸 앞에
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
  // 가사에서 자동 채보: [[박, 'C'|'J'], ...] ("호이!" 묶음 = 정박 박수, "허이!"·괄호 안 "호이!" = 점프)
  function autoNotes(lines) {
    const byBeat = new Map();
    const add = (k, b) => { if (!byBeat.has(b)) byBeat.set(b, k); };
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
    return [...byBeat.entries()].sort((a, b) => a[0] - b[0]);
  }
  // 채보 데이터 { bpm, phase, notes: [[박, k]] } → 게임 노트 + 묶음
  function chartFrom(d) {
    setTempo(d.bpm, d.phase);
    const seen = new Set(), notes = [];
    for (const [b, k] of d.notes) { if (seen.has(b) || (k !== 'C' && k !== 'J')) continue; seen.add(b); notes.push({ k, b: +b, t: bAt(+b), j: null }); }
    notes.sort((a, b) => a.b - b.b);
    // 묶음: 박수 묶음(연속한 박수) · 점프 하나씩. 관객 자세·아이돌 동작에 씀
    const groups = [];
    for (const n of notes) {
      const g = groups[groups.length - 1];
      // 박수 사이가 2박 이내면 한 묶음 (어 · · 떡해처럼 띄워도 손을 안 내림)
      if (n.k === 'C' && g && g.k === 'C' && n.b - g.b1 <= 2) { g.b1 = n.b; g.notes.push(n); }
      else groups.push({ k: n.k, b0: n.b, b1: n.b, notes: [n] });
    }
    // 박수 바로 뒤(2박 이내) 점프: 박수 묶음은 마지막 박수 조금 뒤에 끝내고, 점프 웅크리기는 마지막 박수 뒤부터
    groups.forEach((q, i) => {
      const nx = groups[i + 1], pv = groups[i - 1];
      q.end = q.b1 + (q.k === 'J' ? 1.6 : 0.8);
      if (q.k === 'C' && nx && nx.k === 'J' && nx.b0 - q.b1 <= 2) q.end = q.b1 + Math.min(0.8, (nx.b0 - q.b1) * 0.35);
      if (q.k === 'J' && pv && pv.k === 'C' && q.b0 - pv.b1 <= 2) q.after = pv.b1;
    });
    return { notes, groups };
  }

  // ---------------- 생각 말풍선 (가수가 안 준 신호를 대신 떠올리기) ----------------
  // 관객 구절 = 2박 이내로 이어진 노트들. 보통은 가수가 바로 앞에서 신호를 줌:
  //   박수 4번(호이 구절) ← 가수가 같은 말을 3번 (두근 두근 두근!, 한심 한심 한심~ …)
  //   어떡해 구절(점프 있음) ← 가수 줄이 그 말로 끝남 (… 어떡해 → 어 떡 해 허이!)
  // 신호가 없으면(첫 구절, 안중근! 뒤 …) 또는 신호와 다른 구절이면(호이 호이 호이 뒤에 어떡해) 뜬금없이 쳐야 하니까,
  // 내 개구리 머리 위 생각 말풍선에 그 신호를 박자에 맞춰 하나씩 떠올림: 호이 구절은 "호이!" 3번(구절 4·3·2박 전),
  // 어떡해 구절은 그 말(어 떡 해)을 반 박씩, 구절 1박 전에 끝나게
  const hangul = s => (s || '').replace(/[^가-힣]/g, '');
  function labelAt(lines, tn) {
    let best = null, bs = 1e9;
    for (const L of lines) {
      if (L.t > tn + 2 || L.end < tn - 2) continue;
      for (const c of L.chars) { if (!hangul(c.ch)) continue; const d = Math.abs(c.t - tn) + (L.bg ? 0 : 0.03); if (d < bs && Math.abs(c.t - tn) < BEAT * 0.75) { bs = d; best = { L, t: c.t }; } }
    }
    if (!best) return '';
    return best.L.chars.filter(c => c.t === best.t).map(c => c.ch).join('').replace(/[()\s]/g, '');
  }
  // 자동 말풍선: 떠올릴 말 목록 [{ b: 박, txt }] (채보에 cues가 없을 때. 채보 제작기에서 고치면 채보의 cues: [[박, 말], …]를 씀)
  function autoCueWords(notes, lines) {
    const out = []; if (!lines) return out;
    const ph = [];
    for (const n of notes) { const q = ph[ph.length - 1]; if (q && n.b - q.b1 <= 2) { q.b1 = n.b; q.notes.push(n); } else ph.push({ b0: n.b, b1: n.b, notes: [n] }); }
    for (const q of ph) {
      const t0 = bAt(q.b0), hasJ = q.notes.some(n => n.k === 'J');
      const items = q.notes.map(n => ({ b: n.b, k: n.k, t: n.t, txt: labelAt(lines, n.t) || (n.k === 'J' ? '허이!' : '👏') }));
      // 가수의 바로 앞 줄 (구절 시작 전에 끝난 본 줄 중 마지막, 8박 이내)
      let prev = null;
      for (const L of lines) { if (L.bg) continue; const last = L.chars[L.chars.length - 1].t; if (last <= t0 - 0.05 && (!prev || last > prev.last)) prev = { L, last }; }
      if (prev && t0 - prev.last > BEAT * 8) prev = null;
      const ws = prev ? prev.L.words.map(w => hangul(w.s)).filter(Boolean) : [];
      let cued = false;
      if (!hasJ) cued = ws.length >= 3 && ws.slice(-3).every(w => w === ws[ws.length - 1]);
      else { const said = prev ? hangul(prev.L.chars.map(c => c.ch).join('')) : '', want = hangul(items.filter(i => i.k === 'C').map(i => i.txt).join('')); cued = !!want && said.endsWith(want); }
      if (cued) continue;
      let cue;
      if (!hasJ) cue = [4, 3, 2].map(d => ({ b: q.b0 - d, txt: '호이!' }));
      else { const cs = items.filter(i => i.k === 'C').map(i => i.txt.replace(/[^가-힣]/g, '')).join('').split(''); cue = cs.map((ch, i) => ({ b: q.b0 - 1 - (cs.length - 1 - i) * 0.5, txt: ch + (i === cs.length - 1 ? '?' : '') })); }
      out.push(...cue);
    }
    return out;
  }
  // 말 목록 → 말풍선: 2박 이내로 이어진 말들이 한 말풍선. 첫 말 1박 전에 나타나고, 그 뒤 첫 노트(4박 이내)가 시작되면 사라짐
  function cueGroups(words, notes) {
    const ws = words.filter(w => isFinite(w.b) && w.txt).sort((a, b) => a.b - b.b), out = [];
    for (const w of ws) { const g = out[out.length - 1]; if (g && w.b - g.c1 <= 2) { g.items.push(w); g.c1 = w.b; } else out.push({ items: [w], c0: w.b, c1: w.b }); }
    for (const g of out) { const n = notes.find(n => n.b > g.c1 + 1e-6); g.end = n && n.b - g.c1 <= 4 ? n.b + 0.3 : g.c1 + 1.5; }
    return out;
  }
  const cueWordsOf = d => Array.isArray(d.cues) ? d.cues.map(c => ({ b: +c[0], txt: String(c[1] || '') })) : null;

  // ---------------- 상태 ----------------
  const F = { ready: false, loading: false, buf: null, lines: null, notes: [], groups: [], src: null, startAt: 0, token: 0, playing: false,
    cnt: { p: 0, g: 0, o: 0, m: 0 }, combo: 0, maxCombo: 0, pts: 0, held: false, heldAt: 0, keys: new Set(),
    me: { clapAt: -9, jumpAt: -9, flash: -9, flashCol: '' }, sched: 0, pops: [], stars: [], lyIdx: -2, bgIdx: -2, spans: [], bgSpans: [] };
  const pos = () => (audibleNow() - F.startAt) * DEVF.rate;   // 지금 들리는 음악 위치 (초), 배속(개발자 메뉴)이면 × rate
  const pressPos = e => (audibleCtxTime(evTime(e)) - settings.offset / 1000 - F.startAt) * DEVF.rate;

  async function loadLyrics() {
    if (F.lines) return F.lines;
    const txt = await fetch(withVer(SONG.lrc)).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
    const m = txt.match(/const DUDE_LRC = `([\s\S]*?)`;/); if (!m) throw new Error('lrc');
    return (F.lines = parseLrc(m[1]));
  }
  // 채보 고르기: 채보 제작기에서 고친 것(이 브라우저) → fanclub/chart.json → 가사에서 자동
  async function fileChart() {
    try { const r = await fetch(SONG.chart, { cache: 'no-cache' }); if (!r.ok) return null; const d = await r.json(); return d && Array.isArray(d.notes) ? d : null; } catch (e) { return null; }
  }
  function autoChart() { setTempo(); return { bpm: DEF_BPM, phase: DEF_PH, notes: autoNotes(F.lines || []) }; }
  async function chartData() {
    const loc = store.get(LOCAL, null); if (loc && Array.isArray(loc.notes)) return Object.assign({ from: 'local' }, loc);
    const f = await fileChart(); if (f) return Object.assign({ from: 'file' }, f);
    return Object.assign({ from: 'auto' }, autoChart());
  }
  async function load() {
    const [buf] = await Promise.all([F.buf || loadBuffer(SONG.src), loadLyrics()]);
    F.buf = buf;
    const d = await chartData(); F.chartFrom = d.from; F.chart = chartFrom(d); F.cues = cueGroups(cueWordsOf(d) || autoCueWords(F.chart.notes, F.lines), F.chart.notes); F.ready = true;
    return true;
  }
  async function enter() {
    go('fanclub'); reset(); fitStages(); resize();
    $('fcLoad').hidden = false;
    const tk = ++F.token;
    try { await load(); } catch (e) { $('fcLoad').hidden = true; toast('곡/가사를 불러오지 못했어요'); return; }
    if (tk !== F.token || screen !== 'fanclub') return;
    $('fcLoad').hidden = true;
    if (F.chartFrom === 'local') toast('채보 제작기에서 고친 채보로 해요');
    start();
  }
  function reset() {
    stop();
    F.cnt = { p: 0, g: 0, o: 0, m: 0 }; F.strays = []; F.combo = F.maxCombo = F.pts = 0; F.held = false; F.keys.clear();
    F.me = { clapAt: -9, jumpAt: -9, crouch: 0, flash: -9, flashCol: '' }; F.lookB = F.lookE = null; F.pend = false; CROWD.forEach(c => { c.lw = 0; c.lt = null; }); F.pops = []; F.stars = []; F.sched = 0;
    F.lyIdx = F.bgIdx = -2; $('fcLyCur').textContent = ''; $('fcLyBg').textContent = ''; $('fcRes').hidden = true; hud();
  }
  function start() {
    reset(); unlock();
    if (!F.ready) return;
    F.notes = F.chart.notes.map(n => Object.assign({}, n, { j: null, sch: false }));
    F.groups = F.chart.groups;
    const s = ctx.createBufferSource(); s.buffer = F.buf; s.connect(musicGain);
    s.playbackRate.value = DEVF.rate; F.startAt = ctx.currentTime + 0.6; s.start(F.startAt);
    s.onended = () => { if (F.src === s) { F.src = null; F.playing = false; result(); } };
    F.src = s; F.playing = true;
  }
  function stop() {
    F.token++; stopLive();   // 미리 예약해 둔 관객 박수·환호도 끔 (다시 시작할 때 이전 판 소리가 겹치지 않게)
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
  // 내가 누를 때 나는 박수·환호(노트음): 설정 '노트음'(settings.noteSnd)을 따름(끄면 채보대로 저절로 남). 관객 박수·환호는 무대 소리라 그대로
  const myClap = () => { if (settings.noteSnd !== false) clapSnd(ctx.currentTime, 0.75); };
  const myCheer = () => { if (settings.noteSnd !== false) cheerSnd(ctx.currentTime, 0.18); };
  function judge(n, jd, dms) {
    n.j = jd.key; n.d = dms; F.cnt[jd.key]++;
    if (jd === MISS) { F.combo = 0; F.me.flash = pos(); F.me.flashCol = 'miss'; boo(ctx.currentTime); }
    else { F.pts += jd.pts; F.combo++; F.maxCombo = Math.max(F.maxCombo, F.combo); if (jd === JUDGE[0]) F.me.flash = pos(), F.me.flashCol = 'ok'; }
    F.pops.push({ t0: performance.now(), txt: jd.name, col: jd.color, ms: jd === MISS ? null : dms });
    hud();
  }
  // 쳐다보기 시작/연장: 이미 쳐다보는 중(또는 돌아서는 중)에 또 틀리면 돌아보기를 다시 하지 않고 끝나는 박(F.lookE)만 지금+4박으로
  function lookAtMe(p) {
    const b = beatOf(p);
    if (F.lookE != null && b >= F.lookB && b < F.lookE + 0.8) F.lookE = b + 4;
    else { F.lookB = b; F.lookE = b + 4; }
  }
  // 채보에 없는 박수·점프: 노트 없이 MISS 하나 + 주변 개구리들이 4박 동안 나를 쳐다봄
  function stray(p) {
    F.cnt.m++; F.strays.push(p); F.combo = 0; F.me.flash = pos(); F.me.flashCol = 'miss'; boo(ctx.currentTime);
    F.pops.push({ t0: performance.now(), txt: MISS.name, col: MISS.color, ms: null });
    lookAtMe(p); hud();
  }
  const acc = () => { const n = F.cnt.p + F.cnt.g + F.cnt.o + F.cnt.m; return n ? F.pts / n : 100; };
  function hud() { $('fcAcc').textContent = acc().toFixed(2) + '%'; $('fcCombo').textContent = F.combo >= 4 ? F.combo + ' COMBO' : ''; }
  function nextJ(p) { return F.notes.find(n => n.k === 'J' && !n.j && n.t - p > -WIN / 1000 && n.t - p < BEAT * 3); }
  function down(e) {
    if (F.held) return;
    F.held = true; const p = F.src ? pressPos(e) : -1; F.heldAt = p;
    if (!F.src) { if (settings.noteSnd !== false) clapSnd(ctx.currentTime, 0.6); F.me.clapAt = 1e9; return; }
    const w = WIN / 1000 * DEVF.rate;   // 판정 범위는 실제 시간 → 곡 시간으로는 × 배속
    let best = null;
    for (const n of F.notes) { if (n.t - p > w) break; if (n.j || n.k !== 'C' || p - n.t > w) continue; if (!best || Math.abs(n.t - p) < Math.abs(best.t - p)) best = n; }
    // 박수 노트가 없고 곧 점프면 차징일 수 있으니 떼는 순간에 판단 (F.pend), 아니면 박수 — 노트가 없으면 채보에 없는 박수 = MISS
    F.pend = false; F.pressMiss = false;
    if (!best && nextJ(p)) { F.pend = true; return; }
    F.me.clapAt = p; myClap();
    if (best) { const dms = (p - best.t) * 1000 / DEVF.rate; judge(best, JUDGE.find(j => Math.abs(dms) <= j.win), dms); }
    else { stray(p); F.pressMiss = true; }   // 누른 박수가 이미 MISS면, 이어서 뛰어도 MISS를 또 세지 않음 (쳐다보기만)
  }
  function up(e) {
    if (!F.held) return;
    F.held = false; if (!F.src) return;
    const p = pressPos(e), dur = p - F.heldAt, w = WIN / 1000 * DEVF.rate;
    const pend = F.pend; F.pend = false;
    if (dur < BEAT * CHARGE) {                               // 차징 전에 뗌: 박수였던 것
      if (pend) { F.me.clapAt = p; myClap(); stray(p); }   // 차징인 줄 알고 미뤄 둔 박수 → 노트 없는 박수 = MISS
      return;
    }
    const n = F.notes.find(q => q.k === 'J' && !q.j && Math.abs(q.t - p) <= w);
    F.me.jumpAt = p;
    if (n) { const dms = (p - n.t) * 1000 / DEVF.rate; myCheer(); judge(n, JUDGE.find(j => Math.abs(dms) <= j.win), dms); return; }
    // 채보에 없는 점프: 곧 점프 노트가 있으면(너무 일찍 뗌) 그 노트를 MISS, 아니면 노트 없는 MISS. 둘 다 주변이 쳐다봄
    const early = F.notes.find(q => q.k === 'J' && !q.j && q.t - p > w && q.t - p < BEAT * 2.5);
    if (early) { judge(early, MISS); lookAtMe(p); } else if (F.pressMiss) lookAtMe(p); else stray(p);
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
    // 공용 결과 화면 (game.html RES). 채보에 없던 박수·점프(stray)도 MISS로 기록에 넣음
    RES.show({ title: '팬클럽', who: '아이돌', kinds: { C: '박수', J: '점프' },
      notes: F.notes.map(n => ({ t: n.t, k: n.k, j: n.j, d: n.d })).concat((F.strays || []).map(t => ({ t, j: 'm', stray: 1 }))),
      onAgain: () => start(), onClose: () => go('select') });
    if (typeof selBest === 'function' && !devNoRec()) selBest('fanclub', acc());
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
    // 아래 다섯은 mul(m, 이동/크기/회전)을 풀어 쓴 것 (임시 행렬 없이, 값은 같음)
    T(m, x, y, z) { x = Math.fround(x); y = Math.fround(y); z = Math.fround(z); const o = new Float32Array(m); for (let r = 0; r < 4; r++) o[12 + r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]; return o; },
    S(m, x, y, z) { x = Math.fround(x); y = Math.fround(y); z = Math.fround(z); const o = new Float32Array(m); for (let r = 0; r < 4; r++) { o[r] = m[r] * x; o[4 + r] = m[4 + r] * y; o[8 + r] = m[8 + r] * z; } return o; },
    // 회전 값은 예전처럼 32비트로 줄인 뒤 곱함
    RX(m, a) { const c = Math.fround(Math.cos(a)), s = Math.fround(Math.sin(a)), o = new Float32Array(m); for (let r = 0; r < 4; r++) { const p = m[4 + r], q = m[8 + r]; o[4 + r] = p * c + q * s; o[8 + r] = p * -s + q * c; } return o; },
    RY(m, a) { const c = Math.fround(Math.cos(a)), s = Math.fround(Math.sin(a)), o = new Float32Array(m); for (let r = 0; r < 4; r++) { const p = m[r], q = m[8 + r]; o[r] = p * c + q * -s; o[8 + r] = p * s + q * c; } return o; },
    RZ(m, a) { const c = Math.fround(Math.cos(a)), s = Math.fround(Math.sin(a)), o = new Float32Array(m); for (let r = 0; r < 4; r++) { const p = m[r], q = m[4 + r]; o[r] = p * c + q * s; o[4 + r] = p * -s + q * c; } return o; },
    persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    lookAt(e, c, u) {
      let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
      let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    },
  };
  let fontC = '';
  const FONT = () => fontC || (fontC = getComputedStyle(document.body).fontFamily);   // 매 프레임 getComputedStyle 하면 스타일 계산이 돌아서 폰에서 버벅임
  const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k);

  // ---------------- 개구리 (WebGL) ----------------
  const ARM_UP = 1.8, ARM_LO = 1.5;   // 머리 위 박수 때 팔 길이 배율 (위팔, 아래팔. 손은 그대로). 기본 자세는 원본 길이
  const GL = { gl: null, ok: false };
  function glInit() {
    if (GL.ok || GL.fail || GL.lost) return GL.ok;
    if (typeof FROG8 === 'undefined') { GL.fail = 1; return false; }
    const cv = $('fcGl'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: !isTouch, powerPreference: 'high-performance' });
    // 폰은 메모리가 모자라면 WebGL을 잃음(context lost) → 개구리가 사라지거나 이상하게 보임. 되살아나면 다시 만듦
    if (!GL.hooked) {
      GL.hooked = 1;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL.ok = false; GL.lost = 1; });
      cv.addEventListener('webglcontextrestored', () => { GL.lost = 0; GL.ok = false; GL.fail = 0; });
    }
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
    // 흰 장갑: 손 부위(rhand/lhand, 손목 관절) 정점
    const glove = new Float32Array(n), hi = [ix.rhand, ix.lhand];
    for (let i = 0; i < n; i++) { const a = FROG8.w[i * 3], b = FROG8.w[i * 3 + 1], wa = FROG8.w[i * 3 + 2] / 100; glove[i] = (hi.includes(a) ? wa : 0) + (hi.includes(b) ? 1 - wa : 0); }
    // 정점들이 실제로 쓰는 (부위 a, 부위 b, 가중치) 짝 모으기: bw = 짝 목록, bi = 정점 → 섞은 행렬 자리
    const bw = [], bi = new Uint16Array(n), seen = new Map();
    for (let i = 0; i < n; i++) { const a = FROG8.w[i * 3], b = FROG8.w[i * 3 + 1], c = FROG8.w[i * 3 + 2], key = a + '|' + b + '|' + c; let q = seen.get(key); if (q === undefined) { q = seen.size; seen.set(key, q); bw.push(a, b, c); } bi[i] = q * 12; }
    GL.m = { v: mv, n, w: FROG8.w, i: FROG8.i, parts, ix, glove, bw, bi, nb: seen.size, mix: new Float64Array(seen.size * 12) };
    // 원본 팔 자세 = 기준 자세 고정 F를 되돌린 것: 원래 뼈 방향을 RZ(z)·RX(x)·(0,-1,0)로 풀어 POSE.down에 넣음
    {
      const f = k => FROG8.parts[k].f, dir = k => [-f(k)[3], -f(k)[4], -f(k)[5]];
      const dec = d => [Math.atan2(d[0], -d[1]), -Math.asin(clamp(d[2], -1, 1))];
      const [z1, x1] = dec(dir('rarm')), df = dir('rfore');
      // 아래팔 방향을 위팔 틀로: (RZ(z1)·RX(x1))ᵀ · df
      const cz = Math.cos(z1), sz = Math.sin(z1), cx = Math.cos(x1), sx = Math.sin(x1);
      const a = cz * df[0] + sz * df[1], b = -sz * df[0] + cz * df[1], c = df[2];
      const loc = [a, cx * b + sx * c, -sx * b + cx * c], [z2, x2] = dec(loc);
      POSE.down = [z1 / D, z2 / D, x1 / D, x2 / D, 0, 0, 0, 0];
    }
    const NF = CROWD.length;
    GL.vb = new Float32Array(n * NF * 7);
    for (let f = 0, o = 0; f < NF; f++) for (let i = 0; i < n; i++, o += 7) { GL.vb[o + 3] = mv[i * 8 + 6]; GL.vb[o + 4] = mv[i * 8 + 7]; GL.vb[o + 6] = glove[i]; }
    GL.buf = gl.createBuffer(); GL.ib = gl.createBuffer();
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
  // 팔 자세 [어깨 z, 팔꿈치 z, 어깨 x(+ = 뒤로), 팔꿈치 x, 팔 늘리기 0~1] (도, 오른팔 기준, 왼팔은 거울)
  // down = 원본 모델(FBX) 그대로의 팔 (glInit에서 모델의 기준 자세 고정 F로 계산해 채움)
  // 팔 자세 (도, 오른팔 기준, 왼팔은 거울): [어깨 z, 팔꿈치 z, 어깨 x(- = 앞으로), 팔꿈치 x, 팔 늘리기 0~1, 아래팔 비틀기, 손목 z, 손목 x]
  // down = 원본 모델(FBX) 그대로의 팔 (glInit에서 모델의 기준 자세 고정 F로 계산해 채움)
  // 박수: 팔을 앞으로 들어 올려(어깨 x -174 → 원래 안쪽을 보던 손바닥이 그대로 안쪽) 팔꿈치를 머리 옆으로 벌리고, 손목을 세워 손끝이 위로 → 머리 위에서 손바닥끼리 맞닿음 (open = 벌림, shut = 맞닿음)
  // 아래팔을 비틀면(옛 TWIST 180) 팔꿈치 살이 한 점으로 꼬여서 팔꿈치가 사라짐 → 비틀기 안 씀
  const POSE = {
    down: [-27, -1, -3, -9, 0, 0, 0, 0],
    clapOpen: [19, 56, -174, 0, 1, 0, -37, 0], clapShut: [0, 34, -174, 0, 1, 0, -34, 0],
    v: [-150, -6, -4, 0, 1, 0, 0, 0], crouch: [-20, 30, -30, -20, 0, 0, 0, 0],
  };
  POSE.ready = POSE.clapOpen;
  const mixP = (a, b, k) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => lerp(a[i] || 0, b[i] || 0, k));
  // 개구리 한 마리 자세: { y, lean, bob, arm:[...], head }
  function frogPose(f, t, isMe) {
    if (F.dbgPose) return { y: 0, crouch: 0, arm: typeof F.dbgPose === 'string' ? POSE[F.dbgPose] : F.dbgPose, head: 0 };   // 자세 확인용 (콘솔: FC.F.dbgPose = 'clapShut')
    const bp = beatOf(t), bf = bp - Math.floor(bp);
    let arm = POSE.down, y = 0, crouch = 0, head = 0;
    const bob = Math.max(0, 1 - bf * 3) * 0.06;                                 // 박마다 살짝 끄덕
    // 지금/곧 나올 묶음
    const b = bp + f.jit / BEAT; let g = null;
    for (const q of F.groups) { if (q.b0 - (q.k === 'J' ? 2.2 : 1.2) > b) break; if (b < q.end) { g = q; break; } }
    if (g && g.k === 'C') {
      const into = clamp((b - (g.b0 - 1.2)) / 0.5, 0, 1), out = clamp((g.end - b) / Math.min(0.4, g.end - g.b1), 0, 1);
      // 박수: 손이 닫힘(0~0.08초) → 열림
      let ca = isMe ? t - F.me.clapAt : 9;
      if (!isMe) for (const n of g.notes) { const d = t - (n.t + f.jit); if (d >= -0.03 && d < ca) ca = d; }
      const shut = ca >= -0.03 && ca < 0.07 ? 1 : ca >= 0.07 && ca < 0.17 ? 1 - (ca - 0.07) / 0.1 : 0;
      const up = mixP(POSE.clapOpen, POSE.clapShut, shut);
      arm = mixP(POSE.down, up, ease(Math.min(into, out)));
    } else if (g && g.k === 'J' && !isMe) {
      const n = g.notes[0], dj = t - (n.t + f.jit);
      if (dj >= 0 && dj < 0.62) { const k = dj / 0.62; y = Math.sin(k * Math.PI) * 0.75; arm = POSE.v; }
      else if (dj >= 0.62 && dj < 1.3) arm = mixP(POSE.v, POSE.down, ease((dj - 0.62) / 0.68));
      else {
        // 웅크리기: 점프 1.6박 전부터 (바로 앞에 박수가 있으면 마지막 박수 뒤부터)
        const s0 = Math.max(n.t - BEAT * 1.6, g.after != null ? bAt(g.after) + 0.1 : -1e9), dur = Math.max(0.05, Math.min(BEAT * 0.5, n.t - s0 - 0.04));
        crouch = clamp((t - s0 - f.jit) / dur, 0, 1);
        arm = mixP(POSE.down, POSE.crouch, ease(crouch));
      }
    }
    let shake = 0;
    if (isMe) {
      // 나: 꾹 누르면 CHARGE의 절반부터 서서히 웅크리고, CHARGE박이 차면 차징 완료(몸을 좌우로 떪) → 떼면 점프 (자동 웅크리기 없음)
      const full = BEAT * CHARGE, hd = F.held ? t - F.heldAt : -1;
      const ch = hd > full * 0.5 ? ease(clamp((hd - full * 0.5) / (full * 0.5), 0, 1)) : 0;
      if (ch > 0) { crouch = ch; arm = mixP(arm, POSE.crouch, ch); if (hd >= full) shake = Math.min(1, (hd - full) / 0.08); }
      const dj = t - F.me.jumpAt;
      if (dj >= 0 && dj < 0.62) { const k = dj / 0.62; y = Math.sin(k * Math.PI) * 0.75; arm = POSE.v; crouch = 0; shake = 0; }
      else if (dj >= 0.62 && dj < 1.0 && !ch) arm = mixP(POSE.v, arm, ease((dj - 0.62) / 0.38));
      // 박수: 묶음 밖이거나, 점프 바로 뒤라 점프 팔 자세가 덮었을 때 — 점프보다 나중에 친 박수는 항상 보이게 (몸은 점프 그대로)
      const ca = t - F.me.clapAt;
      if (ca >= 0 && ca < 0.17 && F.me.clapAt >= F.me.jumpAt && (!g || g.k !== 'C' || dj < 1.0) && !ch) { const s = ca < 0.07 ? 1 : 1 - (ca - 0.07) / 0.1; arm = mixP(POSE.ready, POSE.clapShut, s); }
    }
    const sx = shake ? Math.sin(t * 2 * Math.PI * 11) * 0.05 * shake : 0;
    // 쳐다보기: 내가 채보에 없는 박수·점프를 하면 4박 동안 나를 향해 돌아봄 (개구리마다 조금씩 늦게, 박수·점프 동작은 그대로)
    // 개구리마다 돌아보는 정도(f.lw, 0~1)를 목표(쳐다보는 동안 1)로 일정 속도로 옮김 → 쳐다보는 중에 시간이 늘어나도 그대로, 돌아서는 중이면 거기서 다시 돌아봄
    let look = 0;
    if (!isMe) {
      const dt = f.lt == null ? 0 : clamp(t - f.lt, 0, 0.1); f.lt = t;
      const on = F.lookB != null && bp >= F.lookB + (((f.seed * 7.3) % 1 + 1) % 1) * 0.25 && bp < F.lookE;
      f.lw = clamp((f.lw || 0) + (on ? 1 : -1) * dt / (on ? BEAT * 0.35 : BEAT * 0.5), 0, 1);
      look = ease(f.lw);
    }
    return { y: y - crouch * 0.18 - bob, crouch, arm, head: Math.sin(bp * Math.PI) * 4 + head, sx, rz: sx * 70, look };
  }
  function skinFrog(fi, f, P) {
    const m = GL.m, pi = m.parts, ix = m.ix, k = 1.95 / 30;   // 개구리 키 약 1.95
    let yaw = Math.PI;   // 무대(-z)를 봄
    if (P.look) { const me = CROWD[ME], to = Math.atan2(me.x - f.x, me.z - f.z), d = ((to - Math.PI) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; yaw += d * P.look; }
    let base = M.T(M.id(), f.x + (P.sx || 0), P.y, f.z); base = M.RY(base, yaw); base = M.S(base, k, k, k);
    const at = (mm, p) => M.T(mm, p[0], p[1], p[2]);
    const pose = {};
    let body = at(base, pi[ix.body].p); body = M.RX(body, P.crouch * 22 * D); if (P.rz) body = M.RZ(body, P.rz * D);   // 차징 떨림
    pose.body = body;
    for (const s of ['rleg', 'lleg']) { let L = at(base, pi[ix[s]].p); L = M.RX(L, -P.crouch * 30 * D); pose[s] = L; }
    let hd = at(body, pi[ix.head].p); hd = M.RZ(hd, P.head * D); hd = M.RX(hd, -P.crouch * 15 * D); pose.head = hd;
    const A = P.arm, su = lerp(1, ARM_UP, A[4]), sl = lerp(1, ARM_LO, A[4]);
    for (const [s, fo, hn, sg] of [['rarm', 'rfore', 'rhand', 1], ['larm', 'lfore', 'lhand', -1]]) {
      let ua = at(body, pi[ix[s]].p); ua = M.RZ(ua, sg * A[0] * D); ua = M.RX(ua, A[2] * D); pose[s] = ua;
      const ep = pi[ix[fo]].p; let fa = M.T(ua, ep[0], ep[1] * su, ep[2]); fa = M.RZ(fa, sg * A[1] * D); fa = M.RX(fa, A[3] * D); fa = M.RY(fa, sg * A[5] * D); pose[fo] = fa;
      const wp = pi[ix[hn]].p; let hm = M.T(fa, wp[0], wp[1] * sl, wp[2]); hm = M.RZ(hm, sg * A[6] * D); hm = M.RX(hm, A[7] * D); pose[hn] = hm;
    }
    // 부위 행렬 = 자세 × (팔 늘리기) × 기준 자세 고정 F × T(-관절). 다리·몸·머리는 원본 그대로(F 없이) 두고 자세만 더함
    const W = pi.map(q => {
      let pm = pose[q.k];
      if (q.k === 'rarm' || q.k === 'larm') pm = M.S(pm, 1, su, 1); if (q.k === 'rfore' || q.k === 'lfore') pm = M.S(pm, 1, sl, 1);
      return M.T(q.k === 'rleg' || q.k === 'lleg' ? pm : M.mul(pm, q.F), -q.a[0], -q.a[1], -q.a[2]);
    });
    // 정점마다 두 부위 행렬을 가중치로 섞은 것 하나로 위치·법선을 구함 (UV·장갑은 안 변해서 glInit에서 한 번만 넣음)
    const v = m.v, n = m.n, out = GL.vb, B = m.mix, nb = m.nb; let o = fi * n * 7;
    for (let q = 0; q < nb; q++) {   // 실제로 쓰는 (부위 a, 부위 b, 가중치) 짝마다 섞은 행렬 12칸
      const a = m.bw[q * 3], b = m.bw[q * 3 + 1], wa = m.bw[q * 3 + 2] / 100, wb = 1 - wa, X = W[a], Y = W[b], k0 = q * 12;
      for (let c = 0; c < 4; c++) { B[k0 + c * 3] = wa * X[c * 4] + wb * Y[c * 4]; B[k0 + c * 3 + 1] = wa * X[c * 4 + 1] + wb * Y[c * 4 + 1]; B[k0 + c * 3 + 2] = wa * X[c * 4 + 2] + wb * Y[c * 4 + 2]; }
    }
    const bi = m.bi;
    for (let i = 0, j = 0; i < n; i++, j += 8, o += 7) {
      const e = bi[i], x0 = v[j], y0 = v[j + 1], z0 = v[j + 2], nx0 = v[j + 3], ny0 = v[j + 4], nz0 = v[j + 5];
      const a0 = B[e], a1 = B[e + 1], a2 = B[e + 2], b0 = B[e + 3], b1 = B[e + 4], b2 = B[e + 5], c0 = B[e + 6], c1 = B[e + 7], c2 = B[e + 8];
      out[o] = a0 * x0 + b0 * y0 + c0 * z0 + B[e + 9]; out[o + 1] = a1 * x0 + b1 * y0 + c1 * z0 + B[e + 10]; out[o + 2] = a2 * x0 + b2 * y0 + c2 * z0 + B[e + 11];
      const nx = a0 * nx0 + b0 * ny0 + c0 * nz0, ny = a1 * nx0 + b1 * ny0 + c1 * nz0, nz = a2 * nx0 + b2 * ny0 + c2 * nz0, d = nx * 0.3 + ny * 0.85 + nz * 0.45;
      out[o + 5] = d > 0 ? 0.6 + 0.45 * (d / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)) : 0.6;
    }
    return { head: [f.x, P.y + 2.15, f.z], hands: W };
  }
  const CAM = { eye: [0, 3.7, 8.6], at: [0, 1.85, -4] };
  function drawFrogs(t, Wd, Hd) {
    if (!glInit()) return null;
    const gl = GL.gl, cv = $('fcGl');
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const C = F.dbgCam || CAM, VP = M.mul(M.persp(40 * D, Wd / Hd, 0.1, 60), M.lookAt(C.eye, C.at, [0, 1, 0])); GL.VP = VP;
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
      if (F.dbgOnly != null && i !== F.dbgOnly) continue;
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
    if (!S.noIdol) drawIdol(g, Wd / 2, gy + Hd * 0.035, Hd * 0.0034, t, S);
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
    if (p && F.cues && t > 0) drawCue(g, Wd, Hd, t, p);
    if (p) {
      const by = p.y - 6 + Math.sin(now / 160) * 4;
      g.fillStyle = '#ffe14d'; g.strokeStyle = '#7a4b00'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(p.x, by + 16); g.lineTo(p.x - 14, by); g.lineTo(p.x - 6, by); g.lineTo(p.x - 6, by - 14); g.lineTo(p.x + 6, by - 14); g.lineTo(p.x + 6, by); g.lineTo(p.x + 14, by); g.closePath(); g.stroke(); g.fill();
      g.font = '900 15px ' + FONT(); g.textAlign = 'center'; g.fillStyle = '#7a4b00'; g.fillText('나', p.x, by - 1);
      // 판정 글자
      F.pops = F.pops.filter(q => now - q.t0 < 700);
      for (const q of F.pops) {
        const d = (now - q.t0) / 700, y = by - 44 - d * 30;
        g.globalAlpha = d < 0.7 ? 1 : 1 - (d - 0.7) / 0.3;
        g.font = `900 ${Math.round(30 * (d < 0.1 ? 0.8 + d * 2 : 1))}px ` + FONT();
        g.lineWidth = 6; g.strokeStyle = '#1d1b22'; g.strokeText(q.txt, p.x, y); g.fillStyle = q.col; g.fillText(q.txt, p.x, y);
        if (q.ms != null) { g.font = '800 14px ' + FONT(); g.lineWidth = 4; const s = (q.ms > 0 ? '+' : '') + Math.round(q.ms) + 'ms'; g.strokeText(s, p.x, y + 18); g.fillStyle = '#fff'; g.fillText(s, p.x, y + 18); }
        if (!q.b && q.txt !== 'MISS') { q.b = 1; burst(p.x, by + 40, q.txt === 'PERFECT' ? 5 : 3, false); }
      }
      g.globalAlpha = 1;
    }
  }

  // 생각 말풍선: 첫 말 1박 전에 나타나서, 말이 박자마다 하나씩 톡 떠오르고, 그 뒤 관객 구절이 시작되면 사라짐
  // 따로 캔버스(cueCv)에 불투명하게 그린 뒤 통째로 흐리게 붙임 — 그냥 globalAlpha로 그리면 겹친 원들의 테두리가 비쳐 보임
  const CUE_PX = 80, cueCv = document.createElement('canvas');
  function drawCue(g, Wd, Hd, t, me) {
    const b = beatOf(t), cue = F.cues.find(c => b >= c.c0 - 1 && b < c.end); if (!cue) return;
    const a = Math.min(clamp((b - (cue.c0 - 1)) / 0.4, 0, 1), clamp((cue.end - b) / 0.4, 0, 1)); if (a <= 0) return;
    const pop = 0.8 + 0.2 * ease(clamp((b - (cue.c0 - 1)) / 0.4, 0, 1));
    const span = cue.c1 - cue.c0, gap = span ? Math.max(CUE_PX, 44 / (span / (cue.items.length - 1))) : CUE_PX;
    const w = Math.max(140, span * gap + 100), h = 70;
    const cx = clamp(me.x + 30 + w / 2, w / 2 + 12, Wd - w / 2 - 12), cy = clamp(me.y - 110, h / 2 + 60, Hd - h / 2 - 10);
    const dx = (me.x - cx) / pop, dy = (me.y - 10 - cy) / pop, dots = [[0.62, 9], [0.78, 6.5], [0.9, 4.5]];
    // 따로 캔버스 영역 (화면 픽셀): 말풍선 + 머리 쪽 동그라미 + 커지는 글자 여유
    const M = g.getTransform(), k = M.a, pad = 34;
    const lx = Math.min(-w / 2, dx * 0.62 - 12) * pop - pad, rx = Math.max(w / 2, dx * 0.9 + 12) * pop + pad;
    const ty = Math.min(-h / 2 - 24, dy * 0.62 - 12) * pop - pad, by = Math.max(h / 2 + 22, dy * 0.9 + 12) * pop + pad;
    const cw = Math.ceil((rx - lx) * k), ch = Math.ceil((by - ty) * k); if (cw < 1 || ch < 1) return;
    if (cueCv.width < cw || cueCv.height < ch) { cueCv.width = Math.max(cueCv.width, cw); cueCv.height = Math.max(cueCv.height, ch); }
    const q = cueCv.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cw, ch);
    q.setTransform(k * pop, 0, 0, k * pop, -lx * k, -ty * k);
    // 구름 모양 + 내 머리 쪽으로 작은 동그라미 세 개
    const blob = () => {
      q.beginPath(); q.roundRect ? q.roundRect(-w / 2, -h / 2, w, h, h / 2) : q.rect(-w / 2, -h / 2, w, h);
      const n = Math.max(3, Math.round(w / 46));
      for (let i = 0; i < n; i++) { const x = -w / 2 + h * 0.4 + (w - h * 0.8) * i / (n - 1); q.moveTo(x + 20, -h / 2 + 4); q.arc(x, -h / 2 + 4, 20, 0, Math.PI * 2); q.moveTo(x + 18, h / 2 - 4); q.arc(x, h / 2 - 4, 18, 0, Math.PI * 2); }
    };
    q.fillStyle = '#fff'; q.strokeStyle = '#2b2a35'; q.lineWidth = 6;
    blob(); q.stroke(); dots.forEach(([f, r]) => { q.beginPath(); q.arc(dx * f, dy * f, r, 0, Math.PI * 2); q.stroke(); });
    blob(); q.fill(); dots.forEach(([f, r]) => { q.beginPath(); q.arc(dx * f, dy * f, r, 0, Math.PI * 2); q.fill(); });
    // 말: 그 박이 오면 톡 튀어나오고(커졌다 작아짐), 아직 안 온 건 흐린 점
    q.textAlign = 'center'; q.textBaseline = 'middle';
    const x0 = -span * gap / 2;
    for (const it of cue.items) {
      const x = x0 + (it.b - cue.c0) * gap, d = b - it.b;
      if (d < 0) { q.fillStyle = '#d6d2dc'; q.beginPath(); q.arc(x, 2, 4, 0, Math.PI * 2); q.fill(); continue; }
      const z = d < 0.25 ? 1.35 - d * 1.4 : 1;
      q.font = `900 ${Math.round(26 * z)}px ${FONT()}`; q.fillStyle = '#ff4f8b'; q.fillText(it.txt, x, 2);
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
    g.drawImage(cueCv, 0, 0, cw, ch, M.a * cx + M.e + lx * k, M.d * cy + M.f + ty * k, cw, ch);
    g.restore();
  }

  // ---------------- 크기 · 매 프레임 ----------------
  // 해상도: 폰은 픽셀 배율 1.5까지, 캔버스 가로 1920px까지. 프레임이 계속 느리면(평균 22ms 넘음) 해상도를 단계적으로 낮춤(R.q)
  // — 큰 캔버스 3장을 매 프레임 그리느라 폰에서 랙 → 박자 표시가 따라잡느라 빨라 보이거나 소리가 끊기던 것
  const R = { W: 960, H: 540, s: 1, dpr: 1, q: 1, ft: [], last: 0 };
  function resize() {
    const stEl = $('fcStage'); if (!stEl || stEl.offsetParent === null) return;
    const s = parseFloat(stEl.style.getPropertyValue('--s')) || 1, W = stEl.clientWidth || 960, H = stEl.clientHeight || 540;
    const dpr = Math.max(0.5, Math.min(isTouch ? 1.5 : 2, window.devicePixelRatio || 1, 1920 / (W * s)) * R.q);
    if (R.W === W && R.H === H && R.s === s && R.dpr === dpr && R.done) return;
    Object.assign(R, { W, H, s, dpr, done: 1 });
    for (const id of ['fcBg', 'fcGl', 'fcFx']) { const c = $(id); c.width = Math.round(W * s * dpr); c.height = Math.round(H * s * dpr); }
  }
  function perf() {
    const now = performance.now(), d = now - R.last; R.last = now;
    if (d > 0 && d < 250) R.ft.push(d); else R.ft = [];   // 멈췄다 돌아온 프레임(탭 전환 등)은 빼고
    if (R.ft.length < 90) return;
    const avg = R.ft.reduce((a, b) => a + b, 0) / R.ft.length; R.ft = [];
    if (avg > 22 && R.q > 0.5) { R.q = Math.max(0.5, R.q - 0.15); R.done = 0; }
  }
  function tick() {
    perf(); resize();
    const tj = F.playing ? pos() - settings.offset / 1000 * DEVF.rate : -1, t = tj + (settings.visOffset || 0) / 1000 * DEVF.rate;   // 보정값(실제 ms) × 배속
    if (F.playing) {
      // 놓친 노트
      const late = WIN / 1000 * DEVF.rate;
      if (DEVF.auto) for (const n of F.notes) { if (n.t > tj) break; if (n.j) continue;   // 개발자: 자동 플레이
        if (n.k === 'C') { F.me.clapAt = n.t; myClap(); } else { F.me.jumpAt = n.t; myCheer(); } judge(n, JUDGE[0], 0); }
      for (const n of F.notes) { if (n.t > tj) break; if (!n.j && tj - n.t > late) judge(n, MISS); }
      // 관객 박수·환호 소리 예약 (음악 시각 그대로 → 오디오 출력 지연도 같이 받음)
      const now = ctx.currentTime;
      for (const n of F.notes) { if (n.sch) continue; const at = F.startAt + n.t / DEVF.rate; if (at > now + 0.3) break; n.sch = true; if (at < now - 0.02) continue; if (n.k === 'C') crowdClap(at); else cheerSnd(at, 0.12);
        if (settings.noteSnd === false) n.k === 'C' ? clapSnd(at, 0.75) : cheerSnd(at, 0.18); }   // 노트음을 껐으면 내 박수·환호를 채보대로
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

  // 튜토리얼·인트로 장면용 게임 화면 조각 (tut.js 🎮 게임 화면): 배경(아이돌 빼고) · 아이돌 · 관객 개구리 → 그림 dataURL + 무대(960×540) 위치
  function trim(c) {   // 투명한 가장자리 잘라냄 → { cv, x, y }
    const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0);
    return { cv: o, x: x0, y: y0 };
  }
  const url = c => { const u = c.toDataURL('image/webp', 0.9); return u.startsWith('data:image/webp') ? u : c.toDataURL('image/png'); };
  function snap() {
    const W = 960, H = 540, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const S = { key: 'idle', mouth: 0 }, out = {};
    const bg = mk(); drawBg(bg.getContext('2d'), W, H, 0, Object.assign({ noIdol: 1 }, S)); out.bg = { src: url(bg), x: W / 2, y: H / 2, w: W, h: H };
    const id = mk(), gy = H * 0.6, save = IDOL.cur; IDOL.cur = { R: IP.idle.R.slice(), L: IP.idle.L.slice() };
    const ig = id.getContext('2d'); ig.fillStyle = 'rgba(0,0,0,.18)'; ig.beginPath(); ig.ellipse(W / 2, gy + H * 0.035, H * 0.06, H * 0.014, 0, 0, Math.PI * 2); ig.fill();
    drawIdol(ig, W / 2, gy + H * 0.035, H * 0.0034, 0, S); IDOL.cur = save;
    const it = trim(id); if (it) out.idol = { src: url(it.cv), x: it.x + it.cv.width / 2, y: it.y + it.cv.height / 2, w: it.cv.width, h: it.cv.height };
    // 개구리: WebGL 캔버스를 잠깐 무대 크기로 그리고 바로 복사 (preserveDrawingBuffer 없어도 같은 작업 안이면 읽힘)
    const cv = $('fcGl'), ow = cv.width, oh = cv.height;
    try {
      cv.width = W; cv.height = H;
      if (drawFrogs(-1, W, H)) { const fr = mk(); fr.getContext('2d').drawImage(cv, 0, 0); const ft = trim(fr); if (ft) out.frogs = { src: url(ft.cv), x: ft.x + ft.cv.width / 2, y: ft.y + ft.cv.height / 2, w: ft.cv.width, h: ft.cv.height }; }
    } catch (e) { console.warn(e); }
    cv.width = ow; cv.height = oh; R.done = 0;
    return out;
  }

  // ================= 채보 제작기 · 팬클럽 레이아웃 =================
  // 채보 제작기에서 곡 "팬클럽"을 고르면 빡/따 타임라인 대신 이 화면이 나온다 (재생·탐색 줄은 채보 제작기 것을 그대로 씀: T, tPlay, tSeekTo …)
  // 박자 칸 위에 가사 줄 · 박수 줄 · 점프 줄. 칸을 누르면 노트를 넣고 빼고, 끌면 위치 이동, 재생 중 C/J 키로 그 자리에 기록
  // 저장: 이 브라우저(localStorage zalza.fcChart, 게임이 바로 씀) / 파일로 저장 → zalza/fanclub/chart.json 에 덮어쓰면 모두에게 적용
  const ED = { notes: [], cues: [], cuesAuto: true, undo: [], redo: [], div: 1, ppb: 70, snd: true, sched: 0, drag: null, hover: null, flash: [], meta: { bpm: DEF_BPM, phase: DEF_PH } };
  const edCss = `
  #fcEd { display: none; }
  #scr-timing.fc #fcEd { display: contents; }
  #fceCv { width: 100%; height: 260px; display: block; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; touch-action: none; cursor: pointer; }
  #fcEd input[type=number] { width: 76px; padding: 5px 6px; border-radius: 9px; border: 1px solid var(--line); background: var(--panel); text-align: right; font-variant-numeric: tabular-nums; }
  #fcEd .fceSrc { font-size: 13px; }
  #fceOut { width: 100%; height: 90px; font: 12px ui-monospace, Consolas, monospace; border-radius: 10px; border: 1px solid var(--line); padding: 8px; resize: vertical; user-select: text; -webkit-user-select: text; }
  @container (max-height: 420px) { #fceCv { height: 190px; } }
  `;
  const edSt = document.createElement('style'); edSt.textContent = edCss; document.head.appendChild(edSt);
  const edEl = document.createElement('div'); edEl.id = 'fcEd';
  edEl.innerHTML = `
    <div class="tCard">
      <div class="tRow">
        <span class="tLab">🎵 박자</span>
        <label class="tField"><span>BPM</span><input type="number" id="fceBpm" min="30" max="400" step="0.01" inputmode="decimal"></label>
        <label class="tField"><span>첫 박</span><input type="number" id="fcePh" step="1" inputmode="numeric"><span class="muted">ms</span></label>
        <label class="tField"><span>칸</span><select id="fceDiv"><option value="1">1박</option><option value="2">1/2박</option><option value="4">1/4박</option></select></label>
      </div>
    </div>
    <div class="tCard">
      <div class="tRow">
        <span class="tLab">✏️ 박자 칸</span>
        <button class="btn small tog" id="fceSnd" title="재생 중 노트 자리에서 박수 소리">박수 미리듣기</button>
        <label class="tField"><span>확대</span><input type="range" id="fceZoom" min="30" max="220" step="1"></label>
        <span class="muted tStat">박수 <b id="fceNC">0</b> · 점프 <b id="fceNJ">0</b> · 말풍선 말 <b id="fceNQ">0</b><span id="fceQA"></span></span>
      </div>
      <canvas id="fceCv" aria-label="팬클럽 채보 (박자 칸)"></canvas>
      <div class="tRow">
        <button class="btn small" id="fceUndo">↶ 되돌리기</button>
        <button class="btn small" id="fceRedo">↷ 다시 하기</button>
        <button class="btn small" id="fceAuto">가사로 자동 생성</button>
        <button class="btn small" id="fceCueAuto">말풍선 자동으로</button>
        <button class="btn small danger" id="fceClear">전체 삭제</button>
        <button class="btn small primary tGo" id="fcePlay">이 채보로 플레이 ▶</button>
      </div>
      <div class="muted fceSrc" id="fceSrc"></div>
    </div>
    <details class="tCard tFold" id="fceDataFold">
      <summary><span class="tLab">📋 저장 · 내보내기</span><span class="muted tSum">chart.json 불러오기·저장, 복사·붙여넣기</span></summary>
      <div class="tRow">
        <button class="btn small" id="fceFile">chart.json 불러오기</button>
        <button class="btn small primary" id="fceSave">파일로 저장 (chart.json)</button>
        <button class="btn small" id="fceCopy">복사</button>
        <button class="btn small" id="fceImport">붙여넣은 값 불러오기</button>
      </div>
      <textarea id="fceOut" spellcheck="false" aria-label="팬클럽 채보 데이터"></textarea>
    </details>
    <details class="tCard tFold tHelp" id="fceHelpFold">
      <summary><span class="tLab">❓ 사용법</span></summary>
      <ul>
        <li>칸 누르기: 노트 넣기/빼기 (박수 줄·점프 줄) · 노트·말 끌기: 옮기기 · 빈 곳 끌기/휠: 앞뒤로 이동</li>
        <li>💭 말풍선 줄: 빈 칸 누르기 = 말 넣기, 말 누르기 = 고치기(비우면 삭제), 우클릭 = 삭제</li>
        <li>재생 중 <kbd>C</kbd>/<kbd>←</kbd> 박수, <kbd>J</kbd>/<kbd>→</kbd> 점프 기록 · <kbd>Delete</kbd> 재생선 근처 노트 지우기</li>
        <li><kbd>Space</kbd> 재생/정지 · <kbd>Ctrl+Z</kbd>/<kbd>Ctrl+Y</kbd></li>
      </ul>
    </details>`;
  $('tEdSlot').append(edEl);
  if (typeof tFoldInit === 'function') tFoldInit(edEl);
  if (typeof SONGS !== 'undefined') SONGS.push({ id: 'fanclub', game: 'fanclub', title: '팬클럽 · dude 댄스', src: SONG.src, fanclub: true });

  const edPos = () => tPosAudible();                         // 귀에 들리는 재생 위치 (초)
  const snapB = b => Math.round(b * ED.div) / ED.div;
  // cues: 고친 말풍선(말 목록). 자동(ED.cuesAuto)일 땐 저장 안 함 → 게임이 노트·가사에서 자동으로 만듦
  const edData = () => Object.assign({ song: '팬클럽 · ' + SONG.title, bpm: ED.meta.bpm, phase: ED.meta.phase, notes: ED.notes.map(n => [n.b, n.k]) }, ED.cuesAuto ? {} : { cues: ED.cues.map(c => [c.b, c.txt]) });
  const edNotesT = () => ED.notes.map(n => ({ b: n.b, k: n.k, t: bAt(n.b) }));
  function edAutoCues() { if (ED.cuesAuto) ED.cues = autoCueWords(edNotesT(), F.lines || []); }
  const edOutTxt = () => JSON.stringify(edData()).replace(/\],\[/g, '],\n[').replace('"notes":[[', '"notes":[\n[').replace('"cues":[[', '"cues":[\n[');
  function edApply(d, from) {
    ED.meta = { bpm: d.bpm > 0 ? +d.bpm : DEF_BPM, phase: isFinite(d.phase) ? +d.phase : DEF_PH }; setTempo(ED.meta.bpm, ED.meta.phase);
    const seen = new Set(); ED.notes = [];
    for (const n of d.notes || []) { const b = +(Array.isArray(n) ? n[0] : n.b), k = Array.isArray(n) ? n[1] : n.k; if (!isFinite(b) || (k !== 'C' && k !== 'J') || seen.has(b)) continue; seen.add(b); ED.notes.push({ b, k }); }
    ED.notes.sort((a, b) => a.b - b.b);
    const cw = cueWordsOf(d); ED.cuesAuto = !cw; if (cw) ED.cues = cw.filter(c => isFinite(c.b) && c.txt).sort((a, b) => a.b - b.b); else edAutoCues();
    if (from) ED.from = from;
    edUI();
  }
  function edUI() {
    $('fceBpm').value = ED.meta.bpm; $('fcePh').value = Math.round(ED.meta.phase * 1000); $('fceDiv').value = ED.div; $('fceZoom').value = ED.ppb;
    $('fceSnd').classList.toggle('on', ED.snd);
    $('fceNC').textContent = ED.notes.filter(n => n.k === 'C').length; $('fceNJ').textContent = ED.notes.filter(n => n.k === 'J').length;
    $('fceNQ').textContent = ED.cues.length; $('fceQA').textContent = ED.cuesAuto ? ' (자동)' : ' (고친 것)';
    $('fceSrc').textContent = { local: '이 브라우저에 저장된 고친 채보 (게임도 이걸로 해요)', file: 'zalza/fanclub/chart.json (아직 고친 것 없음)', auto: '가사에서 자동으로 만든 채보 (chart.json 없음)' }[ED.from] || '';
    $('fceOut').value = edOutTxt();
  }
  // 바꿀 때마다: 되돌리기 기록 + 이 브라우저에 저장 (게임이 바로 씀)
  function edChange(fn) {
    ED.undo.push(JSON.stringify(edData())); if (ED.undo.length > 200) ED.undo.shift(); ED.redo = [];
    fn(); ED.notes.sort((a, b) => a.b - b.b); ED.cues.sort((a, b) => a.b - b.b); edAutoCues(); edCommit();
  }
  function edCommit() { store.set(LOCAL, edData()); ED.from = 'local'; edResched(); edUI(); }
  function edHist(from, to) {
    const s = from.pop(); if (!s) return toast(from === ED.undo ? '되돌릴 게 없어요' : '다시 할 게 없어요');
    to.push(JSON.stringify(edData())); edApply(JSON.parse(s)); edCommit();
  }
  function edResched() { const p = edPos(); ED.sched = ED.notes.findIndex(n => bAt(n.b) >= p - 0.01); if (ED.sched < 0) ED.sched = ED.notes.length; }
  function edSet(b, k) {   // 그 박에 k 넣기 (같은 게 있으면 빼기, 다른 종류면 바꾸기)
    const i = ED.notes.findIndex(n => Math.abs(n.b - b) < 1e-6);
    edChange(() => { if (i >= 0 && ED.notes[i].k === k) ED.notes.splice(i, 1); else if (i >= 0) ED.notes[i].k = k; else ED.notes.push({ b, k }); });
  }
  // 말풍선 말 고치기: 바꾸면 그때부터 '고친 것'(cues가 채보에 저장됨)
  function edCue(fn) { edChange(() => { ED.cuesAuto = false; fn(); }); }
  function edCueAsk(c, b) {
    const prev = ED.cues.filter(q => q.b < b).pop();
    const v = prompt(c ? '말풍선에 떠올릴 말 (비우면 삭제)' : b.toFixed(2) + '박에 떠올릴 말', c ? c.txt : prev ? prev.txt : '호이!');
    if (v == null) return;
    const txt = v.trim();
    if (c) edCue(() => { if (txt) c.txt = txt; else ED.cues.splice(ED.cues.indexOf(c), 1); });
    else if (txt) edCue(() => ED.cues.push({ b, txt }));
  }
  async function edOpen() {
    try { await loadLyrics(); } catch (e) { toast('가사를 불러오지 못했어요'); }
    ED.undo = []; ED.redo = [];
    const d = await chartData(); edApply(d, d.from); edResched(); edResize();
  }

  // 그리기: 위 = 박 번호, 가사 줄, 박수 줄, 점프 줄. 재생선은 왼쪽 25%
  const LANES = { head: 22, ly: 54, c: 0, j: 0 };
  function edGeo() {
    const cv = $('fceCv'), dpr = devicePixelRatio || 1, w = cv.width / dpr, h = cv.height / dpr;
    const top = LANES.head + LANES.ly, lh = (h - top) / 3;
    return { cv, dpr, w, h, x0: w * 0.25, top, lh, qY: top, cY: top + lh, jY: top + lh * 2 };
  }
  function edResize() { const cv = $('fceCv'), dpr = devicePixelRatio || 1; if (!cv.clientWidth) return; cv.width = Math.max(1, cv.clientWidth * dpr); cv.height = Math.max(1, cv.clientHeight * dpr); }
  window.addEventListener('resize', () => { if (screen === 'timing') edResize(); });
  function edDraw() {
    const G = edGeo(), cv = G.cv; if (cv.width !== Math.round(cv.clientWidth * G.dpr)) edResize();
    const g = cv.getContext('2d'); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.clearRect(0, 0, G.w, G.h);
    const p = edPos(), bNow = ED.drag && ED.drag.scrub ? ED.drag.bNow : beatOf(p);
    if (ED.drag && ED.drag.scrub) ED.drag.bNow = bNow;
    const X = b => G.x0 + (b - bNow) * ED.ppb, b0 = bNow - G.x0 / ED.ppb, b1 = bNow + (G.w - G.x0) / ED.ppb;
    const font = FONT();
    // 줄 배경
    g.fillStyle = 'rgba(255,190,60,.08)'; g.fillRect(0, G.qY, G.w, G.lh);
    g.fillStyle = 'rgba(255,107,154,.07)'; g.fillRect(0, G.cY, G.w, G.lh);
    g.fillStyle = 'rgba(120,90,255,.07)'; g.fillRect(0, G.jY, G.w, G.lh);
    // 박자 칸: 마디(4박) 진하게, 박 중간, 나눈 칸 연하게
    const step = 1 / ED.div;
    for (let b = Math.floor(b0 * ED.div) / ED.div; b <= b1; b += step) {
      const x = X(b), bar = Math.abs(b / 4 - Math.round(b / 4)) < 1e-6, beat = Math.abs(b - Math.round(b)) < 1e-6;
      g.fillStyle = bar ? '#b9b2a6' : beat ? '#d9d3c9' : '#eeeae3'; g.fillRect(Math.round(x) - (bar ? 1 : 0.5), LANES.head, bar ? 2 : 1, G.h - LANES.head);
      if (bar) { g.fillStyle = '#77737f'; g.font = '11px ' + font; g.textAlign = 'left'; g.fillText((Math.round(b / 4) + 1) + '마디 · ' + fmtShort(Math.max(0, bAt(b))), x + 3, 14); }
    }
    // 마우스가 있는 칸
    const laneY = k => k === 'Q' ? G.qY : k === 'C' ? G.cY : G.jY;
    if (ED.hover && !ED.drag) { const hx = X(ED.hover.b); g.fillStyle = ED.hover.k === 'Q' ? 'rgba(255,190,60,.22)' : ED.hover.k === 'C' ? 'rgba(255,107,154,.18)' : 'rgba(120,90,255,.18)'; g.fillRect(hx - ED.ppb / ED.div / 2, laneY(ED.hover.k), ED.ppb / ED.div, G.lh); }
    // 가사 (본 줄 위, 배경 줄 아래) — 단어마다 시각에 맞춰
    g.textAlign = 'left';
    for (const L of F.lines || []) {
      if (beatOf(L.end) < b0 - 2 || beatOf(L.t) > b1 + 2) continue;
      const y = LANES.head + (L.bg ? 40 : 20);
      g.font = (L.bg ? '700 12px ' : '800 14px ') + font;
      let lastX = -1e9;
      for (const w of L.words) {
        if (w.t == null) continue;
        const x = Math.max(X(beatOf(w.t)), lastX + 2), hoi = /호이|허이/.test(w.s);
        g.fillStyle = /허이/.test(w.s) || (/호이/.test(w.s) && /\)$/.test(w.s)) ? '#7a5cff' : hoi ? '#e0457b' : L.bg ? '#9a96a3' : '#1d1b22';
        g.fillText(w.s, x, y); lastX = x + g.measureText(w.s).width;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X(beatOf(w.t)), y + 3, 1, 4);
      }
    }
    g.fillStyle = '#77737f'; g.font = '700 12px ' + font; g.textAlign = 'left';
    g.fillText('💭 말풍선' + (ED.cuesAuto ? ' (자동)' : ''), 6, G.qY + 14); g.fillText('👏 박수', 6, G.cY + 16); g.fillText('🙌 점프', 6, G.jY + 16);
    // 말풍선: 보이는 동안(첫 말 1박 전 ~ 다음 노트) 흐린 띠, 말은 흰 알약
    const dragC = ED.drag && ED.drag.cue, cws = ED.cues.map(c => dragC === c ? { b: ED.drag.toB, txt: c.txt, src: c } : { b: c.b, txt: c.txt, src: c });
    for (const cg of cueGroups(cws, edNotesT())) {
      if (cg.end < b0 - 1 || cg.c0 - 1 > b1 + 1) continue;
      const xa = X(cg.c0 - 1), xb = X(cg.end), yy = G.qY + 4, hh = G.lh - 8;
      g.fillStyle = 'rgba(255,190,60,.18)'; g.strokeStyle = 'rgba(200,140,20,.5)'; g.lineWidth = 1; g.setLineDash(ED.cuesAuto ? [4, 3] : []);
      g.beginPath(); g.roundRect ? g.roundRect(xa, yy, xb - xa, hh, 8) : g.rect(xa, yy, xb - xa, hh); g.fill(); g.stroke(); g.setLineDash([]);
      for (const it of cg.items) {
        g.font = `900 ${Math.max(11, Math.min(15, hh * 0.45))}px ${font}`; const tw = g.measureText(it.txt).width + 10, x = X(it.b);
        g.globalAlpha = dragC === it.src ? 0.7 : 1;
        g.fillStyle = '#fff'; g.strokeStyle = '#e0457b'; g.lineWidth = 1.5; g.beginPath(); g.roundRect ? g.roundRect(x - tw / 2, yy + hh / 2 - 10, tw, 20, 10) : g.rect(x - tw / 2, yy + hh / 2 - 10, tw, 20); g.fill(); g.stroke();
        g.fillStyle = '#e0457b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.txt, x, yy + hh / 2 + 1); g.textBaseline = 'alphabetic';
        g.globalAlpha = 1;
      }
    }
    g.textAlign = 'left';
    // 노트
    const dragN = ED.drag && ED.drag.note;
    for (const n of ED.notes) {
      const b = dragN === n ? ED.drag.toB : n.b; if (b < b0 - 1 || b > b1 + 1) continue;
      const x = X(b), cy = (n.k === 'C' ? G.cY : G.jY) + G.lh / 2, r = Math.min(G.lh * 0.32, ED.ppb / ED.div * 0.42, 16);
      const past = bAt(b) < p - 0.02;
      g.globalAlpha = dragN === n ? 0.7 : past ? 0.55 : 1;
      if (n.k === 'C') { g.fillStyle = '#ff6b9a'; g.beginPath(); g.arc(x, cy, r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${Math.round(r)}px ${font}`; g.textAlign = 'center'; g.fillText('👏', x, cy + r * 0.36); }
      else { g.fillStyle = '#7a5cff'; g.beginPath(); g.moveTo(x, cy - r * 1.25); g.lineTo(x + r, cy); g.lineTo(x + r * 0.42, cy); g.lineTo(x + r * 0.42, cy + r); g.lineTo(x - r * 0.42, cy + r); g.lineTo(x - r * 0.42, cy); g.lineTo(x - r, cy); g.closePath(); g.fill(); }
      g.globalAlpha = 1;
    }
    // 기록 반짝임
    const now = performance.now(); ED.flash = ED.flash.filter(f => now - f.at < 220);
    for (const f of ED.flash) { g.fillStyle = f.k === 'C' ? 'rgba(255,107,154,.2)' : 'rgba(120,90,255,.2)'; g.fillRect(0, f.k === 'C' ? G.cY : G.jY, G.w, G.lh); }
    // 재생선
    g.fillStyle = '#1d1b22'; g.fillRect(G.x0 - 1, 0, 2, G.h);
    g.font = '700 11px ' + font; g.textAlign = 'left'; g.fillText((Math.round(bNow * 100) / 100).toFixed(2) + '박', G.x0 + 4, G.h - 5);
    edPreview();
  }
  // 박수 미리듣기: 재생 중 노트 자리에 관객 박수·환호 예약
  function edPreview() {
    if (!T.playing || !ED.snd) return;
    const now = tPos(), ahead = now + 0.25 * T.rate;
    while (ED.sched < ED.notes.length && bAt(ED.notes[ED.sched].b) < ahead) {
      const n = ED.notes[ED.sched++], s = bAt(n.b); if (s < now - 0.03) continue;
      const at = T.startAt + (s - T.seek) / T.rate; n.k === 'C' ? clapSnd(at, 0.55) : cheerSnd(at, 0.16);
    }
  }
  let edWasPlaying = false;
  setInterval(() => { if (T.playing && !edWasPlaying) edResched(); edWasPlaying = T.playing; }, 30);

  // 마우스 / 터치
  const cvEl = $('fceCv');
  function edHit(e) {
    const G = edGeo(), r = cvEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const bNow = beatOf(edPos()), b = bNow + (x - G.x0) / ED.ppb;
    const k = y >= G.jY ? 'J' : y >= G.cY ? 'C' : y >= G.qY ? 'Q' : null, tol = Math.max(10, ED.ppb / ED.div * 0.45);
    const near = k === 'Q' ? null : ED.notes.find(n => n.k === k && Math.abs(n.b - b) * ED.ppb < tol);
    let cue = null; if (k === 'Q') for (const c of ED.cues) if (Math.abs(c.b - b) * ED.ppb < tol && (!cue || Math.abs(c.b - b) < Math.abs(cue.b - b))) cue = c;
    return { x, y, b, k, near, cue };
  }
  cvEl.addEventListener('pointermove', e => {
    const h = edHit(e);
    if (!ED.drag) { ED.hover = h.k ? { b: snapB(h.b), k: h.k } : null; return; }
    const D = ED.drag, dx = e.clientX - D.x;
    if (Math.abs(dx) > 4) D.moved = true;
    if (D.note || D.cue) D.toB = snapB(D.b0 + dx / ED.ppb);
    else if (D.moved) { D.scrub = true; const nb = D.bAt0 - dx / ED.ppb; D.bNow = nb; T.seek = Math.max(0, Math.min(tDur(), bAt(nb))); }
  });
  cvEl.addEventListener('pointerleave', () => { ED.hover = null; });
  cvEl.addEventListener('pointerdown', e => {
    e.preventDefault(); cvEl.setPointerCapture(e.pointerId);
    const h = edHit(e);
    if (e.button === 2) return;   // 우클릭: contextmenu에서 말풍선 말 지우기
    const it = h.near || h.cue;
    ED.drag = { x: e.clientX, k: h.k, b: h.b, note: h.near && !T.playing ? h.near : null, cue: h.cue && !T.playing ? h.cue : null, b0: it ? it.b : 0, toB: it ? it.b : 0, bAt0: beatOf(edPos()), moved: false, wasPlaying: T.playing };
    if (!ED.drag.note && !ED.drag.cue && T.playing) tPause();
  });
  const edUp = e => {
    const D = ED.drag; if (!D) return; ED.drag = null;
    if (D.note && D.moved) {
      if (D.toB !== D.note.b && !ED.notes.some(n => n !== D.note && Math.abs(n.b - D.toB) < 1e-6)) { const nt = D.note; edChange(() => { nt.b = D.toB; }); }
      return;
    }
    if (D.cue && D.moved) {
      if (D.toB !== D.cue.b && !ED.cues.some(c => c !== D.cue && Math.abs(c.b - D.toB) < 1e-6)) { const c = D.cue; edCue(() => { c.b = D.toB; }); }
      return;
    }
    if (D.scrub) { tSeekTo(T.seek); if (D.wasPlaying) tPlay(); return; }
    if (D.k === 'Q') { const c = D.cue || ED.cues.find(q => Math.abs(q.b - snapB(D.b)) < 1e-6); edCueAsk(c, c ? c.b : snapB(D.b)); return; }
    if (D.k) edSet(D.note ? D.note.b : snapB(D.b), D.k);
    else if (D.wasPlaying) tPlay();
  };
  cvEl.addEventListener('pointerup', edUp); cvEl.addEventListener('pointercancel', () => { ED.drag = null; });
  cvEl.addEventListener('contextmenu', e => { e.preventDefault(); if (isTouch) return; const h = edHit(e); if (h.cue) { const c = h.cue; edCue(() => ED.cues.splice(ED.cues.indexOf(c), 1)); } });
  cvEl.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey) { ED.ppb = clamp(ED.ppb * (e.deltaY > 0 ? 0.9 : 1.1), 30, 220); edUI(); return; }
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / ED.ppb;
    tSeekTo(bAt(beatOf(edPos()) + d));
  }, { passive: false });

  // 키보드 (채보 제작기에서 팬클럽 곡일 때 game.html이 넘겨 줌)
  function edKey(e) {
    const c = e.code;
    if (e.key === ' ') { e.preventDefault(); T.playing ? tPause() : tPlay(); return; }
    if ((e.ctrlKey || e.metaKey) && c === 'KeyZ') { e.preventDefault(); return e.shiftKey ? edHist(ED.redo, ED.undo) : edHist(ED.undo, ED.redo); }
    if ((e.ctrlKey || e.metaKey) && c === 'KeyY') { e.preventDefault(); return edHist(ED.redo, ED.undo); }
    if (c === 'Backspace' && !e.ctrlKey) { e.preventDefault(); return edHist(ED.undo, ED.redo); }
    const k = c === 'KeyC' || c === 'ArrowLeft' || c === 'KeyD' ? 'C' : c === 'KeyJ' || c === 'ArrowRight' || c === 'KeyK' ? 'J' : null;
    if (k) {
      e.preventDefault(); ED.flash.push({ k, at: performance.now() });
      if (k === 'C') clapSnd(ctx.currentTime, 0.5);
      const p = T.playing ? T.seek + (audibleCtxTime(evTime(e)) - settings.offset / 1000 - T.startAt) * T.rate : edPos();
      const b = snapB(beatOf(p)), i = ED.notes.findIndex(n => Math.abs(n.b - b) < 1e-6);
      if (i >= 0 && ED.notes[i].k === k) return;
      edChange(() => { if (i >= 0) ED.notes[i].k = k; else ED.notes.push({ b, k }); });
      if (T.playing) ED.sched = Math.max(ED.sched, ED.notes.findIndex(n => bAt(n.b) > tPos() + 0.25 * T.rate) >>> 0);
      return;
    }
    if (c === 'Delete') {
      e.preventDefault(); const bN = beatOf(edPos()); let best = null;
      for (const n of ED.notes) if (Math.abs(n.b - bN) <= 1 && (!best || Math.abs(n.b - bN) < Math.abs(best.b - bN))) best = n;
      if (best) edChange(() => ED.notes.splice(ED.notes.indexOf(best), 1));
    }
  }

  // 버튼
  const bpmIn = (id, fn) => $(id).addEventListener('change', e => { const v = +e.target.value; if (!isFinite(v)) return edUI(); edChange(() => fn(v)); setTempo(ED.meta.bpm, ED.meta.phase); edUI(); });
  bpmIn('fceBpm', v => { if (v > 0) ED.meta.bpm = v; });
  bpmIn('fcePh', v => { ED.meta.phase = v / 1000; });
  $('fceDiv').addEventListener('change', e => { ED.div = +e.target.value; });
  $('fceZoom').addEventListener('input', e => { ED.ppb = +e.target.value; });
  $('fceSnd').addEventListener('click', () => { ED.snd = !ED.snd; edResched(); edUI(); });
  $('fceUndo').addEventListener('click', () => edHist(ED.undo, ED.redo));
  $('fceRedo').addEventListener('click', () => edHist(ED.redo, ED.undo));
  $('fceAuto').addEventListener('click', () => { edChange(() => { const d = autoChart(); ED.meta = { bpm: d.bpm, phase: d.phase }; ED.notes = d.notes.map(([b, k]) => ({ b, k })); }); toast(`가사에서 노트 ${ED.notes.length}개를 만들었어요`); });
  $('fceCueAuto').addEventListener('click', () => { edChange(() => { ED.cuesAuto = true; }); toast(`말풍선을 자동으로 돌렸어요 (말 ${ED.cues.length}개)`); });
  $('fceFile').addEventListener('click', async () => {
    const d = await fileChart(); if (!d) return toast('zalza/fanclub/chart.json 이 없어요');
    ED.undo.push(JSON.stringify(edData())); ED.redo = []; edApply(d); edCommit(); toast(`chart.json 노트 ${ED.notes.length}개 불러옴`);
  });
  $('fceClear').addEventListener('click', function () {
    if (!ED.notes.length) return;
    if (this.dataset.armed) { edChange(() => { ED.notes = []; }); this.textContent = '전체 삭제'; delete this.dataset.armed; return toast('모두 지웠어요 (되돌리기 가능)'); }
    this.dataset.armed = 1; this.textContent = '한 번 더 누르면 삭제';
    setTimeout(() => { delete this.dataset.armed; this.textContent = '전체 삭제'; }, 2500);
  });
  $('fceCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('fceOut').value); toast('복사했어요'); } catch (e) { $('fceOut').focus(); $('fceOut').select(); toast('선택됨 — 직접 복사하세요'); }
  });
  $('fceImport').addEventListener('click', () => {
    let d; try { d = JSON.parse($('fceOut').value); } catch (e) { return toast('형식을 읽지 못했어요 (JSON)'); }
    if (!d || !Array.isArray(d.notes)) return toast('notes 가 없어요');
    ED.undo.push(JSON.stringify(edData())); ED.redo = []; edApply(d); edCommit(); toast(`노트 ${ED.notes.length}개 불러옴`);
  });
  $('fceSave').addEventListener('click', () => {
    const txt = edOutTxt() + '\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'chart.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('chart.json 저장 — zalza/fanclub/ 에 덮어쓰면 모두에게 적용돼요');
  });
  $('fcePlay').addEventListener('click', () => { tPause(); store.set(LOCAL, edData()); enter(); });

  window.FC = { snap, tick, key, onGo, enter, F, CROWD, POSE, frogPose, ed: { open: edOpen, draw: edDraw, key: edKey, ED, autoChart } };
})();
