// ===================== Random Block Survival: world (dynamic shapes), mesher, arena generation =====================
// Coordinates: engine index = minecraft coordinate + RB_DIM offset. RW.mc(x,y,z) / RW.ix(x,y,z) convert.
class RWorld extends World {
  constructor(sx, sy, sz) { super(sx, sy, sz); this.b = new Uint16Array(sx * sy * sz); } // 16-bit block ids (more than 255 block states)
  loadRLE16(b64) { const bin = atob(b64); let p = 0, i = 0; const N = this.b.length; const vi = () => { let v = 0, sh = 0, c; do { c = bin.charCodeAt(p++); v += (c & 127) * Math.pow(2, sh); sh += 7; } while (c & 128); return v; }; while (p < bin.length && i < N) { const v = vi(), run = vi(); this.b.fill(v, i, i + run); i += run; } }
  shape(x, y, z, B) { return B.dyn ? B.dyn(this, x, y, z) : B.boxes; }
  set(x, y, z, v) { super.set(x, y, z, v); if (this === RW.w) { if (RREACH.m) RREACH.onSet(x, y, z); else if (RSURF.m) RSURF.onSet(x, y, z); } } // 경기장: 파서 이어진 칸이면 '도달한 곳'을 넓힘
  // a whole structure at once (A = ids, x fastest, then z, then y): each chunk is marked once instead of 27 look-ups per block
  paste(x0, y0, z0, sx, sz, A) {
    const b = this.b, D = this.dirty; for (let i = 0; i < A.length; i++) {
      const x = x0 + i % sx, y = y0 + Math.floor(i / (sx * sz)), z = z0 + Math.floor(i / sx) % sz; if (!this.inB(x, y, z)) continue; const j = (y * this.sz + z) * this.sx + x; if (b[j] === A[i]) continue; b[j] = A[i];
      const a = x % CH, c = y % CH, d = z % CH, k = ((y / CH | 0) * this.cz + (z / CH | 0)) * this.cx + (x / CH | 0); if (a && c && d && a < CH - 1 && c < CH - 1 && d < CH - 1) { if (k !== this._pk) { this._pk = k; D.add(k); } continue; }
      for (let X = Math.max(0, x - 1) / CH | 0; X <= (Math.min(this.sx - 1, x + 1) / CH | 0); X++) for (let Y = Math.max(0, y - 1) / CH | 0; Y <= (Math.min(this.sy - 1, y + 1) / CH | 0); Y++) for (let Z = Math.max(0, z - 1) / CH | 0; Z <= (Math.min(this.sz - 1, z + 1) / CH | 0); Z++) D.add((Y * this.cz + Z) * this.cx + X);
    } this._pk = -1;
  }
  boxes(x0, y0, z0, x1, y1, z1, out) {
    out.length = 0;
    for (let y = Math.floor(y0) - 1; y <= Math.floor(y1); y++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
      const id = this.get(x, y, z); if (!id) continue; const d = BL[id]; if (!d.solid) continue;
      // scaffolding (MC): a player stands on its top unless sneaking (then drops through to climb down); inside it there is no
      // collision (climbable). Everything else (items, arrows, a world query without a mover) treats it as a full block.
      if (d.scaf && this.scafEnt) { const e = this.scafEnt; if (!e.sneaking && e.y >= y + 1 - .02) out.push([x, y + .875, z, x + 1, y + 1, z + 1]); continue; }
      if (d.full) out.push([x, y, z, x + 1, y + 1, z + 1]);
      else { const hh = d.colH || 1; for (const b of this.shape(x, y, z, d)) out.push([x + b[0], y + b[1], z + b[2], x + b[3], y + (b[4] >= 1 ? hh : b[4]), z + b[5]]); }
    }
    return out;
  }
  solidAt(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); const d = BL[this.get(X, Y, Z)]; if (!d.solid) return false; if (d.full) return true; const fx = x - X, fy = y - Y, fz = z - Z; for (const b of this.shape(X, Y, Z, d)) if (fx >= b[0] && fx <= b[3] && fy >= b[1] && fy <= b[4] && fz >= b[2] && fz <= b[5]) return true; return false; }
  ray(o, d, maxT, filter) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
    const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
    let tmx = d.x === 0 ? 1e9 : ((sx > 0 ? x + 1 - o.x : o.x - x) * tdx), tmy = d.y === 0 ? 1e9 : ((sy > 0 ? y + 1 - o.y : o.y - y) * tdy), tmz = d.z === 0 ? 1e9 : ((sz > 0 ? z + 1 - o.z : o.z - z) * tdz);
    for (let i = 0; i < 300; i++) {
      const id = this.get(x, y, z);
      if (id && (filter ? filter(BL[id]) : BL[id].solid)) {
        const B = BL[id]; const bx = B.full ? [[0, 0, 0, 1, 1, 1]] : B.liquid ? [[0, 0, 0, 1, B.h, 1]] : this.shape(x, y, z, B); let best = null;
        for (const b of bx) { const h = rayBox(o, d, x + b[0], y + b[1], z + b[2], x + b[3], y + b[4], z + b[5]); if (h && h.t <= maxT && (!best || h.t < best.t)) best = h; }
        if (best) return { x, y, z, t: best.t, id, nx: best.nx, ny: best.ny, nz: best.nz };
      }
      const tmin = Math.min(tmx, tmy, tmz); if (tmin > maxT) return null;
      if (tmx === tmin) { x += sx; tmx += tdx; } else if (tmy === tmin) { y += sy; tmy += tdy; } else { z += sz; tmz += tdz; }
      if (y < -2 || y > this.sy + 40) return null;
    }
    return null;
  }
}
const RW = {
  w: null,
  ix(x, y, z) { return [x + RB_DIM.ox, y + RB_DIM.oy, z + RB_DIM.oz]; }, // minecraft -> engine
  mc(x, y, z) { return [x - RB_DIM.ox, y - RB_DIM.oy, z - RB_DIM.oz]; },
  P(x, y, z) { return { x: x + RB_DIM.ox, y: y + RB_DIM.oy, z: z + RB_DIM.oz }; }, // minecraft point -> engine point
  getM(x, y, z) { return this.w.get(x + RB_DIM.ox, y + RB_DIM.oy, z + RB_DIM.oz); },
  setM(x, y, z, id) { this.w.set(x + RB_DIM.ox, y + RB_DIM.oy, z + RB_DIM.oz, id); },
  init() {
    const D = RB_DIM, M = RMODE.cur; const w = this.w = new RWorld(D.sx, D.sy, D.sz); w.loadRLE16(M ? M.D.world : RB_WORLD); w.dirty.clear(); RREACH.init();
    if (M) { RREACH.on = false; RREACH.m = null; if (M.surf) RSURF.build(M.surf()); return; } // 경찰과 도둑 · 크리스마스 눈싸움: another map (no arena / deathmatch / playground)
    // deathmatch snapshot (restored after every round, players may build there)
    this.dmSnap = this.snap(-3, 71, -6, 10, 82, 7); this.dmSnap25 = this.snap(-4, 59, -7, 13, 70, 10);
    this.miniClear(); // the saved world still holds the last mini round
  },
  snap(x0, y0, z0, x1, y1, z1) { const a = []; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) a.push(this.getM(x, y, z)); return { b: [x0, y0, z0, x1, y1, z1], a }; },
  restore(s) { const [x0, y0, z0, x1, y1, z1] = s.b; let i = 0; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.setM(x, y, z, s.a[i++]); },
  fill(x0, y0, z0, x1, y1, z1, id) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.setM(x, y, z, id); },
  // ---------- arena (V2.1): 9 players = 33x33 inside bedrock walls at ±17, 25 players = 53x53 inside the permanent box; 15 layers (y201..215) ----------
  SPAWNS: [[10, 10], [-10, -10], [10, -10], [-10, 10], [10, 0], [-10, 0], [0, 10], [0, -10], [0, 0], // s1..s9 (block x,z)
    [-20, -20], [20, -20], [-20, 20], [0, -20], [0, 20], [20, 0], [-20, 0], [10, -20], [-20, -10], [-10, 20], [20, 10], [-10, -20], [-20, 10], [10, 20], [20, -10], [20, 20]], // s10..s24 + s10f (25 players)
  R(big) { return big ? 26 : 16; },
  spawns(big) { return big ? this.SPAWNS : this.SPAWNS.slice(0, 9); },
  genTicks(big) { return (this.R(big) + 1) * 15; }, // 255 / 405 steps of the original sweep (genAll runs them all at once)
  PREP_MS: 2000, // prep phase length: the arena is built at once, this only gives every client time to get the round
  rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; },
  clearArena() { RREACH.reset(); this.fill(-27, 216, -28, 27, 220, 27, 0); this.fill(-26, 201, -26, 26, 215, 26, 0); for (const k of [...RG.be.keys()]) { const y = +k.split(',')[1]; if (y >= 200 && y <= 216) RG.be.delete(k); } RG.chestType.clear(); },
  // 9-player walls (the original fills bedrock at ±17 when a 9-player round starts; 25 players use the whole box)
  // (25 players: only the inside layers y201..215 are cleared - y200 is the bedrock floor and y216 the ceiling, clearing those left holes)
  walls(big) { const id = big ? 0 : RBLK.K('bedrock'), y0 = big ? 201 : 200, y1 = big ? 215 : 216; for (const v of [-17, 17]) { this.fill(v, y0, -17, v, y1, 17, id); this.fill(-17, y0, v, 17, y1, v, id); } },
  // pal: null = the 33-entry V2.1 palette (each 1/33), or the host's custom list [[blockKey, weight, lootR?], ...] (any count, any weights)
  bag(seed, pal, R) { // count mode: exact numbers of each block, the rest air, shuffled with the round seed
    const W = 2 * R + 1; const key = seed + ':' + R + JSON.stringify(pal); if (this._bag && this._bag.key === key) return this._bag; const N = W * W * 15; const a = new Uint16Array(N), lr = new Uint8Array(N); let i = 0;
    for (const e of pal) { const id = e[0] === 'air' ? 0 : RBLK.K(e[0]); let n = Math.max(0, Math.floor(+e[1] || 0)); while (n-- > 0 && i < N) { a[i] = id; lr[i] = e[2] || 0; i++; } }
    const r = this.rng(seed * 131 + 7); for (let j = N - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); const t = a[j]; a[j] = a[k]; a[k] = t; const u = lr[j]; lr[j] = lr[k]; lr[k] = u; }
    return this._bag = { key, a, lr };
  },
  // one row of one layer: x -R..R at (y, z). Every cell is decided by (seed, x, y, z) so all clients build the same arena in any order
  genRow(y, z, seed, pal, cnt, R) {
    const set = (x, id, lr) => { this.setM(x, y, z, id); if (id && BL[id].use === 'chest' && lr) RG.chestType.set(x + ',' + y + ',' + z, lr); };
    if (cnt && pal && pal.length) { const W = 2 * R + 1; const B = this.bag(seed, pal, R); let i = ((y - 201) * W + (z + R)) * W; for (let x = -R; x <= R; x++, i++) set(x, B.a[i], B.lr[i]); return; }
    const r = this.rng(seed * 31 + y * 7919 + (z + 64) * 104729);
    if (!pal || !pal.length) { for (let x = -R; x <= R; x++) { const k = Math.floor(r() * 33); set(x, RBLK.K(RB_ARENA[k].fixed) || RBLK.K('oak_planks'), RB_ARENA[k].loot ? RB_ARENA[k].r : 0); } return; }
    const ids = [], cum = []; let tot = 0; for (const e of pal) { const w = Math.max(0, +e[1] || 0); if (!w) continue; tot += w; ids.push([e[0] === 'air' ? 0 : RBLK.K(e[0]), e[2]]); cum.push(tot); }
    for (let x = -R; x <= R; x++) { if (!tot) { set(x, 0); continue; } const v = r() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] > v) hi = m; else lo = m + 1; } set(x, ids[lo][0], ids[lo][1]); }
  },
  // V2.1 sweep: two rows of stands start at z=+R and z=-R, build a 15-high wall slice one layer per tick, then step one block inward
  genTick(k, seed, pal, cnt, big) { const R = this.R(big); const s = Math.floor(k / 15), y = 201 + (k % 15); if (s > R) return; this.genRow(y, R - s, seed, pal, cnt, R); this.genRow(y, -R + s, seed, pal, cnt, R); },
  genAll(seed, pal, cnt, big) { RREACH.reset(); const n = this.genTicks(big); for (let k = 0; k < n; k++) this.genTick(k, seed, pal, cnt, big); },
  ceiling() { this.fill(-27, 216, -27, 27, 216, 27, RBLK.K('bedrock')); },
  pocket(diamond, big) { for (const [x, z] of this.spawns(big)) { this.fill(x, 210, z, x, 211, z, 0); if (diamond) this.setM(x, 209, z, RBLK.K('diamond_block')); } },
  // ---------- mini random block survival (V2.1 playground, 1v1): 5x5x11 arena x14..18, y92..96, z-2..8 ----------
  MINI: [14, 92, -2, 18, 96, 8],
  miniLayer(y, seed) { // each cell = one of the 9 blocks in the palette row under the playground (the host can change them; air = nothing)
    const r = this.rng(seed * 17 + y * 389), [px, py, pz] = RG.MINI_PAL; for (let z = -2; z <= 8; z++) for (let x = 14; x <= 18; x++) { const i = Math.floor(r() * 9), id = this.getM(px, py, pz + i); this.setM(x, y, z, id); const k = x + ',' + y + ',' + z; RG.be.delete(k); if (id && BL[id].use === 'chest') RG.chestType.set(k, 'p' + i); else RG.chestType.delete(k); } },
  miniClear() { this.fill(14, 92, -2, 18, 96, 8, 0); for (const k of [...RG.be.keys()]) { const [x, y, z] = k.split(',').map(Number); if (x >= 14 && x <= 18 && y >= 92 && y <= 96 && z >= -2 && z <= 8) RG.be.delete(k); } },
  miniSpawns() { for (const z of [0, 6]) { this.fill(16, 93, z, 16, 95, z, 0); } for (let z = 0; z <= 6; z++) if (!this.getM(16, 93, z)) this.setM(16, 93, z, RBLK.K('diamond_block')); },
  // the pad cage (original: red stained glass around the queue pad while the round is prepared)
  cage(on) { const g = RBLK.K('red_stained_glass'); for (let y = 92; y <= 95; y++) for (let z = 5; z <= 8; z++) for (let x = 10; x <= 12; x++) { const wall = x === 10 || x === 12 || z === 5 || z === 8 || y === 95; if (!wall) continue; const cur = this.getM(x, y, z); if (on && !cur) this.setM(x, y, z, g); else if (!on && cur === g) this.setM(x, y, z, 0); } },
};

