// ===================== 정연도령 (jeongyeon) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB
// 목숨마다 모드가 바뀐다: 홀수번째 목숨(사망 0·2·4 …) = 뱅학도령(꼬깔콘 안 씀) · 짝수번째 목숨(사망 1·3·5 …) = 정연집합(꼬깔콘 씀)
// 모드별 능력은 SK.JY_MODES.<모드>.kit. 부활할 때 JOB_HOOK.respawn 이 그 모드 킷으로 핫바를 바꾼다
// 뱅학도령: 노래(기본공격, 갈증 3칸 → 물병) · 돈 얻기(철집 부수기 미니게임) · 복권 긁기 · 백학이의 기운 · 미래로 영화관(맞은 사람 3초 얼림)
// 정연집합: 머리 · 두 손에 꼬깔모 · 꼬깔콘(철 검 피해, 맞으면 꼬깔모 3개 사진) · 점프 공격(앞 5칸 / 5칸 안 적에게 뛰어올라 내리찍기, 맞으면 2개 사진) · 백학 공격(쿨타임 없음, 스킨 머리를 던짐, 맞을 때마다 나머지 사진 4장을 차례로 50%부터)
// 에셋: sounds/jobs/jeongyeon/*.mp3, 그림·철집 구조물은 js/data/jeongyeon.js (JY_DATA), 원본은 tools/modjobs_done/jeongyeon/
const JY_SND = ['song_hia', 'song_2', 'song_3', 'song_4', 'song_5', 'song_6', 'song_7', 'thirsty', 'drink', 'house_break', 'lotto_1', 'lotto_2', 'crane_potion', 'cinema'];
for (const n of JY_SND) SOUNDS['jy_' + n] = 'sounds/jobs/jeongyeon/' + n + '.mp3';

const JY_KIT_BH = [['jy_song'], ['jy_money'], ['jy_lotto'], ['jy_crane'], ['jy_cinema']];
JOBS.jeongyeon = { name: '정연도령', icon: '🌽', desc: '홀수번째 목숨은 뱅학도령(노래 · 돈 · 복권 · 영화관), 짝수번째 목숨은 꼬깔모를 쓴 정연집합(꼬깔콘 · 점프 공격 · 백학 공격)으로 변해요', kit: JY_KIT_BH, maxHp: 20, demo: [...JY_KIT_BH.map(k => k[0]), 'jy_water', 'jy_cone', 'jy_jump', 'jy_baekhak'], // demo = 능력 정보 시범 목록 (두 모드 다)
  groups: [ // 능력 정보: 모습마다 따로 (제목 · 아이템 · 그 모습만의 패시브)
    { t: '🎵 뱅학도령 · 홀수번째 목숨', ids: [...JY_KIT_BH.map(k => k[0]), 'jy_water'], pas: [['💧', '갈증', '노래를 3번 부르면 목이 말라서 노래 대신 물병이 생겨요 · 마시면 다시 노래'], ['💰', '돈', '돈 얻기로 번 돈은 죽기 전까지 남아요 · 복권 한 장 100만원'], ['❤️', '체력', '최대 체력 20']] },
    { t: '🌽 정연집합 · 짝수번째 목숨', ids: ['jy_cone', 'jy_jump', 'jy_baekhak'], pas: [['🎩', '꼬깔모', '머리와 두 손에 꼬깔콘을 쓰고 있어요 · 정연집합에게 맞은 사람 화면에 사진이 떠요'], ['❤️', '체력', '최대 체력 20']] },
  ] };

Object.assign(ITEMS, {
  jy_song: { name: '노래', icon: '🎤', use: 'skill', atk: true, cd: 4, group: 'jy_song', cast: 'jySong', lore: '기본공격 (왼클릭 · 우클릭) · 주위 3칸에 7 피해 + 멀리 밀침 · 부를 때마다 갈증 1칸 (3칸) · 갈증이 다 닳면 물병으로 바뀌어요' },
  jy_water: { name: '물병', icon: '🥛', use: 'skill', cd: 0, group: 'jy_water', cast: 'jyDrink', lore: '마시면 3초 동안 컷씬 · 갈증 3칸을 채우고 다시 노래' },
  jy_money: { name: '돈 얻기', icon: '💰', use: 'skill', cd: 12, group: 'jy_money', cast: 'jyMoney', lore: '화면에 나온 철집을 클릭 · 터치 연타로 부수면 철이 쏟아지고 50만원 ± 5만원 · 돈은 살아 있는 동안만 (액션바)' },
  jy_lotto: { name: '복권 긁기', icon: '🎟️', use: 'skill', cd: 4, group: 'jy_lotto', cast: 'jyLotto', lore: '100만원을 내고 3인칭으로 복권을 긁어요 (2초) · 꽝 · 신속 · 재생 · 힘 · 저항 · 최대 체력 · 잭팟 300만원 · 버프는 죽기 전까지, 같은 게 또 나오면 1단계 더 높게' },
  jy_crane: { name: '백학이의 기운', icon: '🧪', use: 'skill', cd: 25, group: 'jy_crane', cast: 'jyCrane', lore: '마시면 신속 II 6초' },
  jy_cone: { name: '꼬깔콘', icon: '🔺', dmg: 5, spd: 1.6, sword: true, hide3p: true, col: [.93, .17, .2], lore: '(정연집합) 기본 공격 · 5 피해 · 맞은 사람 화면에 꼬깔모 사진' },
  jy_jump: { name: '점프 공격', icon: '⤵️', use: 'skill', cd: 6, group: 'jy_jump', cast: 'jyJump', lore: '(정연집합) 앞으로 5칸까지 뛰어올라 땅에 내리찍어요 · 5칸 안에 적이 있으면 그 적에게 뛰어들어요 · 내리찍은 곳 주위 2.5칸에 6 피해 + 밀침' },
  jy_baekhak: { name: '백학 공격', aim: true, icon: '🟦', use: 'skill', col: [.07, .17, .68], cd: 0, group: 'jy_baekhak', cast: 'jyBaekhak', holdThrow: 4, lore: '(정연집합) 쿨타임 없음 · 꾹 누르면(오른쪽 클릭 · 모바일은 화면 길게) 마크 눈덩이처럼 0.2초마다 계속 던져요 (연타해도 같은 속도) · 정연이 머리를 눈덩이처럼 던져요 · 1 피해 + 약한 밀침 · 맞은 사람 화면에 사진이 반투명하게 떠요' },
  jy_cinema: { name: '미래로 영화관', aim: true, icon: '🎬', use: 'skill', cd: 18, group: 'jy_cinema', cast: 'jyCinema', lore: '앞으로 레이저 (40칸) · 맞은 사람은 그 자세 그대로 3초 동안 멈추고, 위에서 자기 자신을 내려다봐요' },
});
Object.assign(ITEM_ART, {
  jy_song: { cube: ['block/note_block', 'block/note_block'] }, jy_water: POT(0x385DC6), jy_money: { l: [['item/iron_ingot']] }, jy_lotto: { l: [['item/paper']] },
  jy_crane: POT(0xEEF3FF), jy_cinema: { l: [['item/spyglass']] },
});
// 철집 블록 텍스처: 리소스팩과 같이 받음 (없으면 직접 그린 색)
const JY_TEX = {
  iron_block: ['block/iron_block'], dirt: ['block/dirt'], grass_block: ['block/grass_block_side', 'block/grass_block_top'], stone: ['block/stone'], cobblestone: ['block/cobblestone'],
  quartz: ['block/quartz_block_side', 'block/quartz_block_top'], quartz_slab: ['block/quartz_block_side', 'block/quartz_block_top'], redstone_lamp: ['block/redstone_lamp_on'], redstone_block: ['block/redstone_block'],
  iron_bars: ['block/iron_bars'], bookshelf: ['block/bookshelf', 'block/oak_planks'], chest: ['block/oak_planks'], iron_door: ['block/iron_door_bottom'], crafting_table: ['block/crafting_table_front', 'block/crafting_table_top'],
  enchanting_table: ['block/enchanting_table_side', 'block/enchanting_table_top'], anvil: ['block/anvil'], red_bed: ['block/red_wool'], misc: ['block/stone'],
};
TEX_EXTRA.push(...new Set(Object.values(JY_TEX).flat()));
const JY_COL = { iron_block: [220, 220, 220], dirt: [134, 96, 67], grass_block: [110, 170, 70], stone: [125, 125, 125], cobblestone: [110, 110, 110], quartz: [235, 229, 222], quartz_slab: [235, 229, 222], redstone_lamp: [240, 180, 90], redstone_block: [175, 25, 10], iron_bars: [160, 160, 165], bookshelf: [150, 110, 60], chest: [160, 115, 50], iron_door: [200, 200, 200], crafting_table: [140, 100, 60], enchanting_table: [120, 30, 40], anvil: [70, 70, 75], red_bed: [160, 40, 40], misc: [130, 130, 130] };

