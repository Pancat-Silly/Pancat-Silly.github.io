// ===================== 4중인격 맵 목록 (MAPS) + 추가 맵의 블록 =====================
// 데이터: 기본 맵 = js/data/apvp_assets.js MAPDATA, 나머지 = js/data/apvp_maps.js APVP_MAPS (tools/mkmaps.py가 원본 서버 월드에서 뽑음)
// 번호 = 방 설정으로 퍼지는 값(presence fm[3])이라 새 맵은 뒤에만 추가.
//   sp: 스폰포인트 [x, 서는 높이, z] (10c_spawn.js 에서 골라 씀, 팀이 자리보다 많으면 남은 팀은 같이 씀) · cam: 메뉴 배경 카메라 {x, z, r, y, ty(바라보는 높이)} · open: 벽이 없는 넓은 맵 (밖은 빈 하늘, 안개가 멀리)
const MAPS = [
  { id: 'basic', n: '기본 맵', ...MAPDATA, cam: { x: 36, z: 35, r: 34, y: 38, ty: 21 },
    sp: [[21, 21, 13], [66, 21, 24], [9, 21, 46], [48, 21, 59]] }, // 원래 있던 색 콘크리트 패드 4곳만 (사용자 요청)
  { id: 'duo', n: '대칭 광장', ...APVP_MAPS.maps.duo, cam: { x: 36, z: 36, r: 34, y: 40, ty: 23 },
    sp: [[42, 22, 14], [30, 22, 60], [58, 22, 14], [14, 22, 60], [20, 22, 14], [52, 22, 60], [14, 26, 28], [58, 26, 46]] },
  { id: 'temple', n: '가톨릭 신전', ...APVP_MAPS.maps.temple, cam: { x: 36, z: 36, r: 34, y: 42, ty: 24 },
    sp: [[14, 22, 14], [58, 22, 14], [14, 22, 60], [58, 22, 60], [36, 22, 16], [36, 22, 60], [21, 30, 40], [47, 25, 43]] },
  { id: 'temples', n: '세 신전', ...APVP_MAPS.maps.temples, cam: { x: 81, z: 92, r: 58, y: 44, ty: 10 }, open: true,
    sp: [[33, 5, 95], [62, 4, 63], [101, 17, 69], [120, 5, 92], [43, 4, 45], [85, 4, 40], [122, 4, 45], [82, 5, 95], [82, 4, 122], [40, 4, 140], [125, 4, 140], [82, 4, 162]] }, // 앞 4곳 = 원본의 색 콘크리트 (주황은 보라 바로 아래층이라 뺌)
];
// 새 블록의 텍스처 이름 → [절차적 타일(02_gfx makeAtlas), 색]. 리소스팩을 켜면 같은 이름의 바닐라 텍스처(색은 MAP_TINT)
const MAP_TEX = {
  blue_concrete_powder: [1, C(70, 73, 167)], orange_concrete_powder: [1, C(227, 132, 32)], cyan_concrete: [1, C(21, 119, 136)], light_gray_terracotta: [1, C(135, 107, 98)],
  hay_block_side: [40, C(200, 170, 60)], hay_block_top: [6, C(205, 180, 80)],
  quartz_block_bottom: [2], quartz_block_side: [2], quartz_block_top: [2], chiseled_quartz_block: [37], chiseled_quartz_block_top: [37], quartz_pillar: [38], quartz_pillar_top: [2], quartz_bricks: [39],
  gold_block: [41, C(248, 210, 62)], diamond_block: [41, C(100, 230, 222)], emerald_block: [41, C(45, 205, 95)], bricks: [27, C(165, 102, 86)], stone: [42, C(132, 132, 132)],
  dirt: [24, C(140, 100, 70)], grass_block_top: [26, C(110, 150, 62)], grass_block_side: [25], podzol_top: [24, C(100, 70, 32)], podzol_side: [24, C(125, 88, 60)],
  oak_planks: [7, C(184, 148, 95)], pale_oak_planks: [7, C(238, 226, 222)], oak_log: [5, C(135, 122, 105)], oak_log_top: [6, C(185, 160, 125)], dark_oak_log: [5, C(80, 72, 66)], dark_oak_log_top: [6, C(90, 72, 58)], jungle_log: [5, C(110, 98, 60)], jungle_log_top: [6, C(170, 135, 100)],
  oak_leaves: [23, C(98, 142, 42)], dark_oak_leaves: [23, C(82, 122, 36)], jungle_leaves: [23, C(92, 148, 40)], vine: [33, C(88, 130, 38)],
  short_grass: [28, C(125, 165, 75)], tall_grass_bottom: [28, C(125, 165, 75)], tall_grass_top: [28, C(125, 165, 75)], dandelion: [29], poppy: [30], cornflower: [31], azure_bluet: [32], oxeye_daisy: [32],
  rail: [34], rail_corner: [35], redstone_dust_dot: [44, C(120, 10, 10)], gray_stained_glass: [8, C(95, 98, 104)], iron_door_bottom: [1, C(195, 195, 195)], iron_door_top: [1, C(205, 205, 205)], iron_block: [1, C(222, 222, 222)],
  barrel_side: [7, C(135, 100, 58)], barrel_top: [7, C(150, 112, 66)], anvil: [1, C(70, 70, 72)], stonecutter_side: [4, C(170, 160, 150)], stonecutter_top: [4], cauldron_side: [1, C(74, 73, 74)],
  _white: [1], _light: [0, C(255, 250, 238)], _dark: [1, C(52, 57, 72)], _water: [1, C(56, 92, 200)], _face: [16], _hair: [1, C(70, 45, 25)], _sign: [20], // _ = 바닐라 텍스처 없이 색만
};
const MAP_TINT = { grass_block_top: C(145, 189, 89), short_grass: C(145, 189, 89), tall_grass_bottom: C(145, 189, 89), tall_grass_top: C(145, 189, 89), oak_leaves: C(119, 171, 47), dark_oak_leaves: C(119, 171, 47), jungle_leaves: C(119, 171, 47), vine: C(119, 171, 47), redstone_dust_dot: C(110, 5, 5) }; // 평원 생물 군계 색
const MAP_PACK = {}; // 블록 번호 → 받을 바닐라 텍스처 이름 (03b_pack PACK_BLOCKS에 합쳐짐)
// 블록 정의에 더 쓰는 것: pf/ft/fc 면마다 텍스처 이름 · 타일 · 색 (면 순서 = FACES: 남 북 서 동 위 아래), rot 텍스처를 눕힐 면, cb 충돌 상자(그리는 것과 다를 때),
//   hidden 안 그림, leaf · pane 같은 종류끼리 닿은 면은 안 그림, model 'cross' | 'flat' | 'vine', step 발소리, nav 봇 길찾기 값(08_bot BP.info)
const MAPB = {
  def(id, tex, o) { // tex: 이름 | [옆, 위, 아래?] | 면 6개
    const L = [].concat(tex), pf = L.length === 6 ? L : [L[0], L[0], L[0], L[0], L[1] || L[0], L[2] || L[1] || L[0]], ft = pf.map(n => MAP_TEX[n][0]), fc = pf.map(n => MAP_TEX[n][1] || [1, 1, 1]);
    defB(id, Object.assign({ tile: ft[0], col: fc[0], pf, ft, fc, ft0: ft, fc0: fc, step: 'st_stone' }, o)); const real = [...new Set(pf)].filter(n => n[0] !== '_'); if (real.length) MAP_PACK[id] = real;
  },
  px(L) { return L.map(b => b.map(v => v / 16)); }, // 상자를 1/16칸 단위로
  arms(m, w0, w1, y0, y1) { // 울타리 · 판유리의 옆으로 뻗은 팔 (m: 북 1 동 2 남 4 서 8)
    const b = []; if (m & 1) b.push([w0, y0, 0, w1, y1, w0]); if (m & 4) b.push([w0, y0, w1, w1, y1, 16]); if (m & 2) b.push([w1, y0, w0, 16, y1, w1]); if (m & 8) b.push([0, y0, w0, w0, y1, w1]); return b;
  },
  build(key, id) {
    const P = key.split('|'), k = P[0], m = +P[2], N = null, box = (b, o) => Object.assign(shp(this.px(b)), o), D = (t, o) => this.def(id, t, o);
    if (k === 'barrier') return defB(id, { opaque: false, hidden: true, nav: 0 });
    if (k === 'grass_block') return D(['grass_block_side', 'grass_block_top', 'dirt'], { step: 'st_grass', col: C(120, 120, 60) });
    if (k === 'podzol') return D(['podzol_side', 'podzol_top', 'dirt'], { step: 'st_gravel' });
    if (k.endsWith('_leaves')) return D(k, { opaque: false, leaf: true, step: 'st_grass' });
    if (k === 'quartz_block') return D(['quartz_block_side', 'quartz_block_top'], N);
    if (k === 'chiseled_quartz_block') return D([k, 'chiseled_quartz_block_top'], N);
    if (k === 'log') { // 통나무 · 기둥 · 건초: 축 방향 두 면이 윗그림
      const t = P[1], S = t === 'hay_block' ? 'hay_block_side' : t, E = t + '_top', ax = P[2]; return D(ax === 'y' ? [S, E] : ax === 'x' ? [S, S, E, E, S, S] : [E, E, S, S, S, S], { rot: ax === 'x' ? [1, 1, 0, 0, 1, 1] : ax === 'z' ? [0, 0, 1, 1, 0, 0] : null, step: t === 'hay_block' ? 'st_grass' : t.endsWith('_log') ? 'st_wood' : 'st_stone' });
    }
    if (k === 'barrel') { const S = 'barrel_side', E = 'barrel_top'; return D(P[1] === 'y' ? [S, E] : P[1] === 'x' ? [S, S, E, E, S, S] : [E, E, S, S, S, S], { step: 'st_wood' }); }
    if (k === 'slab') return D(['quartz_block_side', 'quartz_block_top'], shp(P[2] === 't' ? SLAB_T : SLAB_B));
    if (k === 'stairs') { // 위쪽 반(뒤집힌 계단은 아래쪽 반)의 네 칸 중 있는 칸: 1 북서 2 북동 4 남서 8 남동
      const q = +P[3], up = P[2] === 't', y0 = up ? 0 : 8, b = [up ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16]]; let r = q;
      for (const [w, X] of [[3, [0, 0, 16, 8]], [12, [0, 8, 16, 16]], [5, [0, 0, 8, 16]], [10, [8, 0, 16, 16]], [1, [0, 0, 8, 8]], [2, [8, 0, 16, 8]], [4, [0, 8, 8, 16]], [8, [8, 8, 16, 16]]]) if ((r & w) === w) { b.push([X[0], y0, X[1], X[2], y0 + 8, X[3]]); r &= ~w; }
      return D(P[1] === 'smooth_quartz' ? 'quartz_block_bottom' : ['quartz_block_side', 'quartz_block_top'], box(b));
    }
    if (k === 'fence') { const b = [[6, 0, 6, 10, 16, 10], ...this.arms(m, 7, 9, 12, 15), ...this.arms(m, 7, 9, 6, 9)]; return D(P[1], box(b, { cb: this.px([[6, 0, 6, 10, 24, 10], ...this.arms(m, 6, 10, 0, 24)]), nav: 0, step: 'st_wood' })); } // 마크처럼 충돌 높이 1.5칸
    if (k === 'pane') return D('gray_stained_glass', box(m === 10 ? [[0, 0, 7, 16, 16, 9]] : m === 5 ? [[7, 0, 0, 9, 16, 16]] : [[7, 0, 7, 9, 16, 9], ...this.arms(m, 7, 9, 0, 16)], { trans: true, pane: true }));
    const flat = (o) => Object.assign(shp(this.px([[0, 0, 0, 16, 1, 16]])), { solid: false }, o);
    if (k === 'rail') { // 마크 블록 모델: rail = 남북, rail_corner = 남동 → 시계 방향으로 r번 돌림. lift = 1칸 높은 꼭짓점 (남서 · 남동 · 북동 · 북서)
      const S = { north_south: [0], east_west: [1], ascending_east: [1, [0, 1, 1, 0]], ascending_west: [1, [1, 0, 0, 1]], ascending_north: [0, [0, 0, 1, 1]], ascending_south: [0, [1, 1, 0, 0]], south_east: [0], south_west: [1], north_west: [2], north_east: [3] }[P[1]];
      return D(/^(north|south)_(east|west)$/.test(P[1]) ? 'rail_corner' : 'rail', flat({ model: 'flat', r: S[0], lift: S[1] || [0, 0, 0, 0] }));
    }
    if (k === 'dust') return D('redstone_dust_dot', flat({ model: 'flat', r: 0, lift: [0, 0, 0, 0] }));
    if (k === 'heavy_weighted_pressure_plate') return D('iron_block', box([[1, 0, 1, 15, 1, 15]], { solid: false }));
    if (k === 'vine') return D('vine', flat({ model: 'vine', mask: +P[1], ladder: true, nav: 1 }));
    if (k === 'plant') return D(P[1], flat({ model: 'cross' }));
    if (k === 'end_rod') return D('_light', box([[6, 0, 6, 10, 1, 10], [7, 1, 7, 9, 16, 9]], { emis: true }));
    if (k === 'chain') return D('_dark', box([[7, 0, 7, 9, 16, 9]], { step: 'st_metal' }));
    if (k === 'hsign') return D('_sign', box(P[1] === 'x' ? [[1, 0, 6.5, 15, 10, 9.5]] : [[6.5, 0, 1, 9.5, 10, 15]], { solid: false }));
    if (k === 'campfire') { // 꺼진 모닥불: 아래 통나무 2 + 가로로 얹은 2
      const z = [[1, 0, 0, 5, 4, 16], [11, 0, 0, 15, 4, 16], [0, 3, 1, 16, 7, 5], [0, 3, 11, 16, 7, 15], [5, 0, 0, 11, 1, 16]]; return D('dark_oak_log', box(P[1] === 'z' ? z : z.map(b => [b[2], b[1], b[0], b[5], b[4], b[3]]), { cb: this.px([[0, 0, 0, 16, 7, 16]]), step: 'st_wood' }));
    }
    if (k === 'lectern') return D('oak_planks', box([[0, 0, 0, 16, 2, 16], [4, 2, 4, 12, 13, 12], [0, 12, 2, 16, 16, 14]], { step: 'st_wood' }));
    if (k === 'bed') return D('_white', box([[0, 3, 0, 16, 9, 16]], { step: 'st_wood' }));
    if (k === 'door') return D(P[2] === 'l' ? 'iron_door_bottom' : 'iron_door_top', box([[0, 0, 13, 16, 16, 16]], { step: 'st_metal', nav: 1 })); // 원본은 발판을 밟으면 열리는 철문 → 늘 열어 둠
    if (k === 'chipped_anvil') return D('anvil', box([[2, 0, 2, 14, 4, 14], [4, 4, 3, 12, 5, 13], [6, 5, 4, 10, 10, 12], [3, 10, 0, 13, 16, 16]], { step: 'st_metal' }));
    if (k === 'stonecutter') return D(['stonecutter_side', 'stonecutter_top'], box([[0, 0, 0, 16, 9, 16]]));
    if (k === 'water_cauldron') return D(['cauldron_side', '_water', 'cauldron_side'], { opaque: false, step: 'st_metal' });
    if (k === 'head' || k === 'skull') return D(['south', 'north', 'west', 'east', '', ''].map(f => f === (P[1] === 'floor' ? 'south' : P[1]) ? '_face' : '_hair'), box([P[1] === 'floor' ? [4, 0, 4, 12, 8, 12] : P[1] === 'east' ? [0, 4, 4, 8, 12, 12] : P[1] === 'west' ? [8, 4, 4, 16, 12, 12] : P[1] === 'south' ? [4, 4, 0, 12, 12, 8] : [4, 4, 8, 12, 12, 16]], k === 'skull' ? { hidden: true, skull: P[1] === 'floor' ? 'floor' : 'wall' } : {})); // skull = 주인이 있는 머리: 모습은 아래 drawHeads 가 스킨으로 그림
    return D(k, /planks$/.test(k) ? { step: 'st_wood' } : k === 'dirt' ? { step: 'st_gravel' } : /_powder$/.test(k) ? { step: 'st_sand' } : N);
  },
  // 02_gfx 메셔: 네모 상자가 아닌 것 (십자 풀 · 바닥 그림 · 덩굴). 양쪽에서 보이게 두 번 넣음
  mesh(M, B, x, y, z, s) {
    const t = B.ft[0], u0 = (t % ATL) * s, v0 = Math.floor(t / ATL) * s, uv = [[u0, v0 + s], [u0 + s, v0 + s], [u0 + s, v0], [u0, v0]], col = B.fc[0];
    const put = (p, r, q) => { const P = p.map(c => [x + c[0], y + c[1], z + c[2]]), U = [0, 1, 2, 3].map(k => uv[(k + r) % 4]), ao = [q, q, q, q]; M.push(P, U, col, ao, 1); M.push(P.slice().reverse(), U.slice().reverse(), col, ao, 1); };
    if (B.model === 'cross') { const a = .1, b = .9; put([[a, 0, a], [b, 0, b], [b, 1, b], [a, 1, a]], 0, 1); put([[a, 0, b], [b, 0, a], [b, 1, a], [a, 1, b]], 0, 1); return; }
    if (B.model === 'flat') { const h = B.lift.map(v => v + .0625); put([[0, h[0], 1], [1, h[1], 1], [1, h[2], 0], [0, h[3], 0]], B.r, 1); return; }
    const m = B.mask, e = .05, i = 1 - e; // vine
    if (m & 1) put([[0, 0, e], [1, 0, e], [1, 1, e], [0, 1, e]], 0, .8); if (m & 4) put([[0, 0, i], [1, 0, i], [1, 1, i], [0, 1, i]], 0, .8);
    if (m & 8) put([[e, 0, 0], [e, 0, 1], [e, 1, 1], [e, 1, 0]], 0, .6); if (m & 2) put([[i, 0, 0], [i, 0, 1], [i, 1, 1], [i, 1, 0]], 0, .6); if (m & 16) put([[0, i, 1], [1, i, 1], [1, i, 0], [0, i, 0]], 0, 1);
  },
};
APVP_MAPS.keys.forEach((k, i) => MAPB.build(k, 64 + i));
// 맵에 놓인 플레이어 머리 중 주인이 있는 것 (MAPS[].heads = [x, y, z, 보는 방향(도), 스킨 해시]): 원본 월드에 남아 있는 스킨으로 그림. 못 받으면 기본 머리
function drawHeads(b) {
  const H = !DEMO._in && MAPS[G.map].heads; if (!H) return; const e = R.cam.eye, gl = R.gfx.gl;
  for (const [x, y, z, deg, h] of H) {
    const id = G.world.get(x, y, z), B = BL[id]; if (!B || !B.hidden || !B.skull) continue; if (e && Math.hypot(e.x - x, e.y - y, e.z - z) > 90) continue; // 부서졌거나 멀면 안 그림
    const a = deg * D2R, d = lookVec(a, 0), w = B.skull === 'wall', sk = SKIN.byHash(h); let m = M4.T(M4.id(), x + .5 - (w ? d.x * .25 : 0), y + (w ? .5 : .25), z + .5 - (w ? d.z * .25 : 0)); m = M4.RY(m, -a); m = M4.S(m, 1 / 16, 1 / 16, 1 / 16);
    if (!sk) { b.box(m, -4, -4, -4, 4, 4, 4, [.8, .6, .45], 0, 16); b.box(m, -4.2, 2, -4.2, 4.2, 4.3, 4.2, [.3, .2, .1]); continue; }
    const s = R.bs; s.reset(); s.skinBox(m, -4, -4, -4, 4, 4, 4, 0, 0, 8, 8, 8, [1, 1, 1]); R.gfx.bind(sk.tex); R.gfx.drawBatch(s); s.reset(); s.skinBox(m, -4.25, -4.25, -4.25, 4.25, 4.25, 4.25, 32, 0, 8, 8, 8, [1, 1, 1]); gl.enable(gl.BLEND); R.gfx.drawBatch(s); gl.disable(gl.BLEND); R.gfx.bind(); // 겉옷 겹은 마크처럼 반투명도 살림
  }
}
