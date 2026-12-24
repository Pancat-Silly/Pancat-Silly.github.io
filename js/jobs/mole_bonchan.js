// ===================== 두더지본찬 (mole_bonchan) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB
// 개발 도구 결과물(tools/modjobs_done/mole_bonchan/)을 게임 코드로 옮긴 것. 수치는 결과물 코드와 같고, 결과물이 못 만든 것(메모)은 여기서 새로 만듦:
//   진짜 숨기(st.hid → isHid) + 강제 3인칭(CAM_HOOKS) · 땅 자국 · 점프 금지 · 무적(JOB_HOOK guard) · 흡수 보호막(st.abs) · (수정됨) 아이템으로 바뀌기 ·
//   투사체를 지우는 결계(G.barriers) · 벽 통과 돌진 · 땅속으로 끌고 내려가는 처형 · 땅 파는 몸 동작(e.sinkA)
// 상태는 전부 p.st.mb 하나 (엔진이 쓰는 st.dash 같은 이름과 안 겹치게 — 결과물의 꿰뚫기 버그가 그것 때문이었음)
//   { u 지하, ug 남은 지하 틱, tr {d 내려감, end}, bl 칼날 끝 틱, dash, hole 튀어오를 틱, ex 처형 끝 틱, sh 보호막 번호, ed (수정됨) }
// 모두에게는 SK.jv 상태 { u, tr(남은 틱), td, bl, h, x, s(보호막), da } → vis · badge · 그리기
for (const n of ['triple_slash', 'shield_up', 'shield_edit', 'desert_forest', 'blade_hair', 'hole_in']) SOUNDS['mb_' + n] = 'sounds/jobs/mole_bonchan/' + n + '.mp3'; // 사용자가 보낸 효과음
const MB_UP = ['mole_slash', 'mole_shield', 'mole_desert'], MB_UNDER = ['mole_blade', 'mole_pierce', 'mole_hole'];
JOBS.mole_bonchan = { name: '두더지본찬', icon: '🐀', desc: '미완성 직업 · 암살형 · 땅속에 숨어 다니다 기습해요', kit: [['mole_slash'], ['mole_shield'], ['mole_desert'], ['mole_toggle']], maxHp: 18, wip: true,
  demo: ['mole_slash', 'mole_shield', 'mole_edit', 'mole_desert', 'mole_toggle', ...MB_UNDER],
  groups: [
    { t: '☀️ 지상', ids: ['mole_slash', 'mole_shield', 'mole_edit', 'mole_desert'], pas: [['🐌', '느린 발', '땅 위에서는 늘 조금 느려요 (구속 1)']] },
    { t: '🕳️ 지하 · 쿨타임 대신 지하 시간을 써요', ids: MB_UNDER, pas: [
      ['🫥', '땅속', '모습이 안 보이고 피해를 안 받아요', '움직이면 땅에 자국이 남아요 · 신속 2 · 들어갈 때 5초 재생 4 · 점프는 못 해요'],
      ['⏳', '숨 참기', '30초가 지나면 땅 위로 튀어나와 5초 스턴에 걸려요'],
      ['👃', '냄새 개선', '30칸 안에 있는 체력 5 이하인 적의 위치가 보여요']] },
    { t: '🔄 공통', ids: ['mole_toggle'] },
  ] };

Object.assign(ITEMS, {
  // 지상
  mole_slash: { name: '삼육베기', icon: '⚔️', use: 'skill', atk: true, cd: 3, group: 'mole_slash', cast: 'mbSlash', col: [.85, .87, .9], lore: '앞을 세 번 연달아 베어요', tags: ['⚔ 3 × 3번', '📏 3.5칸'] },
  mole_shield: { name: '그만좀 비판하고', icon: '🛡️', use: 'skill', cd: 12, group: 'mole_shield', cast: 'mbShield', col: [.95, .8, .2], lore: '보호막을 얻고, 3초 버티면 (수정됨)으로 바뀌어요', tags: ['💛 6'], more: '쿨타임은 보호막이 사라질 때부터 돌아요' },
  mole_edit: { name: '(수정됨)', icon: '📝', use: 'skill', group: 'mole_edit', cast: 'mbEdit', col: [1, .85, .3], lore: '보호막을 터뜨려 주위 적을 때려요', tags: ['⚔ 4', '📏 주위 2칸'], more: '3초 안에 안 쓰면 저절로 터져요 · 보호막이 깨지면 못 써요' },
  mole_desert: { name: '사막산림', icon: '🏜️', use: 'skill', cd: 10, group: 'mole_desert', cast: 'mbDesert', col: [.6, .45, .2], lore: '5초 동안 밖에서 오는 공격을 막는 결계를 쳐요', tags: ['📏 주위 3칸'], more: '안에 있던 적은 밖으로 밀려나요 · 밖에서 날아온 투사체는 사라져요' },
  // 지하
  mole_blade: { name: '날카로운 칼날', icon: '🔪', use: 'skill', atk: true, cd: .5, group: 'mole_blade', cast: 'mbBlade', col: [0, .31, .83], lore: '7초 동안 땅 위로 칼날이 솟아 닿은 적을 베어요', tags: ['⚔ 2', '⏳ 지하 5초'], more: '닿아 있으면 0.5초마다 피해를 줘요 · 적은 점프해서 피할 수 있어요' },
  mole_pierce: { name: '꿰뚫기', aim: true, icon: '🗡️', use: 'skill', cd: .5, group: 'mole_pierce', cast: 'mbPierce', col: [.3, .7, .65], lore: '3초 동안 돌진해, 맞은 적을 3초 스턴시켜요', tags: ['⚔ 4', '⏳ 지하 7초'], more: '맞히면 그 자리에서 멈춰요 · 벽 너머에 설 곳이 있으면 벽도 지나가요 · 지하 시간이 남아 있으면 계속 쓸 수 있어요' },
  mole_hole: { name: '내 구멍에', icon: '⭕', use: 'skill', cd: .5, group: 'mole_hole', cast: 'mbHole', col: [.4, .25, .1], lore: '2초 뒤 땅 위로 튀어나오며 원 안의 적을 때려요', tags: ['⚔ 6', '📏 주위 2칸'], more: '체력 5 이하인 적은 땅속으로 끌고 가 처형하고 다시 숨어요' },
  // 공통
  mole_toggle: { name: '삽입/돌출', icon: '🕳️', use: 'skill', cd: 14, group: 'mole_toggle', cast: 'mbToggle', col: [.7, .7, .72], lore: '2초 걸려 땅속에 들어가거나 땅 위로 나와요', more: '들어가는 중에 맞으면 실패하고 2초 스턴에 걸려요 · 들어간 뒤 10초가 지나야 나올 수 있고, 나온 뒤 14초가 지나야 다시 들어가요' },
});
Object.assign(ITEM_ART, {
  mole_slash: { l: [['item/iron_sword']], h: 1 }, mole_edit: { l: [['item/writable_book']] }, mole_desert: { l: [['block/dead_bush']] },
  mole_pierce: { l: [['item/trident']], h: 1 }, mole_hole: { l: [['item/ender_pearl']] }, mole_toggle: { l: [['item/iron_shovel']], h: 1 },
});
// 칼날 머리카락 = 사용자가 보낸 그림(tools/modjobs_done/mole_bonchan/assets/image/side_idle2.png, 72×48 한 가지 색)을 네모로 나눈 것 [x0, y0, x1, y1]. 오른쪽이 얼굴 쪽
const MB_HAIR = [[48, 0, 56, 8], [8, 8, 72, 16], [0, 16, 64, 30], [0, 30, 26, 32], [0, 32, 8, 42], [16, 32, 26, 42], [0, 42, 8, 48]], MB_BLUE = [0, .31, .83];
ART.PIX.mole_blade = (() => { // 아이콘도 그 그림 (리소스팩과 상관없이)
  const on = (x, y) => MB_HAIR.some(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]), S = [];
  for (let y = 0; y < 16; y++) { let row = ''; for (let x = 0; x < 16; x++) { const px = (x + .5) * 4.5, py = (y - 2) * 4.5; row += !on(px, py) ? '.' : !on(px, py - 4.5) ? 'L' : !on(px, py + 4.5) || !on(px - 4.5, py) ? 'D' : 'B'; } S.push(row); }
  return { always: 1, P: { B: [0, 80, 212], L: [60, 130, 245], D: [0, 52, 150] }, S };
})();
ART.PIX.mole_shield = { always: 1, P: { K: [60, 44, 8], Y: [240, 192, 32], L: [255, 236, 140], D: [184, 136, 16], W: [250, 250, 250], R: [214, 40, 40] }, S: [ // ✕ 말풍선이 그려진 방패 (바닐라 방패는 납작한 그림이 없음)
  '................', '..KKKKKKKKKKKK..', '..KLLLLLLLLYDK..', '..KLYYYYYYYYDK..', '..KLYWWWWWWYDK..', '..KLYWRWWRWYDK..', '..KLYWWRRWWYDK..', '..KLYWWRRWWYDK..',
  '..KLYWRWWRWYDK..', '..KLYWWWWWWYDK..', '...KLYWWYYYDK...', '...KLYWYYYYDK...', '....KLYYYYDK....', '.....KLYYDK.....', '......KKKK......', '................'] };