Object.assign(SK, {
  JY_CONE: [[.93, .17, .2], [.84, .12, .16]], // 꼬깔모(라바콘) 색 (번갈아 조금씩 다르게)
  JY_HEAD: [[.07, .17, .68], [.83, .82, .36]], // 백학 공격 머리: 스킨 머리 (파랑 · 노랑)
  JY_BK_DMG: 1, JY_BK_KB: .25, JY_JUMP_R: 5, JY_JUMP_DMG: 6, JY_JUMP_KB: 1.2, JY_JUMP_AOE: 2.5,
  // 모드: bh = 뱅학도령, jy = 정연집합. kit = 그 모드의 핫바(JOBS.kit 형식), maxHp = 그 모드 최대 체력, hat = 꼬깔콘
  JY_MODES: {
    bh: { name: '뱅학도령', color: '§e', hat: false, maxHp: 20, kit: JY_KIT_BH },
    jy: { name: '정연집합', color: '§6', hat: true, maxHp: 20, kit: [['jy_cone'], ['jy_jump'], ['jy_baekhak']] },
  },
  JY_THIRST: 3, JY_SONG_R: 3, JY_SONG_DMG: 7, JY_SONG_KB: 2, JY_CLICKS: 9, JY_LOTTO_COST: 1000000, JY_FRZ_T: 60, JY_DRINK_T: 60, JY_LOTTO_T: 40,
  JY_SONG_COL: [[1, .45, .75], [.55, .75, 1], [1, .9, .4]],
  // 복권 결과 (w = 뽑힐 비율)
  JY_LOTTO: [
    { w: 32, t: '꽝', s: '다음 기회에…', c: '§7' },
    { w: 16, t: '신속 II', s: '죽기 전까지', c: '§b', eff: [['speed', 1]] },
    { w: 14, t: '재생 II', s: '죽기 전까지', c: '§d', eff: [['regeneration', 1]] },
    { w: 12, t: '힘 I', s: '죽기 전까지', c: '§c', eff: [['strength', 0]] },
    { w: 10, t: '저항 II', s: '죽기 전까지', c: '§6', eff: [['resistance', 1]] },
    { w: 6, t: '최대 체력 +6', s: '살아 있는 동안', c: '§c', hp: 6 },
    { w: 4, t: '잭팟!!', s: '300만원', c: '§e', won: 3000000 },
  ],
  jyMine(p) { return p === G.me; }, // 내 화면에 미니게임 · 컷씬을 띄울지 (봇은 자동으로 · 능력 시범은 미리보기 칸 안에: jyHost)
  jyHost() { return DEMO._in ? DEMO.box : document.body; }, // 화면에 띄우는 것들이 들어갈 곳
  // 목숨 번호 = 사망 수 + 1 → 홀수번째 목숨이면 뱅학도령. 다른 사람 화면은 부활 때 보낸 jv 상태(m)를 먼저 봄
  jyMode(e) {
    if (!e.local) { const v = G.jvis.get(e.id); if (v && v.j === 'jeongyeon' && v.s && v.s.m) return v.s.m; }
    if (e.jyForce) return e.jyForce; // 테스트용: p.jyForce = 'bh' | 'jy'
    return (e.deaths | 0) % 2 ? 'jy' : 'bh';
  },
  // 지금 목숨의 모드로 핫바 · 최대 체력 · 갈증 · 돈을 맞춤 (부활할 때마다)
  jyApply(p) {
    const id = SK.jyMode(p), M = SK.JY_MODES[id]; p.st.jy = id; p.st.thirst = SK.JY_THIRST; p.st.won = 0;
    p.inv = new Array(9).fill(null); M.kit.forEach((k, i) => { if (k) p.inv[i] = mkSlot(k[0], k[1] || 1); }); if (p.sel > 8) p.sel = 0;
    p.st.modHp = (M.maxHp || 20) - (JOBS.jeongyeon.maxHp || 20); p.hp = p.maxHp(); p.updAttr();
    SK.jv(p, { m: id }); // 꼬깔콘 · 모드 표시를 모두에게
    if (p === G.me) UI.title('', M.color + M.name + ' §7· ' + ((p.deaths | 0) % 2 ? '짝수' : '홀수') + ' 목숨', { fi: 5, st: 30, fo: 10 }); // 간단하게 한 줄 (사용자 요청)
    if (SK.jyMine(p)) SK.jyUiClose();
  },
  jyWon(n) { n = Math.max(0, Math.round(n / 1000) * 1000); const m = Math.floor(n / 10000), r = n % 10000; return (m ? m + '만' : '') + (r ? (m ? ' ' : '') + (r / 1000) + '천' : '') + (n ? '원' : '0원'); },
  jySwap(p, from, to) { const i = p.inv.findIndex(s => s && s.id === from); if (i >= 0) p.inv[i] = mkSlot(to, 1); },
  jyFreeze(p, ticks) { p.st.frz = G.tick + ticks; p.st.frzY = p.yaw; p.st.frzP = p.pitch; p.frzT = performance.now() + ticks * 50; },
  jyFx(p, y, o) { G.emitAndApply(Object.assign({ k: 'jev', j: 'jeongyeon', y, by: p.id }, o)); }, // 모두에게 (JOB_HOOK.jeongyeon.ev)

  // ---------- 노래: 주위 3칸, 플레이어부터 퍼지는 원 ----------
  jySong(p) {
    if ((p.st.thirst ?? SK.JY_THIRST) <= 0) return false;
    SK.jyFx(p, 'song', { p: [r1(p.x), r1(p.y + .9), r1(p.z)] });
    p.st.thirst = Math.max(0, (p.st.thirst ?? SK.JY_THIRST) - 1); const last = p.st.thirst <= 0;
    G.sound(last ? 'jy_thirsty' : choice(['jy_song_hia', 'jy_song_2', 'jy_song_3', 'jy_song_4', 'jy_song_5', 'jy_song_6', 'jy_song_7']), p); // 마지막 갈증으로 부르면 노래 대신 목마른 소리
    for (const t of otherTargets(p, SK.JY_SONG_R + 1.5)) if (Math.hypot(t.x - p.x, t.z - p.z) <= SK.JY_SONG_R + t.w / 2 && Math.abs(t.y - p.y) < 2.5) SK.deal(t, SK.JY_SONG_DMG, p, 'magic', SK.JY_SONG_KB);
    if (last) G.after(2, () => { if (p.alive && p.st.thirst <= 0 && p.inv.some(s => s && s.id === 'jy_song')) { SK.jySwap(p, 'jy_song', 'jy_water'); const cl = p.cdLeft('jy_song'); if (cl > 0) p.setCd('jy_water', cl / 20); SK.title(p, '', '§c목말라요… §f물병을 마셔요'); } }); // 물병은 노래 쿨타임을 이어받음 (바로 못 마심)
    SK.jyBar(p); return true;
  },
  // 물병: 3초 컷씬(나를 도는 카메라) 뒤 갈증 3칸
  jyDrink(p) {
    if (p.st.drink) return false; const tok = p.st.drink = G.tick + 1; SK.jyFreeze(p, SK.JY_DRINK_T); G.sound('jy_drink', p);
    if (SK.jyMine(p)) p.st.jyCam = { k: 'drink', t0: performance.now(), d: SK.JY_DRINK_T * 50, yaw: p.yaw };
    SK.jv(p, { m: p.st.jy, dr: SK.JY_DRINK_T }); // 물병을 입에 대고 마시는 팔 동작을 모두에게 (JOB_HOOK.arm)
    for (let i = 0; i < SK.JY_DRINK_T; i += 6) G.after(i, () => { if (p.st.drink === tok) { const d = lookVec(p.yaw, 0); SK.np('dust', p.x + d.x * .35, p.y + 1.45, p.z + d.z * .35, 3, [.3, .55, 1]); } });
    for (let i = 8; i < SK.JY_DRINK_T - 4; i += 5) G.after(i, () => { if (p.st.drink === tok) G.sound('drink_', p); }); // 꿀꺽꿀꺽 (마크 마시는 소리, 4틱마다처럼)
    G.after(SK.JY_DRINK_T, () => { if (p.st.drink !== tok) return; p.st.drink = 0; SK.jv(p, { m: p.st.jy }); p.st.thirst = SK.JY_THIRST; SK.jySwap(p, 'jy_water', 'jy_song'); SK.title(p, '', '§b갈증이 풀렸어요 §f(3칸)'); SK.jyBar(p); });
    return 'nocd';
  },

  // ---------- 돈 얻기: 철집 부수기 ----------
  jyMoney(p) {
    if (p.st.house) return false;
    if (!SK.jyMine(p)) { p.st.house = { bot: G.tick + 60 }; return true; } // 봇: 3초 뒤 저절로
    p.st.house = { hits: 0 }; SK.jyHouseOpen(p); return true;
  },
  jyHouseHit(p) {
    const H = p.st.house; if (!H || H.done || H.bot) return; H.hits++; const now = performance.now();
    if (!H.sndT || now - H.sndT > 2900) { H.sndT = now; G.sound('jy_house_break', p); }
    SK.jyHouseUi && SK.jyHouseUi.hit(H.hits / SK.JY_CLICKS);
    if (H.hits >= SK.JY_CLICKS) SK.jyMoneyGot(p);
  },
  jyMoneyGot(p) {
    const H = p.st.house; if (!H || H.done) return; H.done = 1; const S = p.st.aiSteal, ai = !!(S && S.ids.jy_money !== undefined); // Ai가 훔친 돈 얻기: 무조건 100만원 + 1회용 복권
    const n = ai ? SK.JY_LOTTO_COST : Math.round((500000 + (Math.random() * 2 - 1) * 50000) / 1000) * 1000; p.st.won = (p.st.won || 0) + n;
    if (ai) { const i = p.inv.findIndex(s => s && s.id === 'jy_money'); delete S.ids.jy_money; if (i >= 0) p.inv[i] = null;
      if (!p.inv.some(s => s && s.id === 'jy_lotto')) { const k = i >= 0 ? i : p.inv.findIndex(s => !s); if (k >= 0) { p.inv[k] = mkSlot('jy_lotto', 1); S.ids.jy_lotto = 0; delete p.cds.jy_lotto; } }
      if (!Object.keys(S.ids).length) SK.aiRestore(p, true); }
    for (let i = 0; i < 5; i++) G.after(i * 3, () => SK.np('dust', p.x, p.y + 1.6 + i * .3, p.z, 6, [.85, .85, .9])); // 모두: 머리 위로 철 튀는 먼지
    p.msg('§e💰 철집을 털어서 ' + SK.jyWon(n) + ' 획득! §7(지금 ' + SK.jyWon(p.st.won) + ')');
    if (SK.jyMine(p) && SK.jyHouseUi) SK.jyHouseUi.win(n, () => { if (p.st.house === H) p.st.house = null; }); else p.st.house = null;
    SK.jyBar(p);
  },

  // ---------- 복권 긁기 ----------
  jyLotto(p) {
    if (p.st.lotto) return false;
    if ((p.st.won || 0) < SK.JY_LOTTO_COST) { p.actionbar('§c100만원 이상 있어야 복권을 살 수 있어요 §7(지금 ' + SK.jyWon(p.st.won || 0) + ')'); return false; }
    p.st.won -= SK.JY_LOTTO_COST; const L = SK.JY_LOTTO, tot = L.reduce((a, r) => a + r.w, 0); let x = Math.random() * tot, R = L[0]; for (const r of L) { if ((x -= r.w) < 0) { R = r; break; } }
    const tok = p.st.lotto = G.tick + 1; SK.jyFreeze(p, SK.JY_LOTTO_T); G.sound(Math.random() < .5 ? 'jy_lotto_1' : 'jy_lotto_2', p);
    SK.jv(p, { m: p.st.jy, lot: SK.JY_LOTTO_T }); // 복권 긁는 팔 동작을 모두에게 (JOB_HOOK.arm)
    if (SK.jyMine(p)) p.st.jyCam = { k: 'lotto', t0: performance.now(), d: SK.JY_LOTTO_T * 50 + 300, yaw: p.yaw };
    for (let i = 4; i < SK.JY_LOTTO_T; i += 5) G.after(i, () => { if (p.st.lotto === tok) { const d = lookVec(p.yaw, 0); SK.np('dust', p.x + d.x * .5, p.y + 1.1, p.z + d.z * .5, 2, [.75, .75, .8]); } }); // 긁힌 은박 가루
    G.after(SK.JY_LOTTO_T, () => {
      if (p.st.lotto !== tok) return; p.st.lotto = 0; SK.jv(p, { m: p.st.jy });
      const LB = p.st.jyLot || (p.st.jyLot = {}), up = []; if (R.eff) for (const e of R.eff) { const a = LB[e[0]] === undefined ? e[1] : Math.min(9, LB[e[0]] + 1); if (LB[e[0]] !== undefined) up.push(a + 1); LB[e[0]] = a; p.addEff(e[0], a, 1e5); } // 죽기 전까지 (st는 죽으면 비워짐), 겹치면 1단계 위
      if (R.hp) { SK.addMaxHp(p, R.hp); p.heal(R.hp); } if (R.won) p.st.won += R.won;
      SK.title(p, R.c + R.t + (up.length ? ' §f→ ' + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][up[0]] : ''), '§f' + R.s + (up.length ? ' · 한 단계 더 높아졌어요' : '')); if (R.eff || R.hp || R.won) G.fx('totem', p.x, p.y + 1, p.z); SK.jyBar(p);
    });
    SK.jyBar(p); return true;
  },
  // ---------- (정연집합) 백학 공격: 스킨 머리를 눈덩이처럼 던짐 (모두에게 머리 모양: DRAW_HOOKS) ----------
  jyBaekhak(p) {
    SK.mcs('toss', p); // 휙
    SK.bolt(p, { speed: 1.5, gravity: .03, size: .3, life: 60, damage: SK.JY_BK_DMG, type: 'magic', kb: SK.JY_BK_KB, color: [.83, .82, .36], trail: 1, shape: 'jyHead',
      onHit: (t, pos) => { SK.np('dust', pos.x, pos.y, pos.z, 8, [.07, .17, .68]); if (SK.jyCanPic(p, t)) { const n = 2 + (p.st.bkN | 0) % 4; p.st.bkN = (p.st.bkN | 0) + 1; SK.jyFx(p, 'pic', { t: t.id, n }); } } });
    return true;
  },
  // ---------- (정연집합) 점프 공격: 5칸 안 적(보이는 것 중 가장 가까운)에게, 없으면 앞 5칸으로 뛰어올라 내리찍음. 날아가는 건 JOB_HOOK.tick 의 p.st.leap ----------
  jyJump(p) {
    if (p.st.leap) return false;
    let tgt = null, best = 1e9;
    for (const t of otherTargets(p, SK.JY_JUMP_R + 1)) { const d = dist3(t, p); if (d <= SK.JY_JUMP_R && d < best && !G.sameTeam(t.id, p.id) && SK.canSee(p, t)) { best = d; tgt = t; } }
    let tx, ty, tz;
    if (tgt) { tx = tgt.x; ty = tgt.y; tz = tgt.z; }
    else {
      const f = lookVec(p.yaw, 0), o = { x: p.x, y: p.y + .6, z: p.z }, h = G.world.ray(o, f, SK.JY_JUMP_R, B => B.solid), L = h ? Math.max(0, h.t - .5) : SK.JY_JUMP_R;
      tx = p.x + f.x * L; tz = p.z + f.z * L; ty = p.y;
      for (let y = Math.floor(p.y + 2); y > p.y - 8; y--) { if (G.world.solidAt(tx, y - .5, tz) && !G.world.solidAt(tx, y + .5, tz)) { ty = y; break; } } // 내릴 땅
    }
    const D = Math.hypot(tx - p.x, tz - p.z), T = Math.round(7 + D * 1.1);
    p.st.leap = { t0: G.tick, T, sx: p.x, sy: p.y, sz: p.z, tx, ty, tz, h: 1.6 + D * .25, tg: tgt && tgt.id };
    G.sound('leap_', p); SK.np('dust', p.x, p.y + .1, p.z, 10, [.85, .85, .85]);
    if (tgt && p.local) p.yaw = yawTo(tx - p.x, tz - p.z);
    return true;
  },
  jyLeapTick(p) {
    const L = p.st.leap; if (!L) return; const k = Math.min(1, (G.tick - L.t0 + 1) / L.T);
    const t = L.tg && G.entity(L.tg); if (t && t.alive) { L.tx = t.x; L.ty = t.y; L.tz = t.z; } // 적에게 뛰어들 때는 따라감
    const nx = lerp(L.sx, L.tx, k), ny = lerp(L.sy, L.ty, k) + 4 * L.h * k * (1 - k) - (k >= 1 ? .3 : 0), nz = lerp(L.sz, L.tz, k);
    p.vx = nx - p.x; p.vy = ny - p.y; p.vz = nz - p.z; p.fallDist = 0;
    if (k >= 1 || (k > .55 && p.onGround)) SK.jyLand(p);
  },
  jyLand(p) {
    const L = p.st.leap; if (!L) return; p.st.leap = null; p.vx *= .2; p.vz *= .2; p.fallDist = 0;
    SK.jyFx(p, 'slam', { p: [r1(p.x), r1(p.y), r1(p.z)] }); G.sound('macehit_', p); // 마크 효과음: 뛰기 = 염소 멀리뛰기, 내리찍기 = 철퇴
    for (const t of otherTargets(p, SK.JY_JUMP_AOE + 2)) if (Math.hypot(t.x - p.x, t.z - p.z) <= SK.JY_JUMP_AOE + t.w / 2 && Math.abs(t.y - p.y) < 2.2 && !G.sameTeam(t.id, p.id)) {
      const pic = SK.jyCanPic(p, t); SK.deal(t, SK.JY_JUMP_DMG, p, 'melee', SK.JY_JUMP_KB, { x: p.x, z: p.z }); if (pic) SK.jyFx(p, 'pic', { t: t.id, n: 1 });
    }
  },
  // 사진을 띄울 수 있는 상대 (몹 · 같은 편 · 무적 빼고)
  jyCanPic(p, t) { return t && t.kind !== 'mob' && t.id !== p.id && !G.sameTeam(t.id, p.id) && !(t.local ? G.tick < (t.prot || 0) : t.protF); },
  // ---------- 백학이의 기운 ----------
  jyCrane(p) {
    G.sound('jy_crane_potion', p); p.addEff('speed', 1, 6);
    for (let i = 0; i < 4; i++) G.after(i * 4, () => SK.np('dust', p.x, p.y + .4 + i * .5, p.z, 8, [1, 1, 1]));
    return true; // title 없음 (사용자 요청)
  },
  // ---------- 미래로 영화관: 레이저 → 맞은 사람 3초 얼림 ----------
  jyCinema(p) {
    const o = { x: p.x, y: p.y + p.eye, z: p.z }, d = lookVec(p.yaw, p.pitch), wall = G.world.ray(o, d, 40, B => B.solid); let L = wall ? wall.t : 40, t = null;
    for (const q of otherTargets(p, 42)) { const h = rayAABB(o, d, q, L, .15); if (h !== null) { L = h; t = q; } } // 레이저에 처음 닿는 대상
    const e = { x: o.x + d.x * L, y: o.y + d.y * L, z: o.z + d.z * L }; o.y -= .15;
    SK.vfx(['l', o.x + d.x * .6, o.y + d.y * .6, o.z + d.z * .6, e.x, e.y, e.z, [1, .85, .25], .25], ['p', 'glow', e.x, e.y, e.z, 8, [1, .85, .25]]);
    SK.mcs('cine', p);
    if (t && t.kind !== 'mob' && !(t.local ? G.tick < (t.prot || 0) : t.protF)) SK.jyFx(p, 'frz', { t: t.id });
    return true;
  },
  jyBar(p) {
    if (!p.local || p.st.jy !== 'bh') return; const n = p.st.thirst ?? SK.JY_THIRST;
    p.actionbar('§b갈증 §9' + '■'.repeat(n) + '§8' + '■'.repeat(SK.JY_THIRST - n) + (n <= 0 ? ' §c목말라요!' : '') + '   §e💰 ' + SK.jyWon(p.st.won || 0));
  },

  // ---------- 꼬깔콘 (10_render.js drawPlayer 의 JOB_HOOK.head, 머리 좌표 = 픽셀 단위) ----------
  // 라바콘: 아래 네모 받침 + 위로 갈수록 좁아지는 몸통 (m 원점 = 받침 아랫면, +y = 끝 쪽). R = 몸통 반지름, L = 길이, P = 받침 반폭
  jyCone(b, m, tint, R, L, P) {
    const C = SK.JY_CONE, N = 10, H = L / N;
    b.box(m, -P, 0, -P, P, .8, P, tint(C[1]));
    for (let i = 0; i < N; i++) { const r = R * (1 - i / N) + .25; b.box(m, -r, .8 + i * H, -r, r, .8 + (i + 1) * H, r, tint(C[i % 2])); }
  },
  jyHat(b, hm, tint) { let m = M4.T(hm, 0, 8, 0); m = M4.RZ(m, .1); m = M4.RX(m, -.06); SK.jyCone(b, m, tint, 3.6, 12, 4.6); }, // 머리: 받침이 머리를 덮고 끝이 위로
  jyHandCone(b, am, tint, sd) { let m = M4.T(am, 0, -6.5, 0); m = M4.RZ(m, sd * .6); m = M4.RX(m, Math.PI); SK.jyCone(b, m, tint, 2.7, 8.5, 3.6); }, // 손: 받침(입구)이 손목을 덮고 끝이 바깥으로 비스듬히
  // 백학 공격 머리: 파란 정육면체, 면마다 노랑 · 파랑 · 노랑 겹 네모 (스킨 얼굴 무늬)
  jyHeadBlock(b, x, y, z, rot, s) {
    let m = M4.T(M4.id(), x, y, z); m = M4.RY(m, rot); m = M4.RX(m, rot * .7); m = M4.S(m, s / 8, s / 8, s / 8);
    const [BL, YE] = SK.JY_HEAD; b.box(m, -4, -4, -4, 4, 4, 4, BL);
    const ring = [[3, YE], [2, BL], [1, YE]];
    for (let f = 0; f < 6; f++) ring.forEach(([h, c], k) => { const d = 4 + .12 * (k + 1), a = f >> 1, sg = f & 1 ? -1 : 1, lo = [-h, -h, -h], hi = [h, h, h]; lo[a] = sg > 0 ? 3.9 : -d; hi[a] = sg > 0 ? d : -3.9; b.box(m, lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], c, 0, -1, 1, false); });
  },

  // ===================== 내 화면 (DOM) =====================
  jyUiClose() { if (SK.jyHouseUi) SK.jyHouseUi.close(); },
  jyTexC: {},
  jyTex(key, top) { // 16px 블록 그림: 리소스팩(받아 둔 것) → 없으면 직접 그린 것
    const id = key + (top ? '^' : ''), C = SK.jyTexC; if (C[id]) return C[id].img || C[id].fb;
    const path = (JY_TEX[key] || JY_TEX.misc)[top ? 1 : 0] || (JY_TEX[key] || JY_TEX.misc)[0], E = C[id] = { fb: SK.jyFallTex(key, top) };
    const blob = PACK.on && PACK.data && PACK.data.itex && PACK.data.itex[path];
    if (blob && window.createImageBitmap) createImageBitmap(blob).then(im => { if (key === 'grass_block' && top) { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#79c05a'; g.fillRect(0, 0, 16, 16); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); E.img = cv; } else E.img = im; }).catch(() => { });
    return E.fb;
  },
  jyFallTex(key, top) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'), c = JY_COL[key] || JY_COL.misc, px = (x, y, k) => { g.fillStyle = 'rgb(' + c.map(v => clamp(v * k, 0, 255) | 0) + ')'; g.fillRect(x, y, 1, 1); };
    let s = key.length * 7 + (top ? 3 : 0); const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    if (key === 'iron_bars') { g.fillStyle = 'rgb(' + c + ')'; for (const x of [1, 5, 9, 13]) g.fillRect(x, 0, 2, 16); g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); return cv; }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, .88 + rnd() * .2);
    if (key === 'iron_block' || key === 'quartz' || key === 'quartz_slab') { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); }
    if (key === 'grass_block' && !top) { g.fillStyle = 'rgb(134,96,67)'; g.fillRect(0, 4, 16, 12); g.fillStyle = 'rgb(110,170,70)'; for (let x = 0; x < 16; x++) g.fillRect(x, 4, 1, rnd() * 3 | 0); }
    if (key === 'bookshelf' && !top) for (const y of [2, 9]) for (let x = 1; x < 15; x += 2) { g.fillStyle = ['#a33', '#36a', '#3a5', '#c93'][(x + y) % 4]; g.fillRect(x, y, 2, 5); }
    if (key === 'redstone_lamp') { g.fillStyle = 'rgba(255,240,180,.7)'; g.fillRect(4, 4, 8, 8); }
    return cv;
  },
  // 철집 미니게임 화면: 돌아가는 철집(iron_house.nbt) + 댓글 사진, 클릭·터치 연타로 위에서부터 부서짐 → 철괴가 튀어나와 돈 숫자로 빨려 들어감 (그동안은 움직일 수 있음)
  jyHouseOpen(p) {
    if (SK.jyHouseUi) SK.jyHouseUi.close();
    const D = JY_DATA.house, [sx, sy, sz] = D.size, blocks = [];
    for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) { const c = D.g[(y * sz + z) * sx + x]; if (c !== '.') blocks.push({ x, y, z, k: D.keys[c.charCodeAt(0) - 97], on: true }); }
    const at = new Map(blocks.map(b => [b.x + ',' + b.y + ',' + b.z, b])), order = blocks.slice().sort((a, b) => b.y - a.y || Math.random() - .5); let removed = 0;
    const demo = DEMO._in, ov = document.createElement('div'); ov.id = 'jyHouse'; if (demo) ov.className = 'modscr'; // modscr: 다음 시범으로 넘어갈 때 DEMO 가 지움
    ov.style.cssText = (demo ? 'position:absolute;inset:0;z-index:1;pointer-events:none;' : 'position:fixed;inset:0;z-index:70;') + 'touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer';
    ov.innerHTML = '<canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>'
      + '<div class="jyCm" style="position:absolute;left:0;top:0;width:min(' + (demo ? '25%' : '24vw') + ',220px);padding:6px;background:#fff;border-radius:14px;box-shadow:0 6px 18px rgba(0,0,0,.45);transform-origin:0 60%;pointer-events:none;transition:opacity .35s">' // 댓글: 철집 오른쪽에서 말풍선처럼 (꼬리가 집을 가리킴)
      + '<div style="position:absolute;left:-9px;top:60%;width:18px;height:18px;margin-top:-9px;background:#fff;transform:rotate(45deg);border-radius:3px"></div>'
      + '<img src="' + JY_DATA.comment + '" style="position:relative;display:block;width:100%;border-radius:9px" alt=""></div>'
      + '<div style="position:absolute;left:0;right:0;top:' + (demo ? '54%' : '66%') + ';text-align:center;color:#fff;font:700 clamp(13px,1.8vw,18px) sans-serif;text-shadow:0 2px 4px #000;pointer-events:none"><span class="jyMsg" style="display:inline-block">' + (demo ? '' : '클릭 · 터치 연타로 철집을 부숴요!') + '</span>'
      + '<div class="jyBar" style="margin:7px auto 0;width:min(36vw,240px);height:8px;border:2px solid #fff;border-radius:6px;overflow:hidden;background:rgba(0,0,0,.4)"><div class="jyBarIn" style="height:100%;width:0;background:linear-gradient(90deg,#ddd,#fff)"></div></div></div>';
    SK.jyHost().appendChild(ov);
    const cv = ov.querySelector('canvas'), img = ov.querySelector('.jyCm'), bar = ov.querySelector('.jyBarIn'), barO = ov.querySelector('.jyBar'), msg = ov.querySelector('.jyMsg'), g = cv.getContext('2d'), t0 = performance.now();
    const parts = [], irons = [], ingot = SK.jyIngot(); let shake = 0, jig = 0, win = null, raf = 0, closed = false;
    ov.addEventListener('pointerdown', e => { e.preventDefault(); SK.jyHouseHit(G.me); });
    const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const FACE = [ // [TL, TR, BL] corners of each face (box from (0,0,0) to (1,1,1))
      [[1, 1, 1], [1, 1, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1], [0, 0, 0]], [[0, 1, 0], [1, 1, 0], [0, 1, 1]],
      [[0, 0, 1], [1, 0, 1], [0, 0, 0]], [[0, 1, 1], [1, 1, 1], [0, 0, 1]], [[1, 1, 0], [0, 1, 0], [1, 0, 0]]];
    const SHADE = [.22, .32, 0, .55, .12, .4];
    const UI_ = SK.jyHouseUi = {
      hit(k) {
        shake = 1; jig = 1; bar.style.width = Math.min(100, k * 100) + '%';
        const want = Math.min(blocks.length, Math.ceil(blocks.length * Math.min(1, k)));
        while (removed < want) { const b = order[removed++]; b.on = false; b.boom = performance.now(); }
      },
      win(n, done) {
        for (const b of blocks) if (b.on) { b.on = false; b.boom = performance.now(); }
        barO.style.display = 'none'; img.style.opacity = '0'; msg.style.cssText += ';font-size:1.7em;color:#ffe066;transition:transform .12s'; msg.textContent = '+0원';
        ov.style.pointerEvents = 'none'; ov.style.cursor = ''; done(); // 이제부터는 움직이고 싸울 수 있음
        win = { t: performance.now(), n, got: 0 }; const N = 26;
        for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, sp = 5 + Math.random() * 7; irons.push({ x: null, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, fly: 520 + i * 28, v: n / N, st: 0 }); }
        setTimeout(() => UI_.close(), 2700);
      },
      close() { if (closed) return; closed = true; cancelAnimationFrame(raf); ov.remove(); if (SK.jyHouseUi === UI_) SK.jyHouseUi = null; },
    };
    const draw = () => {
      if (closed) return; raf = requestAnimationFrame(draw);
      const now = performance.now(), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth * dpr | 0, H = cv.clientHeight * dpr | 0; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (demo ? !ov.isConnected : !p.alive || G.phase !== 'game' || G.me !== p) { UI_.close(); p.st.house = null; return; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
      const a = .6 + (now - t0) * .00035, ca = Math.cos(a), sa = Math.sin(a), ce = .82, se = .57, s = Math.min(W / 34, H / 24), sh = shake * 5 * dpr; shake *= .85;
      const ox = W / 2 + (Math.random() - .5) * sh, oy = H * .44 + (Math.random() - .5) * sh;
      const pr = (x, y, z) => { const X = (x - sx / 2) * ca - (z - sz / 2) * sa, Z = (x - sx / 2) * sa + (z - sz / 2) * ca; return [ox + X * s, oy + (-(y - sy / 2) * ce + Z * se) * s, y * se + Z * ce]; };
      const faces = [];
      for (const b of blocks) {
        if (!b.on) { if (b.boom && now - b.boom < 30) { const q = pr(b.x + .5, b.y + .5, b.z + .5), c = JY_COL[b.k] || JY_COL.misc; for (let i = 0; i < 3; i++) parts.push({ x: q[0], y: q[1], vx: (Math.random() - .5) * 8 * dpr, vy: -Math.random() * 7 * dpr, c, l: 40 }); b.boom = 0; } continue; }
        for (let f = 0; f < 6; f++) {
          const n = NB[f], nZ = n[0] * sa + n[2] * ca; if (n[1] * se + nZ * ce <= .001) continue; // faces turned away
          const o = at.get((b.x + n[0]) + ',' + (b.y + n[1]) + ',' + (b.z + n[2])); if (o && o.on && o.k !== 'iron_bars') continue; // hidden
          const F = FACE[f], P = F.map(c => pr(b.x + c[0], b.y + c[1], b.z + c[2])), cz = pr(b.x + .5 + n[0] * .5, b.y + .5 + n[1] * .5, b.z + .5 + n[2] * .5)[2];
          faces.push([cz, b.k, f, P]);
        }
      }
      faces.sort((u, v) => u[0] - v[0]);
      for (const [, k, f, P] of faces) {
        const [A, B, C] = P; g.setTransform((B[0] - A[0]) / 16, (B[1] - A[1]) / 16, (C[0] - A[0]) / 16, (C[1] - A[1]) / 16, A[0], A[1]);
        g.drawImage(SK.jyTex(k, f === 2 || f === 3), -.06, -.06, 16.12, 16.12);
        if (SHADE[f] && k !== 'iron_bars') { g.fillStyle = 'rgba(0,0,0,' + SHADE[f] + ')'; g.fillRect(-.06, -.06, 16.12, 16.12); }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += .5 * dpr; if (--q.l <= 0) { parts.splice(i, 1); continue; } g.fillStyle = 'rgb(' + q.c + ')'; g.fillRect(q.x, q.y, 5 * dpr, 5 * dpr); }
      if (win) { // 철괴가 튀어나왔다가 돈 숫자로 빨려 들어감
        const el = now - win.t, mr = msg.getBoundingClientRect(), cr = cv.getBoundingClientRect(), tx = (mr.left + mr.width / 2 - cr.left) * dpr, ty = (mr.top + mr.height / 2 - cr.top) * dpr;
        for (const it of irons) {
          if (it.st === 2) continue; if (it.x === null) { it.x = ox; it.y = oy; it.sx = 0; }
          if (el < it.fly) { it.x += it.vx * dpr; it.y += it.vy * dpr; it.vx *= .9; it.vy = it.vy * .9 + .25; it.r += it.vr; }
          else { if (!it.st) { it.st = 1; it.fx = it.x; it.fy = it.y; } const k = Math.min(1, (el - it.fly) / 380), e2 = k * k; it.x = lerp(it.fx, tx, e2); it.y = lerp(it.fy, ty, e2) - Math.sin(k * Math.PI) * 40 * dpr; it.r += it.vr * 2;
            if (k >= 1) { it.st = 2; win.got += it.v; msg.textContent = '+' + SK.jyWon(Math.min(win.n, win.got)); msg.style.transform = 'scale(1.18)'; setTimeout(() => { msg.style.transform = ''; }, 90); for (let q = 0; q < 5; q++) parts.push({ x: tx, y: ty, vx: (Math.random() - .5) * 9 * dpr, vy: (Math.random() - .8) * 7 * dpr, c: [255, 220, 90], l: 22 }); continue; } }
          const z = s * (it.st ? 1 - (el - it.fly) / 900 : 1) * .95; g.save(); g.translate(it.x, it.y); g.rotate(it.r); g.drawImage(ingot, -z / 2, -z / 2, z, z); g.restore();
        }
        if (irons.every(it => it.st === 2)) msg.textContent = '+' + SK.jyWon(win.n);
      }
      const t = (now - t0) / 1000, pop = Math.min(1, t / .45), back = 1 + 2.7 * Math.pow(pop - 1, 3) + 1.7 * Math.pow(pop - 1, 2); jig *= .88; // 댓글: 튀어나온 뒤 둥실둥실, 칠 때마다 흔들
      { const cw = cv.clientWidth, chh = cv.clientHeight, bw = img.offsetWidth, bh = img.offsetHeight, R = Math.hypot(sx, sz) / 2 * s / dpr; // 집 오른쪽 옆, 꼬리 높이 = 집 가운데
        const L = Math.max(8, Math.min(cw - bw - 8, W / 2 / dpr + R + 16)), T = Math.max(8, Math.min(chh - bh - 8, H * .44 / dpr - bh * .6 - R * .25));
        img.style.transform = 'translate(' + L + 'px,' + (T + Math.sin(t * 2.2) * 5) + 'px) scale(' + back + ') rotate(' + (Math.sin(t * 1.3) * 1.5 + Math.sin(t * 40) * 5 * jig) + 'deg)'; }
    };
    draw();
  },
  jyIngot() { // 철괴 그림 (리소스팩 item/iron_ingot → 없으면 직접)
    const C = SK.jyTexC; if (C.ingot) return C.ingot.img || C.ingot.fb;
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'); g.fillStyle = '#5a5a5a'; g.beginPath(); g.moveTo(2, 11); g.lineTo(6, 5); g.lineTo(14, 5); g.lineTo(11, 11); g.closePath(); g.fill(); g.fillStyle = '#d8d8d8'; g.fillRect(6, 6, 7, 2); g.fillStyle = '#aaa'; g.fillRect(4, 8, 7, 2);
    const E = C.ingot = { fb: cv }, blob = PACK.on && PACK.data && PACK.data.itex && PACK.data.itex['item/iron_ingot']; if (blob && window.createImageBitmap) createImageBitmap(blob).then(im => { E.img = im; }).catch(() => { });
    return cv;
  },
  // 정연집합에게 맞은 나: 사진을 화면에 꽉 차게(늘려서, 레터박스 없음) 띄웠다가 1초 동안 선형으로 사라짐 (op = 처음 불투명도)
  jyPicUi(src, op) {
    const old = document.getElementById('jyPic'); if (old) old.remove();
    const im = document.createElement('img'); im.id = 'jyPic'; im.src = src; im.alt = '';
    im.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:fill;z-index:71;pointer-events:none;opacity:' + op;
    if (DEMO._in) { // 능력 시범: 오른쪽 위 작은 화면 = 맞은 상대가 보는 화면
      const pip = document.getElementById('jyPip') || document.createElement('div'); pip.id = 'jyPip'; pip.className = 'modscr dmpip'; pip.innerHTML = '<span>맞은 상대 화면</span>'; im.style.position = 'absolute'; im.style.zIndex = 0; pip.prepend(im); DEMO.box.appendChild(pip);
    } else document.body.appendChild(im);
    const go = () => { im.style.transition = 'opacity 1s linear'; im.style.opacity = '0'; setTimeout(() => im.remove(), 1100); };
    if (im.complete) requestAnimationFrame(() => requestAnimationFrame(go)); else im.onload = () => requestAnimationFrame(() => requestAnimationFrame(go));
  },
  // 미래로 영화관에 맞은 나: 효과음 + 마지막 사진을 화면에 꽉 채웠다가 1초 동안 선형으로 사라짐
  jyCoverUi() {
    const old = document.getElementById('jyCover'); if (old) old.remove();
    const im = document.createElement('img'); im.id = 'jyCover'; im.src = JY_DATA.cover; im.alt = '';
    im.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:fill;z-index:71;pointer-events:none;opacity:1'; if (DEMO._in) { im.className = 'modscr'; im.style.position = 'absolute'; im.style.zIndex = 1; }
    SK.jyHost().appendChild(im);
    const go = () => { im.style.transition = 'opacity 1s linear'; im.style.opacity = '0'; setTimeout(() => im.remove(), 1100); };
    if (im.complete) requestAnimationFrame(() => requestAnimationFrame(go)); else im.onload = () => requestAnimationFrame(() => requestAnimationFrame(go));
  },
});

