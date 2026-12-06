// 빡따빡 장면(scene): 그림·글자·상자 레이어를 키프레임으로 움직이고, 시간에 맞춰 소리·흔들기·번쩍 이벤트 — 인트로·튜토리얼(tut.js)이 같이 씀
// 장면 = { dur(초), bg, loop, layers: [레이어], events: [이벤트] } · 무대 960×540, 좌표는 레이어 가운데
//   레이어 = { id, type: 'img'|'text'|'box', name, src(그림 dataURL), w, h(그림·상자 크기), text, size, color, weight, stroke(글자 테두리), radius,
//             bw, bc(상자 테두리 두께·색), cells: [{ x, y, w, h, n }] + sheet: { W, H } (그림 한 장에 여러 모습이 든 것: 키의 f = 모습 번호, 바뀌는 건 순간),
//             keys: [{ t, x, y, s(배), r(도), o(0~1), f?(모습), e(이 키로 오는 움직임: line/smooth/out/back/step) }] }
//   이벤트 = { t, type: 'snd', snd: 'jingle'|'boom'|'clap'|'ding'|'drum'|'whoosh'|'file', src?, name? } | { t, type: 'shake', p(세기) } | { t, type: 'flash', c(색) }
// SCN.mount(요소, 장면) → { render(t), update(t) (지난 시각부터 t까지의 소리 이벤트도 냄), reset(t), squish(레이어 id) (잠깐 아래로 눌렸다 돌아옴 — 대사 한 글자마다) }
// SCN.editor(요소, 장면, { onChange, marks, audio, audioAt, lockDur, noLoop, kit, evTypes, overlay }) → 편집 화면 (무대에서 끌어 옮기기 = 지금 시각에 키, 타임라인에서 키·이벤트 끌기/우클릭 삭제)
//   evTypes = { 종류: { name, color, glyph, make(t, 장면) → 이벤트 값, len(e) → 막대 길이(초), props(e) → HTML(data-c="칸" 입력 · data-cb="동작" 버튼), act(동작, e), fix(e, 장면) } }
//     → 타임라인 '🎯 트리거' 줄에 따로 놓이는 이벤트 (튜토리얼의 대사·연습). 장면 재생(mount)은 이 이벤트를 무시하고, 쓰는 쪽(tut.js)이 직접 처리
//   audioAt(시각) → [{ buf, at(장면 시각), off(소리 안 시작 위치), dur }] : 미리보기 재생 때 같이 틀 소리 · onPlay(시각, 그 시각이 울리는 ctx 시각) → 멈출 때 부를 함수
//   overlay(t, 무대 안쪽 요소, mount, 재생 중?) : 무대 위에 덧그리기 · onSel(고른 이벤트 | null) : 속성 칸을 다시 그릴 때마다
//   돌려주는 것: { stop, redraw, t, snap(), commit(snap) } — 바깥에서 장면을 고칠 때 b = snap() → 고침 → commit(b) (되돌리기에 들어감)
(() => {
  const W = 960, H = 540;
  const EASE = {
    line: u => u, smooth: u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, out: u => 1 - Math.pow(1 - u, 3),
    back: u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }, step: u => u < 1 ? 0 : 1,
  };
  const EASE_NAME = { smooth: '부드럽게', line: '일정하게', out: '빠르게→느리게', back: '튕기며', step: '순간이동' };
  const SND_NAME = { jingle: '징글', boom: '쾅', clap: '박수', ding: '띵', drum: '북', whoosh: '휙', file: '내 소리 파일' };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = v => Math.round(v * 100) / 100;

  // ---- 값 계산 ----
  function frameAt(L, t) { let f = 0; L.keys.forEach((k, i) => { if ((i === 0 || k.t <= t + 1e-6) && k.f != null) f = k.f; }); return f; }
  function at(L, t) { const v = at0(L, t); return L.cells ? Object.assign({}, v, { f: frameAt(L, t) }) : v; }
  function at0(L, t) {
    const ks = L.keys; if (!ks.length) return { x: W / 2, y: H / 2, s: 1, r: 0, o: 1 };
    if (t <= ks[0].t) return ks[0];
    for (let i = 1; i < ks.length; i++) {
      const b = ks[i]; if (t > b.t) continue;
      const a = ks[i - 1], u = (EASE[b.e] || EASE.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t));
      const m = k => a[k] + (b[k] - a[k]) * u;
      return { x: m('x'), y: m('y'), s: m('s'), r: m('r'), o: clamp(m('o'), 0, 1) };
    }
    return ks[ks.length - 1];
  }
  const sortKeys = L => L.keys.sort((a, b) => a.t - b.t);
  function blank(dur) { return { dur: dur || 3, bg: '#1d1b22', loop: false, layers: [], events: [] }; }

  // ---- 소리 ----
  const fileBufs = {};
  function fileBuf(src) { return fileBufs[src] || (fileBufs[src] = fetch(src).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => null)); }
  function osc(t, f, type, v, d, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(sfxGain); o.start(t); o.stop(t + d + 0.05);
  }
  function nz(t, type, fq, v, d, f2) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(); f.type = type; f.frequency.setValueAtTime(fq, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(f).connect(g).connect(sfxGain); s.start(t); s.stop(t + d + 0.02);
  }
  function sound(ev, t) {
    t = t || ctx.currentTime; const k = ev.snd;
    if (k === 'jingle') [72, 76, 79, 84].forEach((m, i) => osc(t + i * 0.11, 440 * Math.pow(2, (m - 69) / 12), 'triangle', 0.25, 0.5));
    else if (k === 'boom') { osc(t, 120, 'sine', 0.9, 0.45, 38); nz(t, 'lowpass', 900, 0.6, 0.25); }
    else if (k === 'clap') { nz(t, 'bandpass', 1500, 0.7, 0.13); nz(t + 0.012, 'bandpass', 1500, 0.4, 0.1); }
    else if (k === 'ding') { osc(t, 1568, 'sine', 0.3, 0.9); osc(t, 3136, 'sine', 0.06, 0.5); }
    else if (k === 'drum') kick(t);
    else if (k === 'whoosh') nz(t, 'bandpass', 400, 0.45, 0.4, 4000);
    else if (k === 'file' && ev.src) fileBuf(ev.src).then(b => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(sfxGain); s.start(Math.max(t, ctx.currentTime)); });
  }

  // ---- 그리기 ----
  function mount(host, scene) {
    host.classList.add('scHost');
    host.innerHTML = '<div class="scIn"><div class="scLs"></div><div class="scFl"></div></div>';
    const inn = host.firstChild, ls = inn.firstChild, fl = inn.lastChild, els = new Map(), sq = new Map(), SQ = 0.13;
    let prev = null;
    function sync() {   // 레이어 DOM을 장면과 맞춤 (순서 = 그리는 순서)
      const ids = new Set(scene.layers.map(L => L.id));
      for (const [id, el] of els) if (!ids.has(id)) { el.remove(); els.delete(id); }
      scene.layers.forEach(L => {
        let el = els.get(L.id);
        const sig = [L.type, L.src, L.text, L.size, L.color, L.weight, L.stroke, L.w, L.h, L.radius, L.bw, L.bc, !!L.cells, L.font].join('|');
        if (!el) { el = document.createElement('div'); el.className = 'scL'; el.dataset.id = L.id; els.set(L.id, el); }
        if (el._sig !== sig) {
          el._sig = sig;
          if (L.type === 'img' && L.cells) el.innerHTML = `<div class="scSp" style="width:${L.w}px;height:${L.h}px;background-image:url('${L.src}')"></div>`;
          else if (L.type === 'img') el.innerHTML = `<img src="${L.src}" style="width:${L.w}px;height:${L.h}px" draggable="false" alt="">`;
          else if (L.type === 'text') {
            const sc = L.stroke ? `text-shadow:${[[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([a, b]) => `${a}px ${b}px 0 ${L.stroke}`).join(',')};` : '';
            el.innerHTML = `<div class="scT" style="font-size:${L.size}px;color:${L.color};font-weight:${L.weight};${L.font ? `font-family:${esc(L.font)};` : ''}${sc}">${esc(L.text)}</div>`;
          } else el.innerHTML = `<div style="width:${L.w}px;height:${L.h}px;box-sizing:border-box;background:${L.color};border-radius:${L.radius || 0}px;${L.bw ? `border:${L.bw}px solid ${L.bc || '#000'}` : ''}"></div>`;
        }
      });
      scene.layers.forEach((L, i) => { const el = els.get(L.id); if (ls.children[i] !== el) ls.insertBefore(el, ls.children[i] || null); });
    }
    function render(t) {
      const k = (host.clientWidth || W) / W; inn.style.transform = `scale(${k})`;
      host.style.background = scene.bg;
      sync();
      for (const L of scene.layers) {
        const v = at(L, t), el = els.get(L.id);
        let tf = `translate(${v.x}px, ${v.y}px) translate(-50%, -50%) rotate(${v.r}deg) scale(${v.s})`;
        const q = sq.get(L.id);
        if (q != null) {   // squish: 아래를 붙인 채 납작해졌다가 돌아옴
          const d = (performance.now() - q) / 1000;
          if (d < SQ) { const u = 1 - d / SQ, sx = 1 + 0.07 * u, sy = 1 - 0.12 * u; tf += ` translateY(${(el.offsetHeight * (1 - sy) / 2).toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`; }
          else sq.delete(L.id);
        }
        el.style.transform = tf;
        el.style.opacity = v.o;
        if (L.cells && el.firstChild) {   // 모습(프레임): 그림 한 장 안의 칸
          const c = L.cells[clamp(v.f | 0, 0, L.cells.length - 1)], kx = L.w / c.w, ky = L.h / c.h, sh = L.sheet || { W: c.w, H: c.h };
          const bs = `${sh.W * kx}px ${sh.H * ky}px`, bp = `${-c.x * kx}px ${-c.y * ky}px`;
          if (el._bp !== bp + bs) { el._bp = bp + bs; el.firstChild.style.backgroundSize = bs; el.firstChild.style.backgroundPosition = bp; }
        }
      }
      let sx = 0, sy = 0, fo = 0, fc = '#fff';
      for (const e of scene.events) {
        const d = t - e.t; if (d < 0) continue;
        if (e.type === 'shake' && d < 0.4) { const a = (e.p || 1) * 14 * (1 - d / 0.4); sx += Math.sin(d * 90) * a; sy += Math.cos(d * 77) * a * 0.7; }
        if (e.type === 'flash' && d < 0.45 && 1 - d / 0.45 > fo) { fo = 1 - d / 0.45; fc = e.c || '#fff'; }
      }
      ls.style.transform = sx || sy ? `translate(${sx}px, ${sy}px)` : '';
      fl.style.opacity = fo; fl.style.background = fc;
    }
    function update(t, audioT) {   // 재생: 지난 시각 이후 지나간 소리 이벤트를 냄
      if (prev != null && t >= prev) for (const e of scene.events) if (e.type === 'snd' && e.t > prev && e.t <= t) sound(e, audioT);
      prev = t; render(t);
    }
    return { render, update, reset(t) { prev = t == null ? null : t; }, squish(id) { if (id) sq.set(id, performance.now()); }, host, els, inn, setScene(s) { scene = s; } };
  }

  // ================= 편집 화면 =================
  const css = `
  .scHost { position: relative; aspect-ratio: 16 / 9; overflow: hidden; width: 100%; }
  .scIn { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; }
  .scLs { position: absolute; inset: 0; }
  .scL { position: absolute; left: 0; top: 0; transform-origin: 50% 50%; will-change: transform; }
  .scL img { display: block; pointer-events: none; }
  .scSp { background-repeat: no-repeat; pointer-events: none; }
  .scT { white-space: pre; line-height: 1.15; text-align: center; font-family: var(--font); }
  .scFl { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
  .scE { display: flex; flex-direction: column; gap: 8px; }
  .scBar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .scBar label { display: flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; }
  .scBar input[type=number] { width: 64px; font: inherit; font-size: 14px; border: 1px solid var(--line); border-radius: 8px; padding: 3px 5px; }
  .scTime { font-variant-numeric: tabular-nums; font-weight: 800; min-width: 104px; }
  .scMain { display: grid; grid-template-columns: minmax(280px, 1fr) 250px; gap: 10px; align-items: start; }
  @media (max-width: 760px) { .scMain { grid-template-columns: 1fr; } }
  .scMain .scHost { border-radius: 10px; border: 2px solid var(--line); touch-action: none; }
  .scMain .scL { cursor: grab; }
  .scMain .scL.sel { outline: 3px dashed #ff3da0; outline-offset: 4px; }
  .scProps { display: flex; flex-direction: column; gap: 6px; font-size: 13px; background: #f6f4f0; border-radius: 10px; padding: 8px; }
  .scProps h4 { margin: 0; font-size: 14px; }
  .scProps label { display: flex; align-items: center; gap: 6px; font-weight: 700; flex-wrap: wrap; }
  .scProps label > span { min-width: 44px; }
  .scProps input[type=number] { width: 62px; font: inherit; font-size: 13px; border: 1px solid var(--line); border-radius: 6px; padding: 2px 4px; }
  .scProps input[type=text], .scProps textarea, .scProps select { font: inherit; font-size: 13px; border: 1px solid var(--line); border-radius: 6px; padding: 3px 5px; user-select: text; -webkit-user-select: text; }
  .scProps textarea { width: 100%; box-sizing: border-box; min-height: 40px; resize: vertical; }
  .scProps .row { display: flex; flex-wrap: wrap; gap: 4px; }
  .scProps .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; }
  .scProps .grid label { flex-wrap: nowrap; gap: 3px; } .scProps .grid label > span { min-width: 28px; } .scProps .grid input[type=number] { width: 52px; } .scProps .grid select { max-width: 96px; }
  .scProps .muted { font-size: 12px; }
  .scMq { position: absolute; border: 2px dashed #ff3da0; background: #ff3da022; pointer-events: none; z-index: 5; }
  .scMq[hidden] { display: none; }
  .scTl { width: 100%; height: 150px; border-radius: 10px; background: #1d1b22; touch-action: none; display: block; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function readImg(file) {   // 그림 → dataURL (가로세로 1024px 이하로 줄임, GIF는 움직임 유지하려고 그대로(1.5MB까지))
    return new Promise((res, rej) => {
      if (file.type === 'image/gif' && file.size < 1.5e6) { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => res({ src: fr.result, w: im.width, h: im.height }); im.src = fr.result; }; fr.readAsDataURL(file); return; }
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1024 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        let src = cv.toDataURL('image/webp', 0.85); if (!src.startsWith('data:image/webp')) src = cv.toDataURL('image/png');
        res({ src, w: cv.width, h: cv.height });
      };
      im.onerror = rej; im.src = url;
    });
  }
  const pick = accept => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });

  function editor(host, scene, o) {
    o = o || {};
    const S = { t: 0, sel: null, selEv: null, playing: false, raf: 0, undo: [], redo: [], drag: null, aud: null, auds: [], t0: 0, pt0: 0 };
    host.innerHTML = `<div class="scE">
      <div class="scBar">
        <button class="btn small primary" data-b="play">▶ 재생</button><span class="scTime"></span>
        <label>길이 <input type="number" data-b="dur" min="0.5" max="120" step="0.1" ${o.lockDur ? 'disabled' : ''}>초</label>
        <label>배경 <input type="color" data-b="bg"></label>
        <label title="끝나면 처음부터 다시" ${o.noLoop ? 'hidden' : ''}><input type="checkbox" data-b="loop">반복</label>
        <span style="flex:1"></span>
        <button class="btn small" data-b="undo" title="되돌리기 (Ctrl+Z)">↶</button><button class="btn small" data-b="redo" title="다시 (Ctrl+Y)">↷</button>
      </div>
      <div class="scBar">
        <button class="btn small" data-b="img">＋🖼 그림</button><button class="btn small" data-b="text">＋🔤 글자</button><button class="btn small" data-b="box">＋▭ 상자</button>${o.kit ? `<button class="btn small" data-b="kit" title="${esc(o.kit.title || '')}">＋🎮 ${esc(o.kit.label || '게임 화면')}</button>` : ''}
        <span class="muted">이벤트:</span>
        <select data-b="snd"><option value="">＋🔊 소리…</option>${Object.keys(SND_NAME).map(k => `<option value="${k}">${SND_NAME[k]}</option>`).join('')}</select>
        <button class="btn small" data-b="shake">＋💥 흔들기</button><button class="btn small" data-b="flash">＋⚡ 번쩍</button>
      </div>
      ${o.evTypes ? `<div class="scBar"><span class="muted">트리거:</span>${Object.keys(o.evTypes).map(k => `<button class="btn small" data-tr="${k}" style="border-color:${o.evTypes[k].color}">＋${esc(o.evTypes[k].name)}</button>`).join('')}</div>` : ''}
      <div class="scMain"><div class="scStage"></div><div class="scProps"></div></div>
      <canvas class="scTl"></canvas>
      <p class="muted" style="margin:0;font-size:12px">무대에서 끌면 지금 시각에 위치 키가 생겨요(키 사이는 움직임으로 이어짐). 타임라인: 맨 위 눈금 줄 누르기·끌기 = 시각 옮기기, 빈 곳 누르기 = 그 시각으로, 빈 곳 끌기 = 네모로 여러 개 고르기, ◆ 키·이벤트 끌기 = 시각 바꾸기(여러 개 골랐으면 다 같이), Ctrl/Shift+누르기 = 고르기 더하기·빼기, 우클릭(길게 누르기) = 지우기. 무대에서도 빈 곳 끌기·Ctrl/Shift+누르기로 레이어 여러 개. Space 재생 · Delete 고른 것 지우기 · Ctrl+A 키·이벤트 전부 · Esc 선택 풀기 · Ctrl+Z 되돌리기${o.hint ? ' · ' + esc(o.hint) : ''}</p>
    </div>`;
    const $q = s => host.querySelector(s), B = n => host.querySelector(`[data-b="${n}"]`);
    const stage = $q('.scStage'), props = $q('.scProps'), tl = $q('.scTl');
    const P = mount(stage, scene);
    const L = () => scene.layers.find(x => x.id === S.sel) || null;
    const snap = () => JSON.stringify(scene);
    function commit(before) { S.undo.push(before); if (S.undo.length > 80) S.undo.shift(); S.redo = []; changed(); }
    function changed() { o.onChange && o.onChange(scene); drawAll(); }
    function restore(js) { S.mk.clear(); S.me.clear(); S.ml.clear(); const d = JSON.parse(js); Object.keys(scene).forEach(k => delete scene[k]); Object.assign(scene, d); P.setScene(scene); if (!L()) S.sel = null; if (S.selEv != null && !scene.events[S.selEv]) S.selEv = null; o.onChange && o.onChange(scene); drawAll(true); }
    function doUndo() { if (!S.undo.length) return; S.redo.push(snap()); restore(S.undo.pop()); }
    function doRedo() { if (!S.redo.length) return; S.undo.push(snap()); restore(S.redo.pop()); }
    function setT(t) { S.t = clamp(t, 0, scene.dur); if (S.playing) { stop(); } drawAll(); }
    function keyAt(Ly, t, make) {   // 지금 시각의 키 (0.02초 안), make면 없을 때 만듦(지금 보이는 값으로)
      let k = Ly.keys.find(k => Math.abs(k.t - t) < 0.02);
      if (!k && make) { const v = at(Ly, t); k = { t: r2(t), x: v.x, y: v.y, s: v.s, r: v.r, o: v.o, e: 'smooth' }; if (Ly.cells) k.f = v.f; Ly.keys.push(k); sortKeys(Ly); }
      return k;
    }
    // ---- 레이어·이벤트 넣기 ----
    function addLayer(Ly) { const b = snap(); Ly.id = uid(); Ly.keys = Ly.keys || [{ t: r2(S.t), x: W / 2, y: H / 2, s: 1, r: 0, o: 1, e: 'smooth' }]; scene.layers.push(Ly); S.sel = Ly.id; S.selEv = null; commit(b); }
    B('img').onclick = async () => {
      const f = await pick('image/*'); if (!f) return;
      try { const im = await readImg(f), k = Math.min(1, 360 / Math.max(im.w, im.h)); addLayer({ type: 'img', name: f.name.replace(/\.[^.]+$/, '').slice(0, 20) || '그림', src: im.src, w: Math.round(im.w * k), h: Math.round(im.h * k) }); }
      catch (e) { toast('그림을 못 읽었어요'); }
    };
    if (o.kit) B('kit').onclick = async () => {   // 게임 화면의 구성요소를 레이어로 (실제 게임 배치대로, 지금 시각에 키)
      const btn = B('kit'); btn.disabled = true;
      try {
        const k = await o.kit.make(); if (!k || !k.layers.length) return toast('게임 화면을 못 불러왔어요');
        const b = snap(), t0 = r2(S.t);
        if (k.bg) scene.bg = k.bg;
        const ls = k.layers.map(Ly => { Ly.id = uid(); Ly.keys = (Ly.keys || [{}]).map(q => Object.assign({ t: t0, x: W / 2, y: H / 2, s: 1, r: 0, o: 1, e: 'smooth' }, q, { t: r2(t0 + (q.t || 0)) })); return Ly; });
        scene.layers.unshift(...ls); S.sel = ls[ls.length - 1].id; S.selEv = null; commit(b);
        toast(`게임 화면 레이어 ${ls.length}개를 넣었어요 (맨 뒤에)`);
      } catch (e) { console.warn(e); toast('게임 화면을 못 불러왔어요'); }
      finally { btn.disabled = false; }
    };
    B('text').onclick = () => addLayer({ type: 'text', name: '글자', text: '글자', size: 72, color: '#ffffff', weight: 900, stroke: '' });
    B('box').onclick = () => addLayer({ type: 'box', name: '상자', w: 240, h: 140, color: '#ff5d8f', radius: 16 });
    const addEv = ev => { const b = snap(); ev.t = r2(S.t); scene.events.push(ev); scene.events.sort((a, c) => a.t - c.t); S.selEv = scene.events.indexOf(ev); S.sel = null; commit(b); };
    B('snd').onchange = async e => {
      const k = e.target.value; e.target.value = ''; if (!k) return;
      if (k === 'file') {
        const f = await pick('audio/*'); if (!f) return; if (f.size > 1.5e6) return toast('소리 파일이 너무 커요 (1.5MB까지)');
        const src = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
        addEv({ type: 'snd', snd: 'file', src, name: f.name.slice(0, 24) });
      } else addEv({ type: 'snd', snd: k });
      sound(scene.events[S.selEv]);
    };
    B('shake').onclick = () => addEv({ type: 'shake', p: 1 });
    const TT = o.evTypes || {}, isTr = e => !!TT[e.type], evLen = e => isTr(e) && TT[e.type].len ? Math.max(0, +TT[e.type].len(e) || 0) : 0;
    host.querySelectorAll('[data-tr]').forEach(btn => btn.onclick = () => {   // 트리거 이벤트 (지금 시각에)
      const k = btn.dataset.tr, b = snap(), ev = Object.assign(TT[k].make(r2(S.t), scene) || {}, { type: k, t: r2(S.t) });
      scene.events.push(ev); scene.events.sort((a, c) => a.t - c.t); S.selEv = scene.events.indexOf(ev); S.sel = null;
      if (TT[k].fix) TT[k].fix(ev, scene); commit(b);
    });
    B('flash').onclick = () => addEv({ type: 'flash', c: '#ffffff' });
    B('undo').onclick = doUndo; B('redo').onclick = doRedo;
    B('dur').onchange = e => { const b = snap(); scene.dur = clamp(+e.target.value || 3, 0.5, 120); S.t = Math.min(S.t, scene.dur); commit(b); };
    B('bg').oninput = e => { scene.bg = e.target.value; o.onChange && o.onChange(scene); drawStage(); };
    B('bg').onchange = () => commit(snap());
    B('loop').onchange = e => { const b = snap(); scene.loop = e.target.checked; commit(b); };
    // ---- 재생 ----
    async function play() {
      if (S.playing) return stop();
      unlock(); if (S.t >= scene.dur - 0.01) S.t = 0;
      S.playing = true; B('play').textContent = '⏸ 멈춤';
      S.t0 = S.t; S.pt0 = ctx.currentTime + 0.05; P.reset(S.t - 0.001);
      if (o.audio) { try { const a = await o.audio(); if (a && S.playing) { const s = ctx.createBufferSource(); s.buffer = a.buf; s.connect(musicGain); s.start(S.pt0, a.offset + S.t); S.aud = s; } } catch (e) { } }
      if (o.onPlay) S.offPlay = o.onPlay(S.t, S.pt0);
      if (o.audioAt) {   // 장면 곳곳의 소리 구간 (튜토리얼 연습 구간의 곡)
        try {
          const t0 = S.t;
          for (const a of await o.audioAt(t0) || []) {
            if (!S.playing || !a.buf) continue;
            const skip = Math.max(0, t0 - a.at), dur = a.dur - skip; if (dur <= 0) continue;
            const s = ctx.createBufferSource(); s.buffer = a.buf; s.connect(musicGain);
            s.start(Math.max(ctx.currentTime, S.pt0 + Math.max(0, a.at - t0)), a.off + skip, dur); S.auds.push(s);
          }
        } catch (e) { }
      }
      const loop = () => {
        if (!S.playing) return;
        const t = S.t0 + (ctx.currentTime - S.pt0);
        if (t >= scene.dur) { S.t = scene.dur; P.update(scene.dur); stop(); return; }
        S.t = Math.max(0, t); P.update(S.t); if (o.overlay) o.overlay(S.t, P.inn, P, true); drawTl(); timeTxt();
        S.raf = requestAnimationFrame(loop);
      };
      S.raf = requestAnimationFrame(loop);
    }
    function stop() { S.playing = false; cancelAnimationFrame(S.raf); try { S.aud && S.aud.stop(); } catch (e) { } S.aud = null; S.auds.forEach(s => { try { s.stop(); } catch (e) { } }); S.auds = []; if (S.offPlay) { S.offPlay(); S.offPlay = null; } B('play').textContent = '▶ 재생'; drawAll(); }
    B('play').onclick = play;
    // ---- 여러 개 고르기 ----
    // 타임라인: S.mk(키) · S.me(이벤트) — 빈 곳을 끌면 네모로 고르기, Ctrl/Shift+누르기 = 더하기·빼기, 고른 것 하나를 끌면 다 같이 시각이 옮겨짐
    // 무대: S.ml(레이어 id) — 빈 곳을 끌면 네모로 고르기, Ctrl/Shift+누르기, 고른 것 하나를 끌면 다 같이 움직임(지금 시각에 키). Delete = 고른 것 지우기, Esc = 풀기, Ctrl+A = 키·이벤트 전부
    S.mk = new Set(); S.me = new Set(); S.ml = new Set();
    const keyLayer = k => scene.layers.find(Ly => Ly.keys.includes(k));
    const tlMulti = () => S.mk.size + S.me.size;
    const clearTl = () => { S.mk.clear(); S.me.clear(); };
    const lyOf = id => scene.layers.find(Ly => Ly.id === id);
    const selLs = () => [...S.ml].map(lyOf).filter(Boolean);
    function pruneSel() {
      const ks = new Set(scene.layers.flatMap(Ly => Ly.keys)); for (const k of [...S.mk]) if (!ks.has(k)) S.mk.delete(k);
      for (const e of [...S.me]) if (!scene.events.includes(e)) S.me.delete(e);
      for (const id of [...S.ml]) if (!lyOf(id)) S.ml.delete(id);
    }
    function syncSingle() {   // 하나만 골랐으면 원래처럼 그 속성 칸
      S.selEv = S.me.size === 1 && !S.mk.size ? scene.events.indexOf([...S.me][0]) : null; if (S.selEv < 0) S.selEv = null;
      if (S.mk.size === 1 && !S.me.size) { const Ly = keyLayer([...S.mk][0]); if (Ly) S.sel = Ly.id; }
      else if (S.me.size) S.sel = null;
    }
    // ---- 무대에서 끌기 ----
    const mq = document.createElement('div'); mq.className = 'scMq'; mq.hidden = true; stage.appendChild(mq);
    stage.addEventListener('pointerdown', e => {
      if (S.playing) stop();
      const el = e.target.closest('.scL'), add = e.ctrlKey || e.metaKey || e.shiftKey;
      e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (x) { }
      clearTl(); S.selEv = null;
      if (!el) { if (!add) { S.ml.clear(); S.sel = null; } S.drag = { mq: true, x0: e.clientX, y0: e.clientY, r: stage.getBoundingClientRect(), base: new Set(S.ml) }; drawAll(); return; }
      const id = el.dataset.id;
      if (add) { if (S.ml.has(id)) { S.ml.delete(id); if (S.sel === id) S.sel = [...S.ml].pop() || null; } else { S.ml.add(id); S.sel = id; } drawAll(); return; }
      if (!S.ml.has(id)) { S.ml.clear(); S.ml.add(id); }
      S.sel = id;
      S.drag = { b: snap(), x0: e.clientX, y0: e.clientY, k: (stage.clientWidth || W) / W, moved: false, ls: selLs().map(Ly => { const v = at(Ly, S.t); return { Ly, vx: v.x, vy: v.y }; }) };
      drawAll();
    });
    stage.addEventListener('pointermove', e => {
      const d = S.drag; if (!d || d.tl) return;
      if (d.mq) {   // 네모로 레이어 고르기
        if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 4) return; d.moved = true;
        const x0 = Math.min(d.x0, e.clientX), x1 = Math.max(d.x0, e.clientX), y0 = Math.min(d.y0, e.clientY), y1 = Math.max(d.y0, e.clientY);
        Object.assign(mq.style, { left: x0 - d.r.left + 'px', top: y0 - d.r.top + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); mq.hidden = false;
        S.ml = new Set(d.base);
        P.els.forEach((el, id) => { if (!(+el.style.opacity > 0.01)) return; const b = el.getBoundingClientRect(); if (b.right > x0 && b.left < x1 && b.bottom > y0 && b.top < y1) S.ml.add(id); });
        S.sel = [...S.ml].pop() || null; drawStage(); drawTl(); drawProps(); return;
      }
      const dx = (e.clientX - d.x0) / d.k, dy = (e.clientY - d.y0) / d.k; if (!d.moved && Math.hypot(dx, dy) < 3) return;
      d.moved = true;
      for (const q of d.ls) { const key = keyAt(q.Ly, S.t, true); key.x = Math.round(q.vx + dx); key.y = Math.round(q.vy + dy); }
      drawStage(); drawTl(); drawProps();
    });
    const endDrag = () => { const d = S.drag; if (d && d.tl) return; S.drag = null; mq.hidden = true; if (d && !d.mq && d.moved) commit(d.b); };
    stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('wheel', e => {   // 휠 = 크기 (여러 개 골랐으면 다 같이)
      const el = e.target.closest('.scL'); if (!el) return; e.preventDefault();
      const ls = S.ml.has(el.dataset.id) && S.ml.size > 1 ? selLs() : [lyOf(el.dataset.id)].filter(Boolean); if (!ls.length) return;
      const b = snap(); for (const Ly of ls) { const key = keyAt(Ly, S.t, true); key.s = clamp(r2(key.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06)), 0.02, 20); } commit(b);
    }, { passive: false });
    // ---- 타임라인 ----
    const TL = { lab: 92, rh: 22, top: 18 };
    const rows = () => [{ ev: 'fx' }, ...(o.evTypes ? [{ ev: 'tr' }] : []), ...scene.layers.map(Ly => ({ Ly }))];
    const rowHas = (row, e) => (row.ev === 'tr') === isTr(e);
    const tx = t => TL.lab + t / scene.dur * (tl.clientWidth - TL.lab - 10), xt = x => (x - TL.lab) / (tl.clientWidth - TL.lab - 10) * scene.dur;
    function hit(x, y) {
      const r = Math.floor((y - TL.top) / TL.rh), row = rows()[r]; if (!row) return { area: 'none' };
      if (x < TL.lab) return { area: 'label', row };
      if (row.ev) { const i = scene.events.findIndex(e => rowHas(row, e) && Math.abs(tx(e.t) - x) < 7); return i >= 0 ? { area: 'ev', i } : { area: 'bg' }; }
      const k = row.Ly.keys.find(k => Math.abs(tx(k.t) - x) < 7); return k ? { area: 'key', Ly: row.Ly, k } : { area: 'bg', Ly: row.Ly };
    }
    let lp = 0;
    tl.addEventListener('pointerdown', e => {
      e.preventDefault(); if (S.playing) stop();
      const r = tl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hit(x, y), add = e.ctrlKey || e.metaKey || e.shiftKey;
      clearTimeout(lp); try { tl.setPointerCapture(e.pointerId); } catch (x) { }
      if (y < TL.top) { S.drag = { tl: 'scrub' }; S.t = clamp(xt(x), 0, scene.dur); drawAll(); return; }   // 맨 위 눈금 줄 = 시각 옮기기
      if (h.area === 'label') {
        if (h.row.Ly) { const id = h.row.Ly.id; clearTl(); S.selEv = null; S.sel = id; if (add) { S.ml.has(id) ? S.ml.delete(id) : S.ml.add(id); } else { S.ml.clear(); S.ml.add(id); } }
        drawAll(); return;
      }
      if (h.area === 'key' || h.area === 'ev') {
        const item = h.area === 'key' ? h.k : scene.events[h.i], set = h.area === 'key' ? S.mk : S.me;
        S.ml.clear();
        if (add) { set.has(item) ? set.delete(item) : set.add(item); syncSingle(); drawAll(); return; }
        if (!set.has(item)) { clearTl(); set.add(item); }
        if (h.area === 'key') S.sel = h.Ly.id;
        S.t = item.t; syncSingle();
        S.drag = { tl: 'grp', b: snap(), x0: x, t0: xt(x), anchor: item.t, moved: false, ks: [...S.mk].map(k => ({ k, t: k.t })), es: [...S.me].map(q => ({ e: q, t: q.t })) };
        if (tlMulti() === 1) lp = setTimeout(() => del(), 600);   // 길게 누르기 = 지우기 (하나일 때)
        drawAll(); return;
      }
      // 빈 곳: 끌면 네모로 고르기, 그냥 누르면 그 시각으로
      S.drag = { tl: 'mq', x0: x, y0: y, x1: x, y1: y, add, base: { k: new Set(S.mk), e: new Set(S.me) }, moved: false, Ly: h.Ly };
    });
    tl.addEventListener('pointermove', e => {
      const d = S.drag; if (!d || !d.tl) return;
      const r = tl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (d.tl === 'scrub') { let t = clamp(xt(x), 0, scene.dur); if (!e.shiftKey) t = Math.round(t * 20) / 20; S.t = t; drawStage(); drawTl(); timeTxt(); drawProps(); return; }
      if (d.tl === 'mq') {
        if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 4) return; d.moved = true; d.x1 = x; d.y1 = y;
        const ta = xt(Math.min(d.x0, x)), tb = xt(Math.max(d.x0, x)), ra = Math.floor((Math.min(d.y0, y) - TL.top) / TL.rh), rb = Math.floor((Math.max(d.y0, y) - TL.top) / TL.rh);
        S.mk = d.add ? new Set(d.base.k) : new Set(); S.me = d.add ? new Set(d.base.e) : new Set();
        rows().forEach((row, i) => {
          if (i < ra || i > rb) return;
          if (row.ev) scene.events.forEach(q => { if (rowHas(row, q) && q.t >= ta - 1e-6 && q.t <= tb + 1e-6) S.me.add(q); });
          else row.Ly.keys.forEach(k => { if (k.t >= ta - 1e-6 && k.t <= tb + 1e-6) S.mk.add(k); });
        });
        S.ml.clear(); syncSingle(); drawTl(); drawProps(); return;
      }
      // 고른 것 다 같이 시각 옮기기
      if (!d.moved && Math.abs(x - d.x0) < 3) return; d.moved = true; clearTimeout(lp);
      let nt = d.anchor + xt(x) - d.t0; if (!e.shiftKey) nt = Math.round(nt * 20) / 20;
      const all = [...d.ks.map(q => q.t), ...d.es.map(q => q.t)], dt = clamp(nt - d.anchor, -Math.min(...all), scene.dur - Math.max(...all));
      d.ks.forEach(q => q.k.t = r2(q.t + dt)); d.es.forEach(q => q.e.t = r2(q.t + dt));
      new Set(d.ks.map(q => keyLayer(q.k))).forEach(Ly => Ly && sortKeys(Ly));
      scene.events.sort((a, b) => a.t - b.t); syncSingle();
      S.t = clamp(d.anchor + dt, 0, scene.dur); drawStage(); drawTl(); timeTxt(); drawProps();
    });
    const tlUp = () => {
      clearTimeout(lp); const d = S.drag; if (!d || !d.tl) return; S.drag = null;
      if (d.tl === 'mq') { if (!d.moved) { if (!d.add) { clearTl(); S.selEv = null; } if (d.Ly) S.sel = d.Ly.id; S.t = clamp(xt(d.x0), 0, scene.dur); } drawAll(); return; }
      if (d.tl === 'grp' && d.moved) commit(d.b); else drawAll();
    };
    tl.addEventListener('pointerup', tlUp); tl.addEventListener('pointercancel', tlUp);
    tl.addEventListener('contextmenu', e => {
      e.preventDefault(); const r = tl.getBoundingClientRect(), h = hit(e.clientX - r.left, e.clientY - r.top);
      const item = h.area === 'key' ? h.k : h.area === 'ev' ? scene.events[h.i] : null; if (!item) return;
      if (!(S.mk.has(item) || S.me.has(item)) || tlMulti() < 2) { clearTl(); (h.area === 'key' ? S.mk : S.me).add(item); S.ml.clear(); if (h.area === 'key') { S.sel = h.Ly.id; S.t = h.k.t; } syncSingle(); }
      del();
    });
    async function del() {   // 고른 것 지우기: 여러 개면 그것들, 아니면 고른 이벤트 / 지금 시각의 키 (키가 하나 남으면 레이어를 지울지 물음)
      clearTimeout(lp); S.drag = null;
      if (tlMulti() > 1 || S.mk.size === 1 && !keyAt(L() || { keys: [] }, S.t, false)) {
        const gone = scene.layers.filter(Ly => Ly.keys.length && Ly.keys.every(k => S.mk.has(k)));
        if (gone.length && !await askBox(`키를 다 지우면 레이어 ${gone.length}개(${gone.map(Ly => Ly.name).join(', ').slice(0, 60)})가 없어져요. 지울까요?`, { ok: '지우기', danger: 1 })) return;
        const b = snap();
        scene.layers.forEach(Ly => { Ly.keys = Ly.keys.filter(k => !S.mk.has(k)); });
        scene.layers = scene.layers.filter(Ly => Ly.keys.length); scene.events = scene.events.filter(q => !S.me.has(q));
        clearTl(); S.selEv = null; if (!L()) S.sel = null; commit(b); return;
      }
      if (S.ml.size > 1) {
        const ls = selLs(); if (!await askBox(`레이어 ${ls.length}개를 지울까요?`, { ok: '지우기', danger: 1 })) return;
        const b = snap(); scene.layers = scene.layers.filter(Ly => !S.ml.has(Ly.id)); S.ml.clear(); S.sel = null; commit(b); return;
      }
      clearTl();
      if (S.selEv != null && scene.events[S.selEv]) { const b = snap(); scene.events.splice(S.selEv, 1); S.selEv = null; commit(b); return; }
      const Ly = L(); if (!Ly) return; const k = keyAt(Ly, S.t, false);
      if (k && Ly.keys.length > 1) { const b = snap(); Ly.keys.splice(Ly.keys.indexOf(k), 1); commit(b); return; }
      askBox(`레이어 '${Ly.name}'를 지울까요?`, { ok: '지우기', danger: 1 }).then(y => { const i = scene.layers.indexOf(Ly); if (!y || i < 0) return; const b = snap(); scene.layers.splice(i, 1); S.sel = null; S.ml.delete(Ly.id); commit(b); });
    }
    // 여러 개 고른 것의 속성 칸
    function multiProps() {
      if (tlMulti() > 1) {
        const ks = [...S.mk], es = [...S.me];
        props.innerHTML = `<h4>여러 개 골랐어요</h4><p class="muted" style="margin:0">키 ${ks.length}개 · 이벤트 ${es.length}개 — 고른 것 하나를 끌면 다 같이 옮겨져요</p>
          <label><span>시각 옮기기</span><input type="number" data-m="dt" step="0.05" value="0">초</label>
          ${ks.length ? `<label><span>오는 법</span><select data-m="e"><option value="">(그대로)</option>${Object.keys(EASE_NAME).map(k => `<option value="${k}">${EASE_NAME[k]}</option>`).join('')}</select></label>
            <div class="grid"><label><span>X +</span><input type="number" data-m="dx" value="0"></label><label><span>Y +</span><input type="number" data-m="dy" value="0"></label>
              <label><span>크기</span><input type="number" data-m="s" step="5" placeholder="그대로">%</label><label><span>회전</span><input type="number" data-m="r" step="5" placeholder="그대로">°</label>
              <label><span>투명</span><input type="number" data-m="o" step="10" min="0" max="100" placeholder="그대로">%</label></div>
            <p class="muted" style="margin:0">X·Y는 지금 값에 더하고, 크기·회전·투명은 입력한 값으로 다 바꿔요.</p>` : ''}
          <div class="row"><button class="btn small" data-m="clear">선택 풀기</button><button class="btn small danger" data-m="del">고른 것 지우기</button></div>`;
      } else {
        const ls = selLs();
        props.innerHTML = `<h4>레이어 ${ls.length}개</h4><p class="muted" style="margin:0">${ls.map(Ly => esc(Ly.name)).join(', ').slice(0, 80)} — 무대에서 끌면 다 같이, 휠 = 다 같이 크기. 아래 값은 지금 시각(${S.t.toFixed(2)}초)에 키를 만들어 바꿔요</p>
          <div class="grid"><label><span>X +</span><input type="number" data-n="dx" value="0"></label><label><span>Y +</span><input type="number" data-n="dy" value="0"></label>
            <label><span>크기</span><input type="number" data-n="s" step="5" placeholder="그대로">%</label><label><span>회전</span><input type="number" data-n="r" step="5" placeholder="그대로">°</label>
            <label><span>투명</span><input type="number" data-n="o" step="10" min="0" max="100" placeholder="그대로">%</label></div>
          <div class="row"><button class="btn small" data-n="hide">숨기기 키</button><button class="btn small" data-n="dup">복제</button><button class="btn small" data-n="clear">선택 풀기</button><button class="btn small danger" data-n="del">레이어 지우기</button></div>`;
      }
      const setV = (k, p, v) => { k[p] = p === 's' ? Math.max(0.01, v / 100) : p === 'o' ? clamp(v / 100, 0, 1) : v; };
      props.querySelectorAll('[data-m]').forEach(el => {
        const p = el.dataset.m;
        if (el.tagName === 'BUTTON') return el.onclick = () => { if (p === 'del') del(); else { clearTl(); syncSingle(); drawAll(); } };
        el.onchange = () => {
          if (el.value === '') return; const v = +el.value, b = snap(), ks = [...S.mk], es = [...S.me];
          if (p === 'dt') { const all = [...ks, ...es].map(q => q.t), dt = clamp(v, -Math.min(...all), scene.dur - Math.max(...all)); ks.forEach(k => k.t = r2(k.t + dt)); es.forEach(q => q.t = r2(q.t + dt)); new Set(ks.map(keyLayer)).forEach(Ly => Ly && sortKeys(Ly)); scene.events.sort((a, c) => a.t - c.t); }
          else if (p === 'e') ks.forEach(k => k.e = el.value);
          else if (p === 'dx' || p === 'dy') ks.forEach(k => k[p === 'dx' ? 'x' : 'y'] += v);
          else ks.forEach(k => setV(k, p, v));
          commit(b);
        };
      });
      props.querySelectorAll('[data-n]').forEach(el => {
        const p = el.dataset.n, ls = selLs();
        if (el.tagName === 'BUTTON') return el.onclick = async () => {
          if (p === 'del') return del();
          if (p === 'clear') { S.ml.clear(); drawAll(); return; }
          const b = snap();
          if (p === 'hide') ls.forEach(Ly => keyAt(Ly, S.t, true).o = 0);
          else if (p === 'dup') { const ids = []; ls.forEach(Ly => { const c = JSON.parse(JSON.stringify(Ly)); c.id = uid(); c.name += ' 복사'; c.keys.forEach(k => { k.x += 30; k.y += 30; }); scene.layers.splice(scene.layers.indexOf(Ly) + 1, 0, c); ids.push(c.id); }); S.ml = new Set(ids); S.sel = ids[ids.length - 1]; }
          commit(b);
        };
        el.onchange = () => {
          if (el.value === '') return; const v = +el.value, b = snap();
          ls.forEach(Ly => { const k = keyAt(Ly, S.t, true); if (p === 'dx' || p === 'dy') k[p === 'dx' ? 'x' : 'y'] += v; else setV(k, p, v); });
          commit(b);
        };
      });
    }
    function drawTl() {
      const dpr = Math.min(2, devicePixelRatio || 1), rs = rows(), hh = TL.top + rs.length * TL.rh + 6;
      tl.style.height = Math.max(90, hh) + 'px';
      const Wc = tl.clientWidth * dpr, Hc = Math.max(90, hh) * dpr; if (tl.width !== Wc || tl.height !== Hc) { tl.width = Wc; tl.height = Hc; }
      const c = tl.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, Wc, Hc);
      const w = tl.clientWidth; c.font = '700 11px ' + getComputedStyle(document.body).fontFamily; c.textBaseline = 'middle';
      // 눈금 (0.5초) + 표시(노트 등)
      for (let t = 0; t <= scene.dur + 1e-6; t += 0.5) { const x = tx(t), big = Math.abs(t - Math.round(t)) < 1e-6; c.fillStyle = big ? '#888' : '#444'; c.fillRect(x, big ? 4 : 10, 1, Hc); if (big) { c.fillStyle = '#bbb'; c.fillText(Math.round(t) + 's', x + 3, 8); } }
      if (o.marks) for (const m of o.marks()) { if (m.t < 0 || m.t > scene.dur) continue; c.fillStyle = m.c || '#fde047'; c.fillRect(tx(m.t) - 1, TL.top - 6, 2, 6); }
      rs.forEach((row, i) => {
        const y = TL.top + i * TL.rh, sel = row.Ly ? row.Ly.id === S.sel : false;
        c.fillStyle = sel ? '#3b2f4f' : i % 2 ? '#25232b' : '#2b2932'; c.fillRect(0, y, w, TL.rh - 2);
        c.fillStyle = sel ? '#ff9ad5' : '#ddd'; c.textAlign = 'left';
        c.fillText(row.ev === 'tr' ? '🎯 트리거' : row.ev ? '⚡ 이벤트' : ({ img: '🖼 ', text: '🔤 ', box: '▭ ' }[row.Ly.type] + row.Ly.name).slice(0, 12), 6, y + TL.rh / 2 - 1);
        if (row.ev) scene.events.forEach((e, j) => {
          if (!rowHas(row, e)) return;
          const x = tx(e.t), T = TT[e.type], ln = evLen(e);
          if (ln) { c.globalAlpha = 0.35; c.fillStyle = T.color; c.fillRect(x, y + 4, tx(e.t + ln) - x, TL.rh - 10); c.globalAlpha = 1; }
          c.fillStyle = j === S.selEv || S.me.has(e) ? '#ff3da0' : T ? T.color : e.type === 'snd' ? '#60a5fa' : e.type === 'shake' ? '#f59e0b' : '#fde047';
          c.beginPath(); c.arc(x, y + TL.rh / 2 - 1, 6, 0, 7); c.fill();
          c.fillStyle = '#111'; c.textAlign = 'center'; c.font = '900 8px sans-serif'; c.fillText(T ? T.glyph || '•' : e.type === 'snd' ? '♪' : e.type === 'shake' ? '~' : '✦', x, y + TL.rh / 2 - 1); c.font = '700 11px ' + getComputedStyle(document.body).fontFamily;
        });
        else {
          const ks = row.Ly.keys; c.strokeStyle = '#777'; c.lineWidth = 2;
          if (ks.length > 1) { c.beginPath(); c.moveTo(tx(ks[0].t), y + TL.rh / 2 - 1); c.lineTo(tx(ks[ks.length - 1].t), y + TL.rh / 2 - 1); c.stroke(); }
          ks.forEach(k => {
            const x = tx(k.t), on = S.mk.has(k) || (!tlMulti() && sel && Math.abs(k.t - S.t) < 0.02);
            c.fillStyle = on ? '#ff3da0' : sel ? '#ffd1ea' : '#bbb';
            c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x + 6, y + TL.rh / 2 - 1); c.lineTo(x, y + TL.rh - 5); c.lineTo(x - 6, y + TL.rh / 2 - 1); c.fill();
          });
        }
      });
      c.fillStyle = '#ff3d3d'; c.fillRect(tx(S.t) - 1, 0, 2, Hc);
      const d = S.drag; if (d && d.tl === 'mq' && d.moved) { c.fillStyle = '#ff3da022'; c.strokeStyle = '#ff3da0'; c.lineWidth = 1.5; c.setLineDash([4, 3]); const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1); c.fillRect(x, y, Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); c.strokeRect(x, y, Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); c.setLineDash([]); }
    }
    function timeTxt() { $q('.scTime').textContent = `${S.t.toFixed(2)} / ${scene.dur.toFixed(2)}초`; }
    function drawStage() { P.render(S.t); P.els.forEach((el, id) => el.classList.toggle('sel', id === S.sel || S.ml.has(id))); if (o.overlay) o.overlay(S.t, P.inn, P, false); }
    // ---- 속성 칸 ----
    function drawProps() {
      if (o.onSel) o.onSel(S.selEv != null ? scene.events[S.selEv] || null : null);
      if (tlMulti() > 1 || S.ml.size > 1) return multiProps();
      const Ly = L();
      if (S.selEv != null && scene.events[S.selEv] && isTr(scene.events[S.selEv])) {   // 트리거 이벤트 (쓰는 쪽이 칸을 정함)
        const e = scene.events[S.selEv], T = TT[e.type];
        props.innerHTML = `<h4>${esc(T.name)}</h4><label><span>시각</span><input type="number" data-ct="t" step="0.05" min="0" value="${e.t}">초</label>${T.props ? T.props(e) : ''}
          <div class="row"><button class="btn small danger" data-cb="_del">이벤트 지우기</button></div>`;
        props.querySelectorAll('[data-ct]').forEach(el => el.onchange = () => { const b = snap(); e.t = clamp(+el.value || 0, 0, scene.dur); scene.events.sort((a, c) => a.t - c.t); S.selEv = scene.events.indexOf(e); S.t = e.t; if (T.fix) T.fix(e, scene); commit(b); });
        props.querySelectorAll('[data-c]').forEach(el => el.onchange = () => {
          const b = snap(), f = el.dataset.c;
          e[f] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(el.min !== '' ? +el.min : 0, +el.value || 0) : el.value;
          if (T.fix) T.fix(e, scene); commit(b);
        });
        props.querySelectorAll('[data-cb]').forEach(el => el.onclick = async () => {
          if (el.dataset.cb === '_del') return del();
          const b = snap(); if (T.act && await T.act(el.dataset.cb, e, scene)) { if (T.fix) T.fix(e, scene); commit(b); }
        });
        return;
      }
      if (S.selEv != null && scene.events[S.selEv]) {
        const e = scene.events[S.selEv];
        props.innerHTML = `<h4>${e.type === 'snd' ? '🔊 소리' : e.type === 'shake' ? '💥 흔들기' : '⚡ 번쩍'} 이벤트</h4>
          <label><span>시각</span><input type="number" data-p="t" step="0.05" min="0" value="${e.t}">초</label>
          ${e.type === 'snd' ? `<label><span>소리</span><select data-p="snd">${Object.keys(SND_NAME).filter(k => k !== 'file' || e.src).map(k => `<option value="${k}" ${k === e.snd ? 'selected' : ''}>${SND_NAME[k]}${k === 'file' && e.name ? ' (' + esc(e.name) + ')' : ''}</option>`).join('')}</select></label>
            <div class="row"><button class="btn small" data-p="hear">▶ 들어 보기</button><button class="btn small" data-p="file">내 소리 파일로 바꾸기</button></div>` : ''}
          ${e.type === 'shake' ? `<label><span>세기</span><input type="number" data-p="p" step="0.1" min="0.1" max="5" value="${e.p || 1}"></label>` : ''}
          ${e.type === 'flash' ? `<label><span>색</span><input type="color" data-p="c" value="${e.c || '#ffffff'}"></label>` : ''}
          <div class="row"><button class="btn small danger" data-p="del">이벤트 지우기</button></div>`;
        props.querySelectorAll('[data-p]').forEach(el => {
          const p = el.dataset.p;
          if (el.tagName === 'BUTTON') el.onclick = async () => {
            if (p === 'hear') { unlock(); sound(e); }
            else if (p === 'del') del();
            else if (p === 'file') { const f = await pick('audio/*'); if (!f) return; if (f.size > 1.5e6) return toast('소리 파일이 너무 커요 (1.5MB까지)'); const b = snap(); e.src = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }); e.name = f.name.slice(0, 24); e.snd = 'file'; commit(b); sound(e); }
          };
          else el.onchange = () => { const b = snap(); e[p] = el.type === 'number' ? (p === 't' ? clamp(+el.value || 0, 0, scene.dur) : +el.value || 1) : el.value; if (p === 't') { scene.events.sort((a, c) => a.t - c.t); S.selEv = scene.events.indexOf(e); S.t = e.t; } commit(b); if (p === 'snd') sound(e); };
        });
        return;
      }
      if (!Ly) { props.innerHTML = `<h4>장면</h4><p class="muted" style="margin:0">위 버튼으로 그림·글자·상자를 넣고, 무대에서 골라 움직여요. 레이어 ${scene.layers.length}개 · 이벤트 ${scene.events.length}개</p>`; return; }
      const v = at(Ly, S.t), k = keyAt(Ly, S.t, false);
      props.innerHTML = `<h4>${{ img: '🖼', text: '🔤', box: '▭' }[Ly.type]} <input type="text" data-l="name" value="${esc(Ly.name)}" style="width:130px"></h4>
        ${Ly.type === 'text' ? `<textarea data-l="text">${esc(Ly.text)}</textarea>
          <div class="grid"><label><span>크기</span><input type="number" data-l="size" min="8" max="400" value="${Ly.size}"></label><label><span>색</span><input type="color" data-l="color" value="${Ly.color}"></label>
          <label><span>굵기</span><select data-l="weight">${[400, 700, 900].map(w => `<option ${+Ly.weight === w ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
          <label><span>테두리</span><input type="checkbox" data-l="strokeOn" ${Ly.stroke ? 'checked' : ''}><input type="color" data-l="stroke" value="${Ly.stroke || '#000000'}"></label></div>` : ''}
        ${Ly.type === 'box' ? `<div class="grid"><label><span>너비</span><input type="number" data-l="w" min="1" max="2000" value="${Ly.w}"></label><label><span>높이</span><input type="number" data-l="h" min="1" max="2000" value="${Ly.h}"></label>
          <label><span>색</span><input type="color" data-l="color" value="${Ly.color}"></label><label><span>둥글기</span><input type="number" data-l="radius" min="0" max="999" value="${Ly.radius || 0}"></label>
          <label><span>테두리</span><input type="number" data-l="bw" min="0" max="60" value="${Ly.bw || 0}"></label><label><span>선 색</span><input type="color" data-l="bc" value="${Ly.bc || '#000000'}"></label></div>` : ''}
        ${Ly.type === 'img' && Ly.cells ? `<div class="grid"><label><span>너비</span><input type="number" data-l="w" min="1" max="2000" value="${Ly.w}"></label><label><span>높이</span><input type="number" data-l="h" min="1" max="2000" value="${Ly.h}"></label></div>` : ''}
        ${Ly.type === 'img' && !Ly.cells ? `<div class="row"><button class="btn small" data-a="reimg">그림 바꾸기</button></div>` : ''}
        <b style="margin-top:4px">${S.t.toFixed(2)}초 ${k ? '◆ 키' : '(키 없음 · 고치면 생김)'}</b>
        <div class="grid">
          <label><span>X</span><input type="number" data-k="x" value="${Math.round(v.x)}"></label><label><span>Y</span><input type="number" data-k="y" value="${Math.round(v.y)}"></label>
          <label><span>크기</span><input type="number" data-k="s" step="5" value="${Math.round(v.s * 100)}">%</label><label><span>회전</span><input type="number" data-k="r" step="5" value="${Math.round(v.r)}">°</label>
          <label><span>투명</span><input type="number" data-k="o" step="10" min="0" max="100" value="${Math.round(v.o * 100)}">%</label>
          ${Ly.cells ? `<label title="이 키부터 이 모습 (바로 바뀜)"><span>모습</span><select data-k="f">${Ly.cells.map((c, i) => `<option value="${i}" ${i === (v.f | 0) ? 'selected' : ''}>${esc(c.n || i + 1)}</option>`).join('')}</select></label>` : ''}
          ${k ? `<label><span>오는 법</span><select data-k="e">${Object.keys(EASE_NAME).map(e => `<option value="${e}" ${e === (k.e || 'smooth') ? 'selected' : ''}>${EASE_NAME[e]}</option>`).join('')}</select></label>` : ''}
        </div>
        <div class="row"><button class="btn small" data-a="prev">◀ 키</button><button class="btn small" data-a="key">◆ 키 넣기</button><button class="btn small" data-a="next">키 ▶</button><button class="btn small" data-a="delkey" ${k && Ly.keys.length > 1 ? '' : 'disabled'}>키 빼기</button></div>
        <div class="row"><button class="btn small" data-a="hide" title="지금 시각에 투명 0% 키 (나타나기 전·사라진 뒤에 씀)">숨기기 키</button><button class="btn small" data-a="up">앞으로</button><button class="btn small" data-a="down">뒤로</button><button class="btn small" data-a="dup">복제</button><button class="btn small danger" data-a="del">레이어 지우기</button></div>
        <p class="muted" style="margin:0">◆ 키에서 값(위치·크기·회전·투명)을 정하면 키와 키 사이는 '오는 법'대로 움직여요.</p>`;
      props.querySelectorAll('[data-l]').forEach(el => el.onchange = () => {
        const b = snap(), p = el.dataset.l;
        if (p === 'strokeOn') Ly.stroke = el.checked ? (props.querySelector('[data-l=stroke]').value || '#000000') : '';
        else if (p === 'stroke') { if (props.querySelector('[data-l=strokeOn]').checked) Ly.stroke = el.value; }
        else Ly[p] = el.type === 'number' ? +el.value || 0 : el.value;
        commit(b);
      });
      props.querySelectorAll('[data-k]').forEach(el => el.onchange = () => {
        const b = snap(), p = el.dataset.k, key = keyAt(Ly, S.t, true);
        key[p] = p === 'e' ? el.value : p === 'f' ? +el.value || 0 : p === 's' ? Math.max(0.01, (+el.value || 0) / 100) : p === 'o' ? clamp((+el.value || 0) / 100, 0, 1) : +el.value || 0;
        commit(b);
      });
      props.querySelectorAll('[data-a]').forEach(el => el.onclick = async () => {
        const a = el.dataset.a, b = snap(), i = scene.layers.indexOf(Ly);
        if (a === 'prev' || a === 'next') { const ks = Ly.keys.map(k => k.t), t = a === 'prev' ? [...ks].reverse().find(t => t < S.t - 0.02) : ks.find(t => t > S.t + 0.02); if (t != null) setT(t); return; }
        if (a === 'key') keyAt(Ly, S.t, true);
        else if (a === 'delkey') { const k = keyAt(Ly, S.t, false); if (k) Ly.keys.splice(Ly.keys.indexOf(k), 1); }
        else if (a === 'hide') keyAt(Ly, S.t, true).o = 0;
        else if (a === 'up' && i < scene.layers.length - 1) [scene.layers[i], scene.layers[i + 1]] = [scene.layers[i + 1], scene.layers[i]];
        else if (a === 'down' && i > 0) [scene.layers[i], scene.layers[i - 1]] = [scene.layers[i - 1], scene.layers[i]];
        else if (a === 'dup') { const c = JSON.parse(JSON.stringify(Ly)); c.id = uid(); c.name += ' 복사'; c.keys.forEach(k => { k.x += 30; k.y += 30; }); scene.layers.splice(i + 1, 0, c); S.sel = c.id; }
        else if (a === 'del') { if (!await askBox(`레이어 '${Ly.name}'를 지울까요?`, { ok: '지우기', danger: 1 })) return; scene.layers.splice(i, 1); S.sel = null; }
        else if (a === 'reimg') { const f = await pick('image/*'); if (!f) return; try { const im = await readImg(f), k = Math.min(1, Math.max(Ly.w, Ly.h) / Math.max(im.w, im.h)); Ly.src = im.src; Ly.w = Math.round(im.w * k); Ly.h = Math.round(im.h * k); } catch (e) { return toast('그림을 못 읽었어요'); } }
        else return;
        commit(b);
      });
    }
    function drawAll() {
      pruneSel();
      B('dur').value = scene.dur; B('bg').value = scene.bg || '#000000'; B('loop').checked = !!scene.loop;
      B('undo').disabled = !S.undo.length; B('redo').disabled = !S.redo.length;
      drawStage(); drawTl(); timeTxt(); drawProps();
    }
    // 키보드 (편집 화면이 보일 때만, 입력 칸 밖)
    const onKey = e => {
      if (!host.isConnected) return window.removeEventListener('keydown', onKey, true);
      if (!host.offsetParent || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || (window.ZTUT && ZTUT.on)) return;
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.stopImmediatePropagation(); e.shiftKey ? doRedo() : doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { e.preventDefault(); e.stopImmediatePropagation(); doRedo(); }
      else if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); play(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); del(); }
      else if (e.key === 'Escape' && (tlMulti() || S.ml.size)) { e.preventDefault(); e.stopImmediatePropagation(); clearTl(); S.ml.clear(); S.selEv = null; drawAll(); }
      else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA') { e.preventDefault(); e.stopImmediatePropagation(); S.ml.clear(); S.mk = new Set(scene.layers.flatMap(Ly => Ly.keys)); S.me = new Set(scene.events); syncSingle(); drawAll(); }
    };
    window.addEventListener('keydown', onKey, true);
    new ResizeObserver(() => { drawStage(); drawTl(); }).observe(host);
    drawAll();
    return { stop, redraw: drawAll, get t() { return S.t; }, snap, commit, squish: id => P.squish(id) };
  }

  window.SCN = { W, H, at, mount, editor, sound, blank, uid, EASE };
})();