Object.assign(SK.MCS, {
  mbdig: [[0, 'gravel', -4, 1], [3, 'gravel', -6, 1], [6, 'gravel', -5, 1], [9, 'gravel', -8, 1], [13, 'gravel', -7, 1], [17, 'gravel', -10, 1], [22, 'gravel', -9, 1], [27, 'gravel', -12, 1], [33, 'gravel', -12, 1]],
  mbin: [[0, 'gravel', -10, 1], [1, 'gravel', -14, 1], [0, 'poof', -8, .5]], mbout: [[0, 'gravel', 3, 1], [1, 'gravel', 0, 1], [0, 'leap', -4, .6]], mbdash: [[0, 'leap', -10, .7], [0, 'gravel', -8, 1], [4, 'gravel', -8, 1]], mbstep: [[0, 'gravel', -8, .8]],
  mbbreak: [[0, 'shieldbreak', 0, .8], [0, 'glass', -5, .5]], mbedit: [[0, 'nbell', 7, .6], [2, 'nbell', 12, .8]], mbstun: [[0, 'anvil', 6, .35], [0, 'bass', -5, .8]], mbpop: [[0, 'shield', 4, .7]],
  mbkill: [[0, 'gravel', -10, 1], [0, 'soul', -6, .7], [4, 'bass', -8, 1], [10, 'bass', -11, 1], [6, 'gravel', -12, 1], [12, 'gravel', -14, 1]],
});