// 카메라: 물병 컷씬(나를 한 바퀴 반 도는 카메라) · 미래로 영화관에 맞은 사람(위 옆에서 나를 내려다보다가 끝날 때 원래 시점으로)
SK.jyCamOf = (me, eye, yaw, pitch, alpha) => { // me = 컷씬을 보는 사람 (능력 시범에서는 맞은 상대일 수도)
  if (!me || !me.alive) return null; const c = me.st.jyCam; if (!c) return null;
  const el = performance.now() - c.t0; if (el >= c.d) { me.st.jyCam = null; return null; }
  const x = lerp(me.px, me.x, alpha), y = lerp(me.py, me.y, alpha), z = lerp(me.pz, me.z, alpha), head = { x, y: y + 1.2, z }, W = G.world;
  const place = (dx, dy, dz) => { const L = Math.hypot(dx, dy, dz) || 1, u = { x: dx / L, y: dy / L, z: dz / L }, h = W.ray(head, u, L), d = h ? Math.max(.8, h.t - .25) : L; return { x: head.x + u.x * d, y: head.y + u.y * d, z: head.z + u.z * d }; };
  const look = e => ({ eye: e, yaw: yawTo(head.x - e.x, head.z - e.z), pitch: Math.atan2(e.y - head.y, Math.hypot(head.x - e.x, head.z - e.z)) });
  let T;
  if (c.k === 'drink') { const k = el / c.d, a = -c.yaw + Math.PI / 2 + Math.PI + k * Math.PI * 1.5; T = look(place(Math.cos(a) * 3.2, .9, Math.sin(a) * 3.2)); } // a: start behind the head
  else if (c.k === 'lotto') { // 앞에서 조금 위: 복권을 긁는 손이 보이게
    if (!c.off) { const f = lookVec(c.yaw, 0), sd = { x: -f.z, z: f.x }; c.off = [f.x * 2.6 + sd.x * .9, .5, f.z * 2.6 + sd.z * .9]; }
    T = look(place(c.off[0], c.off[1], c.off[2]));
  }
  else { // 'cine': top side view
    if (!c.off) { const f = lookVec(c.yaw, 0), sd = { x: -f.z, z: f.x }; c.off = [-f.x * 3.2 + sd.x * 3.2, 6.5, -f.z * 3.2 + sd.z * 3.2]; }
    T = look(place(c.off[0], c.off[1], c.off[2]));
  }
  const ein = Math.min(1, el / 450), eout = clamp((c.d - el) / 1200, 0, 1), k0 = Math.min(ein, eout), k = k0 * k0 * (3 - 2 * k0); // ease in at the start, back to my eyes at the end
  return { eye: { x: lerp(eye.x, T.eye.x, k), y: lerp(eye.y, T.eye.y, k), z: lerp(eye.z, T.eye.z, k) }, yaw: lerpA(yaw, T.yaw, k), pitch: lerp(pitch, T.pitch, k), self: k > .08 };
};
CAM_HOOKS.push((eye, yaw, pitch, alpha) => SK.jyCamOf(G.me, eye, yaw, pitch, alpha));

