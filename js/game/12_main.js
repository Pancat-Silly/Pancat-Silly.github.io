// ===================== boot / loop =====================
// loading screen: each step yields a frame so the bar actually moves (the page itself is one ~1 MB file)
const BOOT = (pct, msg) => { const b = $('bootBar'), t = $('bootMsg'), n = $('bootPct'); if (b) b.style.width = pct + '%'; if (t) t.textContent = msg; if (n) n.textContent = pct + '%'; return new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); };
async function APVP_BOOT() { // 화면은 LOADV (00_load.js)
  const go = (k, ic, pct, msg) => { LOADV.step(k); LOADV.now(ic, msg); LOADV.bar(pct); return new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); };
  try {
    LOADV.ready();
    await go('map', '🗺️', 32, '맵 불러오는 중…'); G.initWorld();
    await go('gfx', '🎥', 37, '3D 화면 준비 중…'); R.init($('cv')); UI.init();
    await go('block', '🧱', 43, '블록 쌓는 중…'); R.rebuild(999);
    await go('pack', '🎨', 48, '리소스팩 · 설정 확인 중…'); UI.initPack(); await BUILTIN.load(); if (DEV.on) DEV.init();
    await go('snd', '🔊', 50, '효과음 불러오는 중…'); await PRELOAD(LOADV.urls || Object.values(SOUNDS), (n, N) => LOADV.sndBar(n, N), (...a) => LOADV.snd(...a));
    LOADV.now('🌐', '서버에 연결하는 중…'); LOADV.bar(96); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  } catch (e) { const bo = $('boot'); if (bo) bo.remove(); document.body.innerHTML = '<div style="color:#fff;padding:20px;font:16px sans-serif">이 기기에서 3D(WebGL)를 시작할 수 없어요: ' + esc(e.message) + '</div>'; return; }
  UI.refreshMenu(); UI.connect();
  let last = performance.now(), acc = 0, fpsT = 0, fpsN = 0;
  const frame = (now) => {
    let dt = now - last; last = now; if (dt > 250) dt = 250;
    if (!((UI.paused || SPAWN.C) && G.practice) && !RECON.on) { acc += dt; while (acc >= 50) { acc -= 50; try { G.step(); } catch (e) { console.error(e); } } }
    try { if (DEMO.on) DEMO.frame(dt); else { if (!(DCAM.C && G.phase === 'game' && DCAM.frame(dt))) R.frame(acc / 50, dt); if (G.phase === 'game') UI.hud(dt); SPAWN.frame(); } } catch (e) { console.error(e); }
    fpsN++; fpsT += dt; if (fpsT > 500) { UI.fps = fpsN * 1000 / fpsT; fpsN = 0; fpsT = 0; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // keep the connection alive when the page is throttled/backgrounded (rAF paused)
  setInterval(() => { if (performance.now() - (G.lastStep || 0) > 400) { try { if (NET.mode !== 'off') { G.voteTick(); NET.send(G.buildPresence()); } NET.tickTimeouts(); } catch (e) { } } }, 500);
  window.__G = G;
  LOADV.end(); await BOOT(100, '준비 완료!'); const bo = $('boot'); if (bo) { bo.classList.add('done'); setTimeout(() => bo.remove(), 450); }
}