Object.assign(SK, {
  MB_UG: 600, MB_TR: 40, MB_R_DESERT: 3, MB_DESERT_T: 100, MB_DESERT_KB: 1, /* 밀어내는 세기 (사용자 요청: 2의 절반) */ MB_BLADE_T: 140, MB_BLADE_C: 100, MB_PIERCE_C: 140, MB_HOLE_V: .91, MB_DASH_V: .22, MB_DASH_T: 60, MB_HOLE_T: 40, MB_EX_T: 20, MB_CD_IN: 14, MB_CD_OUT: 10, // 지하 30초 · 전환 2초 · 결계 3칸 5초 · 칼날 7초(지하 시간 5초 씀) · 꿰뚫기는 지하 시간 7초 씀 · 튀어오르는 속도(약 5칸) (사용자 요청) · 돌진 3초 · 구멍 2초 · 처형 1초 (틱) · 나온 뒤 다시 들어가기까지 14초 (사용자 요청) · 들어간 뒤 나오기까지 10초
  mb(p) { return p.st.mb || (p.st.mb = { u: 0, ug: 0 }); },
  mbSync(p) { // 상태가 바뀔 때 + 5초마다 (늦게 들어온 사람도 보이게)
    const m = SK.mb(p), left = t => Math.max(0, (t || 0) - G.tick); p.st.hid = !!(m.u && !m.ex); m.sy = G.tick; m.ls = Math.ceil(p.st.abs || 0);
    SK.jv(p, { u: m.u ? 1 : 0, tr: m.tr ? left(m.tr.end) : 0, td: m.tr && m.tr.d ? 1 : 0, bl: left(m.bl), h: left(m.hole), x: left(m.ex), da: m.dash ? 1 : 0, s: m.ls });
  },
  mbSink(e, k, ms) { G.emitAndApply({ k: 'jev', j: 'mole_bonchan', y: 'sink', t: e.id, s: k, ms }); },
  mbStunned(p) { return p.st.stun > G.tick; },
  mbStun(t, ticks) { // 진짜 스턴: 못 움직이고 못 뜀 (시점만) + 나약함 · 발광
    if (t.kind === 'mob') return; if (t.local) SK.mbStunMe(t, ticks); else NET.emit({ k: 'jev', j: 'mole_bonchan', y: 'stun', t: t.id, n: ticks });
    SK.vfx(['r', t.x, t.y + 2.1, t.z, .45, [1, .9, .35], 8, 'mcspell'], ['p', 'mccrit', t.x, t.y + 1.2, t.z, 10]);
  },
  mbStunMe(t, ticks) { if (!t.alive || isHid(t) || G.tick - (t.spawnT || -99) < 4) return; t.st.stun = Math.max(t.st.stun || 0, G.tick + ticks); t.addEff('weakness', 4, ticks / 20); t.addEff('glowing', 0, ticks / 20); SK.title(t, '§c스턴!', '§7' + Math.round(ticks / 2) / 10 + '초 동안 움직일 수 없어요'); },
  // 핫바 1~3번 칸을 그 상태의 능력으로 (몇 번 불러도 중복되지 않음)
  mbKit(p, under) {
    const all = [...MB_UP, 'mole_edit', ...MB_UNDER], at = []; p.inv.forEach((s, i) => { if (s && all.includes(s.id)) { p.inv[i] = null; at.push(i); } });
    (under ? MB_UNDER : MB_UP).forEach((id, i) => { let k = at[i]; if (k === undefined) k = !p.inv[i] ? i : p.inv.findIndex(s => !s); if (k >= 0) p.inv[k] = mkSlot(id, 1); });
  },
  mbUp(p) { const m = p.st.mb; if (SK.mbStunned(p)) return false; if (m && (m.u || m.tr)) { p.actionbar('§c땅 위에서만 쓸 수 있어요 §7삽입/돌출로 나와요'); return false; } return true; }, // 지상 능력을 쓸 수 있는 때 (Ai 가 훔쳐 써도 됨)
  mbDown(p) { const m = SK.mb(p); return !!m.u && !m.tr && !m.dash && !m.hole && !m.ex; },
  // ---------- 지상 ----------
  MB_SLASH_R: 3.5, MB_SLASH_DMG: 3, // 사용자 요청: 반경 +0.5칸 · 한 번에 3 피해
  mbSlash(p) {
    if (!SK.mbUp(p)) return false; G.sound('mb_triple_slash', p);
    const cut = n => {
      const m = p.st.mb; if (!p.alive || (m && m.u)) return; const f = lookVec(p.yaw, 0); p.swing++; p.swingT = 6;
      SK.vfx(['p', 'sweep', p.x + f.x, p.y + p.h * .5, p.z + f.z, 1, p.yaw]); /* 다른 직업의 기본 휘두르기와 똑같이 (사용자 요청) */ let best = null, bd = 1e9;
      for (const t of otherTargets(p, SK.MB_SLASH_R + .2)) { const dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz) || 1, d = dist3(p, t); if ((dx * f.x + dz * f.z) / l < .3 || d >= bd || !SK.canSee(p, t)) continue; bd = d; best = t; }
      if (best) { const l = dist3(p, best) || 1; G.damage(best, SK.MB_SLASH_DMG, { type: 'melee', by: p.id, dx: (best.x - p.x) / l, dz: (best.z - p.z) / l, nokb: n < 3, fx: p.x, fz: p.z }); /* 앞 두 번은 안 밀어서 세 번 다 맞게 */ G.fx('mccrit', best.x, best.y + 1, best.z); }
    };
    cut(1); G.after(11, () => cut(2)); G.after(22, () => cut(3)); return true;
  },
  // 보호막 6: 흡수 하트 (엔진 st.abs). 3초 뒤 (수정됨)으로 바뀌고, 그 뒤 3초 안에 안 쓰면 저절로 터짐
  mbShield(p) {
    if (!SK.mbUp(p)) return false; if (p.st.abs > 0) { p.actionbar('§c이미 보호막이 있어요 §7잠시 뒤 (수정됨)으로 바뀌어요'); return false; }
    const m = SK.mb(p), id = m.sh = (m.sh || 0) + 1, on = () => p.alive && p.st.mb === m && m.sh === id && p.st.abs > 0;
    p.st.abs = 6; p.st.absEnd = q => { SK.mbShieldEnd(q); SK.mcs('mbbreak', q); SK.np('mcspark', q.x, q.y + 1, q.z, 14, [1, .85, .3]); q.actionbar('§c보호막이 깨졌어요'); };
    G.sound('mb_shield_up', p); SK.vfx(['r', p.x, p.y + 1, p.z, 1, [1, .85, .3], 20], ['r', p.x, p.y + .3, p.z, .9, [1, .85, .3], 16]); if (p.job === 'mole_bonchan') SK.mbSync(p);
    G.after(60, () => { if (!on() || p.job !== 'mole_bonchan') return; const i = p.inv.findIndex(s => s && s.id === 'mole_shield'); if (i >= 0) p.inv[i] = mkSlot('mole_edit', 1); m.ed = 1; SK.mcs('mbedit', p); p.actionbar('§e(수정됨) 사용 가능! §73초 뒤 저절로 터져요'); });
    G.after(120, () => { if (on()) SK.mbBurst(p); });
    return 'nocd'; // 쿨타임은 보호막이 사라질 때
  },
  mbShieldEnd(p) { // 터짐 · 깨짐 · 땅속으로 들어감
    p.st.abs = 0; p.st.absEnd = null; const m = SK.mb(p); m.sh = (m.sh || 0) + 1; m.ed = 0;
    const i = p.inv.findIndex(s => s && s.id === 'mole_edit'); if (i >= 0) p.inv[i] = mkSlot('mole_shield', 1); p.setCd('mole_shield', 12); if (p.job === 'mole_bonchan') SK.mbSync(p);
  },
  mbEdit(p) { if (!SK.mbUp(p) || !(p.st.abs > 0)) return false; SK.mbBurst(p); return 'nocd'; },
  mbBurst(p) {
    G.sound('mb_shield_edit', p); G.fx('explosion', p.x, p.y + 1, p.z); SK.vfx(['r', p.x, p.y + .1, p.z, 2, [1, .8, .2], 30], ['r', p.x, p.y + 1, p.z, 1.4, [1, .9, .5], 20]);
    for (const t of otherTargets(p, 2.3)) SK.deal(t, 4, p, 'magic', .5); SK.mbShieldEnd(p); // 2칸 + 몸 반 칸
  },
  // 결계: G.barriers (06_skills.js barrierTick · barred). 안에 있던 적은 밖으로
  mbDesert(p) {
    if (!SK.mbUp(p)) return false; G.sound('mb_desert_forest', p);
    G.emitAndApply({ k: 'jev', j: 'mole_bonchan', y: 'des', by: p.id, p: [r1(p.x), r1(p.y), r1(p.z)], r: SK.MB_R_DESERT, n: SK.MB_DESERT_T });
    for (const t of otherTargets(p, SK.MB_R_DESERT + .3)) { let dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz); if (l < .05) { dx = l = 1; dz = 0; } const o = { k: 'kb', t: t.id, dx: r1(dx / l), dz: r1(dz / l), s: SK.MB_DESERT_KB, up: .35 }; if (t.local) G.applyKb(t, o); else NET.emit(o); }
    return true;
  },
  mbDesertEnd(p) { if (G.barriers.some(d => d.by === p.id)) G.emitAndApply({ k: 'jev', j: 'mole_bonchan', y: 'des', by: p.id, n: 0 }); },
  // ---------- 지상 ↔ 지하 ----------
  mbToggle(p) {
    const m = SK.mb(p); if (SK.mbStunned(p) || m.tr || m.dash || m.hole || m.ex) return false; const down = !m.u;
    if (down && !p.onGround) { p.actionbar('§c공중에서는 못 들어가요 §7땅을 밟고 써요'); return false; }
    if (down && aabbBlocks(G.world, p, d => d.lava)) { p.actionbar('§c용암은 팔 수 없어요 §7다른 곳에서 써요'); return false; }
    m.tr = { d: down, end: G.tick + SK.MB_TR }; SK.title(p, down ? '§6삽입' : '§a돌출', '§72초 걸려요'); SK.mcs('mbdig', p);
    if (down) { p.vy = .42; p.onGround = false; SK.mbSink(p, 'dive', SK.MB_TR * 50); } // 폴짝 뛰었다가 돌면서 파고듦
    SK.mbSync(p); p.setCd('mole_toggle', down ? SK.MB_CD_OUT : SK.MB_CD_IN); return 'nocd';
  },
  mbEnter(p) { // 땅속 시작 (30초 새로)
    if (p.st.abs > 0) SK.mbShieldEnd(p); SK.mbDesertEnd(p); const m = SK.mb(p);
    Object.assign(m, { u: 1, ug: SK.MB_UG, bl: 0, dash: null, hole: 0, ex: 0, tr: null }); p.st.selfMv = 0; p.st.stun = 0; p.st.noFall = false; p.fire = 0; p.st.pulled = p.st.sucked = null; SK.mbKit(p, true);
    for (const n of ['slowness', 'poison', 'weakness', 'glowing']) p.clearEff(n); p.addEff('regeneration', 3, 5); p.addEff('speed', 1, 1);
    SK.mcs('mbin', p); SK.vfx(['p', 'dirt', p.x, p.y + .1, p.z, 24], ['p', 'poof', p.x, p.y + .2, p.z, 6]); SK.mbSync(p);
  },
  mbExit(p) { // 땅 위로
    Object.assign(SK.mb(p), { u: 0, ug: 0, bl: 0, dash: null, hole: 0, ex: 0, tr: null }); p.st.selfMv = 0; SK.mbKit(p, false); p.clearEff('speed'); p.clearEff('regeneration');
    SK.mbSink(p, 'rise', 350); SK.mcs('mbout', p); SK.np('dirt', p.x, p.y + .2, p.z, 26); SK.mbSync(p);
  },
  // ---------- 지하 ----------
  mbSpend(p, t) { const m = SK.mb(p); if (m.ug <= t) { p.actionbar('§c지하 시간이 부족해요 §7(' + t / 20 + '초 필요)'); return false; } m.ug -= t; return true; },
  mbBlade(p) {
    if (!SK.mbDown(p)) return false; const m = SK.mb(p); if (m.bl > G.tick) { p.actionbar('§c칼날이 아직 남아 있어요 §7사라진 뒤에 써요'); return false; }
    if (!SK.mbSpend(p, SK.MB_BLADE_C)) return false; m.bl = G.tick + SK.MB_BLADE_T; G.sound('mb_blade_hair', p); SK.vfx(['p', 'dirt', p.x, p.y + .1, p.z, 10], ['r', p.x, p.y + .15, p.z, 1.2, MB_BLUE, 18]); SK.mbSync(p); return true;
  },
  mbPierce(p) {
    if (!SK.mbDown(p)) return false; const m = SK.mb(p);
    if (!SK.mbSpend(p, SK.MB_PIERCE_C)) return false; const f = lookVec(p.yaw, 0); m.dash = { x: f.x, z: f.z, end: G.tick + SK.MB_DASH_T, hit: new Set(), th: null }; p.st.selfMv = 1; SK.mcs('mbdash', p); SK.mbSync(p); return true;
  },
  // 발밑 땅의 높이 (up칸 위까지, 아래로는 끝까지). 사다리를 타는 중이거나 땅이 없으면 null
  mbFloor(x, y, z, up = .01) {
    const W = G.world, h = .299, x0 = x - h, x1 = x + h, z0 = z - h, z1 = z + h, X = Math.floor(x), Z = Math.floor(z); if (BL[W.get(X, Math.floor(y + .01), Z)].ladder || BL[W.get(X, Math.floor(y + 1), Z)].ladder) return null;
    for (let t = y + up; t > 0; t -= 2) { let g = null; for (const b of W.boxes(x0, t - 2, z0, x1, t, z1, [])) if (b[0] < x1 && b[3] > x0 && b[2] < z1 && b[5] > z0 && b[4] <= y + up && (g === null || b[4] > g)) g = b[4]; if (g !== null) return g; }
    return null;
  },
  // 땅속에서는 떨어지지 않고 바로 아래 땅에 붙음 (사용자 요청). 카메라만 0.25초 동안 부드럽게 따라 내려감 (m.drop)
  mbStick(p, m) {
    if (p.onGround || p.vy > 0) return; const g = SK.mbFloor(p.x, p.y, p.z); if (g === null) return; const d = p.y - g;
    if (d > .3) m.drop = { h: d + SK.mbDropH(m), t: performance.now() }; if (d > 1.5) { SK.np('dirt', p.x, g + .1, p.z, 14); SK.mcs('mbstep', p); }
    p.y = p.py = g; p.vy = -.0784; p.onGround = true; p.fallDist = 0;
  },
  mbDropH(m) { if (!m.drop) return 0; const k = (performance.now() - m.drop.t) / 250; if (k >= 1) { m.drop = null; return 0; } return m.drop.h * (1 - k) * (1 - k); },
  // 설 수 있는 높이: (x, y, z) 근처에서 몸이 들어가고 발밑에 땅이 있는 곳 (위 1칸 ~ 아래 3칸, 용암 · 가루눈은 안 됨). 없으면 null
  mbSpot(x, y, z) {
    const W = G.world, h = .299, x0 = x - h, x1 = x + h, z0 = z - h, z1 = z + h; if (x0 < 1 || z0 < 1 || x1 > W.sx - 1 || z1 > W.sz - 1) return null;
    const over = b => b[0] < x1 && b[3] > x0 && b[2] < z1 && b[5] > z0;
    let g = null; for (const b of W.boxes(x0, y - 3, z0, x1, y + 1.05, z1, [])) if (over(b) && b[4] <= y + 1.051 && b[4] >= y - 3 && (g === null || b[4] > g)) g = b[4];
    if (g === null) return null; for (const b of W.boxes(x0, g, z0, x1, g + 1.79, z1, [])) if (over(b) && b[1] < g + 1.79 && b[4] > g + .001) return null;
    for (const X of [x0, x1]) for (const Z of [z0, z1]) { const B = BL[W.get(Math.floor(X), Math.floor(g + .05), Math.floor(Z))]; if (B.lava || B.snow) return null; } return g;
  },
  // 스폰 자리에서 걸어서 · 뛰어서 갈 수 있는 칸들 (벽 통과로 맵 밖이나 막힌 빈 공간에 들어가지 않게). 맵마다 한 번만 계산
  mbReach() {
    const W = G.world; if (W._mbR) return W._mbR; const R = W._mbR = new Set(), Q = [], key = (x, y, z) => (y * W.sz + z) * W.sx + x;
    const air = (x, y, z) => { if (x < 1 || z < 1 || x >= W.sx - 1 || z >= W.sz - 1 || y < 0) return false; const B = BL[W.get(x, y, z)]; return !B.solid || !!B.ladder || !!(B.boxes && Math.max(...B.boxes.map(b => b[4])) <= .55); }, fit = (x, y, z) => air(x, y, z) && air(x, y + 1, z), lad = (x, y, z) => !!BL[W.get(x, y, z)].ladder;
    const add = (x, y, z) => { const k = key(x, y, z); if (W.inB(x, y, z) && !R.has(k)) { R.add(k); Q.push([x, y, z]); } };
    const land = (x, y, z) => { if (!fit(x, y, z)) return; let Y = y; while (Y > 0 && air(x, Y - 1, z) && !lad(x, Y, z)) Y--; if (Y > 0) add(x, Y, z); };
    for (const p of G.pads) land(Math.floor(p.x), Math.floor(p.y + .1), Math.floor(p.z));
    while (Q.length) {
      const [x, y, z] = Q.pop(), up = air(x, y + 2, z); if (lad(x, y, z) && fit(x, y + 1, z)) add(x, y + 1, z); if (lad(x, y - 1, z)) add(x, y - 1, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n <= 4; n++) { const X = x + dx * n, Z = z + dz * n; land(X, y, Z); if (up) land(X, y + 1, Z); if (!up || !fit(X, y, Z) || !air(X, y + 2, Z)) break; } // n > 1: 틈을 뛰어넘기
    }
    return R;
  },
  mbDashTick(p, m) {
    const d = m.dash, now = G.tick, left = d.end - now, V = SK.MB_DASH_V;
    if (d.th) { const q = d.th, v = Math.min(V, q.left); p.x += d.x * v; p.z += d.z * v; p.y += (q.y - p.y) * Math.min(1, V / q.left); q.left -= V; if (q.left <= 1e-6) { p.y = q.y; d.th = null; } } // 벽 속: 나갈 자리까지 곧장 (벽 속에서 끝나지 않음)
    else if (left <= 0) { SK.mbDashEnd(p, m); return; }
    else {
      const g = SK.mbSpot(p.x + d.x * V, p.y, p.z + d.z * V);
      if (g !== null) { p.x += d.x * V; p.z += d.z * V; p.y = g; }
      else { // 막힘: 남은 돌진 거리 안에 걸어서 갈 수 있는 설 자리가 있으면 벽을 뚫고, 없으면(맵 밖 · 용암 · 낭떠러지) 멈춤
        const R = SK.mbReach(), W = G.world, wall = [.2, 1.4].some(o => SK.solid(p.x + d.x * .6, p.y + o, p.z + d.z * .6)) || [.2, 1.4].some(o => SK.solid(p.x + d.x * .35 + d.z * .28, p.y + o, p.z + d.z * .35 - d.x * .28) || SK.solid(p.x + d.x * .35 - d.z * .28, p.y + o, p.z + d.z * .35 + d.x * .28)); let to = null;
        if (wall) for (let n = 2; n <= left && !to; n++) { const x = p.x + d.x * V * n, z = p.z + d.z * V * n, y = SK.mbSpot(x, p.y, z); if (y !== null && [.01, .6].some(o => R.has((Math.floor(y + o) * W.sz + Math.floor(z)) * W.sx + Math.floor(x)))) to = { y, left: V * n }; }
        if (!to) { SK.mbDashEnd(p, m); return; } d.th = to; SK.vfx(['p', 'block', p.x + d.x * .5, p.y + .6, p.z + d.z * .5, 8]);
      }
    }
    if (now % 3 === 0) SK.vfx(['p', 'dirt', p.x, p.y + .15, p.z, 5], ['p', 'mccrit', p.x + d.x * .6, p.y + .4, p.z + d.z * .6, 3]); if (now % 8 === 0) SK.mcs('mbstep', p);
    for (const t of otherTargets(p, 1.6)) { if (d.hit.has(t.id)) continue; d.hit.add(t.id); SK.deal(t, 4, p, 'magic'); SK.mbStun(t, 60); SK.mcs('mbstun', t); d.stop = 1; }
    if (d.stop && !d.th) { SK.mbDashEnd(p, m); p.setCd('mole_pierce', Math.max(.5, left / 20)); } // 사람을 맞히면 그 자리에서 멈춤 (벽 속이면 나온 뒤에) · 남은 돌진 시간만큼 다시 못 씀 (바로 앞에서 연달아 맞히기 방지)
  },
  mbDashEnd(p, m) { m.dash = null; p.st.selfMv = 0; SK.mbSync(p); },
  mbHole(p) { if (!SK.mbDown(p)) return false; const m = SK.mb(p); m.hole = G.tick + SK.MB_HOLE_T; G.sound('mb_hole_in', p); SK.mbSync(p); return true; },
  mbHoleGo(p, m) {
    m.hole = 0; const near = SK.near(p, p.x, p.y + .9, p.z, 2), prot = t => t.local ? G.tick < (t.prot || 0) : t.protF, kill = near.filter(t => t.kind !== 'mob' && t.hp <= 5 && !prot(t));
    for (const t of near) if (!kill.includes(t)) SK.deal(t, 6, p, 'magic');
    SK.vfx(['p', 'dirt', p.x, p.y + .3, p.z, 40], ['r', p.x, p.y + .1, p.z, 2, [.45, .3, .17], 30]);
    if (kill.length) { // 처형: 잡아서 함께 땅속으로 → 1초 뒤 처형 + 30초 새로 잠복
      m.ex = G.tick + SK.MB_EX_T; m.bl = 0; m.vic = kill.map(t => t.id); p.st.selfMv = 1; SK.title(p, '§4처형', '§7땅속으로 끌고 내려갑니다'); SK.mcs('mbkill', p); SK.mbSink(p, 'drag', SK.MB_EX_T * 50);
      for (const t of kill) { SK.mbStun(t, SK.MB_EX_T + 4); SK.mbSink(t, 'drag', SK.MB_EX_T * 50); }
      SK.mbSync(p); return;
    }
    SK.mbExit(p); p.setCd('mole_toggle', SK.MB_CD_IN); p.addEff('slow_falling', 0, 6); p.st.noFall = true; p.vy = SK.MB_HOLE_V; p.onGround = false;
  },
  mbExGo(p, m) { for (const id of m.vic || []) { const t = G.entity(id); if (t && t.alive) SK.deal(t, 999, p, 'magic'); } m.vic = null; SK.mbEnter(p); },
});

