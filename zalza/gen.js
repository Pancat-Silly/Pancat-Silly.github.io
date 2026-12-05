// 채보 제작기 · 범용 게임 채보 (아직 안 나온 게임용)
// 이벤트 1~9(줄마다 이름, 길게 누르면 길이) + 텍스트 이벤트 + 채보 메모. game.html의 채보 제작기(T, tPlay/tPause/tSeekTo, T.grid)를 같이 씀.
// 저장: localStorage zalza.gen.<곡 id> = { ev:[[ms, '1'~'9', len?] | [ms, 'T', 글자, len?]], names:{1:'',…}, memo }
// 내보내기(JSON): { game:'범용', song, bpm, grid, swing, phaseMs, offsetMs, lanes:{번호:이름}, memo, events:[…] } / 표(탭으로 나눈 글자)
(() => {
  'use strict';
  const LANES = ['T', '1', '2', '3', '4', '5', '6', '7', '8', '9'];   // 맨 위 = 텍스트 줄
  const COL = { T: '#57534e', 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#22c55e', 5: '#14b8a6', 6: '#3b82f6', 7: '#6366f1', 8: '#a855f7', 9: '#ec4899' };
  const LEN_MIN = 200;   // 이만큼(ms) 넘게 누르고 있으면 길이 있는 이벤트
  const LH = 22;   // 줄 하나 높이(px). 보이는 줄 수만큼 타임라인 높이가 바뀜
  const D = { on: {}, ev: [], names: {}, memo: '', sel: null, undo: [], redo: [], span: 8, lenRec: true, preview: true, metro: false,
    fmt: 'json', held: {}, schedAt: -1, schedKey: '' };

  // 곡 목록: 사이트에 있는 음악 + 음악 없이(무음) + '파일 열기'로 연 음악
  let silent = null;
  const silentBuf = () => silent || (silent = ctx.createBuffer(1, 3000 * 600, 3000));   // 10분 무음
  SONGS.push(
    { id: 'gen_zalza', game: 'gen', gen: true, title: '잘자콘 음악', src: 'music/zalza.mp3' },
    { id: 'gen_zalza_remix', game: 'gen', gen: true, title: '잘자콘 Remix 음악', src: 'music/zalza_remix.mp3' },
    { id: 'gen_dude', game: 'gen', gen: true, title: 'dude 댄스 음악', src: '../sounds/apvp/dude_dance.mp3' },
    { id: 'gen_silent', game: 'gen', gen: true, title: '음악 없이 (무음 10분 · 메트로놈)', get buffer() { return silentBuf(); } });

  // ---------- 화면 ----------
  const css = document.createElement('style');
  css.textContent = `
  #genEd { display: none; }
  #scr-timing.gen #genEd { display: contents; }
  #genCv { width: 100%; height: 130px; display: block; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; touch-action: none; cursor: crosshair; }
  #genNames { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 13px; }
  #genNames label { display: inline-flex; align-items: center; gap: 3px; }
  #genNames b { display: inline-grid; place-items: center; min-width: 26px; height: 26px; padding: 0 5px; border-radius: 6px; color: #fff; font-size: 12px; cursor: pointer; user-select: none; }
  #genNames label.off b { background: #d6d3d1 !important; color: #78716c; text-decoration: line-through; }
  #genNames label.off input { display: none; }
  #genNames input { width: 92px; padding: 4px 6px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); }
  #genTxt { flex: 1; min-width: 160px; min-height: 34px; padding: 6px 8px; border-radius: 9px; border: 1px solid var(--line); background: var(--panel); }
  #genMemo, #genOut { width: 100%; font: 12px ui-monospace, Consolas, monospace; border-radius: 10px; border: 1px solid var(--line); padding: 8px; resize: vertical; user-select: text; -webkit-user-select: text; }
  #genMemo { height: 54px; font: 13px system-ui; }
  #genOut { height: 130px; }
  #genPads { display: none; gap: 5px; }
  body.touch #genPads { display: flex; }
  #genPads { flex-wrap: wrap; }
  #genPads button { flex: 1 0 9%; height: 54px; border-radius: 10px; border: none; color: #fff; font-size: 17px; font-weight: 800; touch-action: none; }
  #genPads button.down { filter: brightness(1.2); transform: scale(.96); }
  #genSelInfo { font-size: 13px; font-variant-numeric: tabular-nums; }
  #genPads button.off { display: none; }   /* 꺼 둔 줄은 넣기 버튼에서도 뺌 (키보드로 누르면 다시 켜짐) */
  body.touch #genNames b { min-width: 34px; height: 34px; font-size: 14px; }
  body.touch #genNames input, body.touch #genTxt { min-height: 40px; font-size: 16px; }
  @container (max-height: 420px) { #genPads button { height: 42px; } }`;
  document.head.appendChild(css);

  const el = document.createElement('div'); el.id = 'genEd';
  el.innerHTML = `
    <div class="tCard">
      <div class="tRow">
        <span class="tLab">✏️ 타임라인</span>
        <button class="btn small tog" id="genLen" title="길게 누르면 길이 있는 이벤트로 기록">길이 기록</button>
        <button class="btn small tog" id="genPrev" title="재생 중 이벤트 자리에서 소리 내기">이벤트 소리</button>
        <button class="btn small tog" id="genMetro" title="박마다 똑딱 (BPM이 있을 때)">메트로놈</button>
        <span class="tField"><span>보기</span><button class="btn small" id="genZoomOut" title="축소" aria-label="축소">－</button><button class="btn small" id="genZoomIn" title="확대" aria-label="확대">＋</button></span>
        <span class="muted tStat" id="genCount"></span>
      </div>
      <div id="genNames"></div>
      <canvas id="genCv" aria-label="범용 채보 타임라인"></canvas>
      <div id="genPads"></div>
      <div class="tRow genSel">
        <span id="genSelInfo" class="muted">선택 없음</span>
        <input id="genTxt" placeholder="텍스트 이벤트 내용 (T: 재생 위치에 새로)" aria-label="텍스트 이벤트 내용">
        <button class="btn small" id="genAddT">텍스트 넣기</button>
        <button class="btn small danger" id="genDel">선택 삭제</button>
      </div>
      <div class="tRow">
        <button class="btn small" id="genUndo">↶ 되돌리기</button>
        <button class="btn small" id="genRedo">↷ 다시 하기</button>
        <button class="btn small primary" id="genQuant">전체 박자 맞추기</button>
        <button class="btn small danger tEnd" id="genClear">전체 삭제</button>
      </div>
    </div>
    <details class="tCard tFold" id="genDataFold">
      <summary><span class="tLab">📋 메모 · 내보내기</span><span class="muted tSum">이벤트 설명, JSON·표로 복사·저장</span></summary>
      <textarea id="genMemo" spellcheck="false" placeholder="채보 메모: 이 게임·이벤트 설명을 적어 두면 내보내기에 같이 들어가요"></textarea>
      <div class="tRow">
        <label class="tField"><span>형식</span><select id="genFmt"><option value="json">JSON</option><option value="table">표</option></select></label>
        <button class="btn small" id="genCopy">복사</button>
        <button class="btn small" id="genImport">붙여넣은 JSON 불러오기</button>
        <button class="btn small primary" id="genSave">파일로 저장</button>
      </div>
      <textarea id="genOut" spellcheck="false" aria-label="범용 채보 데이터"></textarea>
    </details>
    <details class="tCard tFold tHelp" id="genHelpFold">
      <summary><span class="tLab">❓ 사용법</span></summary>
      <ul>
        <li>위 색 번호를 누르면 그 줄을 켜고 꺼요. 옆 칸에 이벤트 이름을 적어 두세요.</li>
        <li>재생 중 <kbd>1</kbd>~<kbd>9</kbd>(폰은 색 버튼)로 기록, 길게 누르면 길이 · <kbd>T</kbd> 텍스트 · <kbd>B</kbd> 탭 BPM</li>
        <li>타임라인 빈 칸 누르기 = 넣기, 빈 곳 끌기 = 앞뒤 이동 · 이벤트 끌기 = 옮기기(위아래로 줄 바꾸기), 오른쪽 ▸ 끌기 = 길이</li>
        <li>이벤트를 눌러 고른 뒤 '선택 삭제'(<kbd>Delete</kbd>, 우클릭) · <kbd>Alt</kbd> 누르고 끌면 박자에 안 붙음</li>
        <li><kbd>←</kbd>/<kbd>→</kbd> 이동 · <kbd>Space</kbd> 재생/정지 · <kbd>Ctrl+Z</kbd>/<kbd>Ctrl+Y</kbd></li>
      </ul>
    </details>`;
  $('tEdSlot').append(el);
  if (typeof tFoldInit === 'function') tFoldInit(el);

  // 줄 켜기/끄기: 색 번호(텍스트)를 누르면 그 줄을 타임라인에서 숨김/보임 (꺼진 줄 이벤트도 데이터엔 그대로, 꺼진 줄 키를 누르면 다시 켜짐)
  const names = $('genNames');
  const hd = document.createElement('span'); hd.className = 'muted'; hd.textContent = '줄 켜기/끄기 ·'; hd.title = '번호를 누르면 그 줄을 숨기거나 보여요'; names.appendChild(hd);
  LANES.forEach(k => {
    const l = document.createElement('label'); l.dataset.k = k;
    l.innerHTML = k === 'T' ? `<b style="background:${COL.T}" title="텍스트 줄 켜기/끄기">텍스트</b>`
      : `<b style="background:${COL[k]}" title="이벤트 ${k} 줄 켜기/끄기">${k}</b><input data-lane="${k}" placeholder="이벤트 ${k}" maxlength="24">`;
    l.querySelector('b').addEventListener('click', e => { e.preventDefault(); setOn(k, !D.on[k]); });
    names.appendChild(l);
  });
  const VIS = () => LANES.filter(k => D.on[k]);
  function setOn(k, on) {
    if (!on && VIS().length <= 1) return toast('줄을 하나는 켜 두어야 해요');
    if (on) D.on[k] = 1; else delete D.on[k];
    if (!on && D.sel && D.sel.k === k) D.sel = null;
    onUi(); save(); resize();
  }
  function onUi() {
    names.querySelectorAll('label[data-k]').forEach(l => l.classList.toggle('off', !D.on[l.dataset.k]));
    pads.querySelectorAll('button').forEach(b => b.classList.toggle('off', !D.on[b.dataset.k]));
  }
  names.addEventListener('input', e => { const k = e.target.dataset.lane; if (!k) return; D.names[k] = e.target.value.trim(); if (!D.names[k]) delete D.names[k]; out(); });
  const pads = $('genPads');
  LANES.slice(1).concat('T').forEach(k => {
    const b = document.createElement('button'); b.textContent = k === 'T' ? '텍스트' : k; b.style.background = COL[k]; b.dataset.k = k;
    if (k === 'T') b.style.flex = '1.6';
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); if (k === 'T') addText(e); else press(k, e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, e => { if (!b.classList.contains('down')) return; b.classList.remove('down'); if (k !== 'T') release(k, e); }));
    pads.appendChild(b);
  });

  // ---------- 데이터 ----------
  const key = () => 'zalza.gen.' + (T.song ? T.song.id : '');
  const clone = a => a.map(e => ({ ...e }));
  const evArr = e => e.k === 'T' ? (e.len ? [e.t, 'T', e.txt || '', e.len] : [e.t, 'T', e.txt || '']) : (e.len ? [e.t, e.k, e.len] : [e.t, e.k]);
  const sortEv = () => D.ev.sort((a, b) => a.t - b.t || LANES.indexOf(a.k) - LANES.indexOf(b.k));
  function fromArr(a) {
    const t = Math.round(+a[0]), k = String(a[1]);
    if (!isFinite(t) || !LANES.includes(k)) return null;
    if (k === 'T') return { t, k, txt: String(a[2] == null ? '' : a[2]), len: Math.max(0, Math.round(+a[3] || 0)) };
    return { t, k, len: Math.max(0, Math.round(+a[2] || 0)) };
  }
  function save() { if (T.song && T.song.gen) store.set(key(), { ev: D.ev.map(evArr), names: D.names, memo: D.memo, on: VIS() }); }
  function data() {
    const d = { game: '범용', song: T.song ? T.song.title : '' };
    if (T.grid.bpm > 0) Object.assign(d, { bpm: T.grid.bpm, grid: '1/' + T.grid.div, swing: T.grid.swing, phaseMs: T.grid.phase });
    d.offsetMs = settings.offset;
    const lanes = {}; for (let i = 1; i <= 9; i++) if (D.names[i]) lanes[i] = D.names[i];
    d.lanes = lanes; if (D.memo) d.memo = D.memo;
    d.events = D.ev.map(evArr);
    return d;
  }
  const jsonTxt = () => JSON.stringify(data()).replace(/\],\[/g, '],\n[').replace('"events":[[', '"events":[\n[');
  // 표: 번호 · 시간 · 박(BPM 있을 때, 1부터) · 마디.박(4/4) · 이벤트 · 이름/내용 · 길이
  function tableTxt() {
    const g = gridGeo(), rows = [];
    const head = [`# ${T.song ? T.song.title : ''} · 범용 채보 · 이벤트 ${D.ev.length}개` + (g ? ` · BPM ${T.grid.bpm} · 첫 박 ${T.grid.phase}ms` : '')];
    for (let i = 1; i <= 9; i++) if (D.names[i]) head.push(`# 이벤트 ${i} = ${D.names[i]}`);
    if (D.memo) D.memo.split(/\r?\n/).forEach(l => head.push('# 메모: ' + l));
    rows.push(['번호', '시간', 'ms', ...(g ? ['박', '마디.박'] : []), '이벤트', '이름/내용', '길이(ms)', ...(g ? ['길이(박)'] : [])].join('\t'));
    D.ev.forEach((e, i) => {
      const r = [i + 1, fmt(e.t / 1000), e.t];
      if (g) { const b = (e.t - T.grid.phase) / g.beat; r.push(+(b + 1).toFixed(2), `${Math.floor(b / 4) + 1}.${+((b % 4 + 4) % 4 + 1).toFixed(2)}`); }
      r.push(e.k === 'T' ? '텍스트' : e.k, e.k === 'T' ? (e.txt || '').replace(/\s+/g, ' ') : (D.names[e.k] || ''), e.len || '');
      if (g) r.push(e.len ? +(e.len / g.beat).toFixed(2) : '');
      rows.push(r.join('\t'));
    });
    return head.join('\n') + '\n' + rows.join('\n');
  }
  function out() {
    $('genOut').value = D.fmt === 'table' ? tableTxt() : jsonTxt();
    const cnt = {}; D.ev.forEach(e => (cnt[e.k] = (cnt[e.k] || 0) + 1));
    $('genCount').textContent = `이벤트 ${D.ev.length}개` + (D.ev.length ? ' (' + LANES.filter(k => cnt[k]).map(k => (k === 'T' ? '텍스트' : k) + '×' + cnt[k]).join(' ') + ')' : '');
    save(); selInfo();
  }
  function push() { D.undo.push(clone(D.ev)); if (D.undo.length > 200) D.undo.shift(); D.redo = []; }
  function undo() { const s = D.undo.pop(); if (!s) return toast('되돌릴 게 없어요'); D.redo.push(clone(D.ev)); D.ev = s; D.sel = null; out(); }
  function redo() { const s = D.redo.pop(); if (!s) return toast('다시 할 게 없어요'); D.undo.push(clone(D.ev)); D.ev = s; D.sel = null; out(); }
  function apply(d) {
    if (Array.isArray(d)) d = { events: d };
    const ev = (d.events || []).map(fromArr).filter(Boolean);
    D.ev = ev; sortEv(); D.sel = null;
    if (d.lanes && typeof d.lanes === 'object') D.names = Object.fromEntries(Object.entries(d.lanes).filter(([k, v]) => /^[1-9]$/.test(k) && v).map(([k, v]) => [k, String(v)]));
    if (d.memo != null) D.memo = String(d.memo);
    if (d.bpm > 0) T.grid.bpm = +d.bpm;
    if (d.grid) T.grid.div = +String(d.grid).split('/').pop() || T.grid.div;
    if (d.swing) T.grid.swing = +d.swing;
    if (d.phaseMs != null) T.grid.phase = Math.round(+d.phaseMs);
    D.ev.forEach(e => (D.on[e.k] = 1));   // 불러온 이벤트가 있는 줄은 켬
    gSave(); gRender(); fillNames(); onUi(); out(); resize();
  }
  function fillNames() {
    names.querySelectorAll('input').forEach(i => (i.value = D.names[i.dataset.lane] || ''));
    $('genMemo').value = D.memo || '';
  }
  function open() {
    const s = store.get(key(), null) || {};
    D.ev = (s.ev || []).map(fromArr).filter(Boolean); sortEv();
    D.names = s.names || {}; D.memo = s.memo || ''; D.sel = null; D.undo = []; D.redo = []; D.held = {};
    // 켜진 줄: 저장된 것, 없으면 텍스트·1~4 + 이벤트나 이름이 있는 줄
    D.on = {};
    if (Array.isArray(s.on) && s.on.length) s.on.forEach(k => LANES.includes(k) && (D.on[k] = 1));
    else { ['T', '1', '2', '3', '4'].forEach(k => (D.on[k] = 1)); D.ev.forEach(e => (D.on[e.k] = 1)); Object.keys(D.names).forEach(k => (D.on[k] = 1)); }
    fillNames(); onUi(); ui(); out(); resize();
  }
  function ui() {
    $('genLen').classList.toggle('on', D.lenRec); $('genPrev').classList.toggle('on', D.preview); $('genMetro').classList.toggle('on', D.metro);
    $('genFmt').value = D.fmt;
  }

  // ---------- 기록 ----------
  const snapOn = () => T.grid.snap && gridGeo();
  // 입력 순간 들리던 음악 위치 - 보정값 (ms). 멈춰 있으면 재생 위치
  const msAt = e => Math.round(T.playing ? (T.seek + (audibleCtxTime(evTime(e)) - settings.offset / 1000 - T.startAt) * T.rate) * 1000 : T.seek * 1000);
  function press(k, e) {
    if (!D.on[k]) setOn(k, true);
    if (D.preview) beep(ctx.currentTime, k);
    let t = Math.max(0, msAt(e)); const raw = t; if (snapOn()) t = snapMs(t);
    if (D.ev.some(x => x.k === k && Math.abs(x.t - t) < 20)) return;
    push(); const ev = { t, k, len: 0 }; D.ev.push(ev); sortEv(); D.sel = ev;
    if (T.playing) D.held[k] = { ev, raw };
    out();
  }
  function release(k, e) {
    const h = D.held[k]; delete D.held[k]; if (!h || !T.playing || !D.lenRec) return;
    let end = msAt(e); if (end - h.raw < LEN_MIN) return;
    if (snapOn()) end = snapMs(end);
    h.ev.len = Math.max(0, end - h.ev.t); out();
  }
  function addText(e) {
    if (!D.on.T) setOn('T', true);
    const t = Math.max(0, snapOn() ? snapMs(msAt(e)) : msAt(e));
    push(); const ev = { t, k: 'T', txt: '', len: 0 }; D.ev.push(ev); sortEv(); D.sel = ev; out();
    const inp = $('genTxt'); inp.value = ''; inp.focus({ preventScroll: true });
  }
  function del(ev) { if (!ev) return; push(); D.ev.splice(D.ev.indexOf(ev), 1); if (D.sel === ev) D.sel = null; out(); }
  function selInfo() {
    const e = D.sel, inp = $('genTxt');
    if (!e || !D.ev.includes(e)) { D.sel = null; $('genSelInfo').textContent = '선택 없음'; if (document.activeElement !== inp) inp.value = ''; return; }
    const g = gridGeo(), b = g ? ` · ${+((e.t - T.grid.phase) / g.beat + 1).toFixed(2)}박` : '';
    $('genSelInfo').textContent = `선택: ${e.k === 'T' ? '텍스트' : e.k + (D.names[e.k] ? ' ' + D.names[e.k] : '')} · ${fmt(e.t / 1000)}${b}${e.len ? ` · 길이 ${e.len}ms` : ''}`;
    if (document.activeElement !== inp) inp.value = e.k === 'T' ? e.txt || '' : '';
  }
  $('genTxt').addEventListener('focus', function () { this._snap = false; });
  $('genTxt').addEventListener('input', function () {
    const e = D.sel;
    if (!e || e.k !== 'T') return;   // 선택이 텍스트가 아니면 '텍스트 넣기'를 누를 때 이 내용으로 새로 만듦
    if (!this._snap) { push(); this._snap = true; }
    e.txt = this.value; out();
  });
  $('genTxt').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); } });
  $('genAddT').addEventListener('click', e => {
    const txt = $('genTxt').value;
    addText(e); if (txt && !(D.sel && D.sel.txt)) { D.sel.txt = txt; $('genTxt').value = txt; out(); }
  });
  $('genDel').addEventListener('click', () => (D.sel ? del(D.sel) : toast('선택된 이벤트가 없어요')));
  $('genUndo').addEventListener('click', undo);
  $('genRedo').addEventListener('click', redo);
  $('genLen').addEventListener('click', () => { D.lenRec = !D.lenRec; ui(); });
  $('genPrev').addEventListener('click', () => { D.preview = !D.preview; ui(); });
  $('genMetro').addEventListener('click', () => { if (!D.metro && !gridGeo()) return toast('BPM을 먼저 넣으세요'); D.metro = !D.metro; ui(); });
  $('genZoomIn').addEventListener('click', () => { D.span = Math.max(2, D.span / 1.5); });
  $('genZoomOut').addEventListener('click', () => { D.span = Math.min(40, D.span * 1.5); });
  $('genFmt').addEventListener('change', e => { D.fmt = e.target.value; out(); });
  $('genMemo').addEventListener('input', e => { D.memo = e.target.value; out(); });
  $('genQuant').addEventListener('click', () => {
    if (!gridGeo()) return toast('BPM을 먼저 넣으세요');
    if (!D.ev.length) return toast('맞출 이벤트가 없어요');
    push(); let moved = 0;
    D.ev.forEach(e => {
      const t = snapMs(e.t), end = e.len ? snapMs(e.t + e.len) : 0;
      if (t !== e.t) moved++; e.len = e.len ? Math.max(0, end - t) : 0; e.t = t;
    });
    const seen = new Set(), before = D.ev.length;
    D.ev = D.ev.filter(e => { const k = e.t + e.k + (e.txt || ''); if (seen.has(k)) return false; seen.add(k); return true; });
    sortEv(); out(); toast(`박자 맞춤 · ${moved}개 옮김${before - D.ev.length ? ` · 겹친 것 ${before - D.ev.length}개 합침` : ''}`);
  });
  $('genClear').addEventListener('click', function () {
    if (!D.ev.length) return;
    if (this.dataset.armed) { push(); D.ev = []; D.sel = null; out(); this.textContent = '전체 삭제'; delete this.dataset.armed; toast('이벤트를 모두 지웠어요 (되돌리기 가능)'); return; }
    this.dataset.armed = 1; this.textContent = '한 번 더 누르면 삭제';
    setTimeout(() => { delete this.dataset.armed; this.textContent = '전체 삭제'; }, 2500);
  });
  $('genCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('genOut').value); toast(D.fmt === 'table' ? '표를 복사했어요' : 'JSON을 복사했어요'); }
    catch (e) { $('genOut').focus(); $('genOut').select(); toast('선택됨 — 직접 복사하세요'); }
  });
  $('genImport').addEventListener('click', () => {
    try { const d = JSON.parse($('genOut').value); push(); apply(d); toast(`이벤트 ${D.ev.length}개 불러옴`); }
    catch (e) { toast('JSON 형식을 읽지 못했어요 (내보내기를 JSON으로 두고 붙여넣으세요)'); }
  });
  $('genSave').addEventListener('click', () => {
    const tab = D.fmt === 'table', txt = tab ? tableTxt() : JSON.stringify(data(), null, 1);
    const a = document.createElement('a'), name = (T.song ? T.song.title : 'chart').replace(/[\\/:*?"<>|]/g, '_');
    a.href = URL.createObjectURL(new Blob([txt], { type: tab ? 'text/tab-separated-values' : 'application/json' }));
    a.download = `범용채보_${name}.${tab ? 'tsv' : 'json'}`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  // ---------- 소리 (이벤트 미리듣기 · 메트로놈) ----------
  function beep(t, k) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = k === 'T' ? 'sine' : 'triangle';
    o.frequency.value = k === 'T' ? 2200 : 440 * Math.pow(2, (+k - 1) * 2 / 12);
    g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g).connect(sfxGain); o.start(t); track(o, t + 0.08);
  }
  setInterval(() => {
    if (screen !== 'timing' || !T.song || !T.song.gen || !T.playing) { D.schedAt = -1; return; }
    const k = T.startAt + ':' + T.seek + ':' + T.rate;
    const now = tPos() * 1000, ahead = now + 200 * T.rate;
    if (D.schedKey !== k || D.schedAt < 0) { D.schedKey = k; D.schedAt = now; }
    const from = D.schedAt, at = ms => T.startAt + (ms / 1000 - T.seek) / T.rate;
    if (D.preview) for (const e of D.ev) if (e.t >= from && e.t < ahead && !D.held[e.k]) beep(at(e.t), e.k);
    const g = gridGeo();
    if (D.metro && g) {
      for (let i = Math.ceil((from - T.grid.phase) / g.beat); T.grid.phase + i * g.beat < ahead; i++) {
        const ms = T.grid.phase + i * g.beat; if (ms >= from && ms >= 0) stick(at(ms), ((i % 4) + 4) % 4 === 0);
      }
    }
    D.schedAt = ahead;
  }, 25);

  // ---------- 타임라인 ----------
  const cv = $('genCv'), LW = 78, RULER = 16;
  function resize() { cv.style.height = RULER + VIS().length * LH + 2 + 'px'; const dpr = devicePixelRatio || 1; cv.width = Math.max(1, cv.clientWidth * dpr); cv.height = Math.max(1, cv.clientHeight * dpr); }
  window.addEventListener('resize', () => { if (T.song && T.song.gen) resize(); });
  function geo() {
    const vis = VIS(), w = cv.clientWidth, h = cv.clientHeight, lh = (h - RULER) / vis.length;
    const px = (w - LW) / D.span, x0 = LW + (w - LW) * 0.25, pos = tPosAudible();
    return { vis, w, h, lh, px, x0, pos, X: s => x0 + (s - pos) * px, S: x => pos + (x - x0) / px, laneY: i => RULER + i * lh };
  }
  function evBox(e, G) {
    const i = G.vis.indexOf(e.k), x = G.X(e.t / 1000), xe = e.len ? G.X((e.t + e.len) / 1000) : x;
    return { x, xe: Math.max(xe, x + 5), y: G.laneY(i) + 2, h: G.lh - 4 };
  }
  function draw() {
    if (cv.width !== Math.round(cv.clientWidth * (devicePixelRatio || 1)) || cv.height !== Math.round(cv.clientHeight * (devicePixelRatio || 1))) resize();
    const g = cv.getContext('2d'), dpr = devicePixelRatio || 1, G = geo();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, G.w, G.h);
    const s0 = G.S(LW), s1 = G.S(G.w);
    // 줄 배경
    G.vis.forEach((k, i) => {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,.025)' : 'rgba(0,0,0,0)'; g.fillRect(LW, G.laneY(i), G.w - LW, G.lh);
    });
    // 박자 그리드 / 초 눈금
    const gg = gridGeo();
    g.save(); g.beginPath(); g.rect(LW, 0, G.w - LW, G.h); g.clip();
    if (gg) {
      const p0 = Math.floor((s0 * 1000 - T.grid.phase) / gg.pair) - 1;
      for (let p = p0; T.grid.phase + p * gg.pair <= s1 * 1000; p++) {
        const sub = [];
        for (let c = 0; c < gg.pair - 1e-6; c += gg.cell) sub.push(c);
        if (gg.sw !== 0.5 && sub.length === 2) sub[1] = gg.sw * gg.pair;
        for (const c of sub) {
          const ms = T.grid.phase + p * gg.pair + c, bi = (ms - T.grid.phase) / gg.beat, on = Math.abs(bi - Math.round(bi)) < 1e-6;
          const bar = on && ((Math.round(bi) % 4) + 4) % 4 === 0;
          g.strokeStyle = bar ? '#b8b0a4' : on ? '#d6d0c6' : '#eeeae3';
          g.beginPath(); g.moveTo(G.X(ms / 1000), RULER); g.lineTo(G.X(ms / 1000), G.h); g.stroke();
          if (bar && G.X(ms / 1000) > LW) { g.fillStyle = '#9a948b'; g.font = '10px system-ui'; g.fillText(Math.round(bi) / 4 + 1, G.X(ms / 1000) + 2, 11); }
        }
      }
    }
    g.fillStyle = '#77737f'; g.font = '10px system-ui';
    const step = D.span > 16 ? 5 : D.span > 6 ? 1 : 0.5;
    for (let s = Math.ceil(s0 / step) * step; s <= s1; s += step) {
      g.fillStyle = '#e2ded7'; g.fillRect(G.X(s), RULER - 4, 1, 4);
      if (!gg && s >= 0) { g.fillStyle = '#77737f'; g.fillText(step < 1 ? s.toFixed(1) + 's' : fmtShort(s), G.X(s) + 2, 11); }
    }
    if (gg) { g.fillStyle = '#77737f'; g.textAlign = 'right'; g.fillText(fmtShort(Math.max(0, G.pos)), G.w - 4, 11); g.textAlign = 'left'; }
    // 이벤트
    for (const e of D.ev) {
      if (!D.on[e.k]) continue;
      const s = e.t / 1000; if ((e.t + e.len) / 1000 < s0 - 0.05 || s > s1) continue;
      const b = evBox(e, G), sel = e === D.sel;
      g.fillStyle = COL[e.k]; g.globalAlpha = e.len ? 0.75 : 1;
      g.beginPath(); g.roundRect ? g.roundRect(b.x - 3, b.y, b.xe - b.x + 6, b.h, 4) : g.rect(b.x - 3, b.y, b.xe - b.x + 6, b.h); g.fill();
      g.globalAlpha = 1;
      if (e.len) { g.fillStyle = COL[e.k]; g.fillRect(b.x - 3, b.y, 6, b.h); }
      if (e.k === 'T') {
        g.fillStyle = '#fff'; g.font = 'bold 11px system-ui';
        const txt = e.txt || '(빈 텍스트)', tw = Math.min(220, g.measureText(txt).width + 8);
        if (!e.len || b.xe - b.x < tw) { g.fillStyle = COL.T; g.beginPath(); g.roundRect ? g.roundRect(b.x - 3, b.y, tw, b.h, 4) : g.rect(b.x - 3, b.y, tw, b.h); g.fill(); g.fillStyle = '#fff'; }
        g.save(); g.beginPath(); g.rect(b.x - 3, b.y, Math.max(tw, b.xe - b.x), b.h); g.clip();
        g.fillText(txt, b.x + 1, b.y + b.h / 2 + 4); g.restore();
      }
      if (sel) {
        g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(b.x - 4, b.y - 1, b.xe - b.x + 8, b.h + 2); g.lineWidth = 1;
        g.fillStyle = '#111'; g.beginPath(); g.moveTo(b.xe + 5, b.y + 2); g.lineTo(b.xe + 12, b.y + b.h / 2); g.lineTo(b.xe + 5, b.y + b.h - 2); g.fill();   // ▸ 길이 손잡이
      }
    }
    g.restore();
    // 줄 이름
    g.fillStyle = '#fff'; g.fillRect(0, 0, LW, G.h);
    G.vis.forEach((k, i) => {
      const y = G.laneY(i);
      g.fillStyle = COL[k]; g.fillRect(4, y + 3, 4, G.lh - 6);
      g.fillStyle = '#1d1b22'; g.font = (G.lh > 17 ? 12 : 10) + 'px system-ui';
      const nm = k === 'T' ? '텍스트' : k + (D.names[k] ? ' ' + D.names[k] : '');
      g.save(); g.beginPath(); g.rect(0, y, LW - 4, G.lh); g.clip(); g.fillText(nm, 12, y + G.lh / 2 + 4); g.restore();
    });
    g.strokeStyle = '#e2ded7'; g.beginPath(); g.moveTo(LW + 0.5, 0); g.lineTo(LW + 0.5, G.h); g.stroke();
    // 누르고 있는 키 (길이 기록 중)
    for (const k in D.held) { const i = G.vis.indexOf(k); if (i < 0) continue; g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(LW, G.laneY(i), G.w - LW, G.lh); }
    // 재생선
    g.fillStyle = '#1d1b22'; g.fillRect(G.x0 - 1, 0, 2, G.h);
  }

  // 마우스/터치: 이벤트 누르기 = 선택+옮기기, ▸ = 길이, 빈 칸 누르기 = 넣기, 빈 곳 끌기 = 앞뒤 이동
  let drag = null;
  const snapT = (ms, e) => (gridGeo() && !e.altKey ? snapMs(ms) : Math.round(ms));
  function hit(x, y, G) {
    if (D.sel && D.ev.includes(D.sel)) { const b = evBox(D.sel, G); if (x >= b.xe + 2 && x <= b.xe + 16 && y >= b.y - 2 && y <= b.y + b.h + 2) return { ev: D.sel, mode: 'len' }; }
    for (let i = D.ev.length - 1; i >= 0; i--) {
      const e = D.ev[i]; if (!D.on[e.k]) continue;
      const b = evBox(e, G), tw = e.k === 'T' ? 60 : 0;
      if (y >= b.y && y <= b.y + b.h && x >= b.x - 6 && x <= Math.max(b.xe + 4, b.x + tw)) return { ev: e, mode: 'move' };
    }
    return null;
  }
  const laneAt = (y, G) => G.vis[Math.max(0, Math.min(G.vis.length - 1, Math.floor((y - RULER) / G.lh)))];
  cv.addEventListener('pointerdown', e => {
    if (e.button === 2) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, G = geo();
    if (x < LW) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const h = hit(x, y, G);
    drag = { x0: e.clientX, y0: e.clientY, moved: false, G, h, snap: clone(D.ev), pos: T.seek, wasSel: h && h.ev === D.sel };
    if (h) { D.sel = h.ev; drag.t = h.ev.t; drag.len = h.ev.len; drag.k = h.ev.k; selInfo(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const G = drag.G, h = drag.h;
    if (h && h.mode === 'move') {
      h.ev.t = Math.max(0, snapT(drag.t + dx / G.px * 1000, e));
      if (h.ev.k !== 'T') { const r = cv.getBoundingClientRect(), k = laneAt(e.clientY - r.top, G); if (k !== 'T') h.ev.k = k; }
      sortEv(); selInfo();
    } else if (h && h.mode === 'len') {
      const end = snapT(drag.t + drag.len + dx / G.px * 1000, e); h.ev.len = Math.max(0, end - h.ev.t); selInfo();
    } else if (!T.playing) {
      T.seek = Math.max(0, Math.min(tDur(), drag.pos - dx / G.px));
    }
  });
  function up(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.h) {
      if (d.moved) { D.undo.push(d.snap); D.redo = []; out(); }
      else if (d.wasSel && d.h.ev.k === 'T') $('genTxt').focus({ preventScroll: true });
      return;
    }
    if (d.moved) { if (T.playing) return; tSeekTo(T.seek); return; }
    if (e.type === 'pointercancel') return;
    // 빈 칸 누르기: 그 줄·그 시각에 넣기
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, G = geo();
    if (y < RULER) { tSeekTo(G.S(x)); return; }   // 맨 위 눈금 = 그 위치로 이동
    const k = laneAt(y, G), t = Math.max(0, snapT(G.S(x) * 1000, e));
    if (D.sel) { D.sel = null; }
    push(); const ev = { t, k, len: 0 }; if (k === 'T') ev.txt = '';
    D.ev.push(ev); sortEv(); D.sel = ev; out();
    if (D.preview) beep(ctx.currentTime, k);
    if (k === 'T') { $('genTxt').value = ''; $('genTxt').focus({ preventScroll: true }); }
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect(), h = hit(e.clientX - r.left, e.clientY - r.top, geo());
    if (h) del(h.ev);
  });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey) { D.span = Math.max(2, Math.min(40, D.span * (e.deltaY > 0 ? 1.2 : 1 / 1.2))); return; }
    tSeekTo(tPos() + (e.deltaY + e.deltaX) / 100 * D.span * 0.08);
  }, { passive: false });

  // ---------- 키보드 (game.html keydown → GEN.key) ----------
  const digit = e => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); return m ? m[1] : null; };
  function keyDown(e) {
    const k = digit(e);
    if (k && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); press(k, e); return; }
    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (e.code === 'KeyY') { e.preventDefault(); redo(); }
      return;
    }
    if (e.code === 'KeyT') { e.preventDefault(); addText(e); }
    else if (e.code === 'KeyB') { e.preventDefault(); gTapIn(e); }   // 탭 BPM (game.html)
    else if (e.key === ' ') { e.preventDefault(); T.playing ? tPause() : tPlay(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); D.sel ? del(D.sel) : toast('선택된 이벤트가 없어요'); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); const g = gridGeo(), st = e.shiftKey ? 5 : g ? g.beat / 1000 : 0.5;
      tSeekTo(tPos() + (e.key === 'ArrowRight' ? st : -st));
    }
    else if (e.key === '+' || e.key === '=') D.span = Math.max(2, D.span / 1.5);
    else if (e.key === '-') D.span = Math.min(40, D.span * 1.5);
  }
  window.addEventListener('keyup', e => {
    if (screen !== 'timing' || !T.song || !T.song.gen) return;
    const k = digit(e); if (k) release(k, e);
  });

  window.GEN = { open, draw, key: keyDown, D, data, tableTxt };
})();
