// ===================== texture atlas (procedural 16px tiles) =====================
let ATL = 16; const TS = 16; // tiles 0-63 procedural, 64+ vanilla resource pack
function makeAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = ATL * TS; const g = cv.getContext('2d');
  const img = g.createImageData(ATL * TS, ATL * TS); const D = img.data;
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const put = (t, x, y, r, gg, b, a = 255) => { const X = (t % ATL) * TS + x, Y = Math.floor(t / ATL) * TS + y, i = (Y * ATL * TS + X) * 4; D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = a; };
  const tile = (t, f) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const c = f(x, y); put(t, x, y, c[0], c[1], c[2], c[3] === undefined ? 255 : c[3]); } };
  const n = (base, amt) => { const v = base + (rnd() - .5) * amt; return clamp(v | 0, 0, 255); };
  tile(0, () => [255, 255, 255]);
  tile(1, () => { const v = n(246, 10); return [v, v, v]; });
  tile(2, (x, y) => { const v = n(236, 6); return [v, v - 4, v - 10]; });
  tile(3, (x, y) => { const mort = y % 8 === 7 || (x % 16 === 15 && y < 8) || ((x + 8) % 16 === 15 && y >= 8); const v = mort ? n(90, 10) : n(128, 22); return [v, v, v]; });
  tile(4, (x, y) => { const edge = x === 0 || y === 0 || x === 15 || y === 15; const v = edge ? n(130, 8) : n(165, 10); return [v, v, v]; });
  tile(5, (x, y) => { const s = (x % 4 === 0) ? .82 : 1; const v = n(200, 24) * s; return [v, v * .78, v * .5]; });
  tile(6, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); const ring = (d | 0) % 3 === 0 ? .85 : 1; const v = n(210, 14) * ring; return [v, v * .8, v * .52]; });
  tile(7, (x, y) => { const line = y % 4 === 3; const v = line ? n(150, 10) : n(215, 22); return [v, v, v]; });
  tile(8, (x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15; if (e) return [235, 245, 250, 255]; if ((x === y || x === y + 1) && x > 3 && x < 9) return [255, 255, 255, 140]; return [200, 230, 240, 40]; });
  tile(9, (x, y) => { const rail = x === 2 || x === 3 || x === 12 || x === 13; const rung = y % 4 === 1 && x > 1 && x < 14; if (rail || rung) { const v = n(150, 20); return [v, v * .72, v * .42, 255]; } return [0, 0, 0, 0]; });
  tile(10, () => { const v = n(246, 10); return [v, v + 2 > 255 ? 255 : v + 2, 255]; });
  tile(11, (x, y) => { const w = Math.sin(x * .7 + y * .4) * 18 + Math.sin(y * .9 - x * .3) * 14; return [n(235, 20), clamp(110 + w + (rnd() - .5) * 40, 40, 200) | 0, n(20, 20)]; });
  tile(12, (x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15; return e ? [190, 220, 255, 230] : [n(150, 20), n(190, 20), 255, 165]; });
  tile(13, (x, y) => { const v = n(216, 12); return [v, v * .94 | 0, v * .72 | 0]; });
  tile(14, () => { const s = rnd() < .2 ? .7 : 1; const v = n(200, 20) * s; return [v, v, v]; });
  tile(15, () => { const v = n(200, 30); return [v, v, v]; });
  tile(16, (x, y) => { // face
    const skin = [200, 150, 115]; if (y >= 7 && y <= 8 && (x === 3 || x === 4)) return [255, 255, 255]; if (y >= 7 && y <= 8 && (x === 11 || x === 12)) return [255, 255, 255];
    if (y >= 7 && y <= 8 && (x === 5 || x === 10)) return [60, 50, 120]; if (y < 4) return [70, 45, 25]; if (y === 12 && x > 5 && x < 10) return [150, 90, 80]; return skin; });
  tile(17, (x, y) => { const h = (x % 5 === 2 && y > 2 && y < 13); const v = h ? n(150, 10) : n(220, 14); return [v, v * .92 | 0, v * .7 | 0]; });
  tile(18, () => [n(240, 10), n(195, 20), 40]);
  tile(19, (x, y) => { if ((y === 6 || y === 7) && (x === 3 || x === 4 || x === 11 || x === 12)) return [230, 20, 20]; if (y === 5 && (x === 6 || x === 9)) return [200, 20, 20]; const v = n(60, 12); return [v, v * .95 | 0, v * .9 | 0]; });
  tile(20, (x, y) => { const v = n(232, 10); return [v, v * .95 | 0, v * .95 | 0]; });
  tile(21, () => [255, 40, 40]);
  tile(22, (x, y) => { if ((y === 6 || y === 7) && (x === 3 || x === 4 || x === 11 || x === 12)) return [230, 20, 20]; const v = n(50, 10); return [v * .6 | 0, v * 1.1 | 0, v * 1.4 | 0]; });
  // 23~: 추가 맵 블록 (01c_maps MAP_TEX, 회색으로 그리고 색은 블록이 곱함)
  tile(23, () => { const r = rnd(); if (r < .16) return [0, 0, 0, 0]; const v = r < .5 ? n(165, 24) : n(225, 40); return [v, v, v]; });
  tile(24, () => { const v = rnd() < .16 ? n(178, 16) : n(228, 34); return [v, v, v]; });
  tile(25, (x, y) => { if (y < 3 || (y === 3 && (x * 7 % 5) < 2)) return [n(104, 16), n(146, 20), n(58, 12)]; return rnd() < .16 ? [n(108, 10), n(76, 8), n(52, 8)] : [n(138, 18), n(100, 14), n(70, 10)]; });
  tile(26, () => { const v = n(218, 52); return [v, v, v]; });
  tile(27, (x, y) => { const mort = y % 4 === 3 || (y % 8 < 4 ? x % 8 === 7 : (x + 4) % 8 === 7); if (mort) return [205, 215, 212]; const v = n(225, 40); return [v, v, v]; });
  const blade = (x, y, k) => ((x * 5 + k) % 7 < 3) && y > 3 + ((x * 11 + k * 3) % 9);
  tile(28, (x, y) => { if (!blade(x, y, 0)) return [0, 0, 0, 0]; const v = n(205, 60); return [v, v, v]; });
  const flower = (t, a, b) => tile(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 6.5); if (d < 1.2) return b; if (d < 3) return a; if (y > 8 && (x === 7 || (y === 12 && x === 8) || (y === 11 && x === 6))) return [70, 130, 45]; return [0, 0, 0, 0]; });
  flower(29, [250, 220, 60], [225, 175, 30]); flower(30, [215, 45, 35], [60, 25, 25]); flower(31, [90, 120, 220], [60, 80, 170]); flower(32, [240, 243, 246], [240, 205, 70]);
  tile(33, (x, y) => { const r = rnd(); if (r < .34 || (x * 3 + (y >> 2)) % 5 === 0) return [0, 0, 0, 0]; const v = n(205, 60); return [v, v, v]; });
  tile(34, (x, y) => { if (x === 2 || x === 3 || x === 12 || x === 13) { const v = n(165, 20); return [v, v, v]; } if (y % 4 === 1 || y % 4 === 2) { if (x > 0 && x < 15) return [n(118, 14), n(88, 10), n(52, 8)]; } return [0, 0, 0, 0]; });
  tile(35, (x, y) => { const d = Math.hypot(x - 16, y - 16); if (Math.abs(d - 13) < 1 || Math.abs(d - 3.4) < 1) { const v = n(165, 20); return [v, v, v]; } if (d < 15 && d > 1 && (Math.atan2(16 - y, 16 - x) * 6 | 0) % 2 === 0) return [n(118, 14), n(88, 10), n(52, 8)]; return [0, 0, 0, 0]; });
  tile(37, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) | 0, v = d === 6 || d === 3 ? n(208, 6) : n(236, 6); return [v, v - 4, v - 10]; });
  tile(38, (x, y) => { const v = x % 4 === 1 ? n(208, 6) : n(236, 6); return [v, v - 4, v - 10]; });
  tile(39, (x, y) => { const mort = y % 8 === 7 || (y < 8 ? x === 15 : x === 7), v = mort ? n(205, 6) : n(236, 6); return [v, v - 4, v - 10]; });
  tile(40, (x, y) => { if (y === 4 || y === 5 || y === 11 || y === 12) return [n(190, 16), n(80, 10), n(50, 10)]; const v = n(x % 3 === 0 ? 185 : 232, 26); return [v, v, v]; });
  tile(41, (x, y) => { const e = x === 0 || y === 0, f = x === 15 || y === 15, v = e ? 255 : f ? n(170, 6) : (x + y) % 9 === 0 ? 255 : n(228, 12); return [v, v, v]; });
  tile(42, () => { const v = rnd() < .2 ? n(195, 12) : n(236, 16); return [v, v, v]; });
  tile(44, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 4 || rnd() < .2) return [0, 0, 0, 0]; const v = n(220, 50); return [v, v, v]; });
  g.putImageData(img, 0, 0); return cv;
}
const tUV = t => [(t % ATL) / ATL, Math.floor(t / ATL) / ATL, 1 / ATL];

