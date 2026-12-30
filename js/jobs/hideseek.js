// ===================== 숨바꼭질 (hideseek) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB · 테마곡 → HS_MUS
// 술래 모드(철 검 · 저주 · 찾았다!) ↔ 블록 모드(피뢰침으로 위장 · 피뢰침 설치 · 흩뿌리기 · 번개). 모드는 p.st.mode ('seek' | 'block'), 모두에게는 SK.jv 상태 { m }
// 웅크리면 블록 단위(칸 가운데에 맞춤), 안 웅크리면 있는 자리 그대로: 내 모습 · 피뢰침 설치 · 흩뿌리기 모두 (사용자 요청)
// 피뢰침 = G.rods {by, x, y, z(땅 높이), t0(솟는 틱), z0(번개가 떨어질 틱)} — 월드 블록이 아니라 모든 클라이언트가 같은 목록을 가짐(jev). 지나갈 수 있고, 적이 때리면 부서지고, 주인이 죽거나 나가면 사라짐
// 번개 = G.zaps {x, y, z, t0, s(모양 씨앗)}
const HS_SEEK = ['iron_sword', 'hs_curse', 'hs_find'], HS_BLOCK = ['hs_rod', 'hs_scatter', 'hs_zap'];
JOBS.hideseek = { name: '숨바꼭질', icon: '🙈', desc: '미완성 직업 · 전환형 · 피뢰침으로 위장해 숨고, 술래가 되어 저주를 걸어요', kit: [['iron_sword'], ['hs_curse'], ['hs_find'], ['hs_swap']], maxHp: 20, wip: true,
  demo: [...HS_SEEK, ...HS_BLOCK, 'hs_swap'],
  groups: [
    { t: '🙈 술래 모드 · 처음 모습', ids: HS_SEEK },
    { t: '⚡ 블록 모드', ids: HS_BLOCK, pas: [['🎭', '블록 위장', '내 모습이 피뢰침으로 보여요 · 적에게는 이름표도 안 보여요', '웅크리고 가만히 있으면 블록 칸에 딱 맞춰져요 · 안 웅크리면 있는 자리 그대로예요 · 발광에 걸리면 들켜요']] },
    { t: '🔄 모드 바꾸기', ids: ['hs_swap'] },
  ],
  passive: [['🎵', '테마곡', '게임 내내 내 자리에서 노래가 나와요 · 멀어질수록 작아져요', '첫 숨바꼭질이 들어올 때 처음부터 시작해요 · 40칸 안에 있는 사람에게 들려요 · 숨바꼭질이 여러 명이면 다 같이 연주해서 더 크게 들려요']] };

Object.assign(ITEMS, {
  hs_curse: { name: '저주', icon: '👁️', use: 'skill', cd: 20, group: 'hs_curse', cast: 'hsCurse', lore: '가까운 적 모두에게 셋 중 하나를 랜덤으로 걸어요', tags: ['📏 주위 15칸', '🎲 랜덤'], more: '방향저주: 4초 동안 왼쪽 · 오른쪽 이동이 반대가 돼요 · HP저주: 체력이 6 닳아요 · 투명감지: 8초 동안 벽 너머로도 보여요 (나는 제외)' },
  hs_find: { name: '찾았다!', icon: '🔍', use: 'skill', cd: 15, group: 'hs_find', cast: 'hsFind', lore: '블록 모드인 숨바꼭질 모두를 5초 동안 발광시켜요', tags: ['📏 맵 전체'], more: '블록 모드인 적이 없으면 가장 가까운 적 1명이 발광해요 · 발광하면 벽 너머로도 보여요' },
  hs_rod: { name: '피뢰침 설치', icon: '📍', use: 'skill', cd: .5, group: 'hs_rod', cast: 'hsRod', lore: '내 자리에 피뢰침을 하나 세워요', tags: ['⏱ 0.5초'], more: '같은 블록에도 겹쳐 세울 수 있어요 · 웅크리면 블록 칸에 맞춰 한 칸에 하나씩 세워요 · 적이 때리면 부서져요 · 내가 죽으면 모두 사라져요' },
  hs_scatter: { name: '피뢰침 흩뿌리기', icon: '🎇', use: 'skill', cd: 10, group: 'hs_scatter', cast: 'hsScatter', lore: '주위 블록마다 피뢰침을 하나씩 빈틈없이 세워요', tags: ['📏 주위 2칸', '13개'], more: '블록 안의 랜덤한 자리에 세워요 · 이미 피뢰침이 있는 블록에도 겹쳐 세워요 · 웅크리면 블록 칸에 맞춰 빈 칸에만 세워요' },
  hs_zap: { name: '낙뢰', icon: '⚡', use: 'skill', cd: 10, group: 'hs_zap', cast: 'hsZap', lore: '내 피뢰침마다 번개가 떨어지고, 피뢰침은 모두 사라져요', tags: ['⚔ 6', '📏 피뢰침 2.5칸'], more: '0.5초 뒤 모든 피뢰침에 한꺼번에 떨어져요 · 한 번 쓸 때 한 사람은 한 번만 맞아요 · 나와 우리 팀은 안 맞아요' },
  hs_swap: { name: '술래 ↔ 블록', icon: '🔄', use: 'skill', cd: 30, group: 'hs_swap', cast: 'hsSwap', lore: '술래 모드와 블록 모드를 바꿔요', more: '술래로 바꾸면 내가 세운 피뢰침은 모두 사라져요' },
});
Object.assign(ITEM_ART, { hs_curse: { l: [['item/fermented_spider_eye']] }, hs_find: { l: [['item/spyglass']] }, hs_swap: { l: [['item/armor_stand']] } });
TEX_EXTRA.push('block/lightning_rod');
{
  const P = { K: [92, 42, 28], D: [154, 82, 59], M: [196, 110, 82], L: [236, 152, 118], Y: [255, 222, 84], W: [255, 250, 214], B: [122, 84, 12] };
  ART.PIX.hs_rod = { always: 1, P, S: [
    '................', '......KKKK......', '.....KLLLMK.....', '.....KLMMDK.....', '.....KLMMDK.....', '.....KMDDDK.....', '......KKKK......', '......KLDK......',
    '......KLDK......', '......KLDK......', '......KLDK......', '......KLDK......', '......KLDK......', '......KLDK......', '......KKKK......', '................'] };
  ART.PIX.hs_scatter = { always: 1, P, S: [
    '................', '......KKKK......', '......KLMK......', '......KMDK......', '.KKK..KKKK..KKK.', '.KLK...LD...KLK.', '.KKK...LD...KKK.', '..L....LD....L..',
    '..L....LD....L..', '..L....LD....L..', '..L....LD....L..', '..L....LD....L..', '..L....LD....L..', '..D....LD....D..', '.......DD.......', '................'] };
  ART.PIX.hs_zap = { always: 1, P, S: [
    '................', '........BBBBB...', '.......BWYYB....', '......BWYYB.....', '.....BWYYB......', '....BWYYBBB.....', '...BWYYYYYB.....', '...BBBBYYB......',
    '......BYYB......', '.....BYYB.......', '.....BYB........', '....BYB.........', '....BB..........', '................', '................', '................'] };
}