JOB_HOOK.jeongyeon = {
  respawn(p) { SK.jyApply(p); },
  death(p) { if (SK.jyMine(p)) SK.jyUiClose(); },
  tick(p) {
    if (!p.st.jy) SK.jyApply(p); // 경기 시작 · 능력 바꾸기 직후 등 respawn 전에 st 가 비었을 때
    if (p.st.leap) SK.jyLeapTick(p);
    const H = p.st.house; if (H && H.bot && G.tick >= H.bot) { H.bot = 0; SK.jyMoneyGot(p); }
    if (G.tick % 10 === 0) SK.jyBar(p);
    if (p.st.jyLot && G.tick % 20 === 0) for (const n in p.st.jyLot) { const e = p.effects[n], a = p.st.jyLot[n]; if (!e || e.t < 200 || e.amp < a) p.addEff(n, Math.max(a, e && e.t > 0 ? e.amp : a), e && e.amp > a && e.t > 0 ? e.t / 20 : 1e5); } // 복권 버프: 다른 효과에 덮여도 다시 영구로
  },
  // 왼클릭: 철집을 부수는 중이면 부수기, 노래를 들고 있으면 노래 (기본공격)
  attack(p) {
    if (p.st.house && !p.st.house.bot) { if (!p.st.house.done) SK.jyHouseHit(p); return true; }
    const s = p.inv[p.sel]; if (s && ITEMS[s.id] && ITEMS[s.id].atk) { p.usePress(); return true; }
    return false;
  },
  // 복권 긁기: 오른팔은 복권을 앞으로 들고, 왼팔은 위아래로 긁음 (sd -1 = 오른팔)
  arm(e, sd, ax) {
    const v = G.jvis.get(e.id); if (!v || (v.j !== 'jeongyeon' && v.j !== 'ai') || !v.s) return; const age = G.tick - v.t0, t = performance.now() / 1000; // ai: 훔친 복권 긁기
    if (v.s.dr && age < v.s.dr) return sd < 0 ? -2.35 + Math.sin(t * 16) * .08 : undefined; // 물 마시기: 오른팔을 입으로 올리고 꿀꺽꿀꺽 흔들림
    if (!v.s.lot || age >= v.s.lot) return v.s.m === 'jy' ? ax - .55 : undefined; // 정연집합: 꼬깔모 낀 두 팔을 앞으로 조금 들고 있음
    return sd < 0 ? -1.15 : -1.3 + Math.sin(t * 22) * .22;
  },
  head(b, hm, e, tint) { if (SK.JY_MODES[SK.jyMode(e)].hat) SK.jyHat(b, hm, tint); }, // 모든 클라이언트: 정연집합이면 꼬깔모
  armDraw(b, m, e, sd, tint) { if (SK.JY_MODES[SK.jyMode(e)].hat) SK.jyHandCone(b, m, tint, sd); }, // 두 손에도 꼬깔모
  // 정연집합 근접 공격에 맞으면 상대 화면에 사진: 땅에서 = 꼬깔모 3개, 점프 공격(공중) = 꼬깔모 2개
  hit(p, t) { const s = p.inv[p.sel]; if (s && s.id === 'jy_cone' && SK.jyCanPic(p, t)) SK.jyFx(p, 'pic', { t: t.id, n: 0 }); }, // 꼬깔콘 기본 공격 → 꼬깔모 3개 사진
  // 모든 클라이언트 (SK.jyFx)
  ev(ev, forMe) {
    if (ev.y === 'song') { // 플레이어부터 3칸까지 퍼지는 원
      const [x, y, z] = ev.p, C = SK.JY_SONG_COL;
      for (let i = 0; i <= 6; i++) G.after(i, () => { const r = .4 + (SK.JY_SONG_R - .4) * i / 6; SK.srRing(x, y - .4 + i * .05, z, r, C[i % 3], Math.round(8 + r * 9)); if (i % 2 === 0) SK.srRing(x, y + .5, z, r * .8, C[(i + 1) % 3], Math.round(6 + r * 6)); });
      G.particles('glow', x, y + 1, z, 4, C[0]);
    } else if (ev.y === 'slam') { // 점프 공격 내리찍기
      const [x, y, z] = ev.p; for (let i = 0; i <= 4; i++) G.after(i, () => SK.srRing(x, y + .1, z, .5 + i * .55, i % 2 ? [1, 1, 1] : [.93, .17, .2], Math.round(10 + i * 6)));
      G.particles('crit', x, y + .3, z, 12); G.particles('dust', x, y + .2, z, 14, [.7, .65, .6]);
    } else if (ev.y === 'pic') { // 정연집합에게 맞은 사람만 사진 (0 꼬깔콘 · 1 점프 공격 = 60%부터 · 2~5 백학 공격 = 40%부터)
      const e = G.entity(ev.t); if (e && (DEMO._in || e === G.me) && JY_DATA.hit[ev.n]) SK.jyPicUi(JY_DATA.hit[ev.n], ev.n >= 2 ? .4 : .6);
    } else if (ev.y === 'frz') { // 미래로 영화관: 그 자세 그대로 3초
      AU.play('jy_cinema', {}); // 효과음은 모두에게
      const e = G.entity(ev.t); if (!e) return; e.frzT = e.ghostT = performance.now() + SK.JY_FRZ_T * 50; G.particles('glow', e.x, e.y + 1, e.z, 10, [1, .85, .25]); // ghostT: 반투명 + 점선 테두리 (10_render.js)
      if (e.local) SK.jyFreeze(e, SK.JY_FRZ_T);
      if (e === G.me || DEMO._in) { e.st.jyCam = { k: 'cine', t0: performance.now(), d: SK.JY_FRZ_T * 50, yaw: e.yaw }; SK.jyCoverUi(); UI.title('', '§e🎬 미래로 영화관 §7- ' + SK.JY_FRZ_T / 20 + '초 동안 멈춤', { fi: 5, st: 60, fo: 15 }); }
    }
  },
};