// ---------------- 경기장 '도달한 곳' (사용자 요청): 경기장 안(MC x,z -26..26, y201..215)은 플레이어가 있던 칸에서 너머가 보이는 칸(불투명한 꽉 찬 블록이
// 아닌 모든 칸: 공기·물·유리·잎·상자·모루 …)을 따라 이어진 곳만 '도달'로 치고, 도달한 칸과 맞닿은 면·도달한 칸의 블록만 그림. 그래서 관전자가 봐도 아직 아무도 파서 닿지
// 않은 블록은 비어 보임. 플레이어(관전자 빼고) 위치가 씨앗(RR.frame → seedPlayers), 블록이 바뀌면 이어 넓힘(RWorld.set → onSet). 판이 새로 지어지면 초기화
const RREACH = {
  X0: 34, X1: 86, Y0: 201, Y1: 215, Z0: 34, Z1: 86, on: true, m: null,
  idx(x, y, z) { if (x < this.X0 || x > this.X1 || y < this.Y0 || y > this.Y1 || z < this.Z0 || z > this.Z1) return -1; return ((y - this.Y0) * (this.Z1 - this.Z0 + 1) + (z - this.Z0)) * (this.X1 - this.X0 + 1) + (x - this.X0); },
  init() { this.m = new Uint8Array((this.X1 - this.X0 + 1) * (this.Y1 - this.Y0 + 1) * (this.Z1 - this.Z0 + 1)); },
  inR(x, y, z) { if (RSURF.m) return RSURF.has(x, y, z); return this.on && !!this.m && this.idx(x, y, z) >= 0; },
  reset() { if (!this.m) return; this.m.fill(0); const W = RW.w; if (!W) return; for (let y = this.Y0 / CH | 0; y <= (this.Y1 / CH | 0); y++) for (let z = this.Z0 / CH | 0; z <= (this.Z1 / CH | 0); z++) for (let x = this.X0 / CH | 0; x <= (this.X1 / CH | 0); x++) W.dirty.add((y * W.cz + z) * W.cx + x); },
  open(x, y, z) { const B = BL[RW.w.get(x, y, z)]; return !(B.opaque && B.full); }, // 유리·상자 같은 칸에서 멈추면 그 옆 블록의 면이 안 그려져 벽 너머가 비쳐 보임(엑스레이)
  near(x, y, z) { if (RSURF.m) return RSURF.seen(x, y, z); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const j = this.idx(x + a, y + b, z + c); if (j >= 0 && this.m[j]) return true; } return false; },
  // mesher: may the face toward (x,y,z) / the block in (x,y,z) be drawn?
  seen(x, y, z) { if (RSURF.m) return RSURF.seen(x, y, z); if (!this.on || !this.m) return true; const i = this.idx(x, y, z); return i < 0 || this.m[i] === 1; },
  flood(x, y, z) { const i0 = this.idx(x, y, z); if (i0 < 0 || this.m[i0] || !this.open(x, y, z)) return; const W = RW.w, q = [[x, y, z]]; this.m[i0] = 1;
    const mark = (X, Y, Z) => { for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const A = X + a, B = Y + b, C = Z + c; if (W.inB(A, B, C)) W.dirty.add(((B / CH | 0) * W.cz + (C / CH | 0)) * W.cx + (A / CH | 0)); } };
    while (q.length) { const [X, Y, Z] = q.pop(); if (X % CH === 0 || X % CH === CH - 1 || Y % CH === 0 || Y % CH === CH - 1 || Z % CH === 0 || Z % CH === CH - 1) mark(X, Y, Z); else W.dirty.add(((Y / CH | 0) * W.cz + (Z / CH | 0)) * W.cx + (X / CH | 0));
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const A = X + a, B = Y + b, C = Z + c, j = this.idx(A, B, C); if (j < 0 || this.m[j] || !this.open(A, B, C)) continue; this.m[j] = 1; q.push([A, B, C]); } } },
  onSet(x, y, z) { const i = this.idx(x, y, z); if (i < 0 || this.m[i] || !this.open(x, y, z)) return; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const j = this.idx(x + a, y + b, z + c); if (j >= 0 && this.m[j]) { this.flood(x, y, z); return; } } },
  seedPlayers() { if (!this.m) return; for (const p of RG.players()) { if (!p || p.spectator || p.mode === 'spectator' || p.alive === false || p.dead) continue; const X = Math.floor(p.x), Y = Math.floor(p.y), Z = Math.floor(p.z); if (this.idx(X, Y, Z) < 0) continue; this.flood(X, Y, Z); this.flood(X, Y + 1, Z); } },
};