// ===================== GL =====================
const VS = `attribute vec3 aP;attribute vec2 aT;attribute vec4 aC;uniform mat4 uVP;uniform vec3 uCam;varying vec2 vT;varying vec4 vC;varying float vD;
void main(){gl_Position=uVP*vec4(aP,1.);vT=aT;vC=aC;vD=distance(aP,uCam);}`;
const FS = `precision mediump float;uniform sampler2D uTex;uniform vec3 uFog;uniform vec2 uFR;uniform vec4 uTint;uniform float uFlat;varying vec2 vT;varying vec4 vC;varying float vD;
void main(){vec4 t=texture2D(uTex,vT);if(t.a<.08)discard;vec4 c=t*vC;c.rgb=mix(c.rgb,uTint.rgb,uTint.a);if(uFlat>.5){c=vec4(uTint.rgb,uFlat>1.5?uTint.a:.55);}
float f=clamp((vD-uFR.x)/(uFR.y-uFR.x),0.,1.);c.rgb=mix(c.rgb,uFog,f);gl_FragColor=c;}`;
class Gfx {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false, stencil: true, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL 미지원'); this.stencil = !!(gl.getContextAttributes() || {}).stencil; // stencil: 랜덤블록 spectator outlines
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.a = { P: gl.getAttribLocation(p, 'aP'), T: gl.getAttribLocation(p, 'aT'), C: gl.getAttribLocation(p, 'aC') };
    this.u = {}; for (const n of ['uVP', 'uCam', 'uTex', 'uFog', 'uFR', 'uTint', 'uFlat']) this.u[n] = gl.getUniformLocation(p, n);
    this.atlasCv = makeAtlas(); const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.atlasCv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.atlas = tex;
    gl.uniform1i(this.u.uTex, 0); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.chunks = new Map(); this.dyn = gl.createBuffer(); this.dynI = gl.createBuffer();
    this.vao = gl.getExtension('OES_vertex_array_object'); this.enAttr(); // vao: 청크마다 버퍼 · 속성 묶음을 한 번만 정해 둠 (없는 기기는 예전처럼 매번)
    this.sky = [0.47, 0.65, 1.0];
  }
  makeTex(cv, smooth) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST); if (smooth) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); /* smooth: text (power-of-two canvas) */ gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, this.atlas); return t; }
  refreshAtlas() { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.atlasCv); }
  bind(t) { this.gl.bindTexture(this.gl.TEXTURE_2D, t || this.atlas); }
  setU(vp, cam, fog0, fog1) { const gl = this.gl, u = this.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(u.uFog, this.sky); gl.uniform2f(u.uFR, fog0, fog1); gl.uniform4f(u.uTint, 0, 0, 0, 0); gl.uniform1f(u.uFlat, 0); }
  enAttr() { const gl = this.gl, a = this.a; gl.enableVertexAttribArray(a.P); gl.enableVertexAttribArray(a.T); gl.enableVertexAttribArray(a.C); }
  bindAttr() { const gl = this.gl, a = this.a; gl.vertexAttribPointer(a.P, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(a.T, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(a.C, 4, gl.FLOAT, false, 36, 20); }
  upload(key, arrs) { // arrs: {o:{v,i}, t:{v,i}} (v Float32Array, i Uint16Array: the mesher's shared buffers, copied to the GPU right here)
    const gl = this.gl, X = this.vao; let c = this.chunks.get(key); if (!c) { c = { o: { vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0, va: null }, t: { vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0, va: null } }; this.chunks.set(key, c); }
    for (const k of ['o', 't']) { const s = arrs[k], q = c[k]; q.n = s.i.length; if (!s.i.length) continue; gl.bindBuffer(gl.ARRAY_BUFFER, q.vb); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW);
      if (X && !q.va) { q.va = X.createVertexArrayOES(); X.bindVertexArrayOES(q.va); this.enAttr(); this.bindAttr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib); X.bindVertexArrayOES(null); } }
    c.center = arrs.center;
  }
  clearChunks() { for (const c of this.chunks.values()) this.freeChunk(c); this.chunks.clear(); } // 다른 맵을 불러올 때
  freeChunk(c) { const gl = this.gl; for (const q of [c.o, c.t]) { gl.deleteBuffer(q.vb); gl.deleteBuffer(q.ib); if (q.va) this.vao.deleteVertexArrayOES(q.va); } }
  drawChunks(pass, cam, vis) { // vis(key, chunk): optional chunk filter (chunks in the view frustum; 랜덤블록: only the camera's area)
    const gl = this.gl, X = this.vao; const list = []; for (const [k, c] of this.chunks) if (c[pass].n && (!vis || vis(k, c))) list.push(c);
    if (pass === 't') list.sort((a, b) => dist3(b.center, cam) - dist3(a.center, cam));
    for (const c of list) { const q = c[pass]; if (q.va) X.bindVertexArrayOES(q.va); else { gl.bindBuffer(gl.ARRAY_BUFFER, q.vb); this.bindAttr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib); } gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0); }
    if (X) X.bindVertexArrayOES(null);
  }
  drawBatch(b) {
    if (!b.ni) return; const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn); gl.bufferData(gl.ARRAY_BUFFER, b.v.subarray(0, b.nv * 9), gl.DYNAMIC_DRAW); this.bindAttr();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.dynI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.i.subarray(0, b.ni), gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, b.ni, gl.UNSIGNED_SHORT, 0);
  }
}
// dynamic geometry batch (Uint16 indices -> flush when large)
// 최적화: 꼭짓점을 배열로 만들지 않고 숫자를 바로 v/i에 씀 (상자 하나에 배열 40개쯤 만들던 것 → 0개). 값과 순서는 예전과 같음
const BOX_F = Uint8Array.of(12, 15, 18, 21, 3, 0, 9, 6, 0, 12, 21, 9, 15, 3, 6, 18, 21, 18, 6, 9, 0, 3, 15, 12); // 면마다 꼭짓점 4개 (BOX_C 안의 자리): +z(front/south), -z, -x, +x, top, bottom
const BOX_S = [0.8, 0.8, 0.6, 0.6, 1, 0.5], BOX_C = new Float64Array(24);
class Batch {
  constructor(cap = 60000) { this.v = new Float32Array(cap * 9); this.i = new Uint16Array(cap * 1.5); this.nv = 0; this.ni = 0; this.cap = cap; this.am = 1; } // am: alpha multiplier (afterimages)
  reset() { this.nv = 0; this.ni = 0; }
  full() { return this.nv > this.cap - 64; }
  // one vertex / the two triangles of the last 4 vertices
  _p(x, y, z, u, w, r, g, b, a) { const v = this.v, o = this.nv++ * 9; v[o] = x; v[o + 1] = y; v[o + 2] = z; v[o + 3] = u; v[o + 4] = w; v[o + 5] = r; v[o + 6] = g; v[o + 7] = b; v[o + 8] = a; }
  _i() { const b = this.nv - 4, I = this.i, j = this.ni; I[j] = b; I[j + 1] = b + 1; I[j + 2] = b + 2; I[j + 3] = b; I[j + 4] = b + 2; I[j + 5] = b + 3; this.ni = j + 6; }
  quad(p0, p1, p2, p3, uv, col, a = 1) { // uv: [u0,v0,s]
    if (this.full()) return; const u0 = uv[0], v0 = uv[1], u1 = u0 + uv[2], v1 = v0 + uv[2], r = col[0], g = col[1], b = col[2], A = a * this.am;
    this._p(p0[0], p0[1], p0[2], u0, v1, r, g, b, A); this._p(p1[0], p1[1], p1[2], u1, v1, r, g, b, A); this._p(p2[0], p2[1], p2[2], u1, v0, r, g, b, A); this._p(p3[0], p3[1], p3[2], u0, v0, r, g, b, A); this._i();
  }
  // the 8 corners of a box -> BOX_C (transformed by m)
  _c(m, x0, y0, z0, x1, y1, z1) {
    const C = BOX_C; for (let k = 0; k < 8; k++) { const o = k * 3, q = k & 3, x = q === 1 || q === 2 ? x1 : x0, y = q > 1 ? y1 : y0, z = k > 3 ? z1 : z0;
      if (m) { C[o] = m[0] * x + m[4] * y + m[8] * z + m[12]; C[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; C[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } else { C[o] = x; C[o + 1] = y; C[o + 2] = z; } }
  }
  // face f of BOX_C with uv (u0,v0)..(u1,v1) (v1 = the lower edge)
  _f(f, u0, v0, u1, v1, r, g, b, A) {
    const C = BOX_C, a0 = BOX_F[f * 4], a1 = BOX_F[f * 4 + 1], a2 = BOX_F[f * 4 + 2], a3 = BOX_F[f * 4 + 3];
    this._p(C[a0], C[a0 + 1], C[a0 + 2], u0, v1, r, g, b, A); this._p(C[a1], C[a1 + 1], C[a1 + 2], u1, v1, r, g, b, A); this._p(C[a2], C[a2 + 1], C[a2 + 2], u1, v0, r, g, b, A); this._p(C[a3], C[a3 + 1], C[a3 + 2], u0, v0, r, g, b, A); this._i();
  }
  // box in local coords [x0..x1] transformed by m; col rgb; tiles: number or {f:frontTile}
  box(m, x0, y0, z0, x1, y1, z1, col, tile = 0, front = -1, a = 1, shade = true) {
    if (this.full()) return; this._c(m, x0, y0, z0, x1, y1, z1); const s = 1 / ATL, A = a * this.am, r = col[0], g = col[1], b = col[2];
    for (let f = 0; f < 6; f++) { if (this.full()) return; const sc = shade ? BOX_S[f] : 1, t = f === 0 && front >= 0 ? front : tile, u0 = (t % ATL) / ATL, v0 = Math.floor(t / ATL) / ATL; this._f(f, u0, v0, u0 + s, v0 + s, r * sc, g * sc, b * sc, A); }
  }
  // the same with a tile per face [S,N,W,E,U,D] (랜덤블록 block items, held blocks)
  boxT(m, x0, y0, z0, x1, y1, z1, tiles, col, a) {
    if (this.full()) return; this._c(m, x0, y0, z0, x1, y1, z1); const s = 1 / ATL, A = a * this.am, r = col[0], g = col[1], b = col[2];
    for (let f = 0; f < 6; f++) { if (this.full()) return; const sc = BOX_S[f], t = tiles[f], u0 = (t % ATL) / ATL, v0 = Math.floor(t / ATL) / ATL; this._f(f, u0, v0, u0 + s, v0 + s, r * sc, g * sc, b * sc, A); }
  }
  quadUV(p0, p1, p2, p3, u0, v0, u1, v1, col) {
    if (this.full()) return; const r = col[0], g = col[1], b = col[2], A = this.am;
    this._p(p0[0], p0[1], p0[2], u0, v1, r, g, b, A); this._p(p1[0], p1[1], p1[2], u1, v1, r, g, b, A); this._p(p2[0], p2[1], p2[2], u1, v0, r, g, b, A); this._p(p3[0], p3[1], p3[2], u0, v0, r, g, b, A); this._i();
  }
  _m(m, x, y, z, u, w, r, g, b, A) { this._p(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], u, w, r, g, b, A); }
  // quadUV with the four points given in local coords of m
  quadM(m, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1, r, g, b) {
    if (this.full()) return; const A = this.am;
    this._m(m, ax, ay, az, u0, v1, r, g, b, A); this._m(m, bx, by, bz, u1, v1, r, g, b, A); this._m(m, cx, cy, cz, u1, v0, r, g, b, A); this._m(m, dx, dy, dz, u0, v0, r, g, b, A); this._i();
  }
  // cuboid textured with the standard 64x64 skin layout at (u,v) for a w*h*d part
  skinBox(m, x0, y0, z0, x1, y1, z1, u, v, w, h, d, col) {
    if (this.full()) return; this._c(m, x0, y0, z0, x1, y1, z1); const r = col[0], g = col[1], b = col[2], A = this.am;
    for (let f = 0; f < 6; f++) { if (this.full()) return; const s = BOX_S[f];
      // unfolded skin: +z (u+d, v+d) w*h, -z (u+2d+w, v+d) w*h, -x (u, v+d) d*h, +x (u+d+w, v+d) d*h, top (u+d, v) w*d, bottom (u+d+w, v) w*d
      const X = f === 0 || f === 4 ? u + d : f === 1 ? u + 2 * d + w : f === 2 ? u : u + d + w, Y = f < 4 ? v + d : v, W = f === 2 || f === 3 ? d : w, H = f < 4 ? h : d;
      this._f(f, X / 64, Y / 64, (X + W) / 64, (Y + H) / 64, r * s, g * s, b * s, A); }
  }
  cube(x, y, z, s, col, tile = 0, a = 1) { this.box(null, x - s, y - s, z - s, x + s, y + s, z + s, col, tile, -1, a); }
}

// ===================== chunk mesher =====================
const FACES = [ // dir, corners (unit cube), shade
  { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: .8 },
  { d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: .8 },
  { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: .6 },
  { d: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: .6 },
  { d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1 },
  { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: .5 },
];
// 최적화: 메셔는 버퍼 두 벌(불투명 o · 투명 t)을 계속 다시 쓰고, 면마다 배열을 만들지 않음. 꼭짓점 값 · 순서는 예전과 같음
class MeshBuf {
  constructor() { this.v = new Float32Array(36 * 1024); this.i = new Uint16Array(6 * 1024); this.nv = 0; this.ni = 0; }
  reset() { this.nv = 0; this.ni = 0; }
  _g() { if ((this.nv + 4) * 9 > this.v.length) { const v = new Float32Array(this.v.length * 2); v.set(this.v); this.v = v; } if (this.ni + 6 > this.i.length) { const i = new Uint16Array(this.i.length * 2); i.set(this.i); this.i = i; } }
  _p(x, y, z, u, w, r, g, b, a) { const v = this.v, o = this.nv++ * 9; v[o] = x; v[o + 1] = y; v[o + 2] = z; v[o + 3] = u; v[o + 4] = w; v[o + 5] = r; v[o + 6] = g; v[o + 7] = b; v[o + 8] = a; }
  _i(flip) { const b = this.nv - 4, I = this.i, j = this.ni; if (flip) { I[j] = b + 1; I[j + 1] = b + 2; I[j + 2] = b + 3; I[j + 3] = b + 1; I[j + 4] = b + 3; I[j + 5] = b; } else { I[j] = b; I[j + 1] = b + 1; I[j + 2] = b + 2; I[j + 3] = b; I[j + 4] = b + 2; I[j + 5] = b + 3; } this.ni = j + 6; }
  // face f of the box (x0,y0,z0)..(x1,y1,z1), uv (uA,vA)..(uB,vB) (vB = the lower edge), color c, brightness per corner, alpha
  face(f, x0, y0, z0, x1, y1, z1, uA, vA, uB, vB, c, s0, s1, s2, s3, a) {
    this._g(); const F = FACES[f].c, r = c[0], g = c[1], b = c[2], p = F[0], q = F[1], t = F[2], w = F[3];
    this._p(p[0] ? x1 : x0, p[1] ? y1 : y0, p[2] ? z1 : z0, uA, vB, r * s0, g * s0, b * s0, a); this._p(q[0] ? x1 : x0, q[1] ? y1 : y0, q[2] ? z1 : z0, uB, vB, r * s1, g * s1, b * s1, a);
    this._p(t[0] ? x1 : x0, t[1] ? y1 : y0, t[2] ? z1 : z0, uB, vA, r * s2, g * s2, b * s2, a); this._p(w[0] ? x1 : x0, w[1] ? y1 : y0, w[2] ? z1 : z0, uA, vA, r * s3, g * s3, b * s3, a); this._i(s0 + s2 < s1 + s3);
  }
  push(pts, uvs, col, ao, a) { this._g(); for (let k = 0; k < 4; k++) { const sh = ao[k]; this._p(pts[k][0], pts[k][1], pts[k][2], uvs[k][0], uvs[k][1], col[0] * sh, col[1] * sh, col[2] * sh, a); } this._i(ao[0] + ao[2] < ao[1] + ao[3]); }
  out() { return { v: this.v.subarray(0, this.nv * 9), i: this.i.subarray(0, this.ni) }; }
}
const MESH_O = new MeshBuf(), MESH_T = new MeshBuf(), AOV = [0.5, 0.66, 0.83, 1];
// AO: for face f, corner k the three neighbours in front of the face [side 1, side 2, diagonal] as offsets from the block
const AO_N = FACES.map(F => F.c.map(c => { const ax = [0, 1, 2].filter(i => F.d[i] === 0), o1 = F.d.slice(), o2 = F.d.slice(), o3 = F.d.slice(), a = c[ax[0]] ? 1 : -1, b = c[ax[1]] ? 1 : -1; o1[ax[0]] += a; o2[ax[1]] += b; o3[ax[0]] += a; o3[ax[1]] += b; return Int8Array.of(...o1, ...o2, ...o3); }));
function meshChunk(world, cx, cy, cz) {
  const O = MESH_O, T = MESH_T, W = world.b, sx = world.sx, sy = world.sy, sz = world.sz; O.reset(); T.reset();
  const open = world.open; // 넓은 맵: 맵 밖이 빈 하늘이라 가장자리 옆면도 그림
  const occ = (x, y, z) => { if (x < 0 || z < 0 || x >= sx || z >= sz || y < 0) return open && y >= 0 ? 0 : 1; if (y >= sy) return 0; const d = BL[W[(y * sz + z) * sx + x]]; return d.opaque && d.full ? 1 : 0; };
  const ao = (f, k, x, y, z) => { const N = AO_N[f][k], s1 = occ(x + N[0], y + N[1], z + N[2]), s2 = occ(x + N[3], y + N[4], z + N[5]); return AOV[s1 && s2 ? 0 : 3 - (s1 + s2 + occ(x + N[6], y + N[7], z + N[8]))] * FACES[f].s; };
  const xE = Math.min(sx, cx * CH + CH), yE = Math.min(sy, cy * CH + CH), zE = Math.min(sz, cz * CH + CH), s = 1 / ATL;
  for (let y = cy * CH; y < yE; y++) for (let z = cz * CH; z < zE; z++) for (let x = cx * CH, i = (y * sz + z) * sx + x; x < xE; x++, i++) {
    const id = W[i]; if (!id) continue; const B = BL[id]; if (B.hidden) continue; // 베리어
    const M = B.trans ? T : O, ft = B.ft; if (B.model) { MAPB.mesh(M, B, x, y, z, s); continue; } const a = B.ice ? .78 : 1;
    if (B.full) {
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = x + F.d[0], ny = y + F.d[1], nz = z + F.d[2];
        if (nx < 0 || nz < 0 || nx >= sx || nz >= sz || ny < 0) continue;
        const nid = ny >= sy ? 0 : W[(ny * sz + nz) * sx + nx], N = BL[nid];
        if (N.opaque && N.full) continue; if (nid === id && (B.trans || B.snow || B.lava)) continue; if (B.leaf && N.leaf) continue;
        if (B.lava && f !== 4) { if (N.lava) continue; }
        const col = ft ? B.fc[f] : B.col, t = ft ? ft[f] : (f === 4 || f === 5) && B.tileTop !== undefined ? B.tileTop : B.tile, u0 = (t % ATL) / ATL, v0 = Math.floor(t / ATL) / ATL;
        if (B.rot && B.rot[f]) { const c = F.c; M.push([0, 1, 2, 3].map(k => [x + c[k][0], y + c[k][1], z + c[k][2]]), [[u0, v0], [u0, v0 + s], [u0 + s, v0 + s], [u0 + s, v0]], col, [0, 1, 2, 3].map(k => ao(f, k, x, y, z)), a); } // 눕힌 통나무 · 기둥
        else if (!B.trans && !B.emis) M.face(f, x, y, z, x + 1, y + 1, z + 1, u0, v0, u0 + s, v0 + s, col, ao(f, 0, x, y, z), ao(f, 1, x, y, z), ao(f, 2, x, y, z), ao(f, 3, x, y, z), a);
        else { const q = B.emis ? 1 : F.s; M.face(f, x, y, z, x + 1, y + 1, z + 1, u0, v0, u0 + s, v0 + s, col, q, q, q, q, a); }
      }
    } else {
      let u0 = (B.tile % ATL) / ATL, v0 = Math.floor(B.tile / ATL) / ATL;
      for (const bx of B.boxes) {
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], d = F.d, q = B.emis ? 1 : F.s; if (ft) { u0 = (ft[f] % ATL) / ATL; v0 = Math.floor(ft[f] / ATL) / ATL; }
          const onEdge = (d[0] === 1 && bx[3] === 1) || (d[0] === -1 && bx[0] === 0) || (d[1] === 1 && bx[4] === 1) || (d[1] === -1 && bx[1] === 0) || (d[2] === 1 && bx[5] === 1) || (d[2] === -1 && bx[2] === 0);
          if (onEdge && (occ(x + d[0], y + d[1], z + d[2]) || (B.pane && BL[world.get(x + d[0], y + d[1], z + d[2])].pane))) continue;
          // map uv by face local extents
          const xz = f >= 4, e0 = xz || f < 2 ? bx[0] : bx[2], e1 = xz ? bx[2] : bx[1], e2 = xz || f < 2 ? bx[3] : bx[5], e3 = xz ? bx[5] : bx[4];
          M.face(f, x + bx[0], y + bx[1], z + bx[2], x + bx[3], y + bx[4], z + bx[5], u0 + e0 * s, v0 + (1 - e3) * s, u0 + e2 * s, v0 + (1 - e1) * s, ft ? B.fc[f] : B.col, q, q, q, q, 1);
        }
      }
    }
  }
  return { o: O.out(), t: T.out(), center: { x: cx * CH + 8, y: cy * CH + 8, z: cz * CH + 8 } };
}