JOB_HOOK.mole_bonchan = {
  tick(p) {
    const m = SK.mb(p), now = G.tick; if (m.sy === undefined || now - m.sy >= 100 || Math.ceil(p.st.abs || 0) !== m.ls) SK.mbSync(p);
    if (m.tr) {
      if (m.tr.d) { p.addEff('slowness', 5, .2); p.jumpCd = 2; } // 파고드는 동안 거의 못 움직임
      if (now >= m.tr.end) { const d = m.tr.d; m.tr = null; if (d) SK.mbEnter(p); else SK.mbExit(p); return; }
    }
    if (!m.u) { if (!m.tr && now % 10 === 0) p.addEff('slowness', 0, 1); return; }
    // ---------- 지하 ----------
    if (m.ex) { if (now >= m.ex) SK.mbExGo(p, m); return; }
    m.ug--; p.step = 1.05; p.jumpCd = 2; p.fallDist = 0; p.fire = 0; // 점프를 못 하는 대신 1칸은 그냥 올라감
    if (!m.dash) SK.mbStick(p, m);
    if (now % 10 === 0) { p.addEff('speed', 1, 1); for (const n of ['poison', 'glowing', 'slowness']) p.clearEff(n); }
    if (now % 20 === 0) for (const t of otherPlayers(p, 30)) if (t.hp <= 5) SK.effOn(t, 'glowing', 0, 5); // 냄새 개선
    if (m.bl > now && now % 10 === 0) for (const t of otherTargets(p, 2.5)) if (Math.hypot(t.x - p.x, t.z - p.z) <= 1.2 && Math.abs(t.y - p.y) < .6) { SK.deal(t, 2, p, 'magic'); SK.np('mcspark', t.x, t.y + .4, t.z, 4, [.3, .55, 1]); } // 땅에 붙은 칼날: 점프로 넘으면 안 맞음
    if (m.dash) SK.mbDashTick(p, m);
    if (m.hole && now >= m.hole) { SK.mbHoleGo(p, m); return; }
    if (m.ug <= 0 && !m.hole && !m.dash && !m.tr) { SK.mbExit(p); p.setCd('mole_toggle', SK.MB_CD_IN); p.st.stun = now + 100; p.addEff('weakness', 4, 5); p.addEff('glowing', 0, 5); SK.mcs('mbstun', p); SK.title(p, '§c숨이 막혀요!', '§75초 스턴'); }
  },
  guard(p) { return !!(p.st.mb && p.st.mb.u); }, // 땅속(처형하는 동안 포함)에서는 피해를 안 받음
  attack(p) { const s = p.inv[p.sel], D = s && ITEMS[s.id]; if (D && D.atk) { p.usePress(); return true; } return !!(p.st.mb && p.st.mb.u); }, // 왼클릭 = 기본 공격. 땅속에서는 주먹질 못 함
  hurt(p) { const m = p.st.mb; if (m && m.tr && m.tr.d && p.hp > 0) { m.tr = null; p.setCd('mole_toggle', SK.MB_CD_IN); p.clearEff('slowness'); SK.mbSink(p, null); p.st.stun = G.tick + 40; p.addEff('weakness', 4, 2); SK.mcs('mbstun', p); SK.title(p, '§c삽입 실패', '§72초 스턴'); SK.mbSync(p); } },
  death(p) { SK.mbDesertEnd(p); if (p.sinkA) SK.mbSink(p, null); },
  respawn(p) { p.st.mb = null; p.st.hid = false; p.sinkA = null; SK.mbKit(p, false); SK.mbDesertEnd(p); SK.mbSync(p); },
  // ---------- 모든 클라이언트 ----------
  ev(ev, forMe) {
    if (ev.y === 'sink') { const e = G.entity(ev.t); if (e) e.sinkA = ev.s ? { k: ev.s, t0: performance.now(), ms: ev.ms, d: ev.s === 'dive' ? .25 : 0 } : null; } // 몸이 가라앉기 · 솟아오르기 (10_render.js sinkOf)
    else if (ev.y === 'stun') { if (forMe) SK.mbStunMe(G.me, ev.n); }
    else if (ev.y === 'des') {
      G.barriers = G.barriers.filter(d => d.by !== ev.by); if (!ev.n) return; const [x, y, z] = ev.p, d = { by: ev.by, x, y, z, r: ev.r, t0: G.tick, end: G.tick + ev.n, mb: [] };
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .2, X = x + Math.cos(a) * d.r, Z = z + Math.sin(a) * d.r, g = SK.mbSpot(X, y, Z); if (g !== null && Math.abs(g - y) <= 1.1) d.mb.push([X, g, Z, a * 3, i % 3]); } // 사막(선인장 · 마른 덤불) + 산림(나무)
      G.barriers.push(d); G.particles('dirt', x, y + .2, z, 12);
    }
  },
  vis(e, s, age, now) {
    const m = e.mbT || (e.mbT = { p: null, n: 0 });
    if (s.tr && age < s.tr && now % 2 === 0) { // 파고들기 · 올라오기: 좁아지는 구멍 + 몸을 감싸는 흙
      const k = 1 - (s.tr - age) / SK.MB_TR, r = 1.6 - k * 1.1; SK.srRing(e.x, e.y + .1, e.z, r, [.45, .3, .17], 14); G.particles('dirt', e.x, e.y + .1, e.z, s.td ? 3 + Math.round(k * 5) : 4);
      if (s.td) for (let j = 0; j < 3; j++) { const a = age * .3 + j * 2.094; G.particles('dust', e.x + Math.cos(a) * r * .6, e.y + k * 1.7, e.z + Math.sin(a) * r * .6, 1, [.45, .28, .12]); }
    }
    if (s.h && age < s.h && now % 3 === 0) SK.srRing(e.x, e.y + .12, e.z, 2, age < 24 ? [.45, .25, .1] : [.9, .2, .1], 32); // 내 구멍에
    if (s.x && age < s.x && now % 2 === 0) { SK.srRing(e.x, e.y + .1, e.z, 1.2, [.45, .3, .17], 16); G.particles('dirt', e.x, e.y + .1, e.z, 8); }
    if (s.s && now % 6 === 0) { const a = now * .25; for (const o of [0, Math.PI]) G.particles('dust', e.x + Math.cos(a + o) * .7, e.y + 1, e.z + Math.sin(a + o) * .7, 1, [1, .85, .3]); }
    if (s.u && isHid(e)) { // 땅 자국: 지나간 길을 따라 이어진 흙 두둑이 솟았다가 2초 뒤 가라앉음
      const fy = e.local || s.da ? null : SK.mbFloor(e.x, e.y, e.z, 1.05), y = m.fy = fy === null ? e.y : fy; // 다른 사람은 위치를 이어 그리느라 공중을 지나가니 땅 높이로
      const a = m.p, dx = a ? e.x - a.x : 0, dz = a ? e.z - a.z : 0, d = Math.hypot(dx, dz), P = { x: e.x, y, z: e.z, nx: 0, nz: 0, j: rand(-.07, .07), t: now, s: s.da ? 1.4 : 1 };
      if (!a || d >= 3 || Math.abs(y - a.y) > .3) { if (a && d < 3) G.particles('dirt', e.x, y + .1, e.z, 8); m.p = P; } // 처음 · 순간이동 · 계단에서는 끊고 새로 시작
      else if (d > .3) {
        P.nx = -dz / d; P.nz = dx / d; const X = a.nx + P.nx, Z = a.nz + P.nz, l = Math.hypot(X, Z); if (l > .5) { a.nx = X / l; a.nz = Z / l; } else { a.nx = P.nx; a.nz = P.nz; } // 꺾이는 곳도 틈 없이
        const c = []; for (let i = 0; i < (s.da ? 5 : 3); i++) c.push([rand(-1, 1), Math.random(), rand(.035, .085), rand(0, 6), rand(.8, 1.15)]); // 옆에 굴러 나온 흙덩이 [옆, 앞뒤, 크기, 돌기, 밝기]
        MB_TRAIL.push({ w: G.world, a, b: P, c, u: ++m.n % 3 }); m.p = P; if (m.n % 2 === 0) G.particles('dirt', e.x, y + .08, e.z, s.da ? 5 : 2); if (MB_TRAIL.length > 400) MB_TRAIL.splice(0, 100);
      }
    } else m.p = null;
  },
  badge(e, s, age, tg, self) {
    if (tg !== e || !s) return ''; const m = e.local && e.st && e.st.mb;
    if (self) { if (!m || !m.u || m.ex) return ''; const t = Math.max(0, m.ug) / 20; return '<span class="jb mb' + (t <= 10 ? ' low' : '') + '">🕳️ 지하 ' + Math.ceil(t) + '초<span class="bar"><i style="width:' + clamp(t / (SK.MB_UG / 20) * 100, 0, 100).toFixed(0) + '%"></i></span></span>'; }
    if (s.u && isHid(e)) return '<span class="jb">🕳️ 지하</span>'; // 같은 팀에게만 (적에게는 이름표가 안 뜸)
    return s.s ? '<span class="jb mb">🛡️ 보호막 ' + s.s + '</span>' : '';
  },
};

