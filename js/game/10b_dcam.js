// ===================== 데스캠 (DCAM): 죽으면 방금 장면을 죽인 사람 시점으로 다시 보여 줌 (아무 키 · 클릭 · 터치 = 건너뛰기) =====================
// 매 틱 화면에 보이던 것(플레이어 · 몹 · 투사체 · 파티클 · 직업 상태)을 4초쯤 기억해 두고(rec), 죽으면 PRE 틱 전부터 죽은 뒤 POST 틱까지 재생한다.
// 재생 = 그리는 동안만 G 의 목록을 기억해 둔 것으로 바꿔 끼우고 R.frame 을 부름 (DEMO.run 과 같은 방식) → 게임 · 네트워크에는 영향 없음.
// 죽인 사람이 없으면(낙하 · 용암 …) 죽은 나를 뒤에서 보여 준다. 스스로 죽은 것(윤톰맨 자폭 …)과 권총 컷씬은 데스캠 없음.
// 보는 동안은 부활을 미룸: me.alive = false + st.dc (presence 플래그 2048 → 다른 사람 화면에서는 안 보임). 봇은 바로 부활.
const DCAM = {
  PRE: 50, POST: 16, buf: [], C: null, el: null,
  WHY: { melee: '근접 공격', proj: '투사체', explosion: '폭발', magic: '능력', mob: '소환수', fall: '높은 곳에서 떨어졌어요', lava: '용암에 빠졌어요', fire: '불에 탔어요', void: '세계 밖으로 떨어졌어요', follower: '팔로워 100명' },
  COPY: ['arrows', 'vbolts', 'parts', 'chains', 'vigs', 'drops', 'runs'], REF: ['fangs', 'pigs', 'domains', 'zones', 'barriers', 'beams', 'rods', 'zaps'],
  // ---------- 기억 ----------
  snap() {
    const W = G.world; if (!W.log) { W.log = []; W.log0 = 0; } // 바뀐 블록 [칸, 옛것, 새것] (World.set), log0 = 앞에서 버린 개수
    const S = { w: W.log0 + W.log.length, tick: G.tick, p: new Map(), m: new Map(), jvis: new Map(G.jvis) };
    for (const e of G.players()) {
      if (e.spectator || e.alive === false) continue; const L = e.local, h = L ? e.inv[e.sel] && e.inv[e.sel].id : e.heldId, o = L ? e.off && e.off.id : e.offId;
      S.p.set(e.id, { x: e.x, y: e.y, z: e.z, yaw: e.yaw, pitch: e.pitch, sneaking: e.sneaking, blocking: e.blocking, hurtTime: e.hurtTime || 0, swingT: e.swingT || 0, drawT: e.drawT || 0, scale: e.scale || 1, job: e.job, persona: e.persona, skin: e.skin, name: e.name, deaths: e.deaths, armorType: e.armorType, it: ITEMS[h] ? h : null, it2: ITEMS[o] ? o : null, hidF: isHid(e), sinkV: R.sinkOf(e) });
    }
    for (const L of [G.mobs, G.rmobs.values()]) for (const m of L) if (m.alive) S.m.set(m.id, { o: m, x: m.x, y: m.y, z: m.z, yaw: m.yaw, hurtTime: m.hurtTime || 0, ex: m.ex });
    for (const k of this.COPY) S[k] = (G[k].length > 500 ? G[k].slice(-500) : G[k]).map(a => { const q = Object.getPrototypeOf(a); return q === Object.prototype ? { ...a } : Object.assign(Object.create(q), a); }); // (보통 객체는 { ...a }가 훨씬 가벼움)
    for (const k of this.REF) S[k] = G[k].slice();
    return S;
  },
  rec() { // G.step 끝에서 매 틱
    const C = this.C; if (C && C.list.length > C.D + this.POST + 1) return;
    const S = this.snap(), B = this.buf; if (B.length && S.tick !== B[B.length - 1].tick + 1) B.length = 0; // 로비에 다녀옴 …: 이어지지 않는 기록은 버림
    B.push(S); if (B.length > this.PRE + 1) B.shift(); if (C) C.list.push(S); else { const W = G.world, n = B[0].w - W.log0; if (n > 0) { W.log.splice(0, n); W.log0 += n; } }
  },
  wipe() { this.buf.length = 0; G.world.log = null; }, // 맵을 처음 상태로 (G.resetWorld)
  // ---------- 시작 · 끝 ----------
  start(me, killer, src, hold) { // Player.die: true = 데스캠을 보여 줌 (hold: 끝날 때까지 부활을 미룸)
    if (DEMO._in || G.winCut || this.buf.length < 8 || src.by === me.id || killer === me.id) return false;
    const list = this.buf.slice(), last = list[list.length - 1]; if (!last.p.has(me.id)) return false;
    const K = killer && last.p.get(killer), J = K && JOBS[K.job];
    this.C = { t0: performance.now(), list, D: list.length - 1, me, hold, ...this.terrain(list[0].w), kid: K ? killer : null, px: new Map(), skip: false, vic: last.p.get(me.id) };
    const why = this.WHY[src.type] || '공격', el = this.el || (this.el = this.mk());
    el.querySelector('.dct').innerHTML = K ? '☠ <b style="color:' + (PERSONAS[K.persona] || PERSONAS[0]).color + '">' + esc(K.name || '?') + '</b>' + (J ? ' <small>' + esc(J.icon + ' ' + J.name) + '</small>' : '') + '에게 죽었어요' : '☠ ' + esc(why);
    el.querySelector('.dcw').innerHTML = K ? esc(why) + (K.it ? ' · 들고 있던 것: ' + ART.iconHTML(K.it) + ' ' + itemNameHTML(K.it) : '') : '';
    el.querySelector('.dck').textContent = UI.mobile ? '화면을 눌러 건너뛰기' : '아무 키나 눌러 건너뛰기';
    el.classList.remove('hide'); document.body.classList.add('apvpdcam'); return true;
  },
  mk() {
    const el = document.createElement('div'); el.id = 'dcam'; el.className = 'hide';
    el.innerHTML = '<div class="dcb"><div class="dct"></div><div class="dcw"></div></div><div class="dcn">▼ 나</div><div class="dcb lo"><div class="dck"></div><i class="dcp"></i></div>';
    const a = $('app'); a.insertBefore(el, $('hud').nextSibling); return el; // HUD 위 · 메뉴 아래
  },
  // ---------- 지형: 죽을 당시 모습 (게임의 맵은 그대로 두고 복사본을 되감았다가 장면에 맞춰 다시 진행) ----------
  // 안 바뀐 청크는 게임 것을 같이 쓰고, 바뀐 청크만 따로 만든다(own). 재생 중에는 게임 쪽 청크를 다시 만들지 않으므로(R.replay) 같이 써도 안전
  terrain(w0) {
    const G0 = G.world, W = new World(G0.sx, G0.sy, G0.sz); W.b.set(G0.b); W.open = G0.open; for (const k of G0.dirty) W.dirty.add(k);
    const C = { W, log: G0.log, log0: G0.log0, w: G0.log0 + G0.log.length, chunks: new Map(R.gfx.chunks), own: new Set() }; this.seek(C, w0); return C;
  },
  seek(C, w) {
    const W = C.W, put = (i, v) => W.set(i % W.sx, Math.floor(i / (W.sx * W.sz)), Math.floor(i / W.sx) % W.sz, v); w = clamp(w, C.log0, C.log0 + C.log.length);
    while (C.w > w) { const e = C.log[--C.w - C.log0]; put(e[0], e[1]); } while (C.w < w) { const e = C.log[C.w++ - C.log0]; put(e[0], e[2]); }
  },
  mesh(C) { // 바뀐 청크 다시 만들기 (처음엔 한 번에, 그 뒤엔 게임처럼 한 프레임에 조금씩)
    const W = C.W; let n = C.own.size ? 8 : 999; for (const k of W.dirty) { if (n-- <= 0) break; W.dirty.delete(k); if (!C.own.has(k)) { C.own.add(k); C.chunks.delete(k); } R.gfx.upload(k, meshChunk(W, k % W.cx, Math.floor(k / (W.cx * W.cz)), Math.floor(k / W.cx) % W.cz)); }
  },
  off() { if (!this.C) return; const { own, chunks } = this.C; for (const k of own) { const c = chunks.get(k); if (c) R.gfx.freeChunk(c); } this.C = null; this.el.classList.add('hide'); document.body.classList.remove('apvpdcam'); },
  // 건너뛰기: 다음 틱에 부활 (지금 누른 키 · 클릭이 부활한 나에게 들어가서 능력이 나가지 않게). 죽는 순간 누르던 키로 바로 넘어가지 않게 0.35초 뒤부터
  key(e) { const C = this.C; if (!C || e.repeat || UI.paused || UI.chatOpen || performance.now() - C.t0 < 350) return; C.skip = true; },
  tick() { // G.step
    const C = this.C; if (!C) return; const me = C.me;
    if (me !== G.me || G.phase !== 'game' || G.winCut || (C.hold ? me.alive : !me.spectator)) { this.off(); return; } // 로비로 · 경기 시작 · 능력 바꾸기 …: 이미 다른 데서 부활함
    if (!C.skip && (performance.now() - C.t0) / 50 < C.D + this.POST) return;
    this.off(); if (C.hold) { me.effects = {}; me.st = {}; me.vx = me.vy = me.vz = 0; me.fallDist = 0; me.respawn(); }
  },
  // ---------- 그리기 ----------
  proxy(id, a, b, k) { // 기억해 둔 두 틱 사이의 모습을 한 플레이어처럼
    const C = this.C; let P = C.px.get(id);
    if (!P) { P = Object.create(Player.prototype); Object.assign(P, { id, kind: 'player', local: true, effects: {}, inv: [null], sel: 0, off: null, alive: true, spectator: false, prot: 0, baseSpd: .1, vx: 0, vy: 0, vz: 0, sprinting: false, onGround: false }); C.px.set(id, P); }
    if (!b || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 4) b = a; // 순간이동 · 부활: 사이를 잇지 않음
    Object.assign(P, a, { px: a.x, py: a.y, pz: a.z, x: b.x, y: b.y, z: b.z, yaw: lerpA(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), st: {} });
    P.inv[0] = a.it ? { id: a.it, count: 1 } : null; P.off = a.it2 ? { id: a.it2, count: 1 } : null; return P;
  },
  frame(dt) { try { return this.draw(dt); } catch (e) { console.error(e); this.C.skip = true; return false; } }, // R.frame 대신. 못 그리면 false (→ 평소 화면 + 바로 부활)
  draw(dt) {
    const C = this.C, L = C.list, f = clamp((performance.now() - C.t0) / 50, 0, L.length - 1.001), i = Math.floor(f), k = f - i, A = L[i], B = L[i + 1], vid = C.me.id; this.seek(C, A.w);
    for (const r of G.remotes.values()) r.interp(); for (const o of G.rmobs.values()) { o.x = lerp(o.x, o.tx, .35); o.y = lerp(o.y, o.ty, .35); o.z = lerp(o.z, o.tz, .35); } // 재생 중에도 지금 모습이 계속 기록되게
    const all = []; for (const [id, a] of A.p) if (id !== vid && id !== C.kid) all.push(this.proxy(id, a, B.p.get(id), k));
    const va = i < C.D && A.p.get(vid) || C.vic, V = this.proxy(vid, va, i < C.D ? B.p.get(vid) : null, k), fall = clamp((f - C.D) / 7, 0, 1); V.cutFall = fall; if (fall) V.hurtTime = 5; // 죽은 뒤: 그 자리에 쓰러짐
    let cam = V;
    if (C.kid) {
      const a = A.p.get(C.kid), p = C.kp; // 죽인 사람도 그 뒤에 죽었거나(자폭) 나갔으면 마지막 자리에서 멈춤
      if (!a && !p) { for (const S of L) if (S.p.has(C.kid)) { C.kp = S.p.get(C.kid); break; } } else if (!a || (i >= C.D && p && Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) > 4)) C.kf = true; else if (!C.kf) C.kp = a;
      const still = C.kf || !a; cam = this.proxy(C.kid, still ? C.kp : a, still ? null : B.p.get(C.kid), k); all.push(V);
      const e = { x: lerp(cam.px, cam.x, k), y: lerp(cam.py, cam.y, k) + cam.eye, z: lerp(cam.pz, cam.z, k) }, d = { x: V.x - e.x, y: V.y + V.h * .6 - e.y, z: V.z - e.z }, l = Math.hypot(d.x, d.y, d.z) || 1;
      V.effects = C.W.ray(e, { x: d.x / l, y: d.y / l, z: d.z / l }, Math.max(.1, l - .5)) ? { glowing: { amp: 0, t: 9 } } : {}; // 벽에 가렸으면 흰 실루엣으로
    }
    const mobs = []; for (const [id, a] of A.m) { const b = B.m.get(id) || a, o = C.px.get(id) || Object.create(a.o); C.px.set(id, o); mobs.push(Object.assign(o, { local: true, px: a.x, py: a.y, pz: a.z, x: b.x, y: b.y, z: b.z, yaw: a.yaw, hurtTime: a.hurtTime, ex: a.ex })); }
    const sw = { world: C.W, tick: A.tick, me: cam, bots: all, remotes: new Map(), mobs, rmobs: new Map(), jvis: A.jvis, dancers: new Map(G.dancers), ghosts: [], cut: null }; for (const n of [...this.COPY, ...this.REF]) sw[n] = A[n];
    const g = {}, th = R.third, ch = R.gfx.chunks; for (const n in sw) { g[n] = G[n]; G[n] = sw[n]; } R.third = C.kid ? 0 : 1; R.replay = true; R.gfx.chunks = C.chunks;
    try { this.mesh(C); R.frame(k, dt); } finally { for (const n in g) G[n] = g[n]; R.third = th; R.replay = false; R.gfx.chunks = ch; }
    const n = this.el.querySelector('.dcn'), q = C.kid ? R.project(lerp(V.px, V.x, k), lerp(V.py, V.y, k) + (fall ? .8 : V.h + .3), lerp(V.pz, V.z, k)) : null; n.style.display = q ? '' : 'none'; if (q) n.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-100%)';
    this.el.querySelector('.dcp').style.width = clamp(1 - (performance.now() - C.t0) / 50 / (C.D + this.POST), 0, 1) * 100 + '%';
    return true;
  },
};
addEventListener('keydown', e => DCAM.key(e), true); addEventListener('pointerdown', e => DCAM.key(e), true);