Object.assign(SK, {
  HS_R: 2, HS_SHOW: 180, HS_WAIT: 10, HS_DMG: 6, HS_HIT_R: 2.5, // 흩뿌리는 반경(칸) · 한 번에 그리는 번개 (피뢰침 개수는 한도 없음, 사용자 요청) · 번개까지(틱) · 번개 피해 · 맞는 범위
  HS_CURSE_R: 15, HS_CURSES: [
    { n: '§d방향저주', c: [.75, .3, 1], me: '§74초 동안 왼쪽 · 오른쪽 이동이 반대예요', by: '의 좌우 이동을 4초 동안 뒤집었어요', snd: 'hsmirror' },
    { n: '§cHP저주', c: [1, .15, .15], me: '§7체력이 6 닳았어요', by: '의 체력을 6 닳게 했어요', snd: 'hshp' },
    { n: '§e투명감지', c: [1, .95, .5], me: '§78초 동안 벽 너머로도 보여요', by: '의 위치가 8초 동안 보여요', snd: 'hsglow' }],
  hsMode(p) { return p.st.mode || 'seek'; },
  hsSync(p) { SK.jv(p, { m: SK.hsMode(p) }); },
  hsMask(e) { const v = e && G.jvis.get(e.id); return !!(v && v.j === 'hideseek' && v.s && v.s.m === 'block' && e.job === 'hideseek'); }, // 지금 피뢰침으로 보이는지 (모든 클라이언트)
  hsRods(p) { return G.rods.filter(r => r.by === p.id && r.z0 === undefined); },
  hsHide(p) { return SK.hsMask(p) && !G.sameTeam(p.id, G.me.id) && !G.me.spectator && !(p.local ? p.eff('glowing') : p.glowing); }, // 이 사람의 이름표 · 십자선 표시를 숨길지 (발광에 걸리면 보임)
  hsClear(p) { if (p.job === 'hideseek' || G.rods.some(r => r.by === p.id)) G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'clr', by: p.id }); }, // SK.onDeath(죽음 · 능력 바꾸기 …) · 부활 · 로비로 나감. 내 목록이 비어 있어도 보냄: 로비에 다녀오면 내 것만 비고 다른 사람 화면에는 남아서, 죽어도 안 없어졌음
  // 봇이 못 알아보는 위장: 1초 넘게 가만히 있고 3칸보다 멀고 발광이 없을 때 (방금 때린 사람은 알아봄)
  hsUnseen(b, q) { return q.job === 'hideseek' && !!q.st && (q.st.hsStill || 0) > 20 && SK.hsMask(q) && dist3(b, q) > 3 && !q.eff('glowing') && !(b.lastAtk && b.lastAtk.id === q.id && G.tick - b.lastAtk.t < 60); },
  // 모드에 맞는 능력을 핫바 1~3번 칸에 (구다윤&차영주와 같은 방식: 원래 있던 칸을 그대로 씀)
  hsSet(p, mode) {
    const all = [...HS_SEEK, ...HS_BLOCK]; for (let i = 0; i < 9; i++) if (p.inv[i] && all.includes(p.inv[i].id)) p.inv[i] = null;
    (mode === 'block' ? HS_BLOCK : HS_SEEK).forEach((id, i) => { if (!id) return; const k = p.inv[i] ? p.inv.findIndex(s => !s) : i; if (k >= 0) p.inv[k] = mkSlot(id, 1); });
    p.st.mode = mode; p.st.hsStill = 0; SK.hsSync(p);
  },
  hsSwap(p) {
    const m = SK.hsMode(p) === 'block' ? 'seek' : 'block'; if (m === 'seek' && SK.hsRods(p).length) G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'clr', by: p.id, zp: 1 }); /* 술래가 되면 내 피뢰침은 모두 사라짐 (사용자 요청). zp = 이미 번개가 떨어지는 중인 것은 그대로 떨어짐 */ SK.hsSet(p, m); SK.mcs(m === 'block' ? 'hsblock' : 'hsseek', p); SK.np('mccloud', p.x, p.y + .8, p.z, 14);
    SK.title(p, m === 'block' ? '§6⚡ 블록' : '§c🙈 술래', m === 'block' ? '§7피뢰침으로 위장했어요' : '§7철 검과 저주를 써요'); return true;
  },
  // ---------- 술래: 저주 (사용자 요청: 셋 중 하나가 랜덤) ----------
  hsCurse(p) {
    const L = otherPlayers(p, SK.HS_CURSE_R); if (!L.length) { p.actionbar('§c15칸 안에 적이 없어요 §7더 가까이 다가가요'); return false; }
    const c = p.st.hsNext ?? randi(0, 2), C = SK.HS_CURSES[c]; delete p.st.hsNext;
    G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'cur', by: p.id, c, l: L.map(t => t.id) }); SK.mcs(C.snd, p);
    for (const t of L) { if (c === 0) SK.effOn(t, 'mirror', 0, 4); else if (c === 1) SK.deal(t, 6, p, 'magic', 0); else SK.effOn(t, 'glowing', 0, 8); }
    SK.title(p, C.n); p.actionbar(C.n + ' §7' + (L.length > 1 ? '적 ' + L.length + '명' : L[0].name || '적') + C.by); return true;
  },
  // ---------- 술래: 찾았다! (사용자 요청: 블록 모드인 같은 직업 모두, 없으면 가장 가까운 적 1명 · 거리 제한 없음) ----------
  hsFind(p) {
    const A = otherPlayers(p), B = A.filter(t => SK.hsMask(t)), L = B.length ? B : A.sort((a, b) => dist3(a, p) - dist3(b, p)).slice(0, 1); if (!L.length) { p.actionbar('§c맵에 적이 없어요 §7적이 나타나면 다시 써요'); return false; }
    G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'fnd', by: p.id, l: L.map(t => t.id) }); SK.mcs('hsglow', p); for (const t of L) SK.effOn(t, 'glowing', 0, 5);
    p.actionbar('§e찾았다! §7' + (B.length ? '블록 ' + L.length + '명' : '블록 모드가 없어서 가장 가까운 ' + G.nameOf(L[0].id) + '§7') + '의 위치가 5초 동안 보여요'); return true;
  },
  // ---------- 블록: 피뢰침 ----------
  // (x, z)의 땅. snap이면 그 칸 가운데로 맞춤. 설 자리가 없거나(벽 속 · 낭떠러지) 용암이면 null
  hsCell(x, y, z, snap) {
    const R2 = v => Math.round(v * 100) / 100, cx = snap ? Math.floor(x) + .5 : R2(x), cz = snap ? Math.floor(z) + .5 : R2(z), W = G.world; if (cx < 1 || cz < 1 || cx > W.sx - 1 || cz > W.sz - 1) return null;
    const g = SK.fangY(cx, y, cz); if (g === null || BL[W.get(Math.floor(cx), Math.floor(g + .01), Math.floor(cz))].lava) return null; return [cx, g, cz];
  },
  hsTaken(c) { return G.rods.some(r => Math.hypot(r.x - c[0], r.z - c[2]) < .3 && Math.abs(r.y - c[1]) < 1); }, // 피뢰침 머리(0.25칸)가 겹치는 자리 — 웅크려서 블록 단위일 때만 봄. 안 웅크리면 겹쳐 세울 수 있음 (사용자 요청)
  hsPut(p, L) { G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'put', by: p.id, o: [r1(p.x), r1(p.z)], q: L.map(c => [c[0], Math.round(c[1] * 100) / 100, c[2]]) }); },
  hsRod(p) {
    const c = SK.hsCell(p.x, p.y + .01, p.z, p.sneaking); if (!c || Math.abs(c[1] - p.y) > 3) { p.actionbar('§c여기에는 못 세워요 §7땅 위에서 다시 눌러요'); return false; }
    if (p.sneaking && SK.hsTaken(c)) { p.actionbar('§c이 칸에는 이미 피뢰침이 있어요 §7한 칸 옮기거나 일어서서 세워요'); return false; }
    SK.hsPut(p, [c]); SK.mcs('hsrod', p); return true;
  },
  // 흩뿌리기 (사용자 요청): 반지름 2칸 안의 블록마다 하나씩 빈틈없이. 웅크리면 칸 가운데에 맞추고, 안 웅크리면 그 칸 안 아무 데나(랜덤). 이미 피뢰침이 있는 칸은 웅크렸을 때만 건너뜀
  hsScatter(p) {
    const L = [], n = SK.HS_R, X = Math.floor(p.x), Z = Math.floor(p.z), W = G.world, at = () => p.sneaking ? .5 : Math.random(); // 칸 전체에서 고르게 뽑음 (가장자리를 비우면 많이 세울수록 칸 사이 틈이 격자무늬로 남음)
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      if (i * i + j * j > n * n) continue; const c = SK.hsCell(X + i + at(), p.y + 1, Z + j + at(), p.sneaking);
      if (c && !p.sneaking) for (const k of [0, 2]) for (const d of [-.13, .13]) { const q = c.slice(), o = Math.floor(c[k]); q[k] += d; if (Math.floor(q[k]) !== o && BL[W.get(Math.floor(q[0]), Math.floor(c[1] + .5), Math.floor(q[2]))].solid) c[k] = Math.round((o + (d < 0 ? .13 : .87)) * 100) / 100; } // 옆이 벽이면 머리가 벽에 안 묻히게만
      if (c && Math.abs(c[1] - p.y) <= 4 && !(p.sneaking && G.rods.some(r => Math.floor(r.x) === X + i && Math.floor(r.z) === Z + j && Math.abs(r.y - c[1]) < 1))) L.push(c);
    }
    if (!L.length) { p.actionbar(p.sneaking ? '§c2칸 안에 빈 칸이 없어요 §7일어서서 쓰면 겹쳐 세워요' : '§c2칸 안에 피뢰침을 세울 땅이 없어요 §7다른 곳에서 써요'); return false; }
    SK.hsPut(p, L); SK.mcs('hsscatter', p); return true;
  },
  // 내 피뢰침 전부에 번개: 0.5초 뒤 한꺼번에(사용자 요청), 피뢰침은 사라짐. 피해는 쓴 사람 쪽에서만 (hsTick)
  hsZap(p) {
    if (!SK.hsRods(p).length) { p.actionbar('§c세워 둔 피뢰침이 없어요 §7먼저 피뢰침을 세워요'); return false; }
    p.st.hsHit = new Set(); G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'zap', by: p.id }); SK.mcs('hscharge', p); return true;
  },
  hsTick() { // G.step (모든 클라이언트): 솟는 순간 · 번개가 떨어지는 순간
    const now = G.tick, hit = []; if (now % 200 === 0) G.rods = G.rods.filter(r => G.entity(r.by)); /* 나간 사람 것 */ G.zaps = G.zaps.filter(z => now - z.t0 < 10);
    for (const r of G.rods) {
      if (r.t0 === now) G.particles('mccloud', r.x, r.y + .2, r.z, 3);
      if (r.z0 === undefined) continue; if (now >= r.z0) hit.push(r); else if ((now + Math.floor(r.x)) % 3 === 0 && Math.random() * G.rods.length < 150) G.particles('mcspark', r.x, r.y + 1, r.z, 1);
    }
    if (!hit.length) return; G.rods = G.rods.filter(r => r.z0 === undefined || now < r.z0);
    const cam = G.camPos || G.me, few = hit.length < 16, T = new Map(); let near = hit[0], show = hit; // 한꺼번에 많이 떨어지면 하나하나의 파티클은 줄임
    for (const r of hit) {
      if (cam && dist3(r, cam) < dist3(near, cam)) near = r;
      const o = [G.me, ...G.bots].find(q => q && q.id === r.by); if (!o || !o.alive) continue; const S = o.st.hsHit || (o.st.hsHit = new Set()); let L = T.get(o); if (!L) T.set(o, L = otherTargets(o)); // 피뢰침이 많아도 맞을 사람은 한 번만 찾음
      for (const t of L) if (!S.has(t.id) && Math.hypot(t.x - r.x, t.z - r.z) <= SK.HS_HIT_R + t.w / 2 && t.y < r.y + 3 && t.y + t.h > r.y - 1) { S.add(t.id); SK.deal(t, SK.HS_DMG, o, 'magic', .4, r); }
    }
    if (hit.length > 60) { const C = new Map(); for (const r of hit) C.set(Math.floor(r.x) + ',' + Math.floor(r.z) + ',' + Math.round(r.y), r); show = [...C.values()]; if (show.length > SK.HS_SHOW && cam) show = show.sort((a, b) => dist3(a, cam) - dist3(b, cam)).slice(0, SK.HS_SHOW); } // 그리는 번개만: 한 칸에 하나, 가까운 것부터 (피해는 위에서 모든 피뢰침)
    for (const r of show) { G.zaps.push({ x: r.x, y: r.y, z: r.z, t0: now, s: Math.floor(r.x * 31 + r.z * 17) }); G.particles('mcspark', r.x, r.y + .3, r.z, few ? 8 : 4); G.particles('mccloud', r.x, r.y + .2, r.z, few ? 3 : 1); }
    { AU.sfx('explode', near, .5, 1.7); AU.sfx('thunder', near, 1.3); } // 소리는 한 번에 한 번만(가장 가까운 번개 자리), 길이는 원본 그대로 끝까지 (사용자 요청). 크기는 사용자가 두 번 맞춤: 3은 너무 시끄럽고 .5는 너무 작음
  },
  // 눈앞(o에서 d 쪽)의 적 피뢰침 하나를 부숨 (Player.attack 헛손질 · PE 탭). 벽 뒤 · 손이 안 닿는 곳은 제외
  hsBreak(p, o, d) {
    const eye = { x: p.x, y: p.y + p.eye, z: p.z }; let best = null, bt = 90;
    for (const r of G.rods) { if (r.by === p.id || G.sameTeam(r.by, p.id) || r.t0 > G.tick || Math.hypot(r.x - eye.x, r.y + .5 - eye.y, r.z - eye.z) > p.reach + .9) continue; const t = rayAABB(o, d, { x: r.x, y: r.y, z: r.z, w: .5, h: 1.05 }, bt, .08); if (t !== null && t < bt) { bt = t; best = r; } }
    if (!best) return false; const w = G.world.ray(o, d, bt, B => B.solid); if (w && w.t < bt) return false;
    G.emitAndApply({ k: 'jev', j: 'hideseek', y: 'brk', q: [best.x, best.y, best.z] }); return true;
  },
});
Object.assign(SK.MCS, {
  hsrod: [[0, 'chainplace', 4, .8], [0, 'nxylo', 0, .3]], hsscatter: [[0, 'bow', -10, .4], [1, 'chainplace', 0, .7], [3, 'chainplace', 3, .7], [5, 'chainplace', 7, .7], [1, 'nxylo', 0, .4], [3, 'nxylo', 4, .4], [5, 'nxylo', 7, .4]],
  hsblock: [[0, 'chainplace', -4, .8], [0, 'nbell', 7, .5], [2, 'nbell', 0, .5]], hsseek: [[0, 'chainplace', 2, .8], [0, 'nbell', 0, .5], [2, 'nbell', 7, .5]],
  hscharge: [[0, 'evokeprep', 9, .4], [0, 'nbit', 0, .5], [3, 'nbit', 5, .5], [6, 'nbit', 12, .6]],
  hsmirror: [[0, 'evoke', 3, .5], [0, 'nflute', 12, .6], [2, 'nflute', 0, .6], [4, 'nflute', 12, .6], [6, 'nflute', 0, .6]], hshp: [[0, 'evoke', -4, .5], [0, 'bass', 0, .9], [3, 'bass', -6, .9]], hsglow: [[0, 'beacon', 6, .5], [1, 'nchime', 0, .6], [3, 'nchime', 7, .6], [5, 'nchime', 12, .7]],
});