// ---------- 그리기 (모든 클라이언트) ----------
const MB_TRAIL = [], MB_TRAIL_T = 40, MB_DIRT = 14; // {w 맵, a · b 양 끝 {x, y, z, nx · nz 옆 방향, j 갈라진 금의 자리, t 틱, s 굵기}, c 흙덩이, u 무늬} · 남는 시간 2초 · 알갱이 무늬 타일
// 흙 두둑 한 토막 a → b: 가운데가 솟고 양옆이 비스듬한 띠 + 가운데 금. ka · kb = 그 끝의 솟은 정도 0~1
const mbRidge = (b, A, B, ka, kb, u = 0) => {
  const [u0, v0, s] = tUV(MB_DIRT), uv = [u0 + s * .33 * u, v0 + s * .33 * ((u * 2 + 1) % 3), s * .33], at = (P, k, o, h) => [P.x + P.nx * o * P.s, P.y + .008 + h * k * P.s, P.z + P.nz * o * P.s];
  const W = k => .4 * (.55 + .45 * k), w = .17, H = .17, T = [.66, .46, .29], S1 = [.5, .34, .21], S2 = [.43, .29, .18];
  b.quad(at(A, ka, -W(ka), 0), at(A, ka, -w, H), at(B, kb, -w, H), at(B, kb, -W(kb), 0), uv, S1); b.quad(at(A, ka, w, H), at(A, ka, W(ka), 0), at(B, kb, W(kb), 0), at(B, kb, w, H), uv, S2); b.quad(at(A, ka, -w, H), at(A, ka, w, H), at(B, kb, w, H), at(B, kb, -w, H), uv, T);
  const c = .03, y = H + .012; b.quad(at(A, ka, A.j - c, y), at(A, ka, A.j + c, y), at(B, kb, B.j + c, y), at(B, kb, B.j - c, y), uv, [.2, .13, .08]);
};
const mbRise = a => a < 0 ? 0 : Math.min(1, .35 + a / 4) * clamp((MB_TRAIL_T - a) / 14, 0, 1); // 지나가면 불쑥 솟고 마지막 0.7초에 가라앉음
CAM_HOOKS.push((eye, yaw, pitch, alpha) => { // 강제 3인칭: 땅속 · 파고드는 중 · 처형. 벽 속을 지날 때는 가리는 것을 무시
  const p = G.me, m = p && p.st.mb; if (!m || p.job !== 'mole_bonchan' || !p.alive || p.spectator || G.winCut || G.cut || !(m.u || m.tr)) return null;
  const pi = clamp(pitch, -.35, 1.4), h = { x: lerp(p.px, p.x, alpha), y: lerp(p.py, p.y, alpha) + 1.3 + SK.mbDropH(m), z: lerp(p.pz, p.z, alpha) }, d = lookVec(yaw, pi), dir = { x: -d.x, y: -d.y, z: -d.z }; let L = 4.5;
  if (!(m.dash && m.dash.th)) { const w = G.world.ray(h, dir, L); if (w) L = Math.max(.4, w.t - .2); } return { eye: { x: h.x + dir.x * L, y: h.y + dir.y * L, z: h.z + dir.z * L }, yaw, pitch: pi, self: true };
});
DRAW_HOOKS.push((b, alpha) => {
  const now = G.tick + alpha;
  for (const r of MB_TRAIL) { // (데스캠 재생 중에는 맵이 복사본이라 맵을 안 따짐)
    const A = r.a, B = r.b, a = now - B.t; if (a < 0 || a > MB_TRAIL_T || (r.w !== G.world && !R.replay)) continue; const k = mbRise(a); mbRidge(b, A, B, mbRise(now - A.t), k, r.u);
    for (const [o, f, s0, ry, v] of r.c) { const s = s0 * B.s * (.4 + .6 * k), q = (.3 + .22 * Math.abs(o)) * Math.sign(o) * B.s; b.box(M4.RY(M4.T(M4.id(), lerp(A.x, B.x, f) + B.nx * q, B.y, lerp(A.z, B.z, f) + B.nz * q), ry), -s, -s * .4, -s, s, s * 1.3 * k, s, [.56 * v, .39 * v, .24 * v], MB_DIRT); }
  }
  for (const [id, v] of G.jvis) {
    if (v.j !== 'mole_bonchan' || !v.s || !v.s.u) continue; const e = G.entity(id); if (!e || !e.alive || e.spectator || !isHid(e)) continue; const age = now - v.t0, me = G.me;
    const x = e.local ? lerp(e.px, e.x, alpha) : e.x, y = e.local ? lerp(e.py, e.y, alpha) : e.mbT && e.mbT.fy !== undefined && !v.s.da ? e.mbT.fy : e.y, z = e.local ? lerp(e.pz, e.z, alpha) : e.z;
    if (e === me || (me && (me.spectator || G.sameTeam(e.id, me.id)))) { const m = M4.RY(M4.T(M4.id(), x, y, z), -e.yaw); const T = e.mbT && e.mbT.p, mv = T && now - T.t < 5 ? Math.sin(now * 1.3) * .025 : 0; b.box(m, -.44, 0, -.4, .44, .11, .42, [.5, .34, .21], MB_DIRT); b.box(m, -.32, .1, -.3, .32, .22 + mv, .32, [.6, .42, .26], MB_DIRT); b.box(m, -.18, .2 + mv, -.16, .18, .29 + mv, .2, [.68, .48, .3], MB_DIRT); b.box(m, -.07, .1, .3, .07, .23 + mv, .54, [.95, .68, .64]); b.box(m, -.035, .15, .54, .035, .2 + mv, .57, [.45, .25, .25]); } // 지금 자리 (나 · 같은 팀 · 관전자에게만): 흙더미 + 앞을 가리키는 코
    const T = e.mbT && e.mbT.p, tx = T ? x - T.x : 0, tz = T ? z - T.z : 0, tl = Math.hypot(tx, tz); // 마지막 토막에서 지금 자리까지 (뚝뚝 끊기지 않고 따라옴)
    if (T && tl > .03 && tl < 1 && now - T.t < MB_TRAIL_T && Math.abs(y - T.y) < .3) mbRidge(b, T.nx || T.nz ? T : { ...T, nx: -tz / tl, nz: tx / tl }, { x, y, z, nx: -tz / tl, nz: tx / tl, j: 0, s: T.s }, mbRise(now - T.t), .35 * mbRise(now - T.t));
    if (v.s.bl && age < v.s.bl) SK.mbHair(b, x, y, z, e.yaw, clamp(Math.min(age / 5, (v.s.bl - age) / 5), 0, 1));
  }
  for (const d of G.barriers) {
    if (!d.mb) continue; const a = now - d.t0, k = clamp(Math.min(a / 6, (d.end - now) / 8), 0, 1); if (k <= 0) continue;
    for (const [x, y, z, ry, kind] of d.mb) {
      const m = M4.S(M4.RY(M4.T(M4.id(), x, y, z), ry), k, k, k);
      if (kind === 0) { const G1 = [.24, .52, .2], G2 = [.3, .62, .25]; b.box(m, -.17, 0, -.17, .17, 1.35, .17, G1); b.box(m, .17, .5, -.09, .42, .68, .09, G2); b.box(m, .27, .68, -.09, .42, 1, .09, G2); b.box(m, -.4, .7, -.08, -.17, .86, .08, G2); b.box(m, -.4, .86, -.08, -.26, 1.12, .08, G2); } // 선인장
      else if (kind === 1) { b.box(m, -.09, 0, -.09, .09, .8, .09, [.4, .28, .16]); b.box(m, -.42, .7, -.42, .42, 1.15, .42, [.2, .45, .16]); b.box(m, -.26, 1.15, -.26, .26, 1.5, .26, [.26, .55, .2]); } // 나무
      else for (let i = 0; i < 4; i++) { const q = M4.RZ(M4.RY(m, i * 1.57 + .4), .55); b.box(q, -.02, 0, -.02, .02, .62, .02, [.5, .35, .18]); b.box(q, -.02, .34, -.02, .2, .38, .02, [.55, .4, .2]); } // 마른 덤불
    }
    for (let i = 0, n = 40; i < n; i++) { const q = i / n * Math.PI * 2 + now * .012, r = d.r; b.cube(d.x + Math.cos(q) * r, d.y + .06, d.z + Math.sin(q) * r, .05 * k, i % 2 ? [.9, .78, .42] : [.35, .62, .25]); if (i % 4 === 0) for (const h of [.35, .7, .95]) { const c = Math.sqrt(1 - h * h) * r; b.cube(d.x + Math.cos(q + h) * c, d.y + .9 + h * r, d.z + Math.sin(q + h) * c, .04 * k, [.9, .78, .42]); } } // 결계 둘레 · 지붕
  }
});
// 칼날 머리카락: 사용자 그림을 입체로 (보는 쪽 = 그림의 오른쪽). 가운데 줄은 넓게, 삐죽한 끝은 얇게. k = 솟아오른 정도
SK.mbHair = (b, x, y, z, yaw, k) => {
  const s = 1.15 / 72, m = M4.RY(M4.T(M4.id(), x, y - (1 - k) * .8, z), -yaw + Math.sin(performance.now() / 90) * .06), W = [.1, .26, .3, .2, .12, .12, .07];
  MB_HAIR.forEach((r, i) => { const w = W[i]; b.box(m, -w, (48 - r[3]) * s, (r[0] - 36) * s, w, (48 - r[1]) * s, (r[2] - 36) * s, i % 2 ? MB_BLUE : [.02, .36, .92]); });
};

