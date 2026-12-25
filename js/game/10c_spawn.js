// ===================== 스폰포인트 고르기 (SPAWN): 게임에 들어가면 맵 전체의 빛기둥 중 하나를 골라 스폰포인트로 정함 =====================
// 자리 = MAPS[].sp (G.pads). 개인전은 사람마다, 팀전은 팀마다 하나이고 한 번 정하면 맵이 바뀌거나 다시 들어올 때까지 그대로. 팀전은 다른 팀 자리를 못 고르고, 개인전은 남이 쓰는 자리도 고를 수 있음 (사용자 요청).
//   내 것: me.pad (G.pads 번호, -1 = 아직 없음) · me.padT (고른 시각) → presence sp [맵, 번호, 시각]. 팀끼리 겹치면 먼저 고른 쪽이 주인.
//   팀전: 팀에서 가장 먼저 고른 것이 팀 스폰포인트 → 나머지 팀원은 고르지 않고 그걸 씀 (sync).
// 나의 부활은 모두 Player.respawn → hold()를 지나므로, 스폰포인트가 없으면 어디서 부활하든(입장 · 맵 변경 · 관전 끝 · 경기 시작) 고르는 화면이 먼저 뜬다.
// 고르는 동안: me.alive = false + st.dc (데스캠과 같은 방식, presence 플래그 2048 → 남에게 안 보임). 봇전은 게임이 멈춤 (12_main.js).
const SPAWN = {
  C: null, el: null, MATCH_T: 10000, // 경기가 시작됐는데 아직 안 골랐으면 10초 뒤 알아서 정함
  // ---------- 주인 ----------
  key(p) { return G.ffa ? p.id : 't' + p.persona; },
  units() { // 팀(개인전은 사람) → { key, i, t, n(이름), rgb, c }
    const U = new Map(), add = (p, i, t) => { if (!G.pads[i]) return; const k = this.key(p), u = U.get(k), P = PERSONAS[p.persona] || PERSONAS[0]; if (!u || t < u.t) U.set(k, { key: k, i, t, n: G.ffa ? p.name || '?' : P.name + ' 팀', rgb: P.rgb, c: P.color }); };
    for (const p of [G.me, ...G.bots]) if (p && p.pad >= 0) add(p, p.pad, p.padT || 0);
    if (!G.practice) for (const r of G.remotes.values()) if (r.ph === 'game' && Array.isArray(r.sp) && r.sp[0] === G.map) add(r, r.sp[1], +r.sp[2] || 0);
    return U;
  },
  owners() { const O = new Map(); for (const u of this.units().values()) { const o = O.get(u.i); if (!o || u.t < o.t || (u.t === o.t && u.key < o.key)) O.set(u.i, u); } return O; }, // 스폰포인트 번호 → 주인 (개인전은 먼저 온 사람)
  empty() { const O = this.owners(), L = G.pads.map((p, i) => i).filter(i => !O.has(i)); return L.length ? L : G.pads.map((p, i) => i); }, // 빈 곳. 다 찼으면 아무 데나 같이 씀
  free() { return G.ffa ? G.pads.map((p, i) => i) : this.empty(); }, // 고를 수 있는 곳
  any() { const L = this.empty(); return L[randi(0, L.length - 1)]; }, // 랜덤 (빈 곳부터)
  // ---------- 시작 · 끝 ----------
  hold(me) { // Player.respawn (나): true = 아직 스폰포인트가 없어서 부활을 미룸
    if (G.pads[me.pad]) { this.close(); return false; }
    const T = !G.ffa && !G.practice && this.units().get(this.key(me)); if (T) { this.take(T.i, T.t); this.close(); setTimeout(() => UI.chat('§a우리 팀 스폰포인트에서 시작해요'), 0); return false; }
    if (DEV.on) { this.take(this.any()); this.after(true); return false; } // 개발 도구 테스트는 바로 시작
    me.hp = me.maxHp(); me.alive = false; me.st.dc = 1; me.vx = me.vy = me.vz = 0; me.fire = 0; if (!this.C || this.C.map !== G.map) this.open(); return true;
  },
  take(i, t) { const me = G.me; me.padS = !t && !G.ffa && this.owners().has(i); me.pad = i; me.padT = t || Date.now(); }, // padS: 다 차서 남과 같이 쓰기로 한 자리 (sync 가 다시 고르라고 하지 않게)
  open() {
    this.close(true); const now = performance.now(), el = this.el || (this.el = this.mk());
    this.C = { map: G.map, sel: this.any(), st: 0, t0: now, tt: now, from: null, cam: null, fit: null, orb: null, until: 0, why: this.why || '' }; this.why = '';
    this.place(); el.classList.remove('hide'); document.body.classList.add('apspawn'); el._k = null; UI.keys = {}; UI.mouse.l = UI.mouse.r = false; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
  },
  close(keep) { if (!this.C) return; const t0 = this.C.t0, now = performance.now(); this.C = null; this.el.classList.add('hide'); if (keep) return; document.body.classList.remove('apspawn'); for (const c of $('chat').children) if (+c.dataset.t > t0 - 3000) c.dataset.t = now; }, // 고르는 동안 가려져 있던 채팅은 지금부터 보임
  done(i) { // 지정하기
    const me = G.me, C = this.C; if (!C || !me) return; if (this.free().indexOf(i) < 0) { this.no(i); C.st = 0; return; }
    this.take(i); this.close(); delete me.st.dc; me.effects = {}; me.fallDist = 0; me.respawn(); this.after(); AU.sfx('levelup', null, .5);
    UI.chat(G.practice || G.ffa ? '§a스폰포인트를 정했어요' : '§a우리 팀 스폰포인트를 정했어요 §7(팀원도 여기서 시작해요)'); if (!G.practice && !G.match) UI.title('§b자유대전 모드', '§7게임 시작을 기다리는 중...');
    UI.resetInput(); if (!UI.mobile) UI.lock();
  },
  rand() { this.done(this.any()); }, // 랜덤 지정 (버튼 · R)
  after(dev) { if (!G.practice) return; if (dev) { setTimeout(() => this.bots(), 0); return; } this.bots(); G.matchT0 = Date.now(); }, // 봇전: 내가 고른 다음 봇 자리를 정하고 시작
  bots() { // 봇전: 팀(개인전은 봇)마다 남은 스폰포인트를 하나씩, 되도록 서로 멀리
    const me = G.me; if (!G.practice || !me || !G.pads[me.pad]) return; const U = new Map([[this.key(me), me.pad]]), used = [me.pad], d = (i, j) => dist3(G.pads[i], G.pads[j]);
    for (const b of G.bots) {
      const k = this.key(b); if (!U.has(k)) { const L = G.pads.map((p, i) => i).filter(i => !used.includes(i)).map(i => [i, Math.min(...used.map(j => d(i, j)))]).sort((a, c) => c[1] - a[1]), i = L.length ? L[randi(0, Math.ceil(L.length / 2) - 1)][0] : randi(0, G.pads.length - 1); used.push(i); U.set(k, i); }
      const was = b.pad; b.pad = U.get(k); b.padT = Date.now(); if (was !== b.pad) b.respawn();
    }
  },
  sync() { // G.step 0.5초마다 (온라인): 팀 스폰포인트 따라가기 · 동시에 고른 자리는 늦은 팀이 다시 고르기
    const me = G.me; if (!me || G.phase !== 'game' || G.winCut || DEMO._in) return; const U = this.units(), k = this.key(me);
    if (!G.ffa) { const T = U.get(k); if (T && (me.pad !== T.i || me.padT !== T.t)) { const had = me.pad >= 0, mv = me.pad !== T.i, was = this.C; this.take(T.i, T.t); if (was) { this.close(); delete me.st.dc; me.effects = {}; me.respawn(); UI.resetInput(); if (!UI.mobile) UI.lock(); } if (mv && (was || had)) UI.chat('§a팀원이 정한 스폰포인트를 같이 써요'); } }
    if (this.C || G.match || me.spectator || me.pad < 0 || me.padS || !me.alive || G.ffa) return; // 개인전은 같은 자리를 써도 됨
    const O = this.owners(), o = O.get(me.pad); if (!o || o.key === k || !G.pads.some((p, i) => !O.has(i))) return;
    me.pad = -1; this.why = '다른 팀이 먼저 고른 자리예요 · 다시 골라 주세요'; SK.onDeath(me); me.effects = {}; me.st = {}; me.respawn();
  },
  // ---------- 고르기 ----------
  place() { const C = this.C, me = G.me, p = G.pads[C.sel]; me.x = me.px = p.x; me.y = me.py = p.y; me.z = me.pz = p.z; me.pitch = 0; me.yaw = yawTo(G.world.sx / 2 - p.x, G.world.sz / 2 - p.z); C.orb = null; },
  go(st) { const C = this.C; if (C.st === st) return; C.from = C.cam; C.tt = performance.now(); C.st = st; AU.sfx('click'); },
  pick(i, st) { const C = this.C; if (this.free().indexOf(i) < 0) { this.no(i); return; } if (C.sel !== i) { C.from = C.cam; C.tt = performance.now(); C.sel = i; this.place(); if (st === C.st) AU.sfx('click', null, .6); } if (st !== C.st) this.go(st); },
  no(i) { const o = this.owners().get(i); this.C.why = o ? '이미 ' + o.n + ' 스폰포인트예요' : ''; this.C.whyT = performance.now(); AU.sfx('bass', null, .7); },
  move(dx, dy) { // 방향키: 화면에서 그쪽에 있는 가장 가까운 빛기둥 (주위를 보는 중이면 왼쪽 · 오른쪽 = 이전 · 다음)
    const C = this.C, L = this.free(); if (C.st) { const cx = G.world.sx / 2, cz = G.world.sz / 2, a = i => Math.atan2(G.pads[i].x - cx, -(G.pads[i].z - cz)), S = L.slice().sort((i, j) => a(i) - a(j)), k = S.indexOf(C.sel); if (dx && S.length > 1) this.pick(S[(k + dx + S.length) % S.length], 1); return; }
    const c = this.scr(C.sel); if (!c) return; let best = -1, bs = 1e9;
    for (const i of L) { if (i === C.sel) continue; const p = this.scr(i); if (!p) continue; const ax = p.b.x - c.b.x, ay = p.b.y - c.b.y, f = ax * dx + ay * dy, s = Math.abs(ax * dy) + Math.abs(ay * dx); if (f < 4 || s > f * 2.2) continue; const v = f + s * 2; if (v < bs) { bs = v; best = i; } }
    if (best >= 0) this.pick(best, 0);
  },
  key_(e) { // UI keydown: true = 여기서 씀
    const C = this.C, c = e.code; if (!C || UI.paused) return false; const D = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[c];
    if (c === 'Escape' || c === 'Backspace') { if (C.st) { this.go(0); return true; } return c !== 'Escape'; } // 맵 전체에서 Esc = 메뉴
    if (/^F\d/.test(c)) return false; e.preventDefault(); if (e.repeat) return true; AU.init();
    if (D) this.move(D[0], D[1]); else if (c === 'KeyR' && !C.st) this.rand(); else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { if (C.st) this.done(C.sel); else this.go(1); } return true;
  },
  near(x, y) { // 화면의 (x, y)에서 가장 가까운 빛기둥 (손가락은 더 넉넉하게)
    let best = -1, bd = UI.mobile ? 44 : 32; for (let i = 0; i < G.pads.length; i++) { const p = this.scr(i); if (!p) continue; const ex = p.t.x - p.b.x, ey = p.t.y - p.b.y, k = clamp(((x - p.b.x) * ex + (y - p.b.y) * ey) / (ex * ex + ey * ey || 1), 0, 1), d = Math.hypot(x - p.b.x - ex * k, y - p.b.y - ey * k); if (d < bd) { bd = d; best = i; } }
    return best;
  },
  scr(i) { const p = G.pads[i], b = R.project(p.x, p.y, p.z), t = R.project(p.x, p.y + this.H(), p.z); return b && t ? { b, t } : null; },
  // ---------- 화면 ----------
  mk() {
    const el = document.createElement('div'); el.id = 'spick'; el.className = 'hide';
    el.innerHTML = '<div class="sph"><b></b><small></small></div><button class="mcbtn spm" title="메뉴">☰</button><div class="spl"></div><button class="mcbtn spr" title="빈 곳 중 하나로 바로 정해요">🎲 랜덤 지정</button><div class="spc"><div class="spq">여기로 스폰포인트를 지정할까요?</div><div class="spb"><button class="mcbtn" data-a="-1" title="이전">◀</button><button class="mcbtn ok" data-a="ok">지정하기</button><button class="mcbtn" data-a="all">다른 곳 보기</button><button class="mcbtn" data-a="1" title="다음">▶</button></div></div>';
    const a = $('app'); a.insertBefore(el, $('hud').nextSibling); // HUD 위 · 메뉴 아래
    for (const b of el.querySelectorAll('button')) { b.tabIndex = -1; b.addEventListener('mousedown', e => e.preventDefault()); }
    el.addEventListener('pointermove', e => { const C = this.C; if (!C || C.st || e.pointerType === 'touch' || e.target.closest('button')) return; const q = UI.pt(e), i = this.near(q.x, q.y); el.style.cursor = i >= 0 ? 'pointer' : ''; if (i >= 0 && i !== C.sel && this.free().indexOf(i) >= 0) { C.sel = i; this.place(); } });
    el.addEventListener('click', e => {
      const C = this.C; if (!C) return; AU.init(); const b = e.target.closest('button');
      if (b) { if (b.classList.contains('spm')) { AU.sfx('click'); UI.pause(); } else if (b.classList.contains('spr')) this.rand(); else if (b.dataset.a === 'ok') this.done(C.sel); else if (b.dataset.a === 'all') this.go(0); else this.move(+b.dataset.a, 0); return; }
      if (C.st || e.target.closest('.spc')) return; const q = UI.pt(e), i = this.near(q.x, q.y); if (i >= 0) this.pick(i, 1);
    });
    return el;
  },
  frame() { // 12_main.js, R.frame 다음 (매 프레임)
    const C = this.C; if (!C) return; const me = G.me, el = this.el, now = performance.now();
    if (!me || G.phase !== 'game' || G.winCut || me.spectator || (me.alive && !DEMO._in)) { this.close(); return; } // 로비로 · 승리 컷씬 · 관전하기
    if (this.free().indexOf(C.sel) < 0) { C.sel = this.any(); C.st = 0; C.from = C.cam; C.tt = now; C.why = '방금 다른 팀이 고른 자리예요'; C.whyT = now; this.place(); } // 보고 있던 자리를 남이 가져감
    if (G.match && !G.practice) { if (!C.until) C.until = now + this.MATCH_T; if (now > C.until) { this.done(C.sel); return; } } else C.until = 0;
    const left = C.until ? Math.ceil((C.until - now) / 1000) : 0, why = C.why && (!C.whyT || now - C.whyT < 2500) ? C.why : '', t = G.ffa ? '스폰포인트를 골라 주세요' : '우리 팀 스폰포인트를 골라 주세요', s = why || (left ? '경기가 시작됐어요 · ' + left + '초 뒤에 알아서 정해져요' : C.st ? (UI.mobile ? '' : '← → 옆 자리 · Enter 지정 · Esc 맵 전체') : UI.mobile ? '빛기둥을 눌러 골라요' : '빛기둥을 누르거나 방향키로 옮기고 Enter로 골라요 · R 랜덤 지정'), k = [t, s, C.st, !!why].join('|');
    if (el._k !== k) { el._k = k; el.classList.toggle('v1', !!C.st); el.querySelector('.sph b').textContent = t; const m = el.querySelector('.sph small'); m.textContent = s; m.classList.toggle('no', !!why || !!left); }
    const box = el.querySelector('.spl'), O = this.owners(); let n = 0; // 이미 정해진 곳: 빛기둥 위에 주인 이름
    const cnt = {}; if (G.ffa) for (const u of this.units().values()) cnt[u.i] = (cnt[u.i] || 0) + 1;
    if (!C.st) for (const [i, o] of O) { const nm = o.n + (cnt[i] > 1 ? ' 외 ' + (cnt[i] - 1) + '명' : ''); const p = this.scr(i); if (!p) continue; let q = box.children[n]; if (!q) { q = document.createElement('span'); box.appendChild(q); } n++; if (q._t !== nm + o.c) { q._t = nm + o.c; q.textContent = nm; q.style.color = o.c; } q.style.display = ''; q.style.transform = 'translate(' + p.t.x.toFixed(1) + 'px,' + (p.t.y - 4).toFixed(1) + 'px) translate(-50%,-100%)'; }
    for (; n < box.children.length; n++) box.children[n].style.display = 'none';
  },
  // ---------- 카메라 ----------
  H() { return Math.max(10, G.world.sx * .15); }, // 맵 전체를 볼 때 빛기둥 높이
  fit() { // 맵 전체: 모든 빛기둥이 제목 · 아래쪽을 뺀 화면 안에 들어오는 자리 (화면 크기 · 맵이 바뀔 때만 다시 계산)
    const C = this.C, k = R.cw + 'x' + R.ch; if (C.fit && C.fit.k === k) return C.fit;
    const fov = 55, pitch = (G.world.open ? 50 : 60) * D2R, yaw = Math.PI, f = lookVec(yaw, pitch), asp = R.cw / Math.max(1, R.ch), tn = Math.tan(fov * D2R / 2); // 남쪽 위에서 북쪽을 봄 (건물 앞면이 남쪽)
    const rl = Math.hypot(f.x, f.z), r = { x: -f.z / rl, y: 0, z: f.x / rl }, u = { x: -r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y }, dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    const P = []; for (const p of G.pads) P.push(p, { x: p.x, y: p.y + this.H(), z: p.z }); const T = { x: 0, y: 0, z: 0 }; for (const p of P) { T.x += p.x / P.length; T.y += p.y / P.length; T.z += p.z / P.length; }
    const px = v => 2 * v / R.cw, py = v => 2 * v / R.ch, x0 = -1 + px(34), x1 = 1 - px(34), y0 = -1 + py(UI.mobile ? 84 : 92), y1 = 1 - py(Math.min(118, R.ch * .27)); let D = 80;
    for (let n = 0; n < 40; n++) {
      let a = 9, b = -9, c = 9, d = -9; for (const p of P) { const v = { x: p.x - T.x, y: p.y - T.y, z: p.z - T.z }, w = Math.max(5, dot(v, f) + D), X = dot(v, r) / (w * tn * asp), Y = dot(v, u) / (w * tn); a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); }
      const mx = ((a + b) - (x0 + x1)) / 2 * D * tn * asp, my = ((c + d) - (y0 + y1)) / 2 * D * tn; T.x += r.x * mx + u.x * my; T.y += u.y * my; T.z += r.z * mx + u.z * my; D *= clamp(Math.max((b - a) / (x1 - x0), (d - c) / (y1 - y0)), .7, 1.5);
    }
    return C.fit = { k, D, eye: { x: T.x - f.x * D, y: T.y - f.y * D, z: T.z - f.z * D }, yaw, pitch, fov };
  },
  orbit() { // 고른 스폰포인트 주위: 벽에 안 닿는 거리를 방향마다 미리 재서 부드럽게 돎
    const C = this.C, p = G.pads[C.sel], W = G.world, c = { x: p.x, y: p.y + 1.4, z: p.z }, N = 48; let best = null;
    for (const e of [32, 20, 9]) { const el = e * D2R, d = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, h = W.ray(c, { x: Math.cos(a) * Math.cos(el), y: Math.sin(el), z: Math.sin(a) * Math.cos(el) }, 11); d.push(h ? Math.max(1.6, h.t - .5) : 10.5); } const s = d.reduce((a, b) => a + b) / N; if (!best || s > best.s + 1.2) best = { s, d, el }; }
    const mn = best.d.map((v, i) => { let m = v; for (let j = -3; j <= 3; j++) m = Math.min(m, best.d[(i + j + N) % N]); return m; }), rr = mn.map((v, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += mn[(i + j + N) % N]; return s / 7; });
    let a0 = 0; for (let i = 1; i < N; i++) if (rr[i] > rr[a0] + .01) a0 = i; return C.orb = { c, el: best.el, rr, N, a0: a0 / N * Math.PI * 2, t0: performance.now() };
  },
  cam() { // R.frame: { eye, yaw, pitch, fov, k(0 = 맵 전체 ~ 1 = 가까이), D }
    const C = this.C; if (!C || DEMO._in) return null; const now = performance.now(), F = this.fit(); let to = F;
    if (C.st) { const o = C.orb || this.orbit(), a = o.a0 + (now - o.t0) / 1000 * .28, q = ((a / (Math.PI * 2)) % 1 + 1) % 1 * o.N, i = Math.floor(q), r = lerp(o.rr[i % o.N], o.rr[(i + 1) % o.N], q - i), ce = Math.cos(o.el); to = { eye: { x: o.c.x + Math.cos(a) * ce * r, y: o.c.y + Math.sin(o.el) * r, z: o.c.z + Math.sin(a) * ce * r }, yaw: yawTo(-Math.cos(a), -Math.sin(a)), pitch: o.el + (R.ch < 480 ? .2 : .1) /* 아래 상자에 안 가리게 조금 위로 */, fov: 70 }; }
    const k = clamp((now - C.tt) / 650, 0, 1), s = k * k * (3 - 2 * k), A = C.from, L = (a, b) => lerp(a, b, s);
    return C.cam = !A || k >= 1 ? { ...to, k: C.st } : { eye: { x: L(A.eye.x, to.eye.x), y: L(A.eye.y, to.eye.y), z: L(A.eye.z, to.eye.z) }, yaw: lerpA(A.yaw, to.yaw, s), pitch: L(A.pitch, to.pitch), fov: L(A.fov, to.fov), k: L(A.k, C.st) };
  },
  // ---------- 빛기둥 ----------
  draw() { // R.frame 반투명 단계. 벽에 가린 부분은 흐리게 비쳐 보임
    const C = this.C, gfx = R.gfx, gl = gfx.gl; if (!C || !C.cam) return; const b = this.bt || (this.bt = new Batch(2400)), O = this.owners(), k = C.cam.k, t = performance.now() / 1000, H = this.H(), hw0 = C.fit.D * .0072, u = .5 / ATL;
    const side = (p, w, h, c, a0, a1) => { const V = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (let i = 0; i < 4; i++) { const q = V[i], r = V[(i + 1) % 4]; b._p(p.x + q[0], p.y, p.z + q[1], u, u, c[0], c[1], c[2], a0); b._p(p.x + r[0], p.y, p.z + r[1], u, u, c[0], c[1], c[2], a0); b._p(p.x + r[0], p.y + h, p.z + r[1], u, u, c[0], c[1], c[2], a1); b._p(p.x + q[0], p.y + h, p.z + q[1], u, u, c[0], c[1], c[2], a1); b._i(); } };
    for (const pass of [0, 1]) { // 0 = 가린 곳까지, 1 = 보이는 곳
      b.reset(); const m = pass ? 1 : .55;
      for (let i = 0; i < G.pads.length; i++) {
        const p = G.pads[i], o = O.get(i), on = i === C.sel, c = o && !on ? o.rgb : on ? [1, .86, .25] : [.35, .85, 1], pu = on ? 1.35 + Math.sin(t * 5) * .15 : 1, w = lerp(hw0 * pu, .16, k), h = lerp(H * (on ? 1.18 : 1), 14, k), a = m * (on ? lerp(1, .5, k) : o ? .75 : .8) * (on ? 1 : lerp(1, .55, k));
        side(p, w * 2.1, h, c, a * .42, a * .16); side(p, w, h, on || o ? c : [.85, 1, 1], a, a * .55);
        const g = lerp(w * 3.4, .95, k), y = p.y + .04; b._p(p.x - g, y, p.z - g, u, u, c[0], c[1], c[2], a * .5); b._p(p.x + g, y, p.z - g, u, u, c[0], c[1], c[2], a * .5); b._p(p.x + g, y, p.z + g, u, u, c[0], c[1], c[2], a * .5); b._p(p.x - g, y, p.z + g, u, u, c[0], c[1], c[2], a * .5); b._i();
      }
      if (!pass) gl.disable(gl.DEPTH_TEST); gfx.drawBatch(b); if (!pass) gl.enable(gl.DEPTH_TEST);
    }
  },
  ghost(p) { return !!this.C && p === G.me && this.C.cam && this.C.cam.k > .35; }, // 가까이 볼 때는 그 자리에 서 있는 내 모습도 그림
};