// ---------------- 표면만 그리기 (경찰과 도둑, 사용자 요청): 경기장(RV.AREAS.arena) 안에서 플레이어가 있을 수 있는 빈 칸(M.surf()의 점과 플레이어 자리)부터
// 불투명한 꽉 찬 블록이 아닌 칸을 따라 이어진 곳만 m = 1. 메셔는 그 칸을 향한 면만 만듦 → 막힌 땅속 빈 곳, 맵을 둘러싼 벽의 바깥면은 안 만듦.
// 로비는 전부 1, 두 구역 밖은 전부 0. 맵을 찍은 뒤 build, 블록이 열리면 onSet이 이어 넓힘
const RSURF = {
  m: null, b: null,
  box(a) { const p = RW.ix(a[0], a[1], a[2]), q = RW.ix(a[3], a[4], a[5]), W = RW.w; return [0, 1, 2].map(i => Math.max(0, Math.floor(p[i]))).concat([W.sx, W.sy, W.sz].map((n, i) => Math.min(n - 1, Math.ceil(q[i])))); },
  has(x, y, z) { const b = this.b; return x >= b[0] && y >= b[1] && z >= b[2] && x <= b[3] && y <= b[4] && z <= b[5]; },
  open(i) { const B = BL[RW.w.b[i]]; return !(B.opaque && B.full); },
  seen(x, y, z) { const W = RW.w; return W.inB(x, y, z) && this.m[(y * W.sz + z) * W.sx + x] === 1; },
  build(pts) { // pts = MC points of open places
    const W = RW.w, m = this.m = new Uint8Array(W.b.length), l = this.box(RV.AREAS.lobby), b = this.b = this.box(RV.AREAS.arena);
    for (let y = l[1]; y <= l[4]; y++) for (let z = l[2]; z <= l[5]; z++) m.fill(1, (y * W.sz + z) * W.sx + l[0], (y * W.sz + z) * W.sx + l[3] + 1);
    for (const p of pts) this.flood(...RW.ix(...p).map(Math.floor)); this.players();
    for (let y = b[1] / CH | 0; y <= (b[4] / CH | 0); y++) for (let z = b[2] / CH | 0; z <= (b[5] / CH | 0); z++) for (let x = b[0] / CH | 0; x <= (b[3] / CH | 0); x++) W.dirty.add((y * W.cz + z) * W.cx + x); },
  flood(x, y, z, mark) { const W = RW.w, m = this.m, b = this.b, X = W.sx, L = W.sx * W.sz; if (!this.has(x, y, z)) return; const i0 = y * L + z * X + x; if (m[i0] || !this.open(i0)) return; const q = [i0]; m[i0] = 1;
    while (q.length) { const i = q.pop(), cx = i % X, cz = Math.floor(i / X) % W.sz, cy = Math.floor(i / L); if (mark) for (const [a, c, d] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (W.inB(cx + a, cy + c, cz + d)) W.dirty.add((((cy + c) / CH | 0) * W.cz + ((cz + d) / CH | 0)) * W.cx + ((cx + a) / CH | 0));
      const go = j => { if (!m[j] && this.open(j)) { m[j] = 1; q.push(j); } };
      if (cx > b[0]) go(i - 1); if (cx < b[3]) go(i + 1); if (cz > b[2]) go(i - X); if (cz < b[5]) go(i + X); if (cy > b[1]) go(i - L); if (cy < b[4]) go(i + L); } },
  onSet(x, y, z) { if (!this.has(x, y, z) || this.seen(x, y, z)) return; if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(d => this.has(x + d[0], y + d[1], z + d[2]) && this.seen(x + d[0], y + d[1], z + d[2]))) this.flood(x, y, z, true); },
  players() { if (!this.m || !RG.me) return; for (const p of RG.players()) { if (!p || p.spectator || p.mode === 'spectator') continue; this.flood(Math.floor(p.x), Math.floor(p.y + 1), Math.floor(p.z), true); } }, // somebody in a closed place: show it
};

