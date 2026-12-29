// ===================== rendering =====================
const R = {
  gfx: null, bo: null, bt: null, bg: null, bv: null, third: 0, fov: 70, camShake: 0, camSelf: false,
  init(cv) { this.gfx = new Gfx(cv); this.bs = new Batch(6000); this.frameN = 0; this.bo = new Batch(); this.bt = new Batch(20000); this.bg = new Batch(8000); this.bv = new Batch(16000); this.cv = cv; }, // bv = 1인칭 손: 16×16 그림은 픽셀마다 상자 하나까지 (256개 × 꼭짓점 24) + 보조손. 작으면 색 많은 아이템이 아래부터 잘림
  rebuild(max = 99) {
    const W = G.world; let n = 0; if (!W.dirty.size) return; if (max < 99) max = Math.max(max, Math.ceil(W.dirty.size / 30));
    for (const k of W.dirty) { if (n++ >= max) break; W.dirty.delete(k); const cx = k % W.cx, cz = Math.floor(k / W.cx) % W.cz, cy = Math.floor(k / (W.cx * W.cz)); this.gfx.upload(k, meshChunk(W, cx, cy, cz)); }
  },
  // 화면에 들어오는 청크만 그림 (시야 절두체, 한 칸 여유). frus = 평면 6개 × 4
  frus: new Float64Array(24), visF: null,
  setFrus(m) { const F = this.frus; for (let i = 0; i < 6; i++) { const r = i >> 1, s = i & 1 ? -1 : 1; for (let k = 0; k < 4; k++) F[i * 4 + k] = m[k * 4 + 3] + s * m[k * 4 + r]; } return this.visF || (this.visF = (key, c) => this.chunkIn(c.center)); },
  chunkIn(c) { const F = this.frus, h = CH / 2 + 1; for (let i = 0; i < 24; i += 4) { const a = F[i], b = F[i + 1], d = F[i + 2]; if (a * c.x + b * c.y + d * c.z + (Math.abs(a) + Math.abs(b) + Math.abs(d)) * h + F[i + 3] < 0) return false; } return true; },
  itemCol(id) { const D = ITEMS[id]; if (!D) return null; if (D.col) return D.col; if (D.use === 'shield') return [.6, .45, .3]; return [.95, .8, .3]; },
  // bow: dt = ticks drawn (0 = idle). Aim layout: arrow along item +y, limbs along z (MC pull frames: <0.65 / <0.9 / full)
  drawBow(b, m, dt) {
    const pull = Math.min(1, dt / 20), A = ART.get('bow');
    if (A) { const F = dt > 0 ? (ART.get('_bow' + (pull < .65 ? 0 : pull < .9 ? 1 : 2)) || A) : A; this.drawArt(b, m, F, dt > 0); return; }
    const mm = dt > 0 ? m : M4.RY(M4.RX(M4.T(m, 0, .2, 0), 1), 0), wood = [.55, .38, .2], str = [.9, .9, .9];
    for (let i = 0; i < 6; i++) { const z0 = -.36 + i * .12, z1 = z0 + .12, zc = (z0 + z1) / 2; const y = .1 * Math.cos(zc / .36 * Math.PI / 2); b.box(mm, -.025, y - .025, z0, .025, y + .025, z1, wood); }
    const ys = -.01 - pull * .16;
    if (pull > 0) { b.box(mm, -.008, ys, -.34, .008, ys + .012, .34, str); b.box(mm, -.012, ys, -.012, .012, ys + .62, .012, [.6, .45, .3]); b.box(mm, -.03, ys + .58, -.03, .03, ys + .66, .03, [.75, .75, .78]); }
    else b.box(mm, -.008, -.02, -.34, .008, -.008, .34, str);
  },
  // handheld pictures stand with their left side forward like MC (axe blade away from the holder); back = the other way (fishing rod)
  // 절단기 (마크 stonecutter 모델): 9/16 높이 몸통(옆 그림은 아래 9줄만) + 윗면 + 가운데 톱날(양쪽에서 보임)
  drawCutter(b, m, A) {
    const w = .14, h = .28 * 9 / 16, S = 1 / ATL, uv = t => [(t % ATL) * S, Math.floor(t / ATL) * S], [u, v] = uv(A.cube[0]), [p, q] = uv(A.cube[1]);
    b._c(m, -w, 0, -w, w, h, w); for (let f = 0; f < 6; f++) { if (b.full()) return; const s = BOX_S[f]; if (f < 4) b._f(f, u, v + S * 7 / 16, u + S, v + S, s, s, s, b.am); else if (f === 4) b._f(f, p, q, p + S, q + S, s, s, s, b.am); else b._f(f, u, v + S * 14 / 16, u + S, v + S, s, s, s, b.am); }
    if (A.saw < 0) return; const [a, c] = uv(A.saw), x = w * 14 / 16, y = h + .28 * 7 / 16, u0 = a + S / 16, u1 = a + S * 15 / 16, v0 = c + S * 9 / 16, v1 = c + S;
    b.quadM(m, -x, h, 0, x, h, 0, x, y, 0, -x, y, 0, u0, v0, u1, v1, 1, 1, 1); b.quadM(m, x, h, 0, -x, h, 0, -x, y, 0, x, y, 0, u0, v0, u1, v1, 1, 1, 1);
  },
  drawArt(b, m, A, aim, back) {
    if (A.banner) { const s = .02, top = .95, w = 20 * s / 2; const pole = [.55, .4, .25]; b.box(m, -.02, -.25, -.02, .02, top + .06, .02, pole); b.box(m, -.02, top, -w - .03, .02, top + .03, w + .03, pole);
      for (const [x0, x1, y, c] of A.runs) b.box(m, -.012, top - (y + 1) * s, -w + x0 * s, .012, top - y * s, -w + x1 * s, c); return; }
    if (A.saw !== undefined) return this.drawCutter(b, m, A);
    if (A.cube) { b.box(m, -.14, 0, -.14, .14, .28, .14, [1, 1, 1], A.cube[0]); b.box(m, -.141, .28, -.141, .141, .282, .141, [1, 1, 1], A.cube[1]); return; }
    if (A.pic) { (this.picQ || (this.picQ = [])).push({ m, A, aim }); return; } // own picture of a custom job: drawn with its own texture (flushPics)
    const s = A.h ? .045 : .032, f = A.h && !aim && !back; let mm = aim ? M4.RX(M4.T(m, 0, .1, 0), Math.PI / 4) : A.h ? M4.RX(M4.T(m, 0, .3, 0), (f ? 1 : -1) * Math.PI / 4) : M4.T(m, 0, .26, 0);
    for (const [x0, x1, y, c] of A.runs) b.box(mm, -s / 2, (7 - y) * s, (f ? 8 - x1 : x0 - 8) * s, s / 2, (8 - y) * s, (f ? 8 - x0 : x1 - 8) * s, c);
  },
  drawItem(b, m, id, big, dt = 0) {
    const D = ITEMS[id]; if (!D) return; const c = this.itemCol(id);
    if (D.use === 'bow') return this.drawBow(b, m, dt);
    const A = ART.get(id); if (A) { this.drawArt(b, m, A, false, id === 'rodwood'); return; } // original item model (banner / vanilla pack sprite)
    if (D.sword) { b.box(m, -.03, -.05, -.05, .03, .65, .05, c); b.box(m, -.04, .02, -.14, .04, .07, .14, [.4, .3, .2]); }
    else if (D.axe) { b.box(m, -.025, -.1, -.025, .025, .6, .025, [.45, .32, .2]); b.box(m, -.03, .4, 0, .03, .62, .2, c); }
    else if (D.hammer) { b.box(m, -.03, -.1, -.03, .03, .55, .03, [.45, .32, .2]); b.box(m, -.07, .45, -.16, .07, .62, .16, c); }
    else if (D.mace || id === 'stick_mace' || id === 'baton') { b.box(m, -.03, -.1, -.03, .03, .55, .03, id === 'baton' ? c : [.45, .32, .2]); b.box(m, -.08, .5, -.08, .08, .7, .08, id === 'baton' ? [.1, .1, .12] : c); }
    else if (D.use === 'shield') { b.box(m, -.04, -.25, -.2, .04, .45, .25, c); b.box(m, -.05, .05, -.05, .05, .15, .05, [.7, .7, .7]); }
    else if (D.use === 'bow' || D.use === 'crossbow') { b.box(m, -.02, -.25, -.02, .02, .45, .02, c); b.box(m, -.02, .08, .02, .02, .12, .25, [.85, .85, .85]); if (D.use === 'crossbow') b.box(m, -.25, .05, -.02, .25, .09, .02, c); }
    else if (id === 'rod0' || id === 'rod6' || id === 'rodwood') { b.box(m, -.02, -.1, -.02, .02, .8, .02, c); b.box(m, -.005, .3, -.005, .005, .8, .005, [.9, .9, .9]); }
    else if (D.use === 'gun') { b.box(m, -.035, 0, -.06, .035, .09, .32, c); b.box(m, -.03, -.2, -.05, .03, .02, .05, [.3, .22, .15]); b.box(m, -.012, -.06, .05, .012, 0, .1, c); }
    else if (D.staff) { b.box(m, -.025, -.15, -.025, .025, .6, .025, [.35, .25, .18]); b.box(m, -.06, .58, -.06, .06, .7, .06, [.85, .75, .3]); b.box(m, -.045, .64, -.045, .045, .76, .045, c); }
    else if (id === 'breeze_rod') { b.box(m, -.035, -.1, -.035, .035, .6, .035, c); }
    else { const s = big ? .12 : .1; b.box(m, -s, .05 - s, -s, s, .05 + s, s, c); }
  },
  // spectator head (only spectators see it): the head cube centred on the eye, turned by yaw + pitch
  drawSpecHead(b, e, alpha, sb, sk) {
    const x = e.local ? lerp(e.px, e.x, alpha) : e.x, y = e.local ? lerp(e.py, e.y, alpha) : e.y, z = e.local ? lerp(e.pz, e.z, alpha) : e.z;
    const k = (e.scale || 1) * 0.9375 / 16; let m = M4.T(M4.id(), x, y + 1.62 * (e.scale || 1), z); m = M4.RY(m, -e.yaw); m = M4.S(m, k, k, k); m = M4.RX(m, e.pitch);
    if (sb && sk) { sb.skinBox(m, -4, -4, -4, 4, 4, 4, 0, 0, 8, 8, 8, [1, 1, 1]); sb.skinBox(m, -4.5, -4.5, -4.5, 4.5, 4.5, 4.5, 32, 0, 8, 8, 8, [1, 1, 1]); }
    else { b.box(m, -4, -4, -4, 4, 4, 4, [.8, .6, .45], 0, 16); b.box(m, -4.2, 2, -4.2, 4.2, 4.3, 4.2, [.3, .2, .1]); }
  },
  // JOB_HOOK.<id>.flash(e) → 0~1: 몸 전체가 하얗게 번쩍 (마크 크리퍼 · TNT처럼), 모든 클라이언트. 스킨은 uTint로 섞음
  flashOf(e) { const H = JOB_HOOK[e.job]; return H && H.flash && H.flash(e) || 0; },
  // 땅속으로 가라앉기 · 솟아오르기 (e.sinkA = {k, t0, ms}, 두더지본찬 'sink' 이벤트): [높이, 돌기] · 데스캠은 기억해 둔 값 e.sinkV
  sinkOf(e) {
    if (e.sinkV) return e.sinkV; const A = e.sinkA; if (!A) return null; const t = performance.now() - A.t0;
    if (A.k === 'rise') { if (t > A.ms) { e.sinkA = null; return null; } const u = t / A.ms; return [-2 * (1 - u) * (1 - u), (1 - u) * 5]; }
    if (t > A.ms + 700) { e.sinkA = null; return null; } const u = clamp((t / A.ms - A.d) / (1 - A.d), 0, 1); return [-2.1 * u * u, u * u * 14]; // 다 가라앉은 뒤 조금 더 땅속에 둠 (presence 로 안 보이게 될 때까지)
  },
  drawPlayer(b, e, alpha, glowB, sb, sk) {
    { const JB = JOB_HOOK[e.job]; if (JB && JB.body && JB.body(b, e, alpha, glowB)) return; } // 직업이 몸을 통째로 바꿔 그림 (숨바꼭질 블록 모드 = 피뢰침)
    const x = e.local ? lerp(e.px, e.x, alpha) : e.x, y = e.local ? lerp(e.py, e.y, alpha) : e.y, z = e.local ? lerp(e.pz, e.z, alpha) : e.z;
    const sc = e.scale || 1; const k = sc * 0.9375 / 16, SN = this.sinkOf(e);
    const P = PERSONAS[e.persona] || PERSONAS[0];
    const job = e.job; let shirt = P.rgb.map(c => c * .7 + .1), pants = [.2, .22, .55], skin = [.8, .6, .45], boots = null, helm = null;
    const at = e.armorType; const ac = at ? ARMOR[at][2] : null; if (ac) { shirt = ac; pants = ac.map(c => c * .9); helm = ac; boots = ac; }
    if (job === 'rusher') boots = [.35, .9, .9];
    const hurt = e.hurtTime > 0, JG = JOB_HOOK[job], gray = !!(JG && JG.gray && JG.gray(e)); // JOB_HOOK.<id>.gray(e): 몸 전체를 회색으로 (수수 전투불능, 모든 클라이언트)
    const fl = this.flashOf(e); // 하얗게 번쩍 (윤톰맨 자폭 직전)
    const tint = c => { if (hurt) c = [Math.min(1, c[0] * .6 + .5), c[1] * .5, c[2] * .5]; if (gray) { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) * .35 + .28; c = [l, l, l]; } if (fl) c = c.map(v => v + (1 - v) * fl); return c; };
    const sneak = e.sneaking; const swingP = e.swingT > 0 ? 1 - e.swingT / 6 : 0;
    // MC WalkAnimationState (once per frame per entity)
    if (e._af !== this.frameN && !(e.frzT > performance.now())) { // e.frzT: 얼린 동안은 걷는 자세도 그대로
      e._af = this.frameN; const ft = Math.min(5, (this.dt || 16.7) / 50);
      let dtick; if (e.local) dtick = Math.hypot(e.x - e.px, e.z - e.pz); else { dtick = e._lx === undefined ? 0 : Math.hypot(e.x - e._lx, e.z - e._lz) / Math.max(ft, .05); e._lx = e.x; e._lz = e.z; }
      const tgt = Math.min(1, dtick * 4 / sc); e.walkA = (e.walkA || 0) + (tgt - (e.walkA || 0)) * (1 - Math.pow(0.6, ft)); e.walkP = (e.walkP || 0) + e.walkA * ft;
    }
    const wP = e.walkP || 0, wA = e.walkA || 0, legA = Math.cos(wP * 0.6662) * 1.4 * wA, armA = Math.cos(wP * 0.6662) * wA; // (내 몸은 1인칭이면 안 그려서 walkP가 없을 수 있음 → 컷씬에서 팔다리가 사라지던 것)
    const wc = G.winCut, own = G.dancers.get(e.id), dd = own || (wc && wc.w.has(e.id) ? { t0: wc.t0, yaw: e.yaw } : null), D = dd ? DANCE.pose(own ? 'gangnam' : wc.dn, (performance.now() - dd.t0) / 1000) : null; // dude 댄스: 강남스타일 · 승리 컷씬: 승리자만 춤
    let base = M4.T(M4.id(), x, y + (SN ? SN[0] : 0), z); base = M4.RY(base, -(dd ? dd.yaw : e.yaw) + (SN ? SN[1] : 0)); base = M4.S(base, k, k, k);
    if (sneak) base = M4.T(base, 0, -2, 0);
    if (D) { base = M4.RY(base, D.yaw); base = M4.T(base, D.off[0], D.off[1], D.off[2]); }
    const fall = e.cutFall || 0; if (fall) base = M4.RX(base, -fall * 1.5); // 권총 컷씬: falling flat on the back
    const S = !!(sb && sk && !glowB && !gray); const W1 = tint([1, 1, 1]); // 회색이면 스킨 그림 대신 단색 (그림은 색을 뺄 수 없어서)
    // body part: skin-textured (with overlay layer) or flat colored
    const part = (m, x0, y0, z0, x1, y1, z1, uv, ov, flat, front) => {
      if (glowB) { glowB.box(m, x0, y0, z0, x1, y1, z1, [1, 1, 1]); return; }
      if (S) { const w = x1 - x0, h = y1 - y0, d = z1 - z0; sb.skinBox(m, x0, y0, z0, x1, y1, z1, uv[0], uv[1], w, h, d, W1); if (ov) { const g = ov[2] || .25; sb.skinBox(m, x0 - g, y0 - g, z0 - g, x1 + g, y1 + g, z1 + g, ov[0], ov[1], w, h, d, W1); } }
      else b.box(m, x0, y0, z0, x1, y1, z1, tint(flat), 0, front === undefined ? -1 : front);
    };
    const armor = (m, x0, y0, z0, x1, y1, z1, c) => { if (!glowB && c) b.box(m, x0, y0, z0, x1, y1, z1, tint(c)); };
    // legs
    for (const sd of [-1, 1]) {
      let m = M4.T(base, sd * 2, 12, sneak ? -2 : 0); m = D ? DANCE.rot(m, sd < 0 ? D.rleg : D.lleg) : M4.RX(m, sd * legA);
      part(m, -2, -12, -2, 2, 0, 2, sd < 0 ? [0, 16] : [16, 48], sd < 0 ? [0, 32] : [0, 48], pants);
      if (S && ac) armor(m, -2.5, -9, -2.5, 2.5, .3, 2.5, ac);
      if (boots) armor(m, -2.6, -12.3, -2.6, 2.6, -8.5, 2.6, boots);
    }
    // body
    let bm = M4.T(base, 0, 12, 0); if (sneak) bm = M4.RX(bm, .5); if (D) bm = DANCE.rot(bm, D.body);
    part(bm, -4, 0, -2, 4, 12, 2, [16, 16], [16, 32], shirt);
    if (S && ac) armor(bm, -4.6, -.3, -2.6, 4.6, 12.4, 2.6, ac);
    // arms (slim skins: 3px)
    const slim = S && sk.slim, aw = slim ? 3 : 4, ao = slim ? 5.5 : 6;
    const heldId = e.local ? (e.inv[e.sel] ? e.inv[e.sel].id : null) : e.heldId; const offId = e.local ? (e.off ? e.off.id : null) : e.offId;
    const aiming = e.drawT > 0, cArm = e.cutArm !== undefined ? e.cutArm : G.cut && G.cut.by === e.id ? this.cutArmK() : -1; // 권총 컷씬: 쏘는 사람은 총 든 오른손만 앞으로 서서히 올림
    for (const sd of [-1, 1]) {
      let m = M4.T(bm, sd * ao, 10, 0);
      let ax = -sd * armA; if (sd === -1 && swingP > 0) ax -= Math.sin(swingP * Math.PI) * 1.4; if (aiming) ax = -Math.PI / 2 - e.pitch;
      if (sd === 1 && e.blocking) ax = -.9; if (fall) ax = -fall * 2.3 + sd * .15;
      { const JA = JOB_HOOK[job]; if (JA && JA.arm) { const v = JA.arm(e, sd, ax); if (v !== undefined) ax = v; } } // 직업 팔 동작 (정연도령 복권 긁기 …), 모든 클라이언트
      if (cArm >= 0) ax = sd < 0 ? lerp(0, -Math.PI / 2 + e.pitch, cArm) - (e.cutKick || 0) : 0;
      m = D ? DANCE.rot(m, sd < 0 ? D.rarm : D.larm) : M4.RX(m, ax);
      part(m, -aw / 2, -10, -2, aw / 2, 2, 2, sd < 0 ? [40, 16] : [32, 48], sd < 0 ? [40, 32] : [48, 48], skin);
      if (ac) armor(m, -aw / 2 - .6, -3, -2.6, aw / 2 + .6, 2.6, 2.6, ac);
      { const JA = JOB_HOOK[job]; if (JA && JA.armDraw && !glowB) JA.armDraw(b, m, e, sd, tint); } // 직업 팔 장식 (정연집합 손 꼬깔모 …), 모든 클라이언트
      const iid = sd === -1 ? (cArm >= 0 ? 'pistol' : heldId) : offId; if (e.cutArm && sd < 0) { const q = M4.T(m, 0, -14, 3); this.cutMuz = [q[12], q[13], q[14]]; } // 총구 자리
      if (iid && (!glowB || e.cutWhite) && ITEMS[iid] && !(ITEMS[iid].hide3p && JOB_HOOK[job] && JOB_HOOK[job].armDraw)) { let im = M4.T(m, 0, -9, 1); im = M4.S(im, 16 / .9375, 16 / .9375, 16 / .9375); im = M4.RX(im, Math.PI / 2 * (ITEMS[iid].use === 'shield' ? 0 : 1)); if (ITEMS[iid].use === 'shield') im = M4.RY(im, Math.PI / 2); this.drawItem(b, im, iid, false, cArm >= 0 ? 0 : e.drawT || 0); }
    }
    // head
    let hm = M4.T(bm, 0, 12, 0); if (sneak) hm = M4.RX(hm, -.5); hm = D ? DANCE.rot(hm, D.head) : M4.RX(hm, e.pitch); if (fall || e.cutJerk) hm = M4.RX(hm, -.6 * fall - (e.cutJerk || 0));
    if (S) { part(hm, -4, 0, -4, 4, 8, 4, [0, 0], [32, 0, .5]); if (helm) armor(hm, -4.7, 4.2, -4.7, 4.7, 8.8, 4.7, helm); }
    else if (glowB) glowB.box(hm, -4, 0, -4, 4, 8, 4, [1, 1, 1]);
    else { b.box(hm, -4, 0, -4, 4, 8, 4, tint([.8, .6, .45]), 0, fl ? -1 : 16); b.box(hm, -4.2, 6, -4.2, 4.2, 8.3, 4.2, tint(helm || [.3, .2, .1])); if (!helm) b.box(hm, -4.2, 5, -4.2, 4.2, 8.3, -2, tint([.3, .2, .1])); }
    const JH = JOB_HOOK[job]; if (JH && JH.head && !glowB) JH.head(b, hm, e, tint); // 직업 머리 장식 (정연집합 꼬깔콘 …), 모든 클라이언트
  },
  // dude 댄스 frogs: Frog Marauder mesh (js/data/frog.js, tools/mkfrog.py), skinned to 6 parts (2 parts per vertex) posed by the shared DANCE clips
  frogTex: null, frogM: null, bf: null,
  frogInit() {
    if (this.frogM || typeof FROG === 'undefined') return !!this.frogM;
    const v = FROG.v, n = v.length / 8, a = new Float32Array(n * 8); for (let i = 0; i < n * 8; i++) a[i] = v[i] / ((i % 8) < 6 ? 100 : 10000);
    const parts = FROG.pn.map(k => { const P = FROG.parts[k], f = P.f; return { k, p: P.p, a: P.a, F: new Float32Array([f[0], f[3], f[6], 0, f[1], f[4], f[7], 0, f[2], f[5], f[8], 0, 0, 0, 0, 1]) }; });
    this.frogM = { v: a, n, w: FROG.w, i: FROG.i, parts, ix: Object.fromEntries(FROG.pn.map((k, i) => [k, i])) };
    this.bf = new Batch(60000); this.bf.i = new Uint16Array(60000 * 6); const im = new Image(); im.onload = () => { this.frogTex = this.gfx.makeTex(im); }; im.src = FROG.tex; return true;
  },
  drawFrog(b, x, y, z, yaw, t, sc) {
    const k = sc / 16, P = DANCE.pose('gangnam', t), M = this.frogM, pi = M.parts, ix = M.ix; let base = M4.T(M4.id(), x, y, z); base = M4.RY(base, -yaw); base = M4.S(base, k, k, k);
    if (P) { base = M4.RY(base, P.yaw); base = M4.T(base, P.off[0], P.off[1], P.off[2]); }
    const at = (m, p) => M4.T(m, p[0], p[1], p[2]), R = (m, e) => P ? DANCE.rot(m, e) : m, pose = {};
    pose.body = R(at(base, pi[ix.body].p), P && P.body);
    for (const s of ['rleg', 'lleg']) pose[s] = R(at(base, pi[ix[s]].p), P && P[s]);
    for (const s of ['rarm', 'larm', 'head']) pose[s] = R(at(pose.body, pi[ix[s]].p), P && P[s]);
    const W = pi.map(q => { const a = q.a; return M4.T(M4.mul(pose[q.k], q.F), -a[0], -a[1], -a[2]); }); // model space -> world for each part
    const v = M.v, w = M.w, out = b.v, nv0 = b.nv; let o = nv0 * 9; const L0 = .32, L1 = .86, L2 = .4;
    for (let i = 0; i < M.n; i++) {
      const j = i * 8, x0 = v[j], y0 = v[j + 1], z0 = v[j + 2], nx0 = v[j + 3], ny0 = v[j + 4], nz0 = v[j + 5], A = W[w[i * 3]], B = W[w[i * 3 + 1]], wa = w[i * 3 + 2] / 100, wb = 1 - wa;
      out[o++] = wa * (A[0] * x0 + A[4] * y0 + A[8] * z0 + A[12]) + wb * (B[0] * x0 + B[4] * y0 + B[8] * z0 + B[12]);
      out[o++] = wa * (A[1] * x0 + A[5] * y0 + A[9] * z0 + A[13]) + wb * (B[1] * x0 + B[5] * y0 + B[9] * z0 + B[13]);
      out[o++] = wa * (A[2] * x0 + A[6] * y0 + A[10] * z0 + A[14]) + wb * (B[2] * x0 + B[6] * y0 + B[10] * z0 + B[14]);
      out[o++] = v[j + 6]; out[o++] = v[j + 7];
      const nx = wa * (A[0] * nx0 + A[4] * ny0 + A[8] * nz0) + wb * (B[0] * nx0 + B[4] * ny0 + B[8] * nz0), ny = wa * (A[1] * nx0 + A[5] * ny0 + A[9] * nz0) + wb * (B[1] * nx0 + B[5] * ny0 + B[9] * nz0), nz = wa * (A[2] * nx0 + A[6] * ny0 + A[10] * nz0) + wb * (B[2] * nx0 + B[6] * ny0 + B[10] * nz0), nl = Math.hypot(nx, ny, nz) || 1;
      const s = .55 + .45 * Math.max(0, (nx * L0 + ny * L1 + nz * L2) / nl); out[o++] = s; out[o++] = s; out[o++] = s; out[o++] = 1;
    }
    const I = b.i, src = M.i; let q = b.ni; for (let i = 0; i < src.length; i++) I[q++] = nv0 + src[i]; b.ni = q; b.nv += M.n;
  },
  drawFrogs() {
    if (!G.dancers.size || !this.frogInit() || !this.frogTex) return; const b = this.bf, M = this.frogM, now = performance.now(); b.reset();
    const flush = () => { if (!b.ni) return; this.gfx.bind(this.frogTex); this.gfx.drawBatch(b); this.gfx.bind(); b.reset(); };
    for (const d of G.dancers.values()) for (const f of d.frogs) {
      if (b.nv + M.n > b.cap || b.ni + M.i.length > b.i.length) flush(); // vertex AND index room (indices overflowed with many frogs)
      const pop = clamp((now - f.s0) / 250, 0, 1); this.drawFrog(b, f.x, f.y, f.z, f.yaw, (now - d.t0) / 1000, .8 * (pop < 1 ? pop * (1.15 - .15 * pop) : 1));
    }
    flush();
  },
  // 권총 컷씬 (G.cut, shooter + target only): 0) camera eases (easeOutCubic) from where it was to the side of the two, midway, both in view
  // while the shooter slowly raises the gun hand (cutArmK)  1) black  2) soft red background, the shot: only the two players + the bullet in white (cutDraw)
  cutArmK() { const k = clamp((performance.now() - G.cut.t0) / 1000 / SK.CUT_T[0], 0, 1); return k * k * (3 - 2 * k); },
  cutCam(eye, yaw, pitch) {
    const C = G.cut; document.body.classList.toggle('apvpcut', !!C); if (!C) return null;
    const T = SK.CUT_T, t = (performance.now() - C.t0) / 1000; if (t >= T[0] + T[1] + T[2]) { G.cut = null; document.body.classList.remove('apvpcut'); return null; }
    if (!C.c0) C.c0 = { eye: { ...eye }, yaw, pitch };
    if (!C.side) {
      const a = C.a, b = C.b, mx = (a[0] + b[0]) / 2, my = Math.max(a[1], b[1]) + 1.1, mz = (a[2] + b[2]) / 2, dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
      let nx = -dz / L, nz = dx / L; if (nx * (C.c0.eye.x - mx) + nz * (C.c0.eye.z - mz) < 0) { nx = -nx; nz = -nz; } // the side the camera was already on
      const asp = this.cv.clientWidth / Math.max(1, this.cv.clientHeight), D = Math.max(3.5, (L / 2 + 2.3) / (Math.tan(35 * D2R) * Math.min(asp, 1.8)) + .5);
      // blocks in the way -> the other side, then turned around the two (±30°…±90°), higher, closer; the most visible one if none is clear
      const W = G.world, pts = [[a[0], a[1] + 1.6, a[2]], [a[0], a[1] + .6, a[2]], [b[0], b[1] + 1.6, b[2]], [b[0], b[1] + .6, b[2]], [mx, my - .3, mz]];
      const vis = e => { if (W.solidAt(e.x, e.y, e.z)) return -1; let n = 0; for (const q of pts) { const vx = q[0] - e.x, vy = q[1] - e.y, vz = q[2] - e.z, l = Math.hypot(vx, vy, vz) || 1; if (!W.ray(e, { x: vx / l, y: vy / l, z: vz / l }, l - .05)) n++; } return n; };
      let best = null;
      search: for (const k of [1, .75, .5]) for (const up of [.6, 2, 4]) for (const ang of [0, 180, 30, -30, 210, 150, 60, -60, 240, 120, 90, -90]) {
        const r = ang * D2R, cx = nx * Math.cos(r) - nz * Math.sin(r), cz = nx * Math.sin(r) + nz * Math.cos(r), d = Math.max(3, D * k);
        const e = { x: mx + cx * d, y: my + up, z: mz + cz * d }, v = vis(e);
        if (!best || v > best.v) best = { e, v, d, up }; if (v === pts.length) break search;
      }
      const e = best.e; C.side = { eye: e, yaw: yawTo(mx - e.x, mz - e.z), pitch: Math.atan2(best.up + .2, best.d) };
    }
    const S = C.side, ph = t < T[0] ? 0 : t < T[0] + T[1] ? 1 : 2;
    if (ph) return { eye: S.eye, yaw: S.yaw, pitch: S.pitch, ph, k: ph === 2 ? (t - T[0] - T[1]) / T[2] : 0 };
    const k = 1 - Math.pow(1 - t / T[0], 3), A = C.c0; // easeOutCubic
    return { eye: { x: lerp(A.eye.x, S.eye.x, k), y: lerp(A.eye.y, S.eye.y, k), z: lerp(A.eye.z, S.eye.z, k) }, yaw: lerpA(A.yaw, S.yaw, k), pitch: lerp(A.pitch, S.pitch, k), ph: 0 };
  },
  cutDraw(cut, alpha) {
    const gl = this.gfx.gl, C = G.cut;
    if (cut.ph === 1) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); return; }
    gl.clearColor(.72, .13, .15, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); // soft red
    // 배경이 빨개지는 순간 발사: 총알이 머리를 통과해 뒤로 빠져나가고, 맞은 사람은 쓰러지는 동작의 가운데 부분을 0.25배속으로 (사용자 요청)
    const T2 = SK.CUT_T[2], s = cut.k * T2, sm = x => x * x * (3 - 2 * x), part = s * .25 / SK.CUT_FALL, fall = sm(clamp(.5 - T2 * .125 / SK.CUT_FALL + part, 0, 1));
    const proxy = (id, P, o) => { const src = G.entity(id) || {}; return Object.assign(Object.create(src), { id: 'cut:' + id, local: false, x: P[0], y: P[1], z: P[2], yaw: P[3], pitch: 0, walkA: 0, walkP: 0, _af: this.frameN, hurtTime: 0, swingT: 0, sneaking: false, blocking: false, scale: src.scale || 1, armorType: null, offId: null, heldId: null, drawT: 0, cutWhite: 1 }, o); };
    const f = lookVec(C.a[3], 0), h = { x: C.b[0] + f.x * .35, y: C.b[1] + 1.6, z: C.b[2] + f.z * .35 }, L = Math.hypot(h.x - C.a[0], h.z - C.a[2]) || 1; // h = 쓰러지기 시작한 머리 가운데
    const aim = -Math.atan2(h.y - C.a[1] - 1.3, L), kick = Math.min(1, s / .05) * Math.exp(-s * 3.2) * .4; // 겨눈 각도 · 반동
    const A = proxy(C.by, C.a, { heldId: 'pistol', pitch: aim, cutArm: 1, cutKick: kick }), B = proxy(C.tid, C.b, { cutFall: fall, cutJerk: .45 * Math.exp(-s * 1.5) });
    const w = this.bg; w.reset(); this.drawPlayer(w, A, alpha, w); this.drawPlayer(w, B, alpha, w);
    // 총알: 총구 -> 머리(0.05초) -> 느리게 통과해서 뒤로
    if (!C.m0) C.m0 = this.cutMuz; const m0 = C.m0, dx = h.x - m0[0], dy = h.y - m0[1], dz = h.z - m0[2], l = Math.hypot(dx, dy, dz) || 1, d = s < .05 ? (l - .3) * s / .05 : l - .3 + (s - .05) * 1.7;
    const line = M4.RX(M4.RY(M4.T(M4.id(), m0[0], m0[1], m0[2]), -yawTo(dx, dz)), -Math.atan2(dy, Math.hypot(dx, dz))); // +z = 날아가는 쪽
    w.box(line, -.05, -.05, d - .13, .05, .05, d + .13, [1, 1, 1]); w.box(line, -.028, -.028, d + .13, .028, .028, d + .2, [1, 1, 1]);
    const tr = .022 * Math.max(0, 1 - s / .8); if (tr > .002) w.box(line, -tr, -tr, 0, tr, tr, d - .13, [1, 1, 1]); // 지나간 자국
    if (s < .22) { const r = .34 * (1 - s / .22); for (let i = 0; i < 6; i++) { const q = M4.RX(M4.RY(line, i % 2 ? .6 : 0), (i - 2.5) * .42); w.box(q, -.03, -.03, .04, .03, .03, .04 + r * (i % 2 ? .7 : 1), [1, 1, 1]); } } // 총구 불꽃
    if (s > .1) { const u = s - .1; for (let i = 0; i < 9; i++) { const a = i * 2.4, v = .5 + (i * 37 % 10) / 12, z = l + .28 + u * v * 1.1, r = .05 + u * v * .55, q = M4.T(line, Math.cos(a) * r, Math.sin(a) * r - u * u * .15, z), e = .045 * (1 - u / T2 * .6); w.box(q, -e, -e, -e, e, e, e, [1, 1, 1]); } } // 머리 뒤로 튀는 조각
    gl.uniform1f(this.gfx.u.uFlat, 2); gl.uniform4f(this.gfx.u.uTint, 1, 1, 1, 1); this.gfx.drawBatch(w); gl.uniform1f(this.gfx.u.uFlat, 0); gl.uniform4f(this.gfx.u.uTint, 0, 0, 0, 0); w.reset();
  },
  drawDog(b, m, x, y, z) {
    const k = .85 / 17; let base = M4.T(M4.id(), x, y, z); base = M4.RY(base, -m.yaw); base = M4.S(base, k, k, k);
    const hurt = m.hurtTime > 0, C = c => hurt ? [Math.min(1, c[0] * .6 + .45), c[1] * .45, c[2] * .45] : c;
    const fur = C([.86, .85, .82]), dark = C([.62, .58, .55]);
    const mv = m.local ? Math.hypot(m.x - m.px, m.z - m.pz) : Math.hypot(m.tx - m.x, m.tz - m.z) * 2; const sw = Math.min(1, mv * 6) * Math.sin((m.local ? m.age : G.tick) * .9) * .7;
    for (const [lx, lz, ph] of [[-1.8, 3, 1], [1.8, 3, -1], [-1.8, -4.5, -1], [1.8, -4.5, 1]]) { let lm = M4.T(base, lx, 8, lz); lm = M4.RX(lm, sw * ph); b.box(lm, -1, -8, -1, 1, 0, 1, dark); }
    b.box(base, -3, 7, -6, 3, 13, 2, fur); b.box(base, -4, 6.5, 1, 4, 14, 6, fur);
    b.box(base, -3.2, 8.5, 5.6, 3.2, 9.6, 6.4, C([.75, .1, .1]));
    const hm = M4.T(base, 0, 12, 6);
    b.box(hm, -3, -3, 0, 3, 3, 4, fur); b.box(hm, -1.5, -3, 4, 1.5, 0, 7, dark);
    b.box(hm, -3, 3, 1, -1, 5, 2, dark); b.box(hm, 1, 3, 1, 3, 5, 2, dark);
    b.box(hm, -2.2, .5, 4, -1, 1.5, 4.2, [.08, .08, .08]); b.box(hm, 1, .5, 4, 2.2, 1.5, 4.2, [.08, .08, .08]);
    let tm = M4.T(base, 0, 12, -6); tm = M4.RX(tm, -.9 + Math.sin(G.tick * .5) * .15); b.box(tm, -1, -8, -1, 1, 0, 1, fur);
  },
  // 성진이 (세룡이): green-screen video as a sprite sheet (js/data/seongjin.js, tools/mkseongjin.py), one cell per tick.
  // Played in place on the hit spot (never moved: the fall is in the video), only turned to the camera and drawn just in front of whoever stands there. Lands on tick SJ_LAND (SK.srPigTick does the damage)
  sjTex: null,
  drawSeongjin(alpha) {
    if (!G.pigs.length || typeof SEONGJIN === 'undefined') return;
    if (!this.sjTex) { if (!this._sjIm) { const im = this._sjIm = new Image(); im.onload = () => { this.sjTex = this.gfx.makeTex(im, true); }; im.src = SEONGJIN.tex; } return; }
    const A = SEONGJIN, sb = this.bs, eye = this.cam.eye, H = 2.5, W = H * A.asp, m = .0008; sb.reset();
    for (const g of G.pigs.slice().sort((a, b) => dist3(b, eye) - dist3(a, eye))) {
      const a = G.tick + alpha - g.t0; if (a < 0 || a >= SK.SJ_END) continue; const k = Math.min(A.n - 1, Math.floor(a) + A.land - SK.SJ_LAND);
      let dx = g.x - eye.x, dz = g.z - eye.z; const l = Math.hypot(dx, dz); if (l < .3) { const v = lookVec(this.cam.yaw, 0); dx = v.x; dz = v.z; } else { dx /= l; dz /= l; }
      const f = Math.min(.5, l * .3), P = (u, y) => [g.x - dx * f - dz * u, g.y + y, g.z - dz * f + dx * u], x1 = (1 - A.cx) * W;
      const B = k >= A.k2, j = B ? k - A.k2 : k, n = B ? A.cols2 : A.cols, uw = B ? A.uw2 : A.uw, x0 = x1 - W * uw / A.uw, u = (j % n) * uw, v = (Math.floor(j / n) + (B ? A.k2 / A.cols : 0)) * A.dv; // later cells keep only the right part of the picture
      sb.am = Math.min(1, (SK.SJ_END - a) / 10); // fades out over the last half second while the video keeps playing
      sb.quadUV(P(x0, 0), P(x1, 0), P(x1, H), P(x0, H), u + m, v + m, u + uw - m, v + A.vh - m, [1, 1, 1]);
    }
    sb.am = 1; this.gfx.bind(this.sjTex); this.gfx.drawBatch(sb); this.gfx.bind(); sb.reset();
  },
  // 저리좀비켜 (dude New): 달리는 5명 (js/data/dfrun.js, tools/mkdfrun.py), 19칸을 영상 속도(초당 24칸)로 반복.
  // 그림은 달리는 쪽을 보고(뒤에서는 뒤집혀 보임), 윤곽을 따라 옆면을 세워 두께 DF_RUN.d 의 입체로 그림 (사용자 요청)
  // runEdge(k): k번째 칸의 윤곽 옆면 [방향(0 왼쪽 1 오른쪽 2 위 3 아래), 줄, 시작, 끝, r, g, b] — 한 칸을 256x144로 줄여서 처음 쓸 때 한 번만 계산
  runEdge(k) {
    const E = this._runE || (this._runE = []); if (E[k]) return E[k];
    const A = DFRUN, w = 256, h = 144, cw = this._runIm.width / A.cols, ch = this._runIm.height / A.rows, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(this._runIm, (k % A.cols) * cw, Math.floor(k / A.cols) * ch, cw, ch, 0, 0, w, h);
    return E[k] = this.edgeOf(c.getImageData(0, 0, w, h).data, w, h);
  },
  edgeOf(D, w, h) { // 그림(RGBA w×h)의 윤곽 옆면 목록 (저리좀비켜 · 스크래치 고양이)
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && D[(y * w + x) * 4 + 3] > 200, L = [], M = {}; // 그림 가장자리보다 살짝 안쪽 (틈으로 뒤가 안 비치게)
    const shade = (x, y) => { const q = y * w + x; if (M[q]) return M[q]; let a = 0, n = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (!on(x + i, y + j)) { a -= j; n += Math.abs(i) + Math.abs(j); } return M[q] = .74 + (a > 0 ? .5 : .4) * a / (n || 1); }; // 둘레의 기울기로 밝기 (위쪽 밝게, 칸마다 줄무늬가 안 생기게)
    for (let d = 0; d < 4; d++) { const side = d < 2, nx = d === 0 ? -1 : d === 1 ? 1 : 0, ny = d === 2 ? -1 : d === 3 ? 1 : 0;
      for (let i = 0; i < (side ? w : h); i++) for (let j = 0, q = null; j < (side ? h : w); j++) { const x = side ? i : j, y = side ? j : i;
        if (!on(x, y) || on(x + nx, y + ny)) { q = null; continue; }
        const o = (y * w + x) * 4, z = shade(x, y) / 255, r = D[o] * z, g = D[o + 1] * z, b = D[o + 2] * z;
        if (q && q[3] - q[2] < 6 && Math.abs(q[4] - r) + Math.abs(q[5] - g) + Math.abs(q[6] - b) < .12) q[3] = j + 1; else L.push(q = [d, i, j, j + 1, r, g, b]); } }
    return L;
  },
  drawRuns(alpha) {
    if (!G.runs.length || typeof DFRUN === 'undefined') return;
    if (!this.runTex) { if (!this._runIm) { const im = this._runIm = new Image(); im.onload = () => { this.runTex = this.gfx.makeTex(im, true); }; im.src = DFRUN.tex; } return; }
    const A = DFRUN, gl = this.gfx.gl, sb = this.bs, eye = this.cam.eye, H = SK.DF_RUN.h, W = H * A.asp / 2, T = SK.DF_RUN.d / 2, du = 1 / A.cols, dv = 1 / A.rows, m = .0008, C = [1, 1, 1];
    const L = G.runs.filter(r => !r.out).sort((a, b) => dist3(b, eye) - dist3(a, eye)).map(r => {
      const a = G.tick + alpha - r.t0, x = lerp(r.px, r.x, alpha), y = lerp(r.py, r.y, alpha) - .1, z = lerp(r.pz, r.z, alpha);
      return { k: Math.floor(Math.max(0, a) / 20 * A.fps) % A.n, am: clamp(Math.min(a / 4, (SK.DF_RUN.t - a) / 10), 0, 1), P: (u, h, o) => [x + r.dz * u + r.dx * o, y + h, z - r.dx * u + r.dz * o] }; }); // u: 앞에서 볼 때 오른쪽, o: 달리는 쪽
    gl.depthMask(true); sb.reset(); // 옆면
    for (const { k, am, P } of L) { sb.am = am; for (const [d, i, j, e, r, g, b] of this.runEdge(k)) {
      const c = [r, g, b], X = v => (v / 128 - 1) * W, Y = v => (1 - v / 144) * H;
      if (d < 2) { const x = X(i + d), t = d ? T : -T; sb.quad(P(x, Y(e), t), P(x, Y(e), -t), P(x, Y(j), -t), P(x, Y(j), t), [.002, .002, .001], c); }
      else { const y = Y(i + d - 2), t = d === 2 ? T : -T; sb.quad(P(X(j), y, t), P(X(e), y, t), P(X(e), y, -t), P(X(j), y, -t), [.002, .002, .001], c); } } }
    this.gfx.bind(); this.gfx.drawBatch(sb); sb.reset(); // 앞 · 뒤 그림
    for (const { k, am, P } of L) { const u = (k % A.cols) * du + m, v = Math.floor(k / A.cols) * dv + m, u1 = u + du - m * 2, v1 = v + dv - m * 2; sb.am = am;
      sb.quadUV(P(-W, 0, T), P(W, 0, T), P(W, H, T), P(-W, H, T), u, v, u1, v1, C); sb.quadUV(P(W, 0, -T), P(-W, 0, -T), P(-W, H, -T), P(W, H, -T), u1, v, u, v1, C); }
    sb.am = 1; this.gfx.bind(this.runTex); this.gfx.drawBatch(sb); this.gfx.bind(); sb.reset(); gl.depthMask(false);
  },
  // custom jobs' item pictures (item.img): a few stacked quads so the picture has some thickness, both sides
  flushPics() {
    const Q = this.picQ; if (!Q || !Q.length) return; const sb = this.bs;
    for (const { m, A } of Q) {
      if (!A.tex) A.tex = this.gfx.makeTex(A.cv, A.smooth); sb.reset(); sb.am = 1; const mm = M4.T(m, 0, .3, 0), r = .36;
      for (let i = -2; i <= 2; i++) { const x = i * .009, P = (y, z) => M4.tp(mm, x, y, z), c = Math.abs(i) === 2 ? 1 : .75, q = [P(-r, r), P(-r, -r), P(r, -r), P(r, r)]; sb.quadUV(q[0], q[1], q[2], q[3], 0, 0, 1, 1, [c, c, c]); sb.quadUV(q[1], q[0], q[3], q[2], 1, 0, 0, 1, [c, c, c]); }
      this.gfx.bind(A.tex); this.gfx.drawBatch(sb);
    }
    Q.length = 0; this.gfx.bind(); sb.reset();
  },
  // api.image: pictures standing in the world (MOD.sprites), far ones first
  drawSprites(alpha) {
    const eye = this.cam.eye, sb = this.bs, T = G.tick + alpha, cy = this.cam.yaw, L = [];
    for (const s of MOD.sprites) { if (s.dead || T >= s.end) continue; const o = s.on, x = o ? lerp(o.px === undefined ? o.x : o.px, o.x, alpha) : s.x, y = (o ? lerp(o.py === undefined ? o.y : o.py, o.y, alpha) : s.y) + s.dy, z = o ? lerp(o.pz === undefined ? o.z : o.pz, o.z, alpha) : s.z; L.push([Math.hypot(x - eye.x, y - eye.y, z - eye.z), s, x, y, z]); }
    L.sort((a, b) => b[0] - a[0]);
    for (const [, s, x, y, z] of L) {
      const age = (T - s.t0) / 20, tex = MOD.texOf(s.A, age); if (!tex) continue; const H = Math.max(.01, s.size + s.grow * age) / 2, W = H * s.A.w / Math.max(1, s.A.h), rot = s.spin * age, c = Math.cos(rot), n = Math.sin(rot);
      let r, u; if (s.face === 'cam') { const f = lookVec(cy, this.cam.pitch); r = { x: -Math.cos(cy), y: 0, z: -Math.sin(cy) }; u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x }; }
      else { const a = s.face === 'stand' ? yawTo(x - eye.x, z - eye.z) : s.yaw; r = { x: -Math.cos(a), y: 0, z: -Math.sin(a) }; u = s.face === 'floor' ? { x: -Math.sin(a), y: 0, z: Math.cos(a) } : { x: 0, y: 1, z: 0 }; }
      const up = s.face === 'stand' ? H : s.face === 'floor' ? .03 : 0, P = (a, b) => { const i = (a * c - b * n), j = (a * n + b * c); return [x + r.x * i * W + u.x * j * H, y + up + u.y * j * H, z + r.z * i * W + u.z * j * H]; };
      sb.reset(); sb.am = s.alpha * (s.fade ? clamp((s.end - T) / s.fade, 0, 1) : 1); const q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)];
      sb.quadUV(q[0], q[1], q[2], q[3], 0, 0, 1, 1, [1, 1, 1]); sb.quadUV(q[1], q[0], q[3], q[2], 1, 0, 0, 1, [1, 1, 1]); this.gfx.bind(tex); this.gfx.drawBatch(sb);
    }
    sb.am = 1; sb.reset(); this.gfx.bind();
  },
  // MC 휘두르기 (G.particles 'sweep', p.sw): 카메라를 보는 네모에 8프레임 그림 · 리소스팩 particle/sweep_0~7, 없으면 sweepTex 가 그린 것
  sweepTex() {
    const I = (PACK.on && PACK.data && PACK.data.itex) || {}, B = I['particle/sweep_0'] || 0; if (this._swB === B && this._swT) return this._swT; this._swB = B;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const g = cv.getContext('2d'), up = () => { if (this._swT) this.gfx.gl.deleteTexture(this._swT); this._swT = this.gfx.makeTex(cv); this.gfx.bind(); };
    for (let f = 0; f < 8; f++) { const h = Math.min(1, (f + 1) / 5), t0 = Math.max(0, h - .6), fade = f < 5 ? 1 : (8 - f) / 3.5; // 왼쪽에서 오른쪽으로 그어지는 초승달 (머리는 밝고 꼬리는 흐림)
      for (let i = 0; i <= 40; i++) { const t = i / 40; if (t < t0 || t > h) continue; const a = Math.PI * (1.08 + .84 * t), x = f * 16 + 8 + Math.cos(a) * 7.2, y = 12.5 + Math.sin(a) * 6.5, k = fade * (.35 + .65 * (t - t0) / Math.max(.01, h - t0));
        g.fillStyle = 'rgba(255,255,255,' + k.toFixed(2) + ')'; g.fillRect(Math.round(x), Math.round(y), 1, 2); g.fillStyle = 'rgba(205,205,205,' + (k * .55).toFixed(2) + ')'; g.fillRect(Math.round(x), Math.round(y) + 2, 1, 1); } }
    up();
    if (B) Promise.all([...Array(8)].map((_, i) => I['particle/sweep_' + i] ? createImageBitmap(I['particle/sweep_' + i]) : null)).then(ims => { if (this._swB !== B || ims.some(m => !m)) return; g.clearRect(0, 0, 128, 16); g.imageSmoothingEnabled = false; ims.forEach((m, i) => g.drawImage(m, i * 16, 0, 16, 16)); up(); }, () => { });
    return this._swT;
  },
  drawSweeps(alpha) {
    let L = null; for (const p of G.cut ? [] : G.parts) if (p.sw) (L || (L = [])).push(p); if (!L) return;
    const sb = this.bs, cy = this.cam.yaw, f = lookVec(cy, this.cam.pitch), rc = { x: -Math.cos(cy), y: 0, z: -Math.sin(cy) }, uc = { x: rc.y * f.z - rc.z * f.y, y: rc.z * f.x - rc.x * f.z, z: rc.x * f.y - rc.y * f.x }, tex = this.sweepTex(); // rc · uc = 카메라를 보는 판
    sb.reset(); sb.am = 1;
    for (const p of L) {
      let r = rc, u = uc; if (p.yw !== undefined) { const g = lookVec(p.yw, 0); r = { x: -Math.cos(p.yw), y: 0, z: -Math.sin(p.yw) }; u = { x: r.y * g.z - r.z * g.y, y: r.z * g.x - r.x * g.z, z: r.x * g.y - r.y * g.x }; } // 휘두른 사람이 보는 방향에 수직으로 선 판 (옆에서 보면 비스듬히)
      const fr = clamp(Math.floor((p.max - p.life + alpha) / p.max * 8), 0, 7), s = p.s, P = (a, b) => [p.x + r.x * a * s + u.x * b * s, p.y + u.y * b * s, p.z + r.z * a * s + u.z * b * s], q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], u0 = fr / 8, u1 = (fr + 1) / 8, c = [p.c, p.c, p.c];
      sb.quadUV(q[0], q[1], q[2], q[3], u0, 0, u1, 1, c); sb.quadUV(q[1], q[0], q[3], q[2], u1, 0, u0, 1, c);
    }
    this.gfx.bind(tex); this.gfx.drawBatch(sb); this.gfx.bind(); sb.reset();
  },
  // 리소스팩을 켠 사람만 마크 파티클이 보임 (사용자 요청) · 아니면 G.particles 가 MCP_ALT 의 네모 조각으로 바꿈
  mcpOn() { return !!(PACK.on && PACK.data && PACK.data.itex && PACK.data.itex['particle/glitter_0'] && PACK.data.itex['particle/explosion_15']); },
  // 수노 되감기 길 점 (리소스팩을 켜면 레드스톤 가루 그림)
  redDot(bt, x, y, z) { if (this.mcpOn()) (this._mcx || (this._mcx = [])).push({ x, y, z, vx: 0, vy: 0, vz: 0, mc: 'generic', fr: 6, max: 1, life: 1, s: .1, col: [1, .1, .1] }); else bt.cube(x, y, z, .06, [1, .1, .1], 0, .9); },
  // 마크 파티클 (p.mc = MCP 종류): 카메라를 보는 픽셀 그림 + 색. 아틀라스 한 장(512²) = 32px 칸, 가로 16프레임 × 세로 종류 (한 장짜리는 첫 칸)
  mcpTex() {
    const I = (PACK.on && PACK.data && PACK.data.itex) || {}, B = I['particle/glitter_0'] || 0, N = Object.values(I).length; if (this._mpB === B && this._mpN === N && this._mpT) return this._mpT; this._mpB = B; this._mpN = N;
    const K = Object.keys(MCP), cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), up = () => { if (this._mpT) this.gfx.gl.deleteTexture(this._mpT); this._mpT = this.gfx.makeTex(cv); this.gfx.bind(); };
    up();
    const L = []; K.forEach((k, r) => { for (let f = 0; f < (MCP[k] || 1); f++) { const b = I[MCP_SRC[k] || 'particle/' + k + (MCP[k] ? '_' + f : '')]; if (b) L.push(createImageBitmap(b).then(m => [m, f, r], () => null)); } });
    if (L.length) Promise.all(L).then(ims => { if (this._mpB !== B || this._mpN !== N) return; g.imageSmoothingEnabled = false; for (const m of ims) if (m) { const [im, f, r] = m, w = im.width, h = Math.min(w, im.height), X = f * 32, Y = r * 32, c = w / 16; if (MCP_SRC[K[r]]) g.drawImage(im, (f % 2 ? 8 : 4) * c, (f > 1 ? 8 : 4) * c, 4 * c, 4 * c, X, Y, 32, 32); else g.drawImage(im, 0, 0, w, h, X, Y, 32, 32); } up(); });
    return this._mpT;
  },
  drawMcParts(alpha) {
    let L = null; for (const p of G.cut ? [] : G.parts) if (p.mc) (L || (L = [])).push(p); if (this._mcx) { L = (L || []).concat(this._mcx); this._mcx = null; } if (!L) return;
    const sb = this.bs, cy = this.cam.yaw, f = lookVec(cy, this.cam.pitch), r = { x: -Math.cos(cy), y: 0, z: -Math.sin(cy) }, u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x }, K = this._mpK || (this._mpK = Object.fromEntries(Object.keys(MCP).map((k, i) => [k, i]))), tex = this.mcpTex(), e0 = this.cam.eye;
    sb.reset(); sb.am = 1;
    for (const p of L) {
      if (!p.max) p.max = p.life; const n = MCP[p.mc], row = K[p.mc], f0 = !n ? 0 : p.fr !== undefined ? p.fr : p.st ? p.max % n : clamp(Math.floor(p.life / p.max * n), 0, n - 1), fr = p.fw ? n - 1 - f0 : f0, s = p.s * (n && !p.st ? 1 : clamp(p.life / p.max * 3, 0, 1)) * clamp((dist3(p, e0) - .6) / 1.2, 0, 1); if (s < .004) continue; // 내 눈앞에 있는 건 작게 (1인칭에서 화면을 가리지 않게) · 프레임은 7 → 0 (바닐라 SpriteSet) · st = 고른 프레임 그대로 · fw = 0 → 끝 차례 (폭발)
      const x = p.x + p.vx * alpha, y = p.y + p.vy * alpha, z = p.z + p.vz * alpha, P = (a, b) => [x + r.x * a * s + u.x * b * s, y + u.y * b * s, z + r.z * a * s + u.z * b * s], a = P(-1, -1), b = P(1, -1), c = P(1, 1), d = P(-1, 1), u0 = fr / 16, u1 = u0 + 1 / 16, v0 = row / 16, v1 = v0 + 1 / 16;
      sb.quadUV(a, b, c, d, u0, v0, u1, v1, p.col); sb.quadUV(b, a, d, c, u1, v0, u0, v1, p.col);
    }
    this.gfx.bind(tex); this.gfx.drawBatch(sb); this.gfx.bind(); sb.reset();
  },
  // 젬웬티's allays: the MC AllayModel. Texture = vanilla entity/allay/allay (resource pack), else a drawn one
  allayTex() {
    const B = (PACK.on && PACK.data && PACK.data.itex && PACK.data.itex['entity/allay/allay']) || 0; if (this._alB === B) return this._alT; this._alB = B;
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), R4 = (c, ...L) => { g.fillStyle = c; for (const r of L) g.fillRect(...r); }, up = () => { if (this._alT) this.gfx.gl.deleteTexture(this._alT); this._alT = this.gfx.makeTex(cv); this.gfx.bind(); };
    R4('#4fe3fb', [0, 5, 20, 5], [5, 0, 5, 5]); R4('#2bb2e8', [10, 0, 5, 5], [0, 9, 20, 1], [0, 10, 10, 6]); R4('#8ff6ff', [5, 4, 5, 1]); R4('#fff', [6, 7, 1, 2], [8, 7, 1, 2]); // head + eyes, body
    R4('rgba(70,110,170,.75)', [0, 18, 10, 3], [0, 21, 1, 2], [2, 21, 1, 2], [6, 21, 3, 1], [7, 22, 1, 1]); R4('#2cc4fb', [23, 0, 6, 6], [23, 6, 6, 6]); // robe, arms
    R4('#3fc9f5', [16, 23, 7, 1], [21, 22, 3, 1], [18, 24, 2, 1], [21, 24, 2, 1], [17, 25, 2, 1], [21, 25, 1, 1], [17, 26, 1, 1]); up(); // wing
    if (B) createImageBitmap(B).then(im => { if (this._alB !== B) return; g.clearRect(0, 0, 32, 32); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, 32, 32); up(); }, () => { });
    return this._alT;
  },
  drawAllay(sb, x, y, z, yaw, t, fly) {
    const bx = (m, x0, y0, z0, x1, y1, z1, u, v, w, h, d) => sb.skinBox(m, x0, y0, z0, x1, y1, z1, u * 2, v * 2, w * 2, h * 2, d * 2, [1.12, 1.12, 1.12]); // 32x32 texture on the 64 layout · a bit brighter (it glows)
    let m = M4.T(M4.id(), x, y, z); m = M4.RY(m, -yaw); m = M4.S(m, 1 / 16, 1 / 16, 1 / 16); m = M4.T(m, 0, .5 + Math.cos(t * .16) * .6, 0);
    const hd = M4.RX(M4.T(m, 0, 3.99, 0), fly * .15); bx(hd, -2.5, 0, -2.5, 2.5, 5, 2.5, 0, 0, 5, 5, 5);
    const bd = M4.RX(M4.T(m, 0, 4, 0), fly * .785); bx(bd, -1.5, -4, -1, 1.5, 0, 1, 0, 10, 3, 4, 2); bx(bd, -1.3, -4.8, -.8, 1.3, -.2, .8, 0, 16, 3, 5, 2);
    const sway = .436 * (1 - fly) + Math.cos(t * .16 + 4.7) * .08, flap = Math.cos(t * 1.25) * Math.PI * .15;
    for (const s of [-1, 1]) {
      const am = M4.RZ(M4.T(bd, s * 1.75, -.5, 0), s * sway), o = s < 0 ? -.75 : -.25; bx(am, o, -3.5, -1, o + 1, .5, 1, 23, s < 0 ? 0 : 6, 1, 4, 2);
      let wm = M4.T(bd, s * .5, 0, -.6); wm = M4.RX(M4.RY(wm, -s * (.785 - flap)), .436 * (1 - fly)); const A = M4.tp(wm, 0, -6, -8), B = M4.tp(wm, 0, -6, 0), C = M4.tp(wm, 0, -1, 0), D = M4.tp(wm, 0, -1, -8), c = [1, 1, 1];
      sb.quadUV(A, B, C, D, .5, 22 / 32, .75, 27 / 32, c); sb.quadUV(B, A, D, C, .75, 22 / 32, .5, 27 / 32, c); // flat wing, seen from both sides (only one face is on the texture)
    }
  },
  // 점선 테두리: 플레이어 크기 상자의 모서리 12개를 짧은 흰 조각으로
  dashBox(b, e, alpha) {
    const x = e.local ? lerp(e.px, e.x, alpha) : e.x, y = e.local ? lerp(e.py, e.y, alpha) : e.y, z = e.local ? lerp(e.pz, e.z, alpha) : e.z, w = (e.w || .6) / 2 + .08, h = (e.h || 1.8) + .1;
    const C = [[x - w, y - .02, z - w], [x + w, y - .02, z - w], [x + w, y - .02, z + w], [x - w, y - .02, z + w]], E = [];
    for (let i = 0; i < 4; i++) { const a = C[i], n = C[(i + 1) % 4]; E.push([a, n], [[a[0], a[1] + h, a[2]], [n[0], n[1] + h, n[2]]], [a, [a[0], a[1] + h, a[2]]]); }
    for (const [a, c] of E) { const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(2, Math.round(L / .22)); for (let i = 0; i < n; i += 2) { const k = (i + .5) / n; b.cube(a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k, .03, [1, 1, 1], 0, .95); } }
  },
  drawAllays(alpha) {
    const sb = this.bs; sb.reset();
    for (const [id, v] of G.jvis) {
      const age = G.tick + alpha - v.t0; if (v.j !== 'jemwenti' || !v.s.v || age >= v.s.v) continue; const e = G.entity(id); if (!e || !e.alive || e.spectator || e.job !== v.j) continue;
      const at = q => q.local ? { x: lerp(q.px, q.x, alpha), y: lerp(q.py, q.y, alpha), z: lerp(q.pz, q.z, alpha) } : { x: q.x, y: q.y, z: q.z }, E = at(e), now = G.tick + alpha;
      for (let i = 0; i < SK.JW_ALLAY_N; i++) {
        const c = SK.jwAllayPos(E, i, now), n = SK.jwAllayPos(E, i, now + 1); let yaw = yawTo(n.x - c.x, n.z - c.z), fly = .45;
        const H = (v.s.h || []).find(q => q[0] === i), T = H && G.entity(H[1]), k = T ? (age + H[2]) / 10 : 2; // struck: out in 10 ticks, back in 10
        if (k < 2) { const t = at(T), u = k < 1 ? k * k : (2 - k) * (2 - k), d = k < 1 ? 1 : -1; yaw = yawTo((t.x - c.x) * d, (t.z - c.z) * d); fly = 1; c.x = lerp(c.x, t.x, u * .85); c.y = lerp(c.y, t.y + .9, u * .85); c.z = lerp(c.z, t.z, u * .85); }
        this.drawAllay(sb, c.x, c.y, c.z, yaw, now + i * 7, fly);
      }
    }
    if (sb.ni) { this.gfx.bind(this.allayTex()); this.gfx.drawBatch(sb); this.gfx.bind(); } sb.reset();
  },
  // evoker-fang style silver triangular pyramid; k: 0..1 how far it has risen out of the ground
  drawFang(b, f, k) {
    const h = .95, rad = .34, by = f.y - (1 - k) * h, top = [f.x, by + h, f.z]; const uv = tUV(0);
    const P = [0, 1, 2].map(i => { const a = f.r + i * 2.0944; return [f.x + Math.cos(a) * rad, by, f.z + Math.sin(a) * rad]; });
    const S = [1, .78, .6];
    for (let i = 0; i < 3; i++) { const p0 = P[i], p1 = P[(i + 1) % 3], c = [.82 * S[i], .84 * S[i], .9 * S[i]]; b.quad(p0, p1, top, top, uv, c); b.quad(p1, p0, top, top, uv, c); }
  },
  drawMob(b, m, alpha, glowB) {
    const x = m.local ? lerp(m.px, m.x, alpha) : m.x, y = m.local ? lerp(m.py, m.y, alpha) : m.y, z = m.local ? lerp(m.pz, m.z, alpha) : m.z;
    if (m.type === 'dog') return this.drawDog(glowB || b, m, x, y, z); if (m.type === 'cat') return; // 스크래치 고양이는 SCR.draw
    const T = MOBT[m.type]; const k = T.sc * 1.4 / 22; const cave = m.type === 'cave';
    let body = cave ? [.12, .3, .35] : [.25, .2, .18]; if (m.type === 'big') body = [.3, .18, .15]; if (m.hurtTime > 0) body = [.8, .2, .2];
    let base = M4.T(M4.id(), x, y, z); base = M4.RY(base, -m.yaw); base = M4.S(base, k, k, k);
    const B = glowB || b;
    B.box(base, -4, 5, 2, 4, 13, 10, body, 0, cave ? 22 : 19);
    B.box(base, -3, 6, -2, 3, 12, 2, body.map(c => c * .8));
    B.box(base, -5, 4, -14, 5, 13, -2, body.map(c => c * .9));
    const t = (m.local ? m.age : G.tick) * .6;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
      let lm = M4.T(base, sd * 3, 9, 2 - i * 3); lm = M4.RY(lm, sd * (-.6 + i * .4) + Math.sin(t + i) * .2); lm = M4.RZ(lm, sd * -.6);
      B.box(lm, sd > 0 ? 0 : -15, -1, -1, sd > 0 ? 15 : 0, 1, 1, body.map(c => c * .7));
    }
  },
  frame(alpha, dtMs) {
    this.dt = dtMs; this.frameN++;
    const gfx = this.gfx, gl = gfx.gl, cv = this.cv; const me = G.me;
    const dpr = Math.min(window.devicePixelRatio || 1, UI.mobile ? 1.5 : 2) * (UI.resScale || 1);
    const cw = this.cw = cv.clientWidth, ch = this.ch = cv.clientHeight; /* 한 프레임에 한 번만 읽음: project()가 이름표마다 읽어서 매번 레이아웃을 다시 계산하던 것 */ const W = Math.floor(cw * dpr), H = Math.floor(ch * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H);
    if (!this.replay) this.rebuild(G.phase === 'game' ? 6 : 99); // (데스캠은 자기 지형을 따로 만듦)
    for (const r of G.remotes.values()) r.interp();
    { const now = performance.now(); for (const [id, o] of G.rmobs) if (o.seen && now - o.seen > 4000) G.rmobs.delete(id); }
    const rk = NETK(dtMs); for (const o of G.rmobs.values()) { o.x = lerp(o.x, o.tx, rk); o.y = lerp(o.y, o.ty, rk); o.z = lerp(o.z, o.tz, rk); if (o.hurtTime > 0) o.hurtTime--; }
    // camera
    let eye, yaw, pitch, roll = 0;
    if (G.phase === 'game' && me) {
      const x = lerp(me.px, me.x, alpha), y = lerp(me.py, me.y, alpha), z = lerp(me.pz, me.z, alpha);
      yaw = me.yaw; pitch = me.pitch; eye = { x, y: y + me.eye, z };
      if (me.hurtTime > 0) roll = Math.sin(me.hurtTime / 10 * Math.PI) * .12;
      const ft = Math.min(5, (this.dt || 16.7) / 50); const bob = me.onGround && !me.spectator ? Math.hypot(me.x - me.px, me.z - me.pz) / me.scale : 0; this.bobP = (this.bobP || 0) + bob * 0.6 * Math.PI * ft; this.bobA = (this.bobA || 0) + (Math.min(1, bob * 5) - (this.bobA || 0)) * (1 - Math.pow(0.6, ft));
      if (!this.third && UI.bob) { eye.y += Math.abs(Math.cos(this.bobP)) * .07 * this.bobA * me.scale; }
      const dd = G.dancers.get(me.id);
      if (dd) { // dude 댄스: orbit camera, 5.5 behind (along the mouse look) and 1.6 up, looking at the dancer. Starts behind the head (yaw = dance yaw)
        const f = lookVec(me.yaw, me.pitch), head = { x: eye.x, y: eye.y, z: eye.z }, dir = { x: -f.x * 5.5, y: -f.y * 5.5 + 1.6, z: -f.z * 5.5 }, L = Math.hypot(dir.x, dir.y, dir.z) || 1;
        const u = { x: dir.x / L, y: dir.y / L, z: dir.z / L }, h = G.world.ray(head, u, L), dl = h ? Math.max(.5, h.t - .2) : L;
        eye = { x: head.x + u.x * dl, y: head.y + u.y * dl, z: head.z + u.z * dl }; yaw = yawTo(head.x - eye.x, head.z - eye.z); pitch = Math.atan2(eye.y - head.y + .4, Math.hypot(head.x - eye.x, head.z - eye.z));
      } else if (this.third) {
        const d = lookVec(yaw, pitch); const sgn = this.third === 1 ? -1 : 1; const dist = 4 * Math.max(1, me.scale * .8);
        const dir = { x: d.x * sgn, y: d.y * sgn, z: d.z * sgn }; const h = G.world.ray(eye, dir, dist); const dd = h ? Math.max(.3, h.t - .2) : dist;
        eye = { x: eye.x + dir.x * dd, y: eye.y + dir.y * dd, z: eye.z + dir.z * dd }; if (this.third === 2) { yaw += Math.PI; pitch = -pitch; }
      }
    } else { const t = performance.now() / 1000 * .06, c = MAPS[G.map].cam; eye = { x: c.x + Math.cos(t) * c.r, y: c.y, z: c.z + Math.sin(t) * c.r }; yaw = yawTo(c.x - eye.x, c.z - eye.z); pitch = Math.atan2(c.y - c.ty, c.r); }
    if (this.demoCam) { eye = this.demoCam.eye; yaw = this.demoCam.yaw; pitch = this.demoCam.pitch; roll = 0; } // 능력 시범 (DEMO)
    else if (G.winCut && G.phase === 'game') { // 승리 컷씬: 승리자 주위를 천천히 돌며 다가가는 카메라 (블록에 가리면 가까이)
      const wc = G.winCut, t = (performance.now() - wc.t0) / 1000, a = t * .32 + .6, c = { x: wc.c.x, y: wc.c.y + 1.1, z: wc.c.z }; let rr = 8 - Math.min(3, t * .45);
      const dir = { x: Math.cos(a), y: .38, z: Math.sin(a) }, L = Math.hypot(dir.x, dir.y, dir.z), u = { x: dir.x / L, y: dir.y / L, z: dir.z / L }, h = G.world.ray(c, u, rr); if (h) rr = Math.max(1.2, h.t - .3);
      eye = { x: c.x + u.x * rr, y: c.y + u.y * rr, z: c.z + u.z * rr }; yaw = yawTo(c.x - eye.x, c.z - eye.z); pitch = Math.atan2(eye.y - c.y, Math.hypot(c.x - eye.x, c.z - eye.z)); roll = 0; }
    const spc = !this.demoCam && !this.replay && !G.winCut && SPAWN.C ? SPAWN.cam() : null; if (spc) { eye = spc.eye; yaw = spc.yaw; pitch = spc.pitch; roll = 0; } // 스폰포인트 고르기
    this.camSelf = !!spc; if (!spc && !this.demoCam && G.phase === 'game' && me) if (!this.replay) for (const f of CAM_HOOKS) { const c = f(eye, yaw, pitch, alpha); if (c) { eye = c.eye; yaw = c.yaw; pitch = c.pitch; roll = 0; this.camSelf = c.self !== false; break; } } // 직업 카메라 (정연도령 컷씬 …): {eye, yaw, pitch, self(내 몸 그리기)}
    const cut = this.cutCam(eye, yaw, pitch); if (cut) { eye = cut.eye; yaw = cut.yaw; pitch = cut.pitch; roll = 0; }
    G.camPos = eye; this.cam = { eye, yaw, pitch }; G.dogLoops();
    let fov = this.fov; if (me && G.phase === 'game') { const f = clamp(me.moveSpeed() / me.baseSpd, .5, 3); this.fovS = lerp(this.fovS || 1, me.sprinting ? 1.1 * (1 + (f - 1) * .25) : 1 + (f - 1) * .25, .15); fov *= this.fovS; if (me.drawT > 0) fov *= 1 - .15 * Math.min(1, me.drawT / 20); const ZH = JOB_HOOK[me.job]; this.zoomS = lerp(this.zoomS || 1, (ZH && ZH.zoom && !this.demoCam && me.alive && !me.spectator && ZH.zoom(me)) || 1, .25); fov *= this.zoomS; } else this.zoomS = 1;
    { const on = this.zoomS < .8 && !this.demoCam; if (on !== !!this._scope) { this._scope = on; let el = $('scopeOv'); if (!el) { el = document.createElement('div'); el.id = 'scopeOv'; const a = $('app'); a.insertBefore(el, a.children[1] || null); /* 게임 화면 바로 위 · HUD 아래 */ } el.classList.toggle('on', on); } } // 조준경 테두리 (마크 망원경처럼 가장자리 어둡게) // 직업 조준 확대: JOB_HOOK.<id>.zoom(me) → 시야 배수
    if (spc) fov = spc.fov; this.cam.fov = fov; this.cam.asp = W / H;
    const proj = M4.persp(fov * D2R, W / H, spc ? .1 : .05, spc ? 1200 : 400); const d = lookVec(yaw, pitch);
    const up = { x: Math.sin(roll) * Math.cos(yaw), y: Math.cos(roll), z: Math.sin(roll) * Math.sin(yaw) };
    const view = M4.lookAt(eye, { x: eye.x + d.x, y: eye.y + d.y, z: eye.z + d.z }, up); const vp = M4.mul(proj, view);
    this.vp = vp; this.W = W; this.H = H;
    gl.clearColor(gfx.sky[0], gfx.sky[1], gfx.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    { const F = spc ? [lerp(SPAWN.C.fit.D * 1.5, 100, spc.k), lerp(SPAWN.C.fit.D * 2.6, 215, spc.k)] : G.world.open ? [100, 215] : [70, 160]; gfx.setU(vp, eye, F[0], F[1]); } // 안개 시작 · 끝 (넓은 맵은 뒷산이 보이게 멀리)
    if (cut && cut.ph) return this.cutDraw(cut, alpha);
    const visF = this.setFrus(vp); gl.disable(gl.BLEND); gl.depthMask(true); gfx.drawChunks('o', eye, visF);
    // dynamic opaque
    const b = this.bo; b.reset(); const bg = this.bg; bg.reset(); const bt = this.bt; bt.reset();
    for (const p of G.players()) {
      if (p.spectator || (p.local ? p.st.dc && !p.alive && !SPAWN.ghost(p) : p.dcF) || (spc && G.practice && p !== me) || (isHid(p) && !G.winCut)) continue; // (dc: 데스캠을 보는 중) !alive (shot by the 권총, waiting for the 컷씬 to end) is still drawn: visually not dead yet
      if (p === me && !this.third && !this.camSelf && !G.dancers.has(me.id) && !G.cut && !G.winCut) { if (p.job === 'suno' && p.st.rewind) { const r = p.st.rewind, i0 = r.path.length - 1 - 2 * r.k, i1 = Math.max(0, r.path.length - 65); for (let i = i0; i >= i1; i -= 3) { const q = r.path[i]; this.redDot(bt, q[0], q[1] + .1, q[2]); } } continue; }
      if (!G.winCut && (p.local ? G.tick < (p.prot || 0) : p.protF) && !(G.cut && (p.id === G.cut.by || p.id === G.cut.tid)) && (performance.now() / 120 | 0) % 2) continue; // spawn-protection blink (not for the two in the 권총 컷씬)
      if (p.ghostT > performance.now()) { (this.ghostQ || (this.ghostQ = [])).push(p); continue; } // 반투명 + 점선 테두리 (정연도령 미래로 영화관)
      const sk = SKIN.get(p.skin);
      if (sk) { const fl = this.flashOf(p); this.bs.reset(); this.drawPlayer(b, p, alpha, null, this.bs, sk); gfx.bind(sk.tex); if (fl) gl.uniform4f(gfx.u.uTint, 1, 1, 1, fl); gfx.drawBatch(this.bs); if (fl) gl.uniform4f(gfx.u.uTint, 0, 0, 0, 0); gfx.bind(); }
      else this.drawPlayer(b, p, alpha);
      const glow = p.local ? p.eff('glowing') : p.glowing; if (glow && p !== me) this.drawPlayer(b, p, alpha, bg);
      if (p.job === 'suno') { // path shown only while 공부좀 하고옴 is rewinding
        if (p.local && p.st.rewind) { const r = p.st.rewind, i0 = r.path.length - 1 - 2 * r.k, i1 = Math.max(0, r.path.length - 65); for (let i = i0; i >= i1; i -= 3) { const q = r.path[i]; this.redDot(bt, q[0], q[1] + .1, q[2]); } }
        else if (!p.local && p.rewindF && p.trail) for (let i = 0; i < p.trail.length; i += 2) { const q = p.trail[i]; this.redDot(bt, q[0], q[1], q[2]); }
      }
    }
    for (const m of G.mobs) this.drawMob(b, m, alpha); for (const m of G.rmobs.values()) this.drawMob(b, m, alpha);
    for (const a of G.arrows) { if (a.potion) { const t = (G.tick + alpha) * .4; let m = M4.T(M4.id(), a.x, a.y, a.z); m = M4.RY(m, t); m = M4.RX(m, t * .7); b.box(m, -.1, -.12, -.1, .1, .08, .1, [.45, .05, .12]); b.box(m, -.04, .08, -.04, .04, .16, .04, [.8, .8, .85]); continue; } const sp = Math.hypot(a.vx, a.vy, a.vz) || 1; let m = M4.T(M4.id(), a.x, a.y, a.z); m = M4.RY(m, -yawTo(a.vx, a.vz)); m = M4.RX(m, -Math.asin(clamp(a.vy / sp, -1, 1))); if (a.stuck) { } b.box(m, -.025, -.025, -.45, .025, .025, .05, [.55, .4, .25]); b.box(m, -.06, -.01, -.45, .06, .01, -.3, [.95, .95, .95]); b.box(m, -.05, -.05, .02, .05, .05, .1, [.6, .6, .65]); }
    for (const f of G.fangs) { const tt = G.tick + alpha; if (tt < f.at) continue; const k = clamp(Math.min((tt - f.at) / 3, (f.end - tt) / 3), 0, 1); if (k > 0) this.drawFang(b, f, k); }
    for (const dr of G.drops) { const t = (G.tick + alpha) * .1; let m = M4.T(M4.id(), dr.x, dr.y + .15 + Math.sin(t) * .05, dr.z); m = M4.RY(m, t); if (dr.it) { SCR.drop(b, m, dr.it); continue; } b.box(m, -.12, -.12, -.12, .12, .12, .12, [.45, .85, .35]); }
    for (const c of G.chains) { const tip = Math.min(c.l === undefined ? 20 : c.l, c.t <= 10 ? 2 * c.t : 20 - 2 * (c.t - 10)); for (let s = 0; s <= tip; s += .8) { let m = M4.T(M4.id(), c.o.x + c.d.x * s, c.o.y + c.d.y * s, c.o.z + c.d.z * s); m = M4.RY(m, -yawTo(c.d.x, c.d.z) + (s * 1.3 % 2 > 1 ? Math.PI / 2 : 0)); b.box(m, -.04, -.12, -.2, .04, .12, .2, [.35, .37, .42]); } }
    if (!G.cut) /* 권총 컷씬에서는 총알 궤적 같은 파티클을 숨김 */ for (const p of G.parts) if (!p.sw && !p.mc) b.cube(p.x, p.y, p.z, p.s * (p.life < 5 ? p.life / 5 : 1), p.col, 0);
    for (const f of DRAW_HOOKS) f(b, alpha); drawHeads(b);
    gfx.drawBatch(b); this.flushPics(); this.drawFrogs();
    // transparent
    gl.enable(gl.BLEND); if (G.jvis.size) this.drawAllays(alpha); gl.depthMask(false); this.drawSeongjin(alpha); this.drawRuns(alpha); for (const f of DRAW_T) f(alpha); if (spc) SPAWN.draw(); gfx.drawChunks('t', eye, visF); if (MOD.sprites.length) this.drawSprites(alpha); this.drawSweeps(alpha); this.drawMcParts(alpha);
    for (const v of G.vigs) if (v.t < 45 + VIG_N) { const F = [[0, 1], [-1, 0], [0, -1], [1, 0]][v.d]; const L = [-F[1], F[0]];
      for (let kk = 0; kk <= Math.min(VIG_N - 1, v.t); kk++) { if (v.t >= 45 + kk) continue; const fw = kk + 1; const cx = v.x + F[0] * fw + .5, cz = v.z + F[1] * fw + .5; const hx = Math.abs(L[0]) * (VIG_W + .5) + Math.abs(F[0]) * .5, hz = Math.abs(L[1]) * (VIG_W + .5) + Math.abs(F[1]) * .5; bt.box(null, cx - hx, v.y - 20, cz - hz, cx + hx, v.y + 21, cz + hz, [1, .1, .1], 21, -1, .28, false); } }
    gfx.drawBatch(bt); bt.reset();
    // dash afterimage: the player's own model + skin, frozen in that pose and fading out (cursor-trail style)
    for (const g of G.ghosts) {
      const e = g.e; if (!e || e.spectator || Math.hypot(e.x - g.x, e.z - g.z) < .7) continue; const am = .5 * g.life / 10;
      const q = Object.create(e); Object.assign(q, { local: true, x: g.x, y: g.y, z: g.z, px: g.x, py: g.y, pz: g.z, yaw: g.yaw, pitch: g.pitch, walkP: g.walkP, walkA: g.walkA, _af: this.frameN, hurtTime: 0, swingT: 0, sneaking: false });
      const sk = SKIN.get(e.skin); bt.am = am;
      if (sk) { const sb = this.bs; sb.reset(); sb.am = am; this.drawPlayer(bt, q, alpha, null, sb, sk); gfx.bind(sk.tex); gfx.drawBatch(sb); gfx.bind(); sb.am = 1; }
      else this.drawPlayer(bt, q, alpha);
      bt.am = 1;
    }
    // 반투명 50% + 점선 테두리 (p.ghostT: 정연도령 미래로 영화관에 맞은 사람)
    if (this.ghostQ && this.ghostQ.length) { for (const p of this.ghostQ) {
      const sk = SKIN.get(p.skin); bt.am = .5;
      if (sk) { const sb = this.bs; sb.reset(); sb.am = .5; this.drawPlayer(bt, p, alpha, null, sb, sk); gfx.bind(sk.tex); gfx.drawBatch(sb); gfx.bind(); sb.am = 1; }
      else this.drawPlayer(bt, p, alpha);
      bt.am = 1; this.dashBox(bt, p, alpha);
    } this.ghostQ.length = 0; }
    // 관전자끼리: 다른 관전자는 마크처럼 반투명한 머리만 (어디를 보는지 = 머리 방향)
    if (me && me.spectator && G.phase === 'game') for (const p of G.players()) {
      if (p === me || !p.spectator) continue; const sk = SKIN.get(p.skin); bt.am = .45;
      if (sk) { const sb = this.bs; sb.reset(); sb.am = .45; this.drawSpecHead(bt, p, alpha, sb, sk); gfx.bind(sk.tex); gfx.drawBatch(sb); gfx.bind(); sb.am = 1; }
      else this.drawSpecHead(bt, p, alpha);
      bt.am = 1;
    }
    gfx.drawBatch(bt);
    // glowing silhouettes
    if (bg.ni) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(gfx.u.uFlat, 1); gl.uniform4f(gfx.u.uTint, 1, 1, .85, 1); gfx.drawBatch(bg); gl.uniform1f(gfx.u.uFlat, 0); gl.uniform4f(gfx.u.uTint, 0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); }
    gl.depthMask(true); gl.disable(gl.BLEND); if (this.picQ) this.picQ.length = 0; // (afterimages don't show pictures)
    // view model
    if (G.phase === 'game' && me && !this.third && !this.camSelf && !me.spectator && !G.dancers.has(me.id) && !G.cut && !G.winCut) {
      gl.clear(gl.DEPTH_BUFFER_BIT); const bv = this.bv; bv.reset();
      const vproj = M4.persp(70 * D2R, W / H, .01, 10); const vview = M4.lookAt({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 });
      gfx.setU(M4.mul(vproj, vview), { x: 0, y: 0, z: 0 }, 100, 200); { const fl = this.flashOf(me); if (fl) gl.uniform4f(gfx.u.uTint, 1, 1, 1, fl); } // 내 손도 번쩍
      const sw = me.swingT > 0 ? Math.sin((1 - me.swingT / 6) * Math.PI) : 0; const bobx = Math.sin(this.bobP || 0) * .03 * (this.bobA || 0), boby = -Math.abs(Math.cos(this.bobP || 0)) * .03 * (this.bobA || 0);
      const id = me.inv[me.sel] ? me.inv[me.sel].id : null;
      let m = M4.T(M4.id(), -.42 + bobx - sw * .1, -.48 + boby + sw * .1, .7 + sw * .1);
      const eq = Math.max(0, (UI.equip || 0)); m = M4.T(m, 0, -eq * .5, 0);
      if (id) {
        let im = M4.T(m, -.08, .02, .15); im = M4.S(im, .6, .6, .6);
        if (ITEMS[id].use === 'shield') { im = M4.RY(im, me.blocking ? .9 : 1.3); if (me.blocking) im = M4.T(im, -.2, .15, 0); }
        else if (ITEMS[id].use === 'bow' && me.drawT > 0) { const V = [.05, .22, 0, 1.45, -.35, -.25]; im = M4.T(im, V[0], V[1], V[2]); im = M4.RY(im, V[4]); im = M4.RX(im, V[3]); im = M4.RZ(im, V[5]); const sh = me.drawT >= 20 ? Math.sin(G.tick * 1.3) * .006 : 0; im = M4.T(im, sh, 0, sh); } // drawing: arrow points forward
        else if (ITEMS[id].use === 'crossbow') { im = M4.RZ(im, .5); im = M4.RX(im, .2 - sw); }
        else { im = M4.RX(im, .55 - sw * 1.3); im = M4.RZ(im, .35); im = M4.RY(im, .3); }
        this.drawItem(bv, im, id, true, me.drawT || 0);
      }
      else { let am = M4.T(m, -.05, -.08, .1); am = M4.RX(am, -1.25 - sw * .8); am = M4.RY(am, -.35); const sk = SKIN.get(me.skin);
        if (sk) { const sb = this.bs; sb.reset(); let a2 = M4.RX(am, Math.PI / 2); a2 = M4.S(a2, .03, .03, .03); const aw = sk.slim ? 3 : 4; sb.skinBox(a2, -aw / 2, -12, -2, aw / 2, 2, 2, 40, 16, aw, 14, 4, [1, 1, 1]); gfx.bind(sk.tex); gfx.drawBatch(sb); gfx.bind(); }
        else bv.box(am, -.06, -.06, -.1, .06, .06, .45, [.8, .6, .45]); }
      if (me.off && ITEMS[me.off.id].use === 'shield') { let om = M4.T(M4.id(), .5, -.55 + (me.blocking ? .2 : 0), .7 - (me.blocking ? .15 : 0)); om = M4.RY(om, me.blocking ? .5 : .1); this.drawItem(bv, om, me.off.id, true); }
      if (me.hurtTime > 0) gl.uniform4f(gfx.u.uTint, .8, 0, 0, .3 * me.hurtTime / 10);
      gfx.drawBatch(bv); this.flushPics(); gl.uniform4f(gfx.u.uTint, 0, 0, 0, 0);
    }
  },
  // world ray through a screen point (CSS px of the canvas)
  rayAt(sx, sy) {
    const c = this.cam; if (!c) return null; const w = this.cv.clientWidth, h = this.cv.clientHeight; const nx = 2 * sx / w - 1, ny = 1 - 2 * sy / h; const t = Math.tan(c.fov * D2R / 2);
    const f = lookVec(c.yaw, c.pitch); let rx = -f.z, rz = f.x; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = -rz * f.y, uy = rz * f.x - rx * f.z, uz = rx * f.y; // up = right x forward
    const dx = f.x + rx * nx * t * c.asp + ux * ny * t, dy = f.y + uy * ny * t, dz = f.z + rz * nx * t * c.asp + uz * ny * t; const l = Math.hypot(dx, dy, dz);
    return { o: c.eye, d: { x: dx / l, y: dy / l, z: dz / l } };
  },
  project(x, y, z) { const m = this.vp; const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw <= .1) return null; return { x: (cx / cw * .5 + .5) * this.cw, y: (1 - (cy / cw * .5 + .5)) * this.ch, d: cw }; },
};
