// ===================== 손에 든 아이템 · 맨손 (HELD): 마인크래프트 1.21.4와 같은 모양 · 자리 · 움직임 =====================
// 두 엔진이 같이 씀 — 4중인격 R(10_render.js), 랜덤블록 RR(27_rbs_render.js). 손에 든 아이템은 꼭 여기로만 그림.
//   HELD.fp({...})                 1인칭 손 전체 (맨손 · 아이템 · 보조손 방패 · 휘두르기 · 꺼내기 · 활 당기기 · 먹기 · 걸을 때 흔들림 · 시점 따라오기)
//   HELD.tp(b, 팔 행렬, 모양, 왼손?)  3인칭 손 (팔 행렬 = 팔 가운데, 1px 단위, 위가 +y)
//   HELD.pose(...)                 3인칭 팔 각도 (들고 있을 때 · 막을 때 · 활)
//   HELD.spec4(id) / spec2(id)     아이템 → 모양 { k: 종류(D의 이름), q: 면 목록 | pic: 직업 그림 }. 4 = 4중인격 ITEMS, 2 = 랜덤블록 RIT
// 그림: 리소스팩이 켜져 있으면 바닐라 텍스처, 아니면 직접 그린 HELDPX(20d_held_px.js), 둘 다 없으면 아이템의 이모지를 16×16으로
const HELD = {
  // 바닐라 모델의 display 값: [회전°, 이동(1/16칸), 크기]. fp 1인칭 · tp 3인칭 · L 왼손(따로 적힌 모델만)
  D: {
    flat: { fp: [[0, -90, 25], [1.13, 3.2, 1.13], .68], tp: [[0, 0, 0], [0, 3, 1], .55] }, // item/generated
    tool: { fp: [[0, -90, 25], [1.13, 3.2, 1.13], .68], tp: [[0, -90, 55], [0, 4, .5], .85] }, // item/handheld
    rod: { fp: [[0, 90, 25], [0, 1.6, .8], .68], tp: [[0, 90, 55], [0, 4, 2.5], .85] }, // item/handheld_rod
    mace: { fp: [[0, -90, 25], [0, 3, .8], .9], tp: [[0, -90, 55], [0, 4, 1], 1] }, // item/handheld_mace
    bow: { fp: [[0, -90, 25], [1.13, 3.2, 1.13], .68], tp: [[-80, 260, -40], [-1, -2, 2.5], .9] },
    block: { fp: [[0, 45, 0], [0, 0, 0], .4], tp: [[75, 45, 0], [0, 2.5, 0], .375] }, // block/block
    orient: { fp: [[0, 135, 0], [0, 0, 0], .4], tp: [[75, 45, 0], [0, 2.5, 0], .375] }, // block/orientable (화로)
    chest: { fp: [[0, 315, 0], [0, 0, 0], .4], tp: [[75, 315, 0], [0, 2.5, 0], .375] },
    banner: { fp: [[0, 90, 0], [0, 0, 0], .375], tp: [[0, 90, 0], [0, 2, .5], .375] },
    spy: { fp: [[0, 0, 0], [0, 0, 0], 1], tp: [[0, 0, 0], [0, -2, 0], 1] },
    trident: { fp: [[0, -90, 25], [-3, 17, 1], 1], tp: [[0, 60, 0], [11, 17, -2], 1] },
    shield: { fp: [[0, 180, 5], [-10, 2, -10], 1.25], fpL: [[0, 180, 5], [10, 0, -10], 1.25], tp: [[0, 90, 0], [10, 6, -4], 1], tpL: [[0, 90, 0], [10, 6, 12], 1] },
    shieldB: { fp: [[0, 180, -5], [-15, 5, -11], 1.25], fpL: [[0, 180, -5], [5, 5, -11], 1.25], tp: [[45, 155, 0], [-3.49, 11, -2], 1], tpL: [[45, 155, 0], [11.51, 7, 2.5], 1] }, // 막는 중
    gun: { fp: [[0, 90, 0], [0, 3.2, 1.13], .68], tp: [[0, 90, 0], [0, 0, 0], .55] }, // 권총 (마크에 없음): 총구가 앞으로
  },
  apply(m, k, v, left) { const E = this.D[k], [r, t, s] = left && E[v + 'L'] || E[v], i = left ? -1 : 1; return M4.T(M4.S(M4.RZ(M4.RY(M4.RX(M4.T(m, i * t[0] / 16, t[1] / 16, t[2] / 16), r[0] * D2R), i * r[1] * D2R), i * r[2] * D2R), s, s, s), -.5, -.5, -.5); },

  // ---------- 면 { p: 네 점(xyz ×4, 바깥에서 볼 때 시계 반대 방향, 아이템 상자 = 0~1), u: 점마다 uv | null = 단색, c: 색 } ----------
  quad(P, u, c) { return { p: Float32Array.of(...P[0], ...P[1], ...P[2], ...P[3]), u, c }; },
  tuv(t, u0, v0, u1, v1) { const S = 1 / ATL, x = (t % ATL) * S, y = Math.floor(t / ATL) * S, a = x + u0 / 16 * S, b = y + v0 / 16 * S, c = x + u1 / 16 * S, d = y + v1 / 16 * S; return [a, d, c, d, c, b, a, b]; }, // 타일 안의 네모 (1/16 단위)
  // 같은 색끼리 네모로 묶기: at(x, y) → [r, g, b] | null, out(x0, y0, x1, y1, 색 0~1)
  rects(at, w, h, out) {
    const G = [], used = new Uint8Array(w * h), eq = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) G.push(at(x, y) || null);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = G[y * w + x]; if (!c || used[y * w + x]) continue; let x1 = x + 1, y1 = y + 1; const ok = (i, j) => !used[j * w + i] && eq(G[j * w + i], c);
      while (x1 < w && ok(x1, y)) x1++; for (; y1 < h; y1++) { let all = true; for (let i = x; i < x1; i++) if (!ok(i, y1)) { all = false; break; } if (!all) break; }
      for (let j = y; j < y1; j++) for (let i = x; i < x1; i++) used[j * w + i] = 1; out(x, y, x1, y1, [c[0] / 255, c[1] / 255, c[2] / 255]);
    }
  },
  // 납작한 그림 → 1/16칸 두께 (마크 item/generated: 앞 z 8.5/16 · 뒤 7.5/16 + 보이는 픽셀의 테두리). tile이 있으면 앞뒤는 아틀라스 타일 그대로
  flat(at, w, h, tile) {
    const Q = [], a = 7.5 / 16, z = 8.5 / 16, X = v => v / w, Y = v => 1 - v / h, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !!at(x, y), q = (P, c, u) => Q.push(this.quad(P, u || null, c));
    const face = (x0, y0, x1, y1, c, u, v) => { q([[X(x0), Y(y1), z], [X(x1), Y(y1), z], [X(x1), Y(y0), z], [X(x0), Y(y0), z]], c, u); q([[X(x1), Y(y1), a], [X(x0), Y(y1), a], [X(x0), Y(y0), a], [X(x1), Y(y0), a]], c, v); };
    if (tile !== undefined) face(0, 0, w, h, [1, 1, 1], this.tuv(tile, 0, 0, 16, 16), this.tuv(tile, 16, 0, 0, 16)); else this.rects(at, w, h, (x0, y0, x1, y1, c) => face(x0, y0, x1, y1, c));
    const run = (n, m, get, out) => { for (let j = 0; j < m; j++) for (let i = 0; i < n;) { const c = get(i, j); if (!c) { i++; continue; } let k = i + 1; for (; k < n; k++) { const d = get(k, j); if (!d || d[0] !== c[0] || d[1] !== c[1] || d[2] !== c[2]) break; } out(i, k, j, [c[0] / 255, c[1] / 255, c[2] / 255]); i = k; } };
    run(w, h, (x, y) => on(x, y) && !on(x, y - 1) && at(x, y), (p, k, y, c) => q([[X(p), Y(y), z], [X(k), Y(y), z], [X(k), Y(y), a], [X(p), Y(y), a]], c));
    run(w, h, (x, y) => on(x, y) && !on(x, y + 1) && at(x, y), (p, k, y, c) => q([[X(p), Y(y + 1), a], [X(k), Y(y + 1), a], [X(k), Y(y + 1), z], [X(p), Y(y + 1), z]], c));
    run(h, w, (y, x) => on(x, y) && !on(x - 1, y) && at(x, y), (p, k, x, c) => q([[X(x), Y(k), a], [X(x), Y(k), z], [X(x), Y(p), z], [X(x), Y(p), a]], c));
    run(h, w, (y, x) => on(x, y) && !on(x + 1, y) && at(x, y), (p, k, x, c) => q([[X(x + 1), Y(k), z], [X(x + 1), Y(k), a], [X(x + 1), Y(p), a], [X(x + 1), Y(p), z]], c));
    return Q;
  },
  // 마크 ModelPart 상자(아래가 +y, 상자 x y z w h d, 텍스처 자리 u v)의 면마다 [네 점(uv 차례 u1v0 · u0v0 · u0v1 · u1v1), u0, v0, u1, v1]. gr = 부풀리기, mir = 좌우 뒤집은 상자
  faces(x, y, z, w, h, d, u, v, gr = 0, mir = false) {
    const j = u, k = u + d, l = k + w, m = l + w, n = l + d, o = n + w, p = v, q = v + d, r = q + h; let X = x - gr, F = x + w + gr; const Y = y - gr, G = y + h + gr, Z = z - gr, H = z + d + gr; if (mir) [X, F] = [F, X];
    const L = [[[[F, Y, H], [X, Y, H], [X, Y, Z], [F, Y, Z]], k, p, l, q], [[[F, G, Z], [X, G, Z], [X, G, H], [F, G, H]], l, q, m, p], [[[X, Y, Z], [X, Y, H], [X, G, H], [X, G, Z]], j, q, k, r],
      [[[F, Y, Z], [X, Y, Z], [X, G, Z], [F, G, Z]], k, q, l, r], [[[F, Y, H], [F, Y, Z], [F, G, Z], [F, G, H]], l, q, n, r], [[[X, Y, H], [F, Y, H], [F, G, H], [X, G, H]], n, q, o, r]];
    return mir ? L.map(([P, a, b, c, e]) => [[P[1], P[0], P[3], P[2]], c, b, a, e]) : L; // 뒤집으면 감는 방향도 뒤집어야 바깥이 보임
  },
  // 텍스처의 네모(u0 v0 ~ u1 v1, 거꾸로면 뒤집힘)를 네 점에 칠함 → 색 면들. tr = 점 옮기기
  paint(Q, [P, u0, v0, u1, v1], at, tr) {
    const W = Math.abs(u1 - u0), H = Math.abs(v1 - v0), su = u1 < u0 ? -1 : 1, sv = v1 < v0 ? -1 : 1, [A, B, C] = P, pt = (s, t) => { const k = s / W, g = t / H; return tr([0, 1, 2].map(i => B[i] + (A[i] - B[i]) * k + (C[i] - B[i]) * g)); };
    this.rects((x, y) => at(Math.floor(u0 + (x + .5) * su), Math.floor(v0 + (y + .5) * sv)), W, H, (a, b, c, d, col) => Q.push(this.quad([pt(a, d), pt(c, d), pt(c, b), pt(a, b)], null, col)));
  },
  // 블록 모델 상자(위가 +y, 0~16)의 면: 면 이름 → 텍스처 네모
  elem(Q, [x0, y0, z0], [x1, y1, z1], uv, put) {
    const C = { s: [[x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [x1, y0, z1]], n: [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], w: [[x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [x0, y0, z1]], e: [[x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0]], u: [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], d: [[x1, y0, z1], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0]] };
    for (const f in uv) put(Q, C[f], uv[f], f);
  },

  // ---------- 텍스처 픽셀 (모델에 쓰는 그림) ----------
  P: {},
  px(path) { // → { at(x, y), q: 만든 면을 담아 두는 곳 }. 리소스팩 그림이 풀리거나 켜고 끄면 새 것으로 바뀜
    const S = APP === 'rbs' ? RPACK.on && RPACK.data && RPACK.data.tex : PACK.on && PACK.data && PACK.data.itex, B = S && S[path] || 0; let e = this.P[path]; if (e && e.B === B) return e;
    e = this.P[path] = { B, at: HELDPX.get(path), q: {} };
    if (B) createImageBitmap(B).then(im => { if (this.P[path] !== e) return; const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h).data;
      this.P[path] = { B, at: (x, y) => { const i = (y * w + x) * 4; return x >= 0 && y >= 0 && x < w && y < h && d[i + 3] > 25 ? [d[i], d[i + 1], d[i + 2]] : null; }, q: {} }; }, () => { });
    return e;
  },
  model(k, path, make) { const e = this.px(path); return { k, q: e.q[k] || (e.q[k] = make(e.at)) }; },
  parts(at, L, tr) { const Q = []; for (const b of L) for (const f of this.faces(...b)) this.paint(Q, f, at, tr); return Q; },
  shield(blocking) { const s = this.model('shield', 'entity/shield_base_nopattern', at => this.parts(at, [[-6, -11, -2, 12, 22, 1, 0, 0], [-1, -3, -1, 2, 6, 6, 26, 0]], ([x, y, z]) => [x / 16, -y / 16, -z / 16])); if (blocking) s.k = 'shieldB'; return s; },
  trident() { return this.model('trident', 'entity/trident', at => this.parts(at, [[-.5, 2, -.5, 1, 25, 1, 0, 6], [-1.5, 0, -.5, 3, 2, 1, 4, 0], [-2.5, -3, -.5, 1, 4, 1, 4, 3], [-.5, -4, -.5, 1, 4, 1, 0, 0], [1.5, -3, -.5, 1, 4, 1, 4, 3, 0, true]], ([x, y, z]) => [x / 16, -y / 16, -z / 16])); },
  spyglass() {
    return this.model('spy', 'item/spyglass_model', at => { const Q = [], put = (Q, P, uv) => this.paint(Q, [P, ...uv], at, p => p.map(v => v / 16)), s = (a, b) => ({ n: a, s: a, w: a, e: a, ...b });
      this.elem(Q, [7, 8.5, 7], [9, 13.5, 9], s([0, 2, 2, 7], { u: [0, 0, 2, 2] }), put); this.elem(Q, [6.9, 2.4, 6.9], [9.1, 8.6, 9.1], s([0, 7, 2, 13], { u: [0, 5, 2, 7], d: [0, 13, 2, 15] }), put); return Q; });
  },
  banner(id) { // 360의 깃발: 바닐라 깃발 모델 (깃대 · 가로대 · 천), 무늬는 bannerPixels
    return this.model('banner', 'entity/banner_base', () => ({})).q[id] || (this.px('entity/banner_base').q.banner[id] = (() => {
      const P = bannerPixels(id).map(r => r.map(c => [c, c.map(v => v * .9 | 0)])), at = this.px('entity/banner_base').at, tr = ([x, y, z]) => [.5 + x / 24, -y / 24, .5 - z / 24], Q = this.parts(at, [[-1, -42, -1, 2, 42, 2, 44, 0], [-10, -44, -1, 20, 2, 2, 0, 42]], tr);
      return Q.concat(this.parts((u, v) => P[clamp(v - 1, 0, 39)][u < 1 ? 0 : u < 21 ? u - 1 : u < 22 ? 19 : v < 1 ? u - 21 : clamp(41 - u, 0, 19)][u < 1 || u === 21 || v < 1 ? 1 : 0], [[-10, -44, -2, 20, 40, 1, 0, 0]], tr));
    })());
  },

  // ---------- 4중인격 아이템 ----------
  own: new Map(), slot: new Map(),
  tile4(path) { // 리소스팩이 없을 때 블록 그림을 아틀라스의 빈 칸(45~63)에 그려 넣음
    let t = this.slot.get(path); if (t !== undefined) return t; const at = HELDPX.get(path); if (!at || this.slot.size > 18) return 0; t = 45 + this.slot.size; this.slot.set(path, t);
    const g = R.gfx.atlasCv.getContext('2d'), I = g.createImageData(16, 16); for (let i = 0; i < 256; i++) { const c = at(i % 16, i >> 4); if (c) I.data.set([c[0], c[1], c[2], 255], i * 4); } g.putImageData(I, (t % ATL) * TS, Math.floor(t / ATL) * TS); R.gfx.refreshAtlas(); return t;
  },
  cube4(id) { const a = ART.get(id), C = ITEM_ART[id].cube; return a && a.cube ? [...a.cube, a.saw] : C.map(p => this.tile4(p)); }, // [옆, 위, 톱날?] 타일
  cubeQ([side, top, saw]) {
    const Q = [], cut = saw !== undefined, h = cut ? 9 : 16, put = (Q, P, [t, ...u]) => { const v = this.tuv(t, ...u), p = P.map(q => q.map(c => c / 16)); Q.push(this.quad([p[2], p[3], p[0], p[1]], v, [1, 1, 1])); }, s = [side, 0, 16 - h, 16, 16];
    this.elem(Q, [0, 0, 0], [16, h, 16], { n: s, s, w: s, e: s, u: [top, 0, 0, 16, 16], d: [top, 0, 0, 16, 16] }, put); if (cut && saw >= 0) this.elem(Q, [1, 9, 8], [15, 16, 8], { n: [saw, 1, 9, 15, 16], s: [saw, 1, 9, 15, 16] }, put); return Q; // 절단기: 9/16 높이 몸통 + 톱날
  },
  faceCube(at, n) { const Q = [], u = [0, 0, n, n]; this.elem(Q, [0, 0, 0], [16, 16, 16], { n: u, s: u, w: u, e: u, u, d: u }, (Q, P, uv) => this.paint(Q, [P, ...uv], at, p => p.map(v => v / 16))); return Q; }, // 여섯 면이 같은 그림 (ART.PIX cube)
  grid(runs, w, h) { const G = new Array(w * h).fill(null); for (const [x0, x1, y, c] of runs) for (let x = x0; x < x1; x++) G[y * w + x] = [Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)]; return (x, y) => G[y * w + x]; },
  emoji(id, icon) { // 그림이 없는 아이템 (직접 만든 직업의 아이템 …): 이모지를 16×16 픽셀 그림으로
    const k = id + icon; if (this.own.has(k)) return this.own.get(k); const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '104px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(icon || '❔', 64, 70);
    const s = document.createElement('canvas'); s.width = s.height = 16; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data, a = { at: (x, y) => { const i = (y * 16 + x) * 4; return d[i + 3] > 110 ? [d[i] & 0xf8, d[i + 1] & 0xf8, d[i + 2] & 0xf8] : null; } }; this.own.set(k, a); return a;
  },
  draw4(id, A) { // 리소스팩이 없을 때: 직접 그린 그림을 바닐라와 같은 순서 · 색으로 겹침
    if (this.own.has(id)) return this.own.get(id); let a = null; const L = A.l.map(([p, t]) => [HELDPX.get(p), t]);
    if (L.every(l => l[0])) { const G = []; for (let i = 0; i < 256; i++) { let c = null; for (const [at, t] of L) { const v = at(i % 16, i >> 4); if (v) c = t === undefined ? v : [v[0] * (t >> 16 & 255) / 255 | 0, v[1] * (t >> 8 & 255) / 255 | 0, v[2] * (t & 255) / 255 | 0]; } G.push(c); } a = { at: (x, y) => G[y * 16 + x] }; }
    this.own.set(id, a); return a;
  },
  kind(path) { return /^item\/(\w+_(sword|pickaxe|axe|shovel|hoe)|stick|bone|blaze_rod|breeze_rod)$/.test(path) ? 'tool' : path === 'item/mace' ? 'mace' : path === 'item/fishing_rod' ? 'rod' : /^item\/bow(_|$)/.test(path) ? 'bow' : 'flat'; },
  spec4(id, drawT = 0, blocking = false) {
    const D = ITEMS[id]; if (!D || id === 'fist') return null; // 맨손
    if (BANNER_PAT[id]) return { k: 'banner', q: this.banner(id) }; if (D.use === 'bow' && drawT > 0) { const p = drawT / 20; id = '_bow' + (p < .65 ? 0 : p < .9 ? 1 : 2); }
    const A = ITEM_ART[id], img = D.img && MOD.itemArt(D.img), fix = ART.PIX[id] && ART.PIX[id].always; let k = D.use === 'gun' ? 'gun' : D.sword || D.axe || D.hammer || D.mace || D.staff ? 'tool' : 'flat';
    if (img) return { k, pic: img }; if (!A && !fix && D.use === 'shield') return this.shield(blocking);
    if (A && !fix) { if (A.cube) { const c = this.cube4(id), n = 'cube' + c; if (!this.own.has(n)) this.own.set(n, { k: 'block', q: this.cubeQ(c) }); return this.own.get(n); } const p = A.l[0][0]; if (p === 'item/spyglass') return this.spyglass(); if (p === 'item/trident') return this.trident(); k = this.kind(p); }
    const a = ART.get(id) || (A && A.l && this.draw4(id, A)) || (ART.PIX[id] && ART.pix(id)) || this.emoji(id, D.icon); return a.sp || (a.sp = a.face ? { k: 'block', q: this.faceCube(a.face, a.n) } : { k, q: this.flat(a.at || this.grid(a.runs, 16, 16), 16, 16) });
  },

  // ---------- 랜덤블록 아이템 (타일은 RTEX). 아틀라스가 바뀌면 비움 (RR.init의 refreshAtlas) ----------
  c2: new Map(),
  spec2(id, blocking) {
    const I = RIT[id]; if (!I) return null; if (I.shield) return this.shield(blocking); let s = this.c2.get(id); if (s) return s; const B = I.block ? BL[RBLK.K(I.block)] : null, t = B && B.cross ? B.tiles[0] : I.tex ? RTEX.T(I.tex) : null;
    if (B && !B.air && !B.cross) s = { k: B.use === 'chest' ? 'chest' : /furnace/.test(I.block) ? 'orient' : 'block', q: this.blockQ(B, /\|s$/.test(I.block)) };
    else if (t !== null) { const [ox, oy] = RTEX.xy(t), d = RTEX.g.getImageData(ox, oy, 16, 16).data; s = { k: I.sword || I.tool ? 'tool' : this.kind(I.tex || ''), q: this.flat((x, y) => { const i = (y * 16 + x) * 4; return d[i + 3] > 100 ? [d[i], d[i + 1], d[i + 2]] : null; }, 16, 16, t) }; }
    else if (I.img && RB_IMG[I.img]) { s = { k: 'flat', q: [] }; const im = new Image(), S = s; im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; S.q = this.flat((x, y) => { const i = (y * 32 + x) * 4; return d[i + 3] > 100 ? [d[i] & 0xf8, d[i + 1] & 0xf8, d[i + 2] & 0xf8] : null; }, 32, 32); }; im.src = RB_IMG[I.img]; }
    else return null; this.c2.set(id, s); return s;
  },
  blockQ(B, south) { // 월드 메셔(23_rbs_world.js)와 같은 상자 · 면 uv. south: 앞면이 남쪽인 블록 → 바닐라 아이템 모델처럼 북쪽으로 돌림
    const Q = [], add = (pts, uv, c) => Q.push(this.quad(south ? pts.map(([x, y, z]) => [1 - x, y, 1 - z]) : pts, uv.flat(), c)); if (B.model) { RMESH.model(B, 0, 0, 0, (pass, pts, uv, c) => add(pts, uv, c)); return Q; }
    for (const bx of B.full || !B.boxes ? [[0, 0, 0, 1, 1, 1]] : B.boxes) for (let f = 0; f < 6; f++) {
      const F = RMESH.FACES[f], [u, v, s] = tUV((bx[6] || B.tiles)[f]), U = bx[7] && bx[7][f], e = f >= 4 ? [bx[0], bx[2], bx[3], bx[5]] : f < 2 ? [bx[0], bx[1], bx[3], bx[4]] : [bx[2], bx[1], bx[5], bx[4]]; let uv = [[e[0], 1 - e[1]], [e[2], 1 - e[1]], [e[2], 1 - e[3]], [e[0], 1 - e[3]]];
      if (U) { const q = [[U[0], U[3]], [U[2], U[3]], [U[2], U[1]], [U[0], U[1]]], k = (U[4] || 0) & 3; uv = [0, 1, 2, 3].map(i => q[(i + k) % 4].map(c => c / 16)); }
      add(F.c.map(c => [c[0] ? bx[3] : bx[0], c[1] ? bx[4] : bx[1], c[2] ? bx[5] : bx[2]]), uv.map(([a, b]) => [u + a * s, v + b * s]), B.col || [1, 1, 1]);
    }
    return Q;
  },

  // ---------- 그리기 ----------
  // 마크의 빛: 세계에 고정된 두 방향의 빛 (Lighting: (.2, 1, -.7) · (-.2, 1, .7)), 가장 어두운 면이 .4
  light(x, y, z) { return Math.min(1, (Math.max(0, .1617 * x + .8085 * y - .566 * z) + Math.max(0, -.1617 * x + .8085 * y + .566 * z)) * .6 + .4); },
  _t: new Float64Array(12),
  emit(b, m, p, u, c, W) { // W = 보는 좌표 → 세계 좌표 (1인칭), 없으면 m이 이미 세계 좌표
    if (b.full()) return; const T = this._t; for (let i = 0; i < 12; i += 3) for (let k = 0; k < 3; k++) T[i + k] = m[k] * p[i] + m[4 + k] * p[i + 1] + m[8 + k] * p[i + 2] + m[12 + k];
    const ax = T[3] - T[0], ay = T[4] - T[1], az = T[5] - T[2], bx = T[6] - T[3], by = T[7] - T[4], bz = T[8] - T[5]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    if (W) { const X = W[0] * x + W[4] * y + W[8] * z, Y = W[1] * x + W[5] * y + W[9] * z; z = W[2] * x + W[6] * y + W[10] * z; x = X; y = Y; }
    const s = this.light(x, y, z), r = c[0] * s, g = c[1] * s, a = c[2] * s, w = .5 / ATL / 16; for (let i = 0; i < 4; i++) b._p(T[i * 3], T[i * 3 + 1], T[i * 3 + 2], u ? u[i * 2] : w, u ? u[i * 2 + 1] : w, r, g, a, b.am); b._i(); // 단색 = 타일 0(흰색)
  },
  put(b, m, s, W) { if (s.pic) { (R.picQ || (R.picQ = [])).push({ m, A: s.pic, W }); return; } for (const f of s.q) this.emit(b, m, f.p, f.u, f.c, W); }, // pic: 커스텀 직업의 그림 (자기 텍스처로, R.flushPics)
  _box: new Map(),
  skinBox(b, m, box, W) { // 64×64 스킨 텍스처를 입힌 마크 모델 상자
    const k = box.join(); let L = this._box.get(k); if (!L) this._box.set(k, L = this.faces(...box).map(([P, u0, v0, u1, v1]) => [Float32Array.of(...P[2], ...P[3], ...P[0], ...P[1]).map(v => v / 16), [u0, v1, u1, v1, u1, v0, u0, v0].map(v => v / 64)])); for (const [p, u] of L) this.emit(b, m, p, u, [1, 1, 1], W);
  },

  // ---------- 3인칭 ----------
  tp(b, m, s, left) { if (s) this.put(b, this.apply(M4.S(M4.T(M4.RY(M4.RX(m, Math.PI / 2), Math.PI), 0, 2, -10), 16, 16, 16), s.k, 'tp', left), s); },
  // 팔 각도 (마크 HumanoidModel): sd -1 오른팔 · 1 왼팔, ax = 걷는 흔들림, st = 'item' | 'block' | 'bow'. → [앞뒤, 안쪽으로 돌리기]
  pose(sd, ax, st, pitch) { return st === 'item' ? [ax * .5 - Math.PI / 10, 0] : st === 'block' ? [ax * .5 - .9424779 + clamp(pitch, -1.3962634, .43633232), -sd * Math.PI / 6] : st === 'bow' ? [-Math.PI / 2 + pitch, sd < 0 ? .1 : -.5] : [ax, 0]; },

  // ---------- 1인칭 ----------
  // o = { gfx, b(아이템 배치), sb(스킨 배치), me, W, H, alpha, dt, yaw, pitch, roll(맞아서 기운 각), bob(시야 흔들림 켜짐), bobP, skin({tex, slim} | null), id, off, spec(id, 막는 중), swing(0~1), str(공격 준비 0~1), use: 'bow' | 'eat' | 'block' | null, useT(쓴 틱), useOff(보조손을 쓰는 중), touch(모바일: 긴 화면에서 가장자리에 맞춤), flash(하얗게 번쩍 0~1) }
  V: new WeakMap(),
  state(o) { // 틱마다 움직이는 값 (마크 ItemInHandRenderer.tick · LocalPlayer xBob · Player bob)
    const me = o.me, p = o.pitch / D2R, y = o.yaw / D2R; let V = this.V.get(me); if (!V) this.V.set(me, V = { t: 0, id: o.id, off: o.off, h: 1, h0: 1, g: 1, g0: 1, x: p, x0: p, y, y0: y, b: 0, b0: 0 });
    const wrap = a => ((a + 180) % 360 + 360) % 360 - 180; V.t += Math.min(10, o.dt / 50);
    for (; V.t >= 1; V.t--) {
      V.h0 = V.h; V.h += clamp((V.id === o.id ? o.str ** 3 : 0) - V.h, -.4, .4); if (V.h < .1) V.id = o.id; V.g0 = V.g; V.g += clamp((V.off === o.off ? 1 : 0) - V.g, -.4, .4); if (V.g < .1) V.off = o.off;
      V.x0 = V.x; V.x += (p - V.x) * .5; V.y0 = V.y; V.y += wrap(y - V.y) * .5; V.b0 = V.b; V.b += ((me.onGround ? Math.min(.1, Math.hypot(me.x - me.px, me.z - me.pz)) : 0) - V.b) * .4;
    }
    return V;
  },
  fp(o) {
    const V = this.state(o), k = V.t, gfx = o.gfx, pi = Math.PI, sin = Math.sin, W = M4.RX(M4.RY(M4.id(), pi - o.yaw), -o.pitch), asp = o.W / o.H, P = M4.persp(70 * D2R, asp, .05, 10); gfx.bind();
    // 폰처럼 16:9보다 가로로 긴 화면(touch): 마크는 화면 가운데가 기준이라 손이 안쪽으로 들어옴 → 16:9에서 보이는 모습 그대로 화면 가장자리에 맞춤 (활 · 막기 · 먹기는 가운데로 가져오는 동작이라 마크 자리)
    const wide = o.touch ? Math.max(0, asp - 16 / 9) / asp : 0, view = (i, use) => { P[8] = -i * wide * (use === 'eat' ? Math.pow(clamp((33 - o.useT - o.alpha) / 32, 0, 1), 27) : use ? 0 : 1); gfx.setU(P, { x: 0, y: 0, z: 0 }, 100, 200); if (o.flash) gfx.gl.uniform4f(gfx.u.uTint, 1, 1, 1, o.flash); };
    let v = M4.id(); if (o.roll) v = M4.RZ(v, -o.roll);
    if (o.bob) { const g = -o.bobP, h = lerp(V.b0, V.b, k); v = M4.RX(M4.RZ(M4.T(v, sin(g) * h * .5, -Math.abs(Math.cos(g) * h), 0), sin(g) * h * 3 * D2R), Math.abs(Math.cos(g - .2) * h) * 5 * D2R); }
    { const w = o.yaw / D2R - lerp(V.y0, V.y, k), y = ((w + 180) % 360 + 360) % 360 - 180; v = M4.RY(M4.RX(v, (o.pitch / D2R - lerp(V.x0, V.x, k)) * .1 * D2R), y * .1 * D2R); } // 시점을 돌리면 손이 조금 늦게 따라옴
    const nar = Math.max(0, 1.3 - asp) * .5, side = (i, s) => nar && !(s && /^shield/.test(s.k)) ? M4.T(v, -i * nar, 0, 0) : v; // 세로 화면: 마크 자리는 화면 밖이라 안쪽으로 당김 (방패는 커서 그대로)
    const b = o.b, use = o.useOff ? null : o.use, main = V.id ? o.spec(V.id, use === 'block') : null;
    if (V.off && use !== 'bow') { const u = o.useOff ? o.use : null, s = o.spec(V.off, u === 'block'); if (s) { b.reset(); view(-1, u); this.item(b, side(-1, s), s, true, 1 - lerp(V.g0, V.g, k), 0, u, o, W); gfx.drawBatch(b); if (s.pic) R.flushPics(); } }
    view(1, use); if (main) { b.reset(); this.item(b, side(1, main), main, false, 1 - lerp(V.h0, V.h, k), o.swing, use, o, W); gfx.drawBatch(b); } else this.arm(o, side(1), 1 - lerp(V.h0, V.h, k), o.swing, W); // 주 손의 그림(pic)은 부른 쪽의 R.flushPics가 이 화면 그대로 그림
  },
  item(b, v, s, left, eq, sw, use, o, W) {
    const i = left ? -1 : 1, pi = Math.PI, sin = Math.sin, hand = m => M4.T(m, i * .56, -.52 - .6 * eq, -.72); let m;
    if (use === 'eat') { // 먹기 · 마시기: 입으로 가져감
      const D = 32, r = D - o.useT - o.alpha + 1; m = v; if (r / D < .8) m = M4.T(m, 0, Math.abs(Math.cos(r / 4 * pi) * .1), 0); const k = 1 - Math.pow(clamp(r / D, 0, 1), 27); m = hand(M4.RZ(M4.RX(M4.RY(M4.T(m, .6 * k * i, -.5 * k, 0), i * k * 90 * D2R), k * 10 * D2R), i * k * 30 * D2R));
    } else if (use === 'bow') { // 활 당기기: 앞으로 겨누고, 다 당길수록 뒤로 늘어나며 떨림
      m = M4.RZ(M4.RY(M4.RX(M4.T(hand(v), i * -.2785682, .18344387, .15731531), -13.935 * D2R), i * 35.3 * D2R), i * -9.785 * D2R); const t = Math.max(0, o.useT - 1 + o.alpha), x = t / 20, g = Math.min(1, (x * x + 2 * x) / 3);
      if (g > .1) m = M4.T(m, 0, sin((t - .1) * 1.3) * (g - .1) * .004, 0); m = M4.RY(M4.S(M4.T(m, 0, 0, g * .04), 1, 1, 1 + g * .2), i * -45 * D2R);
    } else if (use === 'block') m = hand(v);
    else { const q = Math.sqrt(sw), a = sin(sw * sw * pi), c = sin(q * pi); m = hand(M4.T(v, i * -.4 * c, .2 * sin(q * pi * 2), -.2 * sin(sw * pi))); m = M4.RY(M4.RX(M4.RZ(M4.RY(m, i * (45 - 20 * a) * D2R), i * -20 * c * D2R), -80 * c * D2R), i * -45 * D2R); }
    this.put(b, this.apply(m, s.k, 'fp', left), s, W);
  },
  arm(o, v, eq, sw, W) { // 맨손 (ItemInHandRenderer.renderPlayerArm + 플레이어 모델의 오른팔)
    const pi = Math.PI, sin = Math.sin, q = Math.sqrt(sw), c = sin(q * pi), d = D2R; let m = M4.T(v, -.3 * c + .64, .4 * sin(q * pi * 2) - .6 - .6 * eq, -.4 * sin(sw * pi) - .72); m = M4.RZ(M4.RY(M4.RY(m, 45 * d), 70 * c * d), -20 * sin(sw * sw * pi) * d);
    m = M4.T(M4.RY(M4.RX(M4.RZ(M4.T(m, -1, 3.6, 3.5), 120 * d), 200 * d), -135 * d), 5.6, 0, 0); m = M4.RZ(M4.T(m, -5 / 16, 2 / 16, 0), .1);
    const sk = o.skin, slim = sk && sk.slim, x = slim ? -2 : -3, w = slim ? 3 : 4, sb = o.sb; sb.reset(); this.skinBox(sb, m, [x, -2, -2, w, 12, 4, 40, 16], W); if (sk) this.skinBox(sb, m, [x, -2, -2, w, 12, 4, 40, 32, .25], W);
    o.gfx.bind(sk ? sk.tex : this.armTex(o.gfx)); o.gfx.drawBatch(sb); o.gfx.bind();
  },
  armTex(gfx) { // 스킨이 없을 때의 팔 (3인칭 팔과 같은 살색 + 픽셀 얼룩)
    if (this._at) return this._at; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let y = 16; y < 32; y++) for (let x = 40; x < 56; x++) { const k = .9 + HELDPX.H(x, y, 5) * .16; g.fillStyle = 'rgb(' + [204 * k | 0, 153 * k | 0, 115 * k | 0] + ')'; g.fillRect(x, y, 1, 1); } return this._at = gfx.makeTex(c);
  },
};