BOT_JOB.jeongyeon = (b, I, ai, t, dist) => {
  const m = b.st.jy || SK.jyMode(b);
  if (m === 'bh') {
    if (b.inv.some(s => s && s.id === 'jy_water')) { botUse(b, 'jy_water'); return; }
    if (dist < 3.4) botUse(b, 'jy_song');
    if (b.hp < 11) botUse(b, 'jy_crane');
    if (dist > 4 && dist < 22) botUse(b, 'jy_cinema');
    if ((b.st.won || 0) >= SK.JY_LOTTO_COST && dist > 6) botUse(b, 'jy_lotto'); else if (dist > 9) botUse(b, 'jy_money');
  } else { // 정연집합: 가까우면 꼬깔콘(기본 공격), 2.5~5칸이면 점프 공격, 멀면 백학 공격 (쿨타임이 없어서 봇은 6틱마다)
    if (dist > 2.5 && dist <= SK.JY_JUMP_R) botUse(b, 'jy_jump');
    else if (dist > 5 && dist < 20 && G.tick % 6 === 0) botUse(b, 'jy_baekhak');
  }
};

// 백학 공격 머리: 모든 클라이언트의 복사본 투사체(G.vbolts, s = 'jyHead')를 머리 모양으로
DRAW_HOOKS.push((b, alpha) => {
  for (const v of G.vbolts) if (v.s === 'jyHead' && !v.dead) SK.jyHeadBlock(b, v.x + v.vx * alpha, v.y + v.vy * alpha, v.z + v.vz * alpha, (v.age + alpha) * .35, .42);
});