JOB_HOOK.hideseek = {
  tick(p) {
    const st = p.st; if (!st.hsInit) { st.hsInit = 1; SK.hsSync(p); }
    const q = st.hsP || (st.hsP = [p.x, p.z]); if (Math.hypot(p.x - q[0], p.z - q[1]) > .02) { st.hsStill = 0; q[0] = p.x; q[1] = p.z; } else st.hsStill = (st.hsStill || 0) + 1;
    if (p !== G.me || G.tick % 20 || NET.mode === 'off') return; // 늦게 들어온 사람에게: 지금 모드 + 세워 둔 피뢰침 (이벤트로만 퍼지는 것이라)
    const S = p.hsSeen || (p.hsSeen = new Set()); let fresh = false; for (const id of S) if (![...G.remotes.values()].some(r => r.id === id && r.ph === 'game')) S.delete(id); for (const r of G.remotes.values()) if (r.ph === 'game' && !S.has(r.id)) { S.add(r.id); fresh = true; } if (!fresh) return;
    SK.hsSync(p); const L = SK.hsRods(p); if (L.length) NET.emit({ k: 'jev', j: 'hideseek', y: 'all', by: p.id, q: L.map(r => [r.x, r.y, r.z]) });
  },
  respawn(p) { SK.hsClear(p); SK.hsSet(p, 'seek'); p.st.hsInit = 1; },
  idle(b) { if (G.tick % 20 === 0 && SK.hsMode(b) === 'seek' && b.cdLeft('hs_find') <= 0 && otherPlayers(b).some(t => SK.hsMask(t))) botUse(b, 'hs_find'); }, // 봇: 보이는 적이 없으면 숨은 블록부터 찾음
  ev(ev, forMe, self) {
    const now = G.tick, far = (x, z) => ev.o ? Math.hypot(x - ev.o[0], z - ev.o[1]) : 0;
    if (ev.y === 'put' || (ev.y === 'all' && !self)) {
      if (ev.y === 'all') G.rods = G.rods.filter(r => r.by !== ev.by);
      G.rods = G.rods.concat((ev.q || []).map(c => ({ by: ev.by, x: c[0], y: c[1], z: c[2], t0: now + (ev.y === 'put' ? 1 + Math.round(far(c[0], c[2]) * .8) : -9) })));
    } else if (ev.y === 'zap') G.rods = G.rods.map(r => r.by !== ev.by || r.z0 !== undefined ? r : { ...r, z0: now + SK.HS_WAIT }); // 모두 같은 틱에
    else if (ev.y === 'clr') G.rods = G.rods.filter(r => { if (r.by !== ev.by || (ev.zp && r.z0 !== undefined)) return true; if (ev.zp) G.particles('mccloud', r.x, r.y + .4, r.z, 3); return false; });
    else if (ev.y === 'brk') { const [x, y, z] = ev.q; G.rods = G.rods.filter(r => Math.abs(r.x - x) > .02 || Math.abs(r.z - z) > .02 || Math.abs(r.y - y) > .5); G.particles('block', x, y + .5, z, 10, [.75, .42, .31]); G.particles('mcblock', x, y + .5, z, 8, [.75, .42, .31]); AU.sfx('chainplace', { x, y, z }, 1, 1.3); }
    else if (ev.y === 'fnd') for (const id of ev.l || []) { const t = G.entity(id); if (!t) continue; G.particles('mcspell', t.x, t.y + 1, t.z, 14, [1, .95, .5]); if (t === G.me && !self) { UI.title('§e들켰어요!', '§75초 동안 벽 너머로도 보여요', { fi: 3, st: 30, fo: 10 }); AU.sfx('nchime', t, .8, 1.5); } }
    else if (ev.y === 'cur') {
      const C = SK.HS_CURSES[ev.c], b = G.entity(ev.by); if (!C) return; if (b) for (const r of [3, 9, 15]) SK.srRing(b.x, b.y + .2, b.z, r, C.c, 16 + r * 2, 'mcspell');
      for (const id of ev.l || []) { const t = G.entity(id); if (!t) continue; G.particles('mcspell', t.x, t.y + 1, t.z, 14, C.c); if (t === G.me && !self) UI.title(C.n, C.me, { fi: 3, st: 30, fo: 10 }); }
    }
  },
  vis(e) { // 웅크리고 가만히 있으면 블록 칸에 맞춰 섬 (모든 클라이언트가 각자): e.hsV = {x, z 지난 자리, n 멈춘 틱, on 맞추는 중, k 맞춘 정도 0~1, c 칸}. 안 웅크리면 있는 자리 그대로
    const q = e.hsV || (e.hsV = { x: e.x, z: e.z, n: 0, on: false, k: 0, k0: 0, c: null }); q.k0 = q.k;
    if (Math.hypot(e.x - q.x, e.z - q.z) > .03) { q.n = 0; q.x = e.x; q.z = e.z; } else q.n++;
    const on = !!e.sneaking && q.n >= 8; if (on && !q.on) { const c = SK.hsCell(e.x, e.y + .01, e.z, true); q.c = c && Math.abs(c[1] - e.y) < .6 ? c : null; } q.on = on; q.k = clamp(q.k + (on && q.c ? .25 : -.34), 0, 1);
  },
  badge(e, s, age, tg, self) { if (!self || tg !== e) return ''; const n = SK.hsRods(e).length; return s.m === 'block' ? '<span style="color:#ffb27a">⚡ 블록 모드</span> <span style="color:#ccc">피뢰침 ' + n + '개</span>' : '<span style="color:#ff9c9c">🙈 술래 모드</span>' + (n ? ' <span style="color:#ccc">피뢰침 ' + n + '개</span>' : ''); },
  // 블록 모드에서 웅크리면 허기 자리(핫바 오른쪽 위)에 정렬 모드 + 자동 정렬이 끝날 때까지 남은 시간 (사용자 요청, UI.jobPan)
  panel(el, p) {
    let w = el._w; if (!w) { el.innerHTML = '<div class="hsal"><b>정렬 모드</b><i></i><u><s></s></u></div>'; const d = el.firstChild; w = el._w = { d, t: d.children[1], b: d.querySelector('s'), k: null, at: 0 }; }
    const q = p.hsV, on = !!q && p.sneaking && SK.hsMode(p) === 'block', n = on ? Math.max(0, 7 - q.n) + Math.ceil((1 - q.k) * 4) : 0, k = !on ? '' : q.on && !q.c ? 'no' : n ? n : 'ok'; // n = 남은 틱 (vis: 멈추고 8틱째부터 4틱 동안 맞춰 섬)
    if (w.k !== k) { w.k = k; w.d.style.display = on ? '' : 'none'; w.d.className = 'hsal ' + (n ? '' : k); w.t.textContent = k === 'ok' ? '✔ 정렬됨' : k === 'no' ? '설 자리가 없어요' : '자동 정렬 ' + (Math.ceil(n / 2) / 10).toFixed(1) + '초'; w.b.style.width = (k === 'no' ? 0 : 100 * (1 - n / 11)) + '%'; w.at = 0; }
    if (el.id !== 'jobPan') return; if (!on) el._lift = 0; else if (performance.now() > w.at) { w.at = performance.now() + 400; UI.jobPanAt(el, w.d.offsetWidth, w.d.offsetHeight); }
  },
  // 몸 대신 피뢰침 (10_render.js drawPlayer 맨 앞): true면 원래 몸을 안 그림
  body(b, e, alpha, glowB) {
    if (G.cut || G.winCut || !SK.hsMask(e)) return false; const L = (p, q) => e.local ? lerp(p, q, alpha) : q; let x = L(e.px, e.x), y = L(e.py, e.y), z = L(e.pz, e.z); const q = e.hsV, k = q && q.c ? lerp(q.k0, q.k, alpha) : 0;
    if (k > 0) { x = lerp(x, q.c[0], k); y = lerp(y, q.c[1], k); z = lerp(z, q.c[2], k); }
    if (glowB) { glowB.box(null, x - .13, y + .74, z - .13, x + .13, y + 1.01, z + .13, [1, 1, 1]); glowB.box(null, x - .07, y, z - .07, x + .07, y + .75, z + .07, [1, 1, 1]); } else HSR.L.push([x, y, z, 1, e.hurtTime > 0 ? [1.5, .55, .55] : HSR.C]);
    return true;
  },
};
// 블록 모드는 3인칭: 피뢰침이 된 내 모습이 보이게 (두더지본찬과 같은 방식)
CAM_HOOKS.push((eye, yaw, pitch, alpha) => {
  const p = G.me; if (!p || p.job !== 'hideseek' || !p.alive || p.spectator || G.winCut || G.cut || !SK.hsMask(p)) return null;
  const pi = clamp(pitch, -.5, 1.4), h = { x: lerp(p.px, p.x, alpha), y: lerp(p.py, p.y, alpha) + 1.35, z: lerp(p.pz, p.z, alpha) }, d = lookVec(yaw, pi), dir = { x: -d.x, y: -d.y, z: -d.z }, w = G.world.ray(h, dir, 4.5), L = w ? Math.max(.4, w.t - .2) : 4.5;
  return { eye: { x: h.x + dir.x * L, y: h.y + dir.y * L, z: h.z + dir.z * L }, yaw, pitch: pi, self: true };
});
// 피뢰침 그리기: 바닐라 lightning_rod 모델 (4×4×4 머리 + 2×12×2 막대), 그림은 리소스팩 block/lightning_rod · 없으면 그린 구리색
const HSR = {
  L: [], C: [1.05, 1.05, 1.05], bt: null, T: null, B: undefined,
  tex() {
    const B = (PACK.on && PACK.data && PACK.data.itex && PACK.data.itex['block/lightning_rod']) || 0; if (this.B === B) return this.T; this.B = B;
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'), up = () => { if (this.T) R.gfx.gl.deleteTexture(this.T); this.T = R.gfx.makeTex(cv); R.gfx.bind(); }, px = (c, ...L) => { g.fillStyle = c; for (const r of L) g.fillRect(...r); };
    px('#c06b4f', [0, 0, 4, 4], [0, 4, 2, 12]); px('#e79270', [0, 0, 3, 1], [0, 0, 1, 3], [0, 4, 1, 7], [0, 13, 1, 2]); px('#9a523b', [3, 1, 1, 3], [1, 3, 3, 1], [1, 6, 1, 10]); px('#d98465', [1, 1, 1, 1]); up();
    if (B) createImageBitmap(B).then(im => { if (this.B !== B) return; g.clearRect(0, 0, 16, 16); g.drawImage(im, 0, 0, 16, 16); up(); }, () => { }); return this.T;
  },
  rod(b, x, y, z, k, c) { // k = 솟은 정도 0~1
    const f = (i, u0, v0, u1, v1) => { const s = BOX_S[i]; b._f(i, u0 / 16, v0 / 16, u1 / 16, v1 / 16, c[0] * s, c[1] * s, c[2] * s, 1); }, y0 = y - (1 - k);
    b._c(null, x - .125, y0 + .75, z - .125, x + .125, y0 + 1, z + .125); for (let i = 0; i < 6; i++) f(i, 0, 0, 4, 4);
    b._c(null, x - .0625, y0, z - .0625, x + .0625, y0 + .75, z + .0625); for (let i = 0; i < 4; i++) f(i, 0, 4, 2, 16);
  },
};
// 다 솟은 피뢰침은 GPU에 한 번만 올려 두고 그대로 그림 (한도가 없어서 몇천 개여도 안 느려지게): 목록이 바뀌거나 솟던 것이 다 솟으면 다시 올림
HSR.S = { src: null, t: 0, at: 0, dyn: [], g: [], n: 0 };
HSR.still = now => {
  const S = HSR.S; if (S.src === G.rods && now >= S.t && now < S.at) return S; const gl = R.gfx.gl, q = HSR.bt; S.src = G.rods; S.t = now; S.at = Infinity; S.dyn = []; S.n = 0; q.reset();
  const put = () => { if (!q.ni) return; const g = S.g[S.n] || (S.g[S.n] = { vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0 }); S.n++; g.n = q.ni; gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferData(gl.ARRAY_BUFFER, q.v.subarray(0, q.nv * 9), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q.i.subarray(0, q.ni), gl.STATIC_DRAW); q.reset(); };
  for (const r of G.rods) { if (r.z0 !== undefined || now < r.t0 + 3) { S.dyn.push(r); if (r.z0 === undefined) S.at = S.at === Infinity ? r.t0 + 3 : Math.max(S.at, r.t0 + 3); continue; } if (q.nv > q.cap - 160) put(); HSR.rod(q, r.x, r.y, r.z, 1, HSR.C); } put(); return S;
};
DRAW_HOOKS.push((b, alpha) => {
  const L = HSR.L, now = G.tick + alpha, e = R.cam.eye; if (!G.rods.length && !L.length) return; const q = HSR.bt || (HSR.bt = new Batch(9000)), t = HSR.tex(), S = HSR.still(now), gl = R.gfx.gl;
  for (const r of S.dyn) { if (now < r.t0 || Math.hypot(r.x - e.x, r.z - e.z) > 110) continue; const w = r.z0 !== undefined, f = w && Math.floor(now * .8 + r.x) % 2; L.push([r.x, r.y, r.z, clamp((now - r.t0) / 3, 0, 1), w ? f ? [2.1, 2.1, 2.6] : [1.4, 1.4, 1.7] : HSR.C]); }
  q.reset(); R.gfx.bind(t);
  for (let i = 0; i < S.n; i++) { const g = S.g[i]; gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); R.gfx.bindAttr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
  for (const r of L) { if (q.nv > q.cap - 160) { R.gfx.drawBatch(q); q.reset(); } HSR.rod(q, ...r); } R.gfx.drawBatch(q); q.reset(); R.gfx.bind(); L.length = 0;
});
// 번개: 하늘에서 피뢰침 머리까지 꺾은 줄기 (얇은 흰 심 + 푸른 빛, 십자로 겹친 판 두 장), 0.5초 동안 깜빡이며 사라짐
DRAW_T.push(alpha => {
  const uv = tUV(0), A = [1, .55, 1, .7, .9, .45, .6, .3, .15, .05];
  for (const z of G.zaps) {
    const age = G.tick + alpha - z.t0; if (age < 0 || age >= 10) continue; const a = A[Math.floor(age)], N = G.zaps.length > 100 ? 2 : G.zaps.length > 45 ? 4 : G.zaps.length > 15 ? 6 : 9, H = 26, rnd = i => { const v = Math.sin((z.s + i * 12.9898 + (age > 3 ? 7 : 0)) * 78.233) * 43758.5453; return v - Math.floor(v) - .5; };
    let px = z.x, py = z.y + .95, pz = z.z;
    for (let i = 1; i <= N; i++) {
      const s = i < N ? 1.5 + i * .18 : 0, x = z.x + rnd(i) * s, y = z.y + .95 + H * i / N, w = z.z + rnd(i + 50) * s;
      for (const [r, c, k] of [[.19, [.45, .6, 1], .3], [.055, [1, 1, 1], 1]]) for (const [ox, oz] of [[r, 0], [0, r]]) {
        const p = [[px - ox, py, pz - oz], [px + ox, py, pz + oz], [x + ox, y, w + oz], [x - ox, y, w - oz]]; R.bt.quad(p[0], p[1], p[2], p[3], uv, c, a * k); R.bt.quad(p[1], p[0], p[3], p[2], uv, c, a * k);
      }
      px = x; py = y; pz = w;
    }
    if (age < 4) { const g = .9 + age * .5, h = z.y + .04, p = [[z.x - g, h, z.z + g], [z.x + g, h, z.z + g], [z.x + g, h, z.z - g], [z.x - g, h, z.z - g]]; R.bt.quad(...p, uv, [.75, .85, 1], .35 * (1 - age / 4)); } // 바닥이 번쩍
  }
});