// ---------------- chunk mesher (per-face tiles, connected shapes, cross plants, liquids) ----------------
const RMESH = {
  FACES: FACES, AOV: [0.5, 0.66, 0.83, 1],
  // MC식 동굴 컬링(VisGraph): 청크 안에서 불투명한 꽉 찬 블록이 아닌 칸끼리 이어진 덩어리를 찾아, 어느 면(0 -x, 1 +x, 2 -y, 3 +y, 4 -z, 5 +z)과
  // 어느 면이 안쪽으로 이어지는지 기록 → v[a] 비트 b = a 면으로 들어와서 b 면으로 나갈 수 있음 (RR.occVis가 카메라 청크부터 이걸 따라감)
  cvis(world, cx, cy, cz) {
    const x0 = cx * CH, y0 = cy * CH, z0 = cz * CH, nx = Math.min(CH, world.sx - x0), ny = Math.min(CH, world.sy - y0), nz = Math.min(CH, world.sz - z0), N = nx * ny * nz;
    const wall = new Uint8Array(N), seen = new Uint8Array(N), q = new Int32Array(N), v = new Uint8Array(6); let open = 0;
    const W = world.b, rch = world === RW.w && !RSURF.m, L = nx * nz; let j0 = 0;
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0, w = ((y0 + y) * world.sz + z0 + z) * world.sx + x0; x < nx; x++, w++, j0++) { const d = BL[W[w]]; if (d.opaque && d.full && !(rch && RREACH.inR(x0 + x, y0 + y, z0 + z))) wall[j0] = 1; else open++; }
    if (!open) return v; if (open === N) { v.fill(63); return v; }
    for (let i0 = 0; i0 < N; i0++) { if (wall[i0] || seen[i0]) continue; let h = 0, t = 0, m = 0; q[t++] = i0; seen[i0] = 1;
      while (h < t) { const i = q[h++], x = i % nx, z = (i / nx | 0) % nz, y = i / L | 0; let j;
        if (x === 0) m |= 1; if (x === nx - 1) m |= 2; if (y === 0) m |= 4; if (y === ny - 1) m |= 8; if (z === 0) m |= 16; if (z === nz - 1) m |= 32;
        if (x > 0 && !wall[j = i - 1] && !seen[j]) { seen[j] = 1; q[t++] = j; } if (x < nx - 1 && !wall[j = i + 1] && !seen[j]) { seen[j] = 1; q[t++] = j; }
        if (z > 0 && !wall[j = i - nx] && !seen[j]) { seen[j] = 1; q[t++] = j; } if (z < nz - 1 && !wall[j = i + nx] && !seen[j]) { seen[j] = 1; q[t++] = j; }
        if (y > 0 && !wall[j = i - L] && !seen[j]) { seen[j] = 1; q[t++] = j; } if (y < ny - 1 && !wall[j = i + L] && !seen[j]) { seen[j] = 1; q[t++] = j; } }
      for (let a = 0; a < 6; a++) if (m >> a & 1) v[a] |= m; }
    return v;
  },
  // MC block model elements: B.model = [{ f: from, t: to (1/16), r: [axis, degrees, ox, oy, oz]?, u: [S, N, W, E, U, D] = [tile, u0, v0, u1, v1, rotation?] | null }],
  // B.mrot = [x, y] blockstate rotation. Corners per face in MC's FaceInfo order (u0v0, u0v1, u1v1, u1v0)
  MC4: [[[0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]], [[1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], [[1, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]]],
  model(B, x, y, z, push) {
    const [rx, ry] = B.mrot || [0, 0];
    for (const e of B.model) for (let f = 0; f < 6; f++) {
      const u = e.u[f]; if (!u) continue; const [u0, v0, s] = tUV(u[0]), k = (u[5] || 0) / 90;
      const pts = this.MC4[f].map(c => { let X = c[0] ? e.t[0] : e.f[0], Y = c[1] ? e.t[1] : e.f[1], Z = c[2] ? e.t[2] : e.f[2];
        if (e.r) { const [ax, dg, ox, oy, oz] = e.r, a = dg * D2R, C = Math.cos(a), S = Math.sin(a); X -= ox; Y -= oy; Z -= oz; if (ax === 'x') [Y, Z] = [Y * C - Z * S, Y * S + Z * C]; else if (ax === 'y') [X, Z] = [X * C + Z * S, Z * C - X * S]; else [X, Y] = [X * C - Y * S, X * S + Y * C]; X += ox; Y += oy; Z += oz; }
        X -= 8; Y -= 8; Z -= 8; for (let i = 0; i < rx; i += 90) [Y, Z] = [Z, -Y]; for (let i = 0; i < ry; i += 90) [X, Z] = [-Z, X]; return [x + .5 + X / 16, y + .5 + Y / 16, z + .5 + Z / 16]; });
      const a = pts[0], b = pts[1], c = pts[2], p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], N = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...N) || 1;
      const sh = B.emis ? 1 : (N[0] / l) ** 2 * .6 + (N[2] / l) ** 2 * .8 + (N[1] / l) ** 2 * (N[1] > 0 ? 1 : .5);
      push('o', pts, [0, 1, 2, 3].map(i => { const j = (i + k) % 4; return [u0 + (j < 2 ? u[1] : u[3]) / 16 * s, v0 + (j === 0 || j === 3 ? u[2] : u[4]) / 16 * s]; }), B.col, [sh, sh, sh, sh], 1);
    }
  },
  chunk(world, cx, cy, cz) {
    // (02_gfx.js meshChunk와 같은 방식: 버퍼 재사용, 꽉 찬 블록 · 상자 면은 배열 없이 바로 씀)
    const O = MESH_O, T = MESH_T, W = world.b, sx = world.sx, sy = world.sy, sz = world.sz, main = world === RW.w; O.reset(); T.reset();
    const occ = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= sx || y >= sy || z >= sz) return 0; const d = BL[W[(y * sz + z) * sx + x]]; return d.opaque && d.full ? 1 : 0; };
    const ao = (f, k, x, y, z) => { const N = AO_N[f][k], s1 = occ(x + N[0], y + N[1], z + N[2]), s2 = occ(x + N[3], y + N[4], z + N[5]); return AOV[s1 && s2 ? 0 : 3 - (s1 + s2 + occ(x + N[6], y + N[7], z + N[8]))] * FACES[f].s; };
    const push = (pass, pts, uvs, col, ao, a) => (pass === 't' ? T : O).push(pts, uvs, col, ao, a);
    const quad2 = (pass, pts, uv, col, a) => { push(pass, pts, uv, col, [1, 1, 1, 1], a); push(pass, [pts[1], pts[0], pts[3], pts[2]], [uv[1], uv[0], uv[3], uv[2]], col, [1, 1, 1, 1], a); };
    const x0 = cx * CH, y0 = cy * CH, z0 = cz * CH;
    const xE = Math.min(sx, x0 + CH), yE = Math.min(sy, y0 + CH), zE = Math.min(sz, z0 + CH);
    for (let y = y0; y < yE; y++) for (let z = z0; z < zE; z++) for (let x = x0, i = (y * sz + z) * sx + x0; x < xE; x++, i++) {
      const id = W[i]; if (!id) continue; const B = BL[id]; if (B.invisible) continue;
      if (main && RREACH.inR(x, y, z)) { if (!B.solid ? !RREACH.seen(x, y, z) : !B.full && !RREACH.near(x, y, z)) continue; } // 경기장: 아직 아무도 닿지 않은 칸 (상자 같은 꽉 안 찬 블록은 도달한 칸에 붙어 있을 때만)
      if (B.cross) { // two diagonal planes (plants, fire, torch)
        const [u0, v0, s] = tUV(B.tiles[0]); const uv = [[u0, v0 + s], [u0 + s, v0 + s], [u0 + s, v0], [u0, v0]]; const h = B.crossH || 1; const c = B.col; const o = B.crossOff || [0, 0, 0]; const X = x + o[0], Y = y + o[1], Z = z + o[2]; const q0 = B.crossW ? .5 - B.crossW : .15, q1 = 1 - q0;
        quad2('o', [[X + q0, Y, Z + q0], [X + q1, Y, Z + q1], [X + q1, Y + h, Z + q1], [X + q0, Y + h, Z + q0]], uv, c, 1);
        quad2('o', [[X + q1, Y, Z + q0], [X + q0, Y, Z + q1], [X + q0, Y + h, Z + q1], [X + q1, Y + h, Z + q0]], uv, c, 1);
        continue;
      }
      if (B.model) { this.model(B, x, y, z, push); continue; }
      if (B.liquid) {
        const up = BL[world.get(x, y + 1, z)]; const h = up.liquid === B.liquid ? 1 : B.h; const pass = B.trans ? 't' : 'o'; const a = B.trans ? .72 : 1;
        for (let f = 0; f < 6; f++) {
          const F = this.FACES[f], N = BL[world.get(x + F.d[0], y + F.d[1], z + F.d[2])]; if (N.liquid === B.liquid || (N.opaque && N.full)) continue; if (f === 4 && up.liquid === B.liquid) continue;
          const [u0, v0, s] = tUV(B.tiles[f]); const pts = F.c.map(c => [x + c[0], y + (c[1] ? h : 0), z + c[2]]); const uvs = [[u0, v0 + s], [u0 + s, v0 + s], [u0 + s, v0], [u0, v0]];
          const sh = B.emis ? 1 : F.s; push(pass, pts, uvs, B.col, [sh, sh, sh, sh], a); if (f === 4 && B.trans) push(pass, [pts[1], pts[0], pts[3], pts[2]], [uvs[1], uvs[0], uvs[3], uvs[2]], B.col, [sh, sh, sh, sh], a);
        }
        continue;
      }
      const pass = B.trans ? 't' : 'o';
      if (B.full) {
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], nx = x + F.d[0], ny = y + F.d[1], nz = z + F.d[2]; const nid = world.get(nx, ny, nz), N = BL[nid];
          if (N.opaque && N.full) continue; if (main && !RREACH.seen(nx, ny, nz)) continue; if (nid === id && (B.cut || B.trans)) continue; if (B.cut && N.cut && N.full && N.glass === B.glass) continue;
          const t = B.tiles[f], u0 = (t % ATL) / ATL, v0 = Math.floor(t / ATL) / ATL, s = 1 / ATL, M = B.trans ? T : O;
          if (!B.emis && !B.cut) M.face(f, x, y, z, x + 1, y + 1, z + 1, u0, v0, u0 + s, v0 + s, B.col, ao(f, 0, x, y, z), ao(f, 1, x, y, z), ao(f, 2, x, y, z), ao(f, 3, x, y, z), 1);
          else { const q = B.emis ? 1 : F.s; M.face(f, x, y, z, x + 1, y + 1, z + 1, u0, v0, u0 + s, v0 + s, B.col, q, q, q, q, 1); }
        }
      } else {
        const bxs = world.shape(x, y, z, B); if (!bxs) continue;
        for (const bx of bxs) for (let f = 0; f < 6; f++) {
          const F = this.FACES[f];
          const onEdge = (F.d[0] === 1 && bx[3] >= 1) || (F.d[0] === -1 && bx[0] <= 0) || (F.d[1] === 1 && bx[4] >= 1) || (F.d[1] === -1 && bx[1] <= 0) || (F.d[2] === 1 && bx[5] >= 1) || (F.d[2] === -1 && bx[2] <= 0);
          if (onEdge && occ(x + F.d[0], y + F.d[1], z + F.d[2])) continue; if (onEdge && world === RW.w && !RREACH.seen(x + F.d[0], y + F.d[1], z + F.d[2])) continue;
          if (onEdge && B.conn === 'pane' && BL[world.get(x + F.d[0], y + F.d[1], z + F.d[2])].conn === 'pane') continue; // pane meeting pane (side by side or stacked): no face in between
          if (!(bx[7] && bx[7][f]) && !(B.cut && !B.solid)) { // 보통 상자 면 (MC 모델 uv · 양면이 아닌 것)
            const t = (bx[6] || B.tiles)[f], u0 = (t % ATL) / ATL, v0 = Math.floor(t / ATL) / ATL, s = 1 / ATL, xz = f >= 4, e0 = clamp(xz || f < 2 ? bx[0] : bx[2], 0, 1), e1 = clamp(xz ? bx[2] : bx[1], 0, 1), e2 = clamp(xz || f < 2 ? bx[3] : bx[5], 0, 1), e3 = clamp(xz ? bx[5] : bx[4], 0, 1), q = B.emis ? 1 : F.s;
            (B.trans ? T : O).face(f, x + bx[0], y + bx[1], z + bx[2], x + bx[3], y + bx[4], z + bx[5], u0 + e0 * s, v0 + (1 - e3) * s, u0 + e2 * s, v0 + (1 - e1) * s, B.col, q, q, q, q, 1); continue;
          }
          const pts = F.c.map(c => [x + (c[0] ? bx[3] : bx[0]), y + (c[1] ? bx[4] : bx[1]), z + (c[2] ? bx[5] : bx[2])]);
          const [u0, v0, s] = tUV((bx[6] || B.tiles)[f]); // bx[6]: per-box tiles (glass panes)
          const e = f >= 4 ? [bx[0], bx[2], bx[3], bx[5]] : (f < 2 ? [bx[0], bx[1], bx[3], bx[4]] : [bx[2], bx[1], bx[5], bx[4]]);
          const fr = v => clamp(v, 0, 1), U = bx[7] && bx[7][f]; let uvs = [[u0 + fr(e[0]) * s, v0 + (1 - fr(e[1])) * s], [u0 + fr(e[2]) * s, v0 + (1 - fr(e[1])) * s], [u0 + fr(e[2]) * s, v0 + (1 - fr(e[3])) * s], [u0 + fr(e[0]) * s, v0 + (1 - fr(e[3])) * s]];
          if (U) { const q = [[U[0], U[3]], [U[2], U[3]], [U[2], U[1]], [U[0], U[1]]].map(([a, c]) => [u0 + a / 16 * s, v0 + c / 16 * s]), k = (U[4] || 0) & 3; uvs = [0, 1, 2, 3].map(i => q[(i + k) % 4]); } // bx[7]: MC model uv [u0,v0,u1,v1,rot90s] per face (campfire)
          const sh = B.emis ? 1 : F.s; push(pass, pts, uvs, B.col, [sh, sh, sh, sh], 1);
          if (B.cut && !B.solid) push(pass, [pts[1], pts[0], pts[3], pts[2]], [uvs[1], uvs[0], uvs[3], uvs[2]], B.col, [sh, sh, sh, sh], 1); // ladders / rails visible from both sides
        }
        if (B.xfire) { const [u0, v0, s] = tUV(B.xfire); const uv = [[u0, v0 + s], [u0 + s, v0 + s], [u0 + s, v0], [u0, v0]], Y = y + 1 / 16; // campfire flames: two crossed planes like the MC model
          quad2('o', [[x + .15, Y, z + .15], [x + .85, Y, z + .85], [x + .85, Y + 1, z + .85], [x + .15, Y + 1, z + .15]], uv, B.col, 1);
          quad2('o', [[x + .85, Y, z + .15], [x + .15, Y, z + .85], [x + .15, Y + 1, z + .85], [x + .85, Y + 1, z + .15]], uv, B.col, 1); }
      }
    }
    return { o: O.out(), t: T.out(), center: { x: cx * CH + 8, y: cy * CH + 8, z: cz * CH + 8 } };
  },
};