// 꼬깔콘 아이템 그림 (16x16, 왼쪽 아래 = 손에 끼는 입구, 오른쪽 위 = 끝) — 리소스팩과 상관없이 늘 이 그림 (ART.get)
ART.PIX.jy_cone = (() => {
  const P = { K: [92, 14, 20], R: [236, 44, 52], r: [200, 30, 40], W: [250, 235, 235], B: [150, 20, 28] }, S = [];
  const ax = [2.2, 13.8], ay = [13.8, 2.2], dx = ax[1] - ax[0], dy = ay[1] - ay[0], L = Math.hypot(dx, dy);
  const at = (x, y) => { const px = x + .5 - ax[0], py = y + .5 - ay[0], t = (px * dx + py * dy) / (L * L), d = Math.abs(px * dy - py * dx) / L;
    if (t < -.04 || t > 1.02) return 0; if (t < .14) return d <= 5.2 ? (d > 4.3 || t < .02 ? 'K' : 'B') : 0; const r = 4 * (1 - (t - .14) / .88) + .55; if (d > r) return 0; if (d > r - .9) return 'K'; return t > .45 && t < .55 ? 'W' : d < r * .35 && px * dy - py * dx < 0 ? 'R' : 'r'; };
  for (let y = 0; y < 16; y++) { let row = ''; for (let x = 0; x < 16; x++) row += at(x, y) || '.'; S.push(row); }
  return { always: 1, P, S };
})();