BOT_JOB.mole_bonchan = (b, I, ai, t, dist) => {
  const m = SK.mb(b), dy = Math.abs(t.y - b.y); if (m.u || m.tr) ai.noJump = ai.t + 20; /* 땅속에서는 못 뛰니 틈을 뛰어넘는 길은 빼고 찾기 */ if (m.tr || m.ex || SK.mbStunned(b)) return;
  if (!m.u) {
    if (dist < 3.4 && dy < 2) botUse(b, 'mole_slash');
    if (dist < 5 && Math.random() < .04) botUse(b, 'mole_shield'); if (m.ed && dist < 2) botUse(b, 'mole_edit');
    if ((dist < 2.8 && dy < 2 && Math.random() < .04) || (t.drawT > 5 && dist > 5 && Math.random() < .08)) botUse(b, 'mole_desert'); // 붙었을 때 · 활을 겨눌 때
    if (b.onGround && !(b.st.abs > 0) && G.tick - (b.lastAtk ? b.lastAtk.t : -99) > 40 && dist > (b.hp <= 9 ? 4 : 6) && Math.random() < .06) botUse(b, 'mole_toggle'); // 멀거나 약하면 땅속으로
  } else if (!m.dash && !m.hole) {
    if (dist < 1.7 && dy < 1.5 && (t.hp <= 5 || m.ug < 200 || Math.random() < .04)) botUse(b, 'mole_hole');
    if (dist < 3 && dy < 1) botUse(b, 'mole_blade');
    if (dist > 2 && dist < 9 && dy < 1.2 && SK.canSee(b, t) && Math.random() < .12) { b.yaw = yawTo(t.x - b.x, t.z - b.z); botUse(b, 'mole_pierce'); }
    if (m.ug < 100) botUse(b, 'mole_toggle');
  }
};