BOT_JOB.hideseek = (b, I, ai, t, dist, r) => {
  const rods = SK.hsRods(b);
  if (SK.hsMode(b) === 'seek') {
    if (dist < 13 && r < .15 && b.cdLeft('hs_curse') <= 0) { botUse(b, 'hs_curse'); return; }
    if (r > .9 && b.cdLeft('hs_find') <= 0 && otherPlayers(b).some(q => SK.hsMask(q))) { botUse(b, 'hs_find'); return; }
    if (dist < 7 && r < .12 && b.cdLeft('hs_swap') <= 0 && b.cdLeft('hs_zap') <= 0 && b.cdLeft('hs_scatter') <= 0) { botUse(b, 'hs_swap'); ai.hsT = ai.t; } // 피뢰침을 뿌리고 번개를 떨어뜨릴 수 있을 때만
    return;
  }
  const a = ai.t - (ai.hsT || 0);
  if (a > 8 && b.cdLeft('hs_scatter') <= 0 && b.cdLeft('hs_zap') <= 0 && rods.length < 8) botUse(b, 'hs_scatter');
  else if (a > 20 && b.cdLeft('hs_zap') <= 0 && rods.some(q => Math.hypot(q.x - t.x, q.z - t.z) < SK.HS_HIT_R)) botUse(b, 'hs_zap');
  else if (r < .1 && dist > 2 && b.cdLeft('hs_rod') <= 0 && b.onGround && rods.length < 24) botUse(b, 'hs_rod');
  if (b.cdLeft('hs_swap') <= 0 && (a > 140 || (b.cdLeft('hs_zap') > 0 && !rods.length))) botUse(b, 'hs_swap');
};

// ===================== 테마곡 (HS_MUS) =====================
// 사용자가 준 미디(HS_SONG, tools/mkmidi.py)를 게임 안에서 연주해 한 곡으로 굽고 이 직업을 고른 사람 자리에서 되풀이해 튼다 (G.dogLoops → frame).
// 언제: 숨바꼭질이 게임에 처음 나타난 순간(T0) 곡 처음부터, 모두가 T0 기준으로 같은 부분을 들음. 아무도 없으면 멈추고, 다시 생기면 T0를 새로 정해 처음부터 (사용자 요청)
// 되풀이 (사용자 요청): 인트로(0~IN초, 악기 하나만)는 처음 한 번만, 끝나면 드럼이 들어오는 IN초부터. 이음매: 곡 끝 뒤에 메인 첫 X초를 끝 음의 여운과 겹쳐 더 굽고, 여운이 다 사라진 IN+X초 ↔ 끝+X초에서 이음
//   T0는 숨바꼭질인 사람이 정함: 이미 있던 숨바꼭질 것을 이어받고, 없으면 지금. presence ht = T0부터 지난 시간(ms, 기기마다 시계가 달라서) → Remote.hsT = 내 시계로 바꾼 T0
// 악기 = 소리 블록 소리(리소스팩) — 없으면 비슷한 합성음(syn), 후렴 가락(C6 A♭5 G5 …, lead)은 chang.mp3 를 사운드폰트처럼 씀: 한 샘플을 음마다 음정을 바꿔 치고, 길게 누르면 가운데를 되풀이해 이어짐 (음마다 한 번씩 그대로 트는 방식은 사용자가 들어 보고 이걸로 되돌림)
const HS_MUS = {
  RANGE: 40, VOL: .75, UP: 1.7, IN: 8, X: 2, ver: 0, have: '', want: '', wn: 0, wait: 0, busy: false, my: null, t0: null, w0: 0, n: 0,
  // 이름: [소리(PACK_SFX), 원래 음(재생 속도 1일 때의 미디 음), 크기, 끝나고 여운(초), 몇 옥타브 옮길지]
  INS: { arp: ['pling', 66, .34, .25], riff: ['nbit', 66, .22, .06], long: ['nflute', 78, .24, .1], stab: ['nharp', 66, .15, .2], pedal: ['nguitar', 54, .16, .1], lead: ['chang', 84, .54, .07], bass1: ['bass', 42, .6, .1], bass2: ['bass', 42, .42, .15] },
  // 드럼: 미디 음 → [소리, 재생 속도, 크기]
  DR: { 35: ['nbd', 1, .7], 36: ['nbd', 1.05, .8], 37: ['hat', .8, .22], 38: ['nsnare', 1, .5], 41: ['nbd', 1.5, .45], 42: ['hat', 1.5, .2], 44: ['hat', 1.7, .16] },
  KEYS: ['pling', 'nbit', 'nflute', 'nharp', 'nguitar', 'bass', 'nbd', 'nsnare', 'hat'],
  // T0 맞추기 (매 프레임 + presence를 보낼 때): this.t0 = 지금 곡의 시작 시각(performance.now 기준, null = 숨바꼭질이 없음), this.my = 내가 알리는 것 (나 · 봇이 숨바꼭질일 때)
  sync() {
    const on = G.phase === 'game', now = performance.now(); let t = null; if (on) for (const r of G.remotes.values()) if (r.ph === 'game' && r.job === 'hideseek' && !r.spectator && r.hsT != null && (t === null || r.hsT < t)) t = r.hsT;
    if (!on || ![G.me, ...G.bots].some(q => q && q.job === 'hideseek' && !q.spectator)) { this.my = null; this.w0 = 0; }
    else if (t !== null && (this.my === null || t < this.my)) this.my = t; // 먼저 있던 사람의 노래를 이어서
    else if (this.my === null) { this.w0 = this.w0 || now; if (this.ver || now - this.w0 > 6000) this.my = now; } // 노래가 아직 안 구워졌으면 다 될 때까지 잠깐 기다렸다가 시작 (앞부분이 잘리지 않게)
    this.t0 = this.my === null ? t : this.my; return this.my === null ? undefined : Math.round(now - this.my);
  },
  heard(r, ms) { if (typeof ms !== 'number') { r.hsT = null; return; } const t = performance.now() - ms; if (r.hsT == null || t < r.hsT || t - r.hsT > 1500) r.hsT = t; }, // presence를 받음 (Remote.upd): 늦게 온 만큼 T0가 뒤로 밀려 보이므로 가장 이른 값이 가장 정확함
  soon() { return [G.me, ...G.bots, ...G.remotes.values()].some(q => q && q.job === 'hideseek') || (G.phase !== 'game' && UI.job === 'hideseek'); }, // 로비에서 고르기만 해도 미리 구워 둠 → 들어가자마자 나옴
  frame() {
    const demo = DEMO._in; if (!demo && !R.replay) this.sync(); if (!AU.ctx) return; if (this.soon()) this.prep();
    if (G.phase !== 'game' || !G.camPos || !this.ver || (!demo && this.t0 === null)) return; let p = null, d = 1e9, sum = 0; const K = e => clamp(1 - e / this.RANGE, 0, 1); for (const q of G.players()) if (q.job === 'hideseek' && !q.spectator) { const e = dist3(q, G.camPos); sum += K(e); if (e < d) { d = e; p = q; } }
    if (!p) return;
    // 여러 명이면 다 같이 같은 노래 (사용자 요청): 소리는 가장 가까운 사람 자리 · 크기에서 나고, 40칸 안의 다른 사람마다 가까운 만큼 더 커짐(둘이 붙어 있으면 1.35배, 최대 UP배). 따로 틀면 몇 ms씩 어긋나 울려서 하나로 틂
    const k = K(d), up = Math.min(this.UP, 1 + .35 * (sum - k)), a = this.IN + this.X, b = HS_SONG.len + this.X; // posLoop가 거리로 한 번 더 줄여서 제곱으로 작아짐: 10칸 56% · 20칸 25% · 30칸 6%
    const s = (performance.now() - this.t0) / 1000, at = demo ? 32 : s < .15 ? 0 : s < b ? s : a + (s - a) % (b - a), id = () => 'hs' + this.ver + (demo ? 'd' : '_' + this.n), now = demo ? null : AU.loopPos(id());
    if (now !== null && AU.ctx.state === 'running') { const e = Math.abs(now - at); if ((now >= a && at >= a ? Math.min(e, b - a - e) : e) > .35) this.n++; } // 어긋남(T0가 바뀜 · 앱을 내렸다 옴): 맞는 자리에서 다시 틂
    AU.posLoop(id(), 'hs_song', { x: p.x, y: p.y + 1, z: p.z }, this.RANGE, this.VOL * k * up * (demo ? .6 : 1), at, [a, b]);
  },
  // 쓸 수 있는 소리가 바뀌면(리소스팩을 받음 · 끔) 다시 구움. 소리가 하나씩 풀리는 중이면 잠깐 기다림
  prep() {
    if (this.busy) return; if (!AU.buf.chang && ++this.wait < 500) return; const w = this.KEYS.filter(k => this.pack(k)).join() + (AU.buf.chang ? '+' : '');
    if (w !== this.want) { this.want = w; this.wn = 0; } if (w === this.have || (++this.wn < 40 && (this.ver || G.phase !== 'game'))) return;
    this.busy = true; this.bake().then(b => { AU.buf.hs_song = b; this.ver++; }, e => console.warn('hideseek song', e)).then(() => { this.have = w; this.busy = false; });
  },
  pack(k) { const L = PACK.on && PACK.bufs[k]; return L && L.length ? L[0] : null; },
  *notes(k) { const s = atob(HS_SONG.t[k]); let t = 0; for (let i = 0; i < s.length; i += 4) { t += s.charCodeAt(i); const n = s.charCodeAt(i + 1); if (n) yield [t * HS_SONG.u, n, s.charCodeAt(i + 2) * HS_SONG.d, s.charCodeAt(i + 3)]; } },
  *play(k) { for (const q of this.notes(k)) { yield q; if (q[0] >= this.IN && q[0] < this.IN + this.X) yield [q[0] + HS_SONG.len - this.IN, q[1], q[2], q[3]]; } }, // 곡 끝 뒤에 메인 첫 X초를 한 번 더
  // 한 곡으로 섞기: 음표마다 소리를 재생 속도에 맞춰 늘이고 줄여서 더함 (8ms마다 쉬어서 화면이 안 끊김). 오디오 노드로 하면 음표가 3천 개라 15초 넘게 걸림
  async bake(only) {
    const sr = 32000, n = Math.round((HS_SONG.len + this.X + .1) * sr), out = new Float32Array(n), C = {}, get = k => C[k] || (C[k] = this.sample(k)); let last = performance.now();
    const rest = async () => { if (performance.now() - last > 8) { await new Promise(r => setTimeout(r, 0)); last = performance.now(); } };
    const hit = (S, t, rate, dur, g, rel, bend) => {
      const x = S.x, m = x.length - 1, st = rate * (S.r || 1) * S.sr / sr, a = Math.floor(t * sr), d = Math.floor(dur * sr), e = Math.min(n - a, d + Math.floor(rel * sr)), G0 = g * S.g, l1 = S.l1 || 0, L = l1 - S.l0; let p = 0, v = st, b = 0;
      for (let i = 0; i < e; i++) {
        if (bend && !(i & 31)) { const u = i / sr; while (b < bend.length - 1 && bend[b + 1][0] <= u) b++; const q = bend[b], w = bend[b + 1]; v = st * 2 ** ((w ? q[1] + (w[1] - q[1]) * (u - q[0]) / (w[0] - q[0]) : q[1]) / 12); }
        if (l1) { while (p >= l1) p -= L; } else if (p >= m) break;
        const k = p | 0; out[a + i] += (x[k] + (x[k + 1] - x[k]) * (p - k)) * (i < d ? G0 : G0 * (1 - (i - d) / (e - d))); p += v;
      }
    };
    for (const k in this.INS) if (!only || only.includes(k)) { const [snd, base, g, rel] = this.INS[k], S = get(snd); for (const [t, m, d, v] of this.play(k)) { hit(S, t, 2 ** ((m - base) / 12), Math.max(.1, d - .01), g * (k === 'lead' ? 1 : v / 100), rel, k === 'lead' && v ? HS_SONG.bend[v] : null); await rest(); } }
    if (!only || only.includes('drum')) for (const [t, m, , v] of this.play('drum')) { const D = this.DR[m]; if (D) hit(get(D[0]), t, D[1], .25, D[2] * v / 105, .1); await rest(); }
    if (only) { const b = AU.ctx.createBuffer(1, n, sr); b.getChannelData(0).set(out); return b; } // 악기 하나만 (확인용)
    // 큰 소리를 눌러 고르게 (컴프레서)
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(1, n, sr), b0 = oc.createBuffer(1, n, sr), s = oc.createBufferSource(), c = oc.createDynamicsCompressor(); b0.getChannelData(0).set(out);
    s.buffer = b0; c.threshold.value = -12; c.ratio.value = 3; c.attack.value = .004; c.release.value = .16; s.connect(c); c.connect(oc.destination); s.start();
    const b = await new Promise((ok, no) => { oc.oncomplete = e => ok(e.renderedBuffer); const p = oc.startRendering(); if (p && p.then) p.then(ok, no); });
    const x = b.getChannelData(0); let pk = 0, q = 0; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); if (v > pk) pk = v; q += v * v; } const m = Math.min(.95 / (pk || 1), .13 / (Math.sqrt(q / n) || 1)); for (let i = 0; i < n; i++) x[i] *= m; for (let i = 0; i < 200; i++) x[n - 1 - i] *= i / 200;
    return b;
  },
  // 악기 하나: { x 소리, sr 표본 속도, g 크기를 고르게 맞추는 배수, r 음정 보정, l0 · l1 되풀이할 구간(표본) }
  sample(k) {
    const src = k === 'chang' ? AU.buf.chang : this.pack(k), S = src ? k === 'chang' ? this.chang(src) : { x: src.getChannelData(0), sr: src.sampleRate } : this.syn(k);
    const x = S.x, w = Math.floor(S.sr * .05); let m = 0; for (let i = 0; i + w <= x.length; i += w >> 1) { let q = 0; for (let j = i; j < i + w; j++) q += x[j] * x[j]; m = Math.max(m, q / w); } S.g = .3 / (Math.sqrt(m) || 1); return S;
  },
  // 창 → 사운드폰트 악기: 앞의 '챠' 0.2초를 빼고(음이 올라가는 중이라) C6에 자리 잡은 소리를 씀. 뒤쪽은 크기를 고르게 펴고 이음매를 겹쳐 녹여서 되풀이
  chang(src) {
    const sr = src.sampleRate, A = src.getChannelData(0), a = Math.floor(.2 * sr), n = Math.min(A.length - a, Math.floor(.4 * sr)), x = new Float32Array(n), w = Math.floor(.03 * sr); for (let i = 0; i < n; i++) x[i] = A[a + i];
    const env = new Float32Array(n); let q = 0; for (let i = -w; i < n; i++) { if (i + w < n) q += x[i + w] ** 2; if (i - w > 0) q -= x[i - w - 1] ** 2; if (i >= 0) env[i] = Math.sqrt(Math.max(1e-9, q / (Math.min(n, i + w + 1) - Math.max(0, i - w)))); }
    const ref = env[Math.floor(.05 * sr)]; for (let i = 0; i < n; i++) { const k = clamp((i / sr - .03) / .04, 0, 1); x[i] *= lerp(1, clamp(ref / env[i], .3, 3), k); }
    const l0 = Math.floor(.11 * sr), f = Math.floor(.025 * sr); let best = 0, bs = -1e9; for (let L = Math.floor(.17 * sr); L < Math.floor(.2 * sr); L++) { let c = 0; for (let i = 0; i < f; i += 2) c += x[l0 + i] * x[l0 + L + i]; if (c > bs) { bs = c; best = L; } } // 물결이 가장 잘 맞는 길이
    const l1 = l0 + best; for (let i = 0; i < f; i++) { const k = i / f; x[l1 - f + i] = x[l1 - f + i] * (1 - k) + x[l0 - f + i] * k; } for (let i = 0; i < 200; i++) x[i] *= i / 200;
    return { x: x.subarray(0, l1 + 2), sr, r: 1046.5 / 1053, l0, l1 };
  },
  // 리소스팩이 없을 때의 악기 (소리 블록처럼 짧게 튕기는 소리)
  syn(k) {
    const sr = 32000, T = { nbd: .22, nsnare: .2, hat: .06, nflute: 1.1, chang: .6 }[k] || .9, n = Math.floor(sr * T), x = new Float32Array(n); let ph = 0, lp = 0;
    const base = (Object.values(this.INS).find(v => v[0] === k) || [0, 66])[1], f = 440 * 2 ** ((base - 69) / 12), H = { pling: [1, .5, .3, .12], nbit: [1, 0, .33, 0, .2, 0, .14], nflute: [1, .18, .06], nharp: [1, .35, .1], nguitar: [1, .6, .4, .25, .15], bass: [1, .7, .35, .15], chang: [1, .6, .4, .2] }[k], dk = { pling: 4.5, nbit: 6, nflute: .8, nharp: 4, nguitar: 6, bass: 4.5, chang: 2 }[k];
    for (let i = 0; i < n; i++) {
      const t = i / sr, z = Math.random() * 2 - 1;
      if (k === 'nbd') { ph += (45 + 110 * Math.exp(-t * 32)) / sr; x[i] = Math.sin(ph * 6.2832) * Math.exp(-t * 14); }
      else if (k === 'nsnare') x[i] = (z * .8 + Math.sin(t * 6.2832 * 185) * .5) * Math.exp(-t * 22);
      else if (k === 'hat') { x[i] = (z - lp) * Math.exp(-t * 75); lp = z; }
      else { let v = 0; for (let h = 0; h < H.length; h++) if (H[h]) v += H[h] * Math.sin(t * 6.2832 * f * (h + 1)); x[i] = v * Math.exp(-t * dk) * Math.min(1, t / (k === 'nflute' ? .03 : .003)) * Math.min(1, (T - t) / .03); }
    }
    return { x, sr };
  },
};
