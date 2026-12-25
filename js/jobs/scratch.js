// ===================== 스크래치 (scratch) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB · 그리기 → SCR (DRAW_T)
// 코드 블록(재화)으로 프리셋의 블록을 하나씩 채우고, 초록 깃발을 누르면 고양이(MOBT.cat)가 그 스크립트를 위에서부터 한 블록씩 실행한다.
//   고양이는 진짜 스크래치처럼 융통성이 없음: '쪽 보기'는 그 순간의 방향만 보고, 블록마다 걸리는 시간이 있고, 용암에도 들어감 (사용자와 정한 규칙)
// 만든 상태는 p.sc (Player.giveKit 에서 지움, 죽어도 남음 · 고양이를 불러 둔 채로 죽으면 SK.scReset 이 처음 상태로): { pre 프리셋, n 넣은 블록 수, sp 붙인 특수 블록, tb 터보 준비, tc 터보 충전, w 다음 공짜 블록까지, nt 창 옆 메모, va 프리셋마다 지금 바리에이션 번호 (부활할 때마다 새로 뽑음) }
// 고양이 한 마리의 실행 상태는 m.sc (주인 쪽 클라이언트에만), 모두에게 보이는 모습은 m.ex = [모양, 실행 중인 블록, 크기, 플래그, 체력 비율] (presence 의 몹 배열 끝, 09_game)
SOUNDS.sc_meow = 'sounds/jobs/scratch/meow.mp3'; SOUNDS.sc_boom = 'sounds/jobs/scratch/laser_boom.mp3'; // 사용자가 보낸 스프라이트의 Meow · 레이저 폭발 소리 (그림은 js/data/scratch_boom.js)

const SC_C = { motion: '#4C97FF', looks: '#9966FF', sound: '#CF63CF', event: '#FFBF00', control: '#FFAB19', my: '#FF6680' }; // 스크래치 3.0 블록 색
// 블록: n 짧은 이름(핫바 위) · t 고양이 머리 위 글(괄호 = 흰 칸) · d 넣을 때 설명
const SC_B = {
  move: { n: '움직이기', c: 'motion', t: '(10) 만큼 움직이기', d: '보는 쪽으로 달려가요' },
  claw: { n: '할퀴기', c: 'my', t: '할퀴기', d: '앞을 할퀴어요' },
  loop: { n: '반복하기', c: 'control', t: '(5) 번 반복하기', d: '안에 든 블록을 되풀이해요' },
  point: { n: '적 쪽 보기', c: 'motion', t: '(적) 쪽 보기', d: '가까운 적 쪽으로 돌아서요' },
  meow: { n: '야옹', c: 'sound', t: '(야옹) 재생하기', d: '주위 적을 밀치고 1.5초 동안 느리게 해요' },
  hide: { n: '숨기기', c: 'looks', t: '숨기기', d: '적에게 거의 안 보여요' },
  grow: { n: '크기 키우기', c: 'looks', t: '크기를 (10) 만큼 바꾸기', d: '더 크고 세져요' },
  clone: { n: '복제하기', c: 'control', t: '(나 자신) 복제하기', d: '체력을 나눠 가진 분신이 생겨요' },
  signal: { n: '신호 보내기', c: 'event', t: '(공격) 신호 보내기', d: '분신들이 같은 적에게 한꺼번에 덤벼요' },
  rep: { n: '10번 할퀴기', c: 'my', t: '(10) 번 할퀴기', d: '주위를 열 번 할퀴어요' },
  glide: { n: '미끄러지기', c: 'motion', t: '(1) 초 동안 미끄러지기', d: '적이 있던 자리로 날아가요' },
  stop: { n: '멈추기', c: 'control', t: '멈추기 (모두)', d: '' },
  laser: { n: '레이저 쏘기', c: 'my', t: '(레이저) 쏘기', d: '모았다가 쏴서 맞은 자리를 터뜨려요' },
  jump: { n: '뛰어오르기', c: 'motion', t: 'y좌표를 (10) 만큼 바꾸기', d: '폴짝 뛰어서 공격을 피해요' },
  leap: { n: '덮치기', c: 'motion', t: '(적) 위로 뛰어들기', d: '적이 있던 자리로 뛰어올라 내려찍어요' },
};
const SC_ID = Object.keys(SC_B); // 네트워크로 보내는 번호 = 이 순서 (뒤에만 추가)
// 프리셋마다 바리에이션(va) 3개: 부활할 때마다 하나씩 랜덤으로 바뀜 (사용자 요청, SK.scRoll). 지금 것은 SK.scP(c)
//   vn 바리에이션 이름 · add = 스크립트 = 코드 블록으로 채우는 순서 (사용자 요청: 늘 위에서 아래로, 반복하기는 마지막에 전체를 감쌈) · init = 반복에 안 들어가는 맨 앞 블록 · cl 할퀴기 피해(기본 4) · rn 반복 횟수(기본 SK.SC_N)
//   tn = 프리셋 바꿀 때 나에게 나는 소리 [틱, 소리, 반음, 크기]: 모두 같은 '틱' + 프리셋마다 다른 가락 (추적 = 두 걸음 · 분신 = 셋으로 늘어남 · 레이저 = 삐융)
const SC_PRE = [
  { k: 'chase', n: '추적', ic: '🏃', tn: [[0, 'hat', 0, .9], [0, 'nxylo', 0, .6], [2, 'nxylo', 7, .6]], va: [
    { vn: '할퀴기', d: '적을 쫓아가 할퀴어요', cl: 5, add: ['point', 'move', 'claw', 'meow', 'loop'] },
    { vn: '덮치기', d: '뛰어들어 내려찍고 숨어요', rn: 4, add: ['point', 'leap', 'claw', 'hide', 'loop'] },
    { vn: '돌진', d: '느리게 만들고 날아가 부딪혀요', rn: 3, add: ['meow', 'glide', 'claw', 'jump', 'loop'] }] },
  { k: 'clone', n: '분신', ic: '👥', tn: [[0, 'hat', 0, .9], [0, 'nbell', 0, .45], [2, 'nbell', 4, .45], [4, 'nbell', 7, .5]], va: [
    { vn: '신호', d: '셋이 신호에 맞춰 덤벼요', rn: 3, init: ['clone'], add: ['clone', 'signal', 'move', 'claw', 'loop'] },
    { vn: '포위', d: '셋이 따로따로 쫓아가 할퀴어요', rn: 3, init: ['clone'], add: ['clone', 'point', 'move', 'claw', 'loop'] },
    { vn: '잠복', d: '숨은 셋이 차례로 날아들어요', rn: 3, init: ['clone'], add: ['clone', 'hide', 'glide', 'claw', 'loop'] }] },
  { k: 'laser', n: '레이저', ic: '💥', tn: [[0, 'hat', 0, .9], [0, 'nbit', 19, .4], [1, 'nbit', 12, .4], [2, 'nbit', 7, .4]], va: [
    { vn: '저격', d: '멀리서 쏘고 숨어요', add: ['point', 'laser', 'jump', 'hide', 'loop'] },
    { vn: '근접', d: '달려가 느리게 만들고 바로 앞에서 쏴요', rn: 3, add: ['point', 'move', 'meow', 'laser', 'loop'] },
    { vn: '거대', d: '쏠 때마다 몸과 폭발이 커져요', rn: 3, add: ['point', 'grow', 'laser', 'jump', 'loop'] }] },
];
for (const P of SC_PRE) P.va = P.va.map(v => Object.assign({ k: P.k, n: P.n, ic: P.ic }, v));
const SC_SP = { sc_clone: 'clone', sc_rep: 'rep', sc_grow: 'grow', sc_glide: 'glide' }; // 특수 블록 아이템 → 블록

JOBS.scratch = { name: '스크래치', icon: '🐱', desc: '미완성 직업 · 소환형 · 블록을 모아 코딩한 고양이가 대신 싸워요', kit: [['sc_cursor'], ['sc_flag'], ['sc_code', 3], ['sc_next'], ['sc_stop']], keep: [5, 6, 7, 8], wip: true,
  demo: ['sc_cursor', 'sc_flag', 'sc_code', 'sc_next', 'sc_stop'] };

Object.assign(ITEMS, {
  sc_cursor: { name: '마우스 커서', icon: '🖱️', dmg: 5, spd: 1.6, col: [.95, .95, .95], lore: '때리면 코드 블록을 얻어요', more: '끝까지 모은 공격으로 때리면 1개 · 처치하면 3개 · 가끔 특수 블록도 떨어져요' },
  sc_flag: { name: '초록 깃발', aim: true, icon: '🚩', use: 'skill', cd: 8, group: 'sc_flag', cast: 'scFlag', col: [.3, .75, .34], lore: '고양이를 불러 넣어 둔 블록대로 싸우게 해요', tags: ['⚔ 5', '❤️ 20'], more: '블록이 덜 모여도 실행돼요 · 다시 누르면 고양이가 바뀐 스크립트로 새로 시작해요 · 고양이가 쓰러지면 넣은 블록 절반이 바닥에 쏟아져요 · 고양이가 있을 때 내가 죽으면 블록이 모두 사라져요' },
  sc_code: { name: '코드 블록', icon: '🧩', use: 'skill', stack: true, consume: true, slot: 2, group: 'sc_code', cast: 'scPut', col: [.3, .59, 1], lore: '지금 프리셋에 다음 블록을 하나 넣어요', more: '5개를 다 넣으면 다음 깃발은 터보 모드 (5초 동안 두 배 속도) · 다 넣은 뒤에는 3개마다 터보 모드를 다시 충전해요 · 5초마다 1개씩 생겨요 (10개까지)' },
  sc_next: { name: '프리셋 바꾸기', icon: '🔀', use: 'skill', group: 'sc_next', cast: 'scNext', col: [.6, .4, 1], lore: '다음 프리셋으로 바꿔요 · 다음 깃발부터 적용돼요', more: '추적 · 분신 · 레이저 순서 · 웅크리고 쓰면 거꾸로 · 넣은 블록 개수는 그대로예요 · 부활할 때마다 프리셋의 스크립트가 바뀌어요' },
  sc_stop: { name: '정지 버튼', icon: '🛑', use: 'skill', cd: 14, group: 'sc_stop', cast: 'scStop', col: [.93, .35, .35], lore: '고양이와 주위 적을 1초 동안 멈춰요', tags: ['📏 주위 5칸'], more: '고양이 주위 3칸에 있는 적도 멈춰요' },
  // 특수 블록 (바닥에서 주움): 스크립트 맨 뒤에 붙임
  sc_clone: { name: '복제하기 블록', icon: '🟧', use: 'skill', stack: true, consume: true, slot: 5, group: 'sc_sp', cast: 'scAttach', col: [1, .67, .1], lore: '스크립트 맨 뒤에 붙이면 분신이 하나씩 늘어요', more: '고양이는 모두 5마리까지 · 분신은 체력을 나눠 가져요' },
  sc_rep: { name: '10번 할퀴기 블록', icon: '🟥', use: 'skill', stack: true, consume: true, slot: 6, group: 'sc_sp', cast: 'scAttach', col: [1, .4, .5], lore: '스크립트 맨 뒤에 붙이면 주위를 열 번 할퀴어요', tags: ['⚔ 3 × 5번'] },
  sc_grow: { name: '크기 키우기 블록', icon: '🟪', use: 'skill', stack: true, consume: true, slot: 7, group: 'sc_sp', cast: 'scAttach', col: [.6, .4, 1], lore: '스크립트 맨 뒤에 붙이면 점점 크고 세져요' },
  sc_glide: { name: '미끄러지기 블록', icon: '🟦', use: 'skill', stack: true, consume: true, slot: 8, group: 'sc_sp', cast: 'scAttach', col: [.3, .59, 1], lore: '스크립트 맨 뒤에 붙이면 적에게 날아가 부딪혀요', tags: ['⚔ 4'] },
});
for (const id of ['sc_code', 'sc_next', ...Object.keys(SC_SP)]) SK.AI_BASE.add(id); // Ai: 깃발(완성된 추적)과 정지 버튼만 훔칠 수 있음
// 마크에 없는 아이템 그림 (늘 이 그림)
ART.PIX.sc_cursor = { always: 1, P: { K: [30, 30, 36], W: [255, 255, 255] }, S: [
  '................', '...K............', '...KK...........', '...KWK..........', '...KWWK.........', '...KWWWK........', '...KWWWWK.......', '...KWWWWWK......',
  '...KWWWWWWK.....', '...KWWWWWWWK....', '...KWWWWWKKKK...', '...KWWKWWK......', '...KWK.KWWK.....', '...KK..KWWK.....', '...K....KWWK....', '.........KK.....'] };
ART.PIX.sc_flag = { always: 1, P: { D: [54, 122, 48], G: [76, 191, 86], L: [142, 226, 142] }, S: [
  '................', '..DD............', '..DDDDDDD....DD.', '..DLLLLLLDDDDGD.', '..DGGGGGGLLLLGD.', '..DGGGGGGGGGGGD.', '..DGGGGGGGGGGGD.', '..DGGGGGGGGGGGD.',
  '..DGGGGGGGGGGGD.', '..DDDDDDDGGGGGD.', '..DD.....DDDDDD.', '..DD............', '..DD............', '..DD............', '..DD............', '................'] };
{
  const blk = (B, D, L) => ({ always: 1, P: { B, D, L, W: [255, 255, 255] }, S: [ // 스크래치 블록 하나 (왼쪽 위 홈 · 왼쪽 아래 볼록)
    '................', '................', '................', '.DDDD...DDDDDDD.', 'DLLLLDDDLLLLLLLD', 'DBBBBBBBBBBBBBBD', 'DBWWWWWBWWWWBBBD', 'DBBBBBBBBBBBBBBD',
    'DBWWWBWWWWWBBBBD', 'DBBBBBBBBBBBBBBD', 'DBBBBBBBBBBBBBBD', '.DDDBBBBDDDDDDD.', '....DDDD........', '................', '................', '................'] });
  ART.PIX.sc_code = blk([76, 151, 255], [51, 115, 204], [140, 190, 255]); ART.PIX.sc_glide = blk([92, 177, 214], [46, 142, 184], [160, 216, 240]); ART.PIX.sc_clone = blk([255, 171, 25], [207, 139, 23], [255, 208, 128]);
  ART.PIX.sc_rep = blk([255, 102, 128], [204, 61, 94], [255, 170, 186]); ART.PIX.sc_grow = blk([153, 102, 255], [119, 77, 203], [192, 160, 255]);
}
ART.PIX.sc_next = { always: 1, P: { b: [51, 115, 204], B: [76, 151, 255], p: [119, 77, 203], P: [153, 102, 255], o: [207, 139, 23], O: [255, 171, 25], W: [255, 255, 255], K: [60, 60, 70] }, S: [
  '................', '.bbbbbbbbb......', '.bBBBBBBBb...K..', '.bBBBBBBBb..KWK.', '.bbbbbbbbb.KWWWK', '.pppppppppKKKWKK', '.pPPPPPPPPp.KWK.', '.pPPPPPPPPp.KWK.',
  '.ppppppppppKKWKK', '.ooooooooo.KWWWK', '.oOOOOOOOo..KWK.', '.oOOOOOOOo...K..', '.ooooooooo......', '................', '................', '................'] };
ART.PIX.sc_stop = { always: 1, P: { D: [184, 72, 72], R: [236, 89, 89], L: [255, 150, 150] }, S: [
  '................', '.....DDDDDD.....', '....DLLLLLLD....', '...DLRRRRRRRD...', '..DLRRRRRRRRRD..', '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.',
  '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.', '.DRRRRRRRRRRRRD.', '..DRRRRRRRRRRD..', '...DRRRRRRRRD...', '....DRRRRRRD....', '.....DDDDDD.....', '................'] };

Object.assign(SK.MCS, { // 마크식 능력 소리
  scflag: [[0, 'nbit', 0, .5], [2, 'nbit', 7, .5], [4, 'nbell', 12, .6]], scput: [[0, 'click', 0, .4], [0, 'nxylo', 0, .7]], scfull: [[0, 'nbell', 0, .6], [2, 'nbell', 4, .6], [4, 'nbell', 7, .6], [6, 'nbell', 12, .8]],
  scclaw: [[0, 'atk_weak', 5, .6]], scsig: [[0, 'nbell', 7, .7], [3, 'nbell', 7, .7]], scpop: [[0, 'pop', 0, .7]], scgrow: [[0, 'nflute', 0, .6], [2, 'nflute', 4, .6], [4, 'nflute', 7, .6]],
  scstop: [[0, 'bass', 0, 1], [0, 'nbit', -12, .6], [2, 'nbit', -17, .6]], scfall: [[0, 'nbit', 0, .5], [3, 'nbit', -3, .5], [6, 'nbit', -7, .6]], scbreak: [[0, 'glass', 5, .4]], scleap: [[0, 'toss', 3, .7]], scstomp: [[0, 'bass', 0, .9], [0, 'atk_weak', -5, .8]], sczap: [[0, 'nbit', 24, .6], [1, 'nbit', 19, .5], [2, 'nbit', 12, .4]],
});

// ---------- 스크립트 실행기: 블록 = (고양이 m, 상태 s, 주인 p, 이 블록을 시작한 뒤 지난 틱 a) → 끝났으면 true ----------
// s.mv = 이번 틱에 움직일 속도 (없으면 마찰로 멈춤), s.fly = 중력 없이
const SC_RUN = {
  move(m, s, p, a) {
    const f = lookVec(m.yaw, 0); s.mv = { x: f.x * .44, z: f.z * .44 }; if (!s.prog.includes('claw')) SK.scBody(m, s, p, 2); // (할퀴기를 넣기 전에는 몸통 박치기)
    if (a > 1 && SK.near(p, m.x, m.y + m.h / 2, m.z, .55 * s.g + .3).length) return true; // 몸이 부딪히면 멈춤
    return (s.wall && a > 5) || a >= 15;
  },
  claw(m, s, p, a) {
    const f = lookVec(m.yaw, 0); if (a === 0) { s.hid = 0; SK.mcs('scclaw', m); } if (a < 3) s.mv = { x: f.x * .26, z: f.z * .26 };
    if (a === 2) { SK.scClaw(m, s, p, s.cl * s.next); s.next = 1; } return a >= 6;
  },
  point(m, s, p, a) { if (a === 0) { const t = SK.scFoe(m, p); if (t) { const dx = t.x - m.x, dz = t.z - m.z; m.yaw = yawTo(dx, dz); s.pit = -Math.atan2(t.y + t.h * .5 - m.y - SK.SC_EYE * s.g, Math.hypot(dx, dz) || .1); } } return a >= 3; }, // 이 순간의 방향만 (pit = 레이저가 쓰는 위아래 각도)
  meow(m, s, p, a) {
    const y = m.y + m.h * .5; if (a === 0) { s.hid = 0; G.sound('sc_meow', m, 24, 1); }
    if (a % 3 === 0) SK.vfx(['r', m.x, y, m.z, (1 + a * .4) * s.g, [.81, .39, .81], 14 + a * 3]);
    if (a === 1) for (const t of SK.near(p, m.x, y, m.z, 3.4 * s.g)) { SK.scPush(m, t, .12, 0); if (t.kind !== 'mob') SK.effOn(t, 'slowness', 1, 1.5); } // 쫓아가기 좋게 살짝만 밀침
    return a >= 6;
  },
  hide(m, s, p, a) { if (a === 2) { G.fx('poof', m.x, m.y + .5, m.z); s.hid = 1; } return a >= 4; },
  grow(m, s, p, a) { if (a === 0) { SK.scGrow(m, s, Math.min(2.2, s.g * 1.35)); SK.mcs('scgrow', m); SK.vfx(['p', 'mcspell', m.x, m.y + .8, m.z, 8, [.6, .4, 1]]); } return a >= 7; },
  clone(m, s, p, a) { if (a === 3) SK.scSplit(m, s, p, s.pc < s.at ? 2 : 1); return a >= 7; },
  signal(m, s, p, a) { // 내 고양이 모두가 이 블록 다음부터 같이 시작
    if (a === 0) SK.mcs('scsig', m); if (a < 3) return false; const t = SK.scFoe(m, p);
    for (const c of SK.scCats(p)) { const q = c.sc; if (t) c.yaw = yawTo(t.x - c.x, t.z - c.z); q.next = 1.5; if (c !== m) { q.pc = s.pc + 1; q.t = 0; q.n = s.n; } SK.vfx(['p', 'mchappy', c.x, c.y + 1.3, c.z, 4]); }
    return true;
  },
  rep(m, s, p, a) { // 가까운 적에게 다가가며 열 번 (맞는 건 0.5초에 한 번)
    s.hid = 0; s.roll = 1; if (a % 5 === 0) { const t = SK.scFoe(m, p, 5); if (t) m.yaw = yawTo(t.x - m.x, t.z - m.z); s.near = !!t; SK.mcs('scclaw', m, a / 5 % 5); SK.scClaw(m, s, p, 3, true); }
    if (s.near) { const f = lookVec(m.yaw, 0); s.mv = { x: f.x * .22, z: f.z * .22 }; } return a >= 49;
  },
  laser(m, s, p, a) { // 소리 블록 음이 SC_BEAT 틱마다 세 번 난 다음 쏨 (사용자 요청): 셋째 음이 나기 전까지는 적을 계속 따라 겨누고, 셋째 음에서 그 자리에 고정 → 고정된 자리(s.ln)에서 터지니 그때 비키면 피하거나 덜 아픔
    const N = SK.SC_BEAT, v = G.tick < s.turbo ? 2 : 1, re = a === 0 || G.tick - s.lz > 2; s.lz = G.tick; if (a === 0) { s.hid = 0; s.tg = null; s.ln = SK.SC_RNG; s.az = lookVec(m.yaw, s.pit || 0); } // re = 처음이거나 정지 버튼에서 풀림 → 조준선을 다시 보냄
    if (a <= N * 2) {
      const o = s.tg; if (!o || !o.alive || isHid(o) || dist3(o, m) > SK.SC_RNG + 2) s.tg = SK.scFoe(m, p, SK.SC_RNG); const t = s.tg;
      if (t) { const dx = t.x - m.x, dy = t.y + t.h * .5 - m.y - SK.SC_EYE * s.g, dz = t.z - m.z, l = Math.hypot(dx, dy, dz) || 1; s.az = { x: dx / l, y: dy / l, z: dz / l }; m.yaw = yawTo(dx, dz); s.ln = Math.max(1, l - .5 * s.g); }
      if (a < N * 2 && (re || t !== o)) SK.scBeam(1, m, s, SK.scAim(m, s, p).q, Math.ceil((N * 2 - a) / v), t);
    }
    if (a % N === 0 && a < N * 3) G.emitAndApply({ k: 'jev', j: 'scratch', y: 'note', b: a / N, by: m.owner, t: s.tg ? s.tg.id : undefined, p: [r1(m.x), r1(m.y), r1(m.z)] });
    if (a >= N * 2 && a < N * 3 && (re || a === N * 2)) SK.scBeam(2, m, s, SK.scAim(m, s, p).q, Math.ceil((N * 3 - a) / v));
    if (a === N * 3) SK.scShoot(m, s, p); if (a === N * 3 || a === N * 3 + 1) { s.fr = 1; s.mv = { x: -s.az.x * .12, z: -s.az.z * .12 }; } return a >= N * 3 + 8;
  },
  leap(m, s, p, a) { // 적이 있던 자리로 포물선으로 뛰어올라(11틱) 내려찍음: 주위 2칸
    if (a === 0) { const t = SK.scFoe(m, p, 12); s.hid = 0; s.to = t ? { x: (t.x - m.x) / 11, y: (t.y - m.y) / 11, z: (t.z - m.z) / 11 } : null; if (t) { m.yaw = yawTo(t.x - m.x, t.z - m.z); SK.mcs('scleap', m); SK.vfx(['p', 'mccloud', m.x, m.y + .1, m.z, 5]); } }
    if (!s.to) return a >= 3; if (a < 11) { s.fly = 1; s.fr = 1; s.mv = { x: s.to.x, y: s.to.y + .65 * (1 - (2 * a + 1) / 11), z: s.to.z }; }
    if (a === 11) { SK.mcs('scstomp', m); SK.vfx(['r', m.x, m.y + .15, m.z, 2 * s.g, [.3, .59, 1], 22], ['p', 'mccloud', m.x, m.y + .1, m.z, 8]); for (const t of SK.near(p, m.x, m.y + .5, m.z, 2 * s.g + .2)) SK.scHit(m, s, p, t, 4, .3); }
    return a >= 14;
  },
  jump(m, s, p, a) { if (a === 0 && m.onGround) { m.vy = .62; SK.mcs('scpop', m, 7); SK.vfx(['p', 'mccloud', m.x, m.y + .1, m.z, 5]); } return a >= 9; },
  glide(m, s, p, a) {
    if (a === 0) { const t = SK.scFoe(m, p, 20); s.to = t ? { x: t.x, y: t.y + .2, z: t.z } : null; s.hid = 0; if (t) { m.yaw = yawTo(t.x - m.x, t.z - m.z); SK.mcs('toss', m); } } if (!s.to) return a >= 3;
    const n = Math.max(1, 14 - a), dx = s.to.x - m.x, dy = s.to.y - m.y, dz = s.to.z - m.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(1, l / n); s.mv = { x: dx / l * v, y: dy / l * v, z: dz / l * v }; s.fly = 1; SK.scBody(m, s, p, 4); return a >= 13;
  },
};

Object.assign(SK, {
  SC_N: 5, SC_LIFE: 900, SC_TURBO: 100, SC_MAX: 5, SC_CAP: 10, SC_FREE: 100, SC_LUCK: .08, SC_EYE: .85, SC_RNG: 26, SC_BOOM: 2.6, SC_BEAT: 8, SC_AIM: [0, 5, 12], // 반복 횟수 (바리에이션마다 다르면 rn, 블록의 숫자는 창에서 바꿔 씀) · 반복하는 고양이는 길어도 45초 · 터보 5초 · 분신까지 최대 마리 · 공짜 블록은 10개까지, 5초마다 · 때릴 때 특수 블록이 떨어질 확률 · 레이저가 나가는 높이 · 사거리 · 폭발 반지름 · 레이저 음 사이 틱 · 음 셋의 높이(반음)
  sc(p) { return p.sc || SK.scRoll(p.sc = { pre: 0, n: p.job === 'scratch' ? 0 : 5, sp: [], tb: false, tc: 0, w: SK.SC_FREE }); }, // (Ai가 훔친 깃발은 완성된 추적)
  scRoll(c) { c.va = SC_PRE.map((P, i) => { const o = c.va ? c.va[i] : -1; return choice(P.va.map((v, k) => k).filter(k => k !== o)); }); return c; }, // 프리셋마다 바리에이션을 새로 뽑음 (방금 것은 빼고)
  scP(c) { return SC_PRE[c.pre].va[c.va[c.pre]]; }, // 지금 프리셋의 지금 바리에이션
  scSig(c) { return c.pre + '|' + c.va + '|' + c.n + '|' + c.sp; }, // 스크립트가 바뀌었는지
  scCats(p) { return G.mobs.filter(m => m.type === 'cat' && m.owner === p.id && m.alive && m.sc); },
  scMine(t, p) { return t.type === 'cat' && (t.owner === p.id || G.sameTeam(t.owner, p.id)); }, // 우리 편 고양이는 겨냥하지 않음 (내 앞을 막아도 뒤의 적을 때림)
  scFoe(m, p, r = 28) { return nearestOf(m, otherPlayers(p).filter(t => dist3(t, m) < r)) || nearestOf(m, otherTargets(p).filter(t => dist3(t, m) < r)); },
  scReset(p) { // 고양이를 불러 둔 채로 죽음 (사용자 요청): 가진 블록 · 넣은 블록 · 붙인 특수 블록이 모두 사라지고 처음처럼 코드 블록만 새로 받음 (고른 프리셋은 그대로)
    for (const m of SK.scCats(p)) { m.alive = false; G.fx('poof', m.x, m.y + .5, m.z); } // 바로 부활해도 옛 고양이가 남지 않게
    const c = SK.sc(p), n = JOBS.scratch.kit.find(k => k[0] === 'sc_code')[1];
    for (let i = 0; i < 9; i++) { const s = p.inv[i]; if (s && (s.id === 'sc_code' || SC_SP[s.id])) p.inv[i] = null; }
    p.addItem('sc_code', n); Object.assign(c, { n: 0, sp: [], tb: false, tc: 0, w: SK.SC_FREE, nt: null, rs: n }); // rs: 부활할 때 알려 줌
  },
  scNote(c, k, h, x) { c.nt = { k, h, x, t: G.tick }; }, // 스크립트 창 옆 메모 (k = 가리키는 블록)
  scScript(c) { // 지금 스크립트: st 1 채움 · 2 다음에 들어갈 것 (그 뒤는 안 보임). k = 블록 자리 이름 (창에서 실행 중인 블록 찾기)
    const P = SK.scP(c), I = P.init || [], L = P.add.slice(0, c.n + 1).map((id, i) => ({ id, k: id, st: i < c.n ? 1 : 2 }));
    return { init: L.filter(b => I.includes(b.id)), loop: L.find(b => b.id === 'loop') || null, run: L.filter(b => b.id !== 'loop' && !I.includes(b.id)), sp: c.sp.map((id, i) => ({ id, k: 'sp' + i, st: 1 })) };
  },
  // ---------- 핫바 아이템 ----------
  scPut(p) {
    const c = SK.sc(p), P = SK.scP(c);
    if (c.n < 5) {
      const id = P.add[c.n++], B = SC_B[id]; SK.mcs('scput', p, c.n * 2 - 2); SK.scNote(c, id, B.n, B.d);
      if (c.n === 5) { c.tb = true; c.tc = 0; SK.mcs('scfull', p); SK.scNote(c, id, '스크립트 완성!', '다음 깃발은 ⚡ 터보 모드예요'); }
      return 'nocd';
    }
    if (c.tb) return p.fail('§c스크립트가 이미 완성됐어요 §7초록 깃발로 실행해요');
    if (++c.tc >= 3) { c.tb = true; c.tc = 0; SK.mcs('scfull', p); SK.scNote(c, null, '⚡ 충전 완료', '다음 깃발은 터보 모드예요'); } else { SK.mcs('scput', p, 10 + c.tc * 2); SK.scNote(c, null, '⚡ 터보 충전 ' + c.tc + '/3', '3개를 모으면 다시 터보 모드예요'); }
    return 'nocd';
  },
  scNext(p) { // 틱 + 프리셋마다 다른 짧은 가락 (나에게만). 빨리 넘기면 앞 가락의 남은 음은 안 나옴
    const c = SK.sc(p); c.pre = (c.pre + (p.sneaking ? SC_PRE.length - 1 : 1)) % SC_PRE.length; const P = SK.scP(c), n = c.nk = (c.nk || 0) + 1;
    if (p === G.me) for (const [t, k, st, v] of SC_PRE[c.pre].tn) { const f = () => { if (c.nk === n) AU.sfx(k, null, v, Math.pow(2, st / 12)); }; if (t) G.after(t, f); else f(); }
    SK.scNote(c, null, P.ic + ' ' + P.n + ' · ' + P.vn, P.d); return 'nocd';
  },
  scAttach(p, slot) {
    const c = SK.sc(p), id = SC_SP[slot.id]; if (c.sp.length >= 3) return p.fail('§c특수 블록은 3개까지 붙일 수 있어요');
    c.sp.push(id); SK.mcs('scput', p, 14); SK.scNote(c, 'sp' + (c.sp.length - 1), SC_B[id].n, SC_B[id].d); return 'nocd';
  },
  scFlag(p) {
    const c = SK.sc(p), P = SK.scP(c); if (!c.n && !c.sp.length) return p.fail('§c넣은 블록이 없어요 §7코드 블록을 먼저 넣어요');
    for (const m of SK.scCats(p)) { m.alive = false; G.fx('poof', m.x, m.y + .5, m.z); }
    const has = new Set(P.add.slice(0, c.n)), loop = has.has('loop'), S = SK.scScript(c), on = b => b.st === 1, init = S.init.filter(on), L = [...init, ...S.run.filter(on), ...S.sp], prog = L.map(b => b.id);
    const f = lookVec(p.yaw, 0), m = G.spawnMob('cat', p, p.x + f.x * 1.2, p.y + .1, p.z + f.z * 1.2); if (aabbBlocks(G.world, m, d => d.solid)) { m.x = m.px = p.x; m.z = m.pz = p.z; }
    m.yaw = p.yaw; m.life = loop ? SK.SC_LIFE : 600;
    m.sc = { job: p.job, P, t0: G.tick, prog, keys: L.map(b => b.k), sig: SK.scSig(c), at: init.length, loop, n: 0, pc: 0, t: 0, k: 1, g: 1, cl: P.cl || 4, rn: P.rn || SK.SC_N, next: 1, hitAt: {}, turbo: c.tb ? G.tick + SK.SC_TURBO : 0, wall: 0, walk: 0 };
    SK.scEx(m); G.fx('poof', m.x, m.y + .5, m.z); SK.mcs('scflag', p); if (c.tb) SK.vfx(['r', m.x, m.y + .1, m.z, 1.2, [1, .85, .2], 18, 'mccrit']);
    c.tb = false; c.nt = null; return true;
  },
  scStop(p) {
    const C = SK.scCats(p), L = otherPlayers(p).filter(t => dist3(t, p) <= 5 || C.some(m => dist3(t, m) <= 3)); if (!C.length && !L.length) return p.fail('§c멈출 고양이도 적도 없어요 §7적이 5칸 안에 있을 때 써요');
    for (const m of C) m.sc.pause = G.tick + 20; for (const t of L) SK.scStun(t, 20);
    SK.mcs('scstop', p); SK.vfx(['r', p.x, p.y + .2, p.z, 2.5, [.93, .35, .35], 24], ['r', p.x, p.y + .2, p.z, 5, [.93, .35, .35], 40]); if (L.length) p.actionbar('§c🛑 §f적 ' + L.length + '명을 멈췄어요'); return true;
  },
  scStun(t, n) { SK.vfx(['r', t.x, t.y + 1, t.z, .7, [.93, .35, .35], 14]); if (t.local) SK.scStunMe(t, n); else NET.emit({ k: 'jev', j: 'scratch', y: 'stun', t: t.id, n }); },
  scStunMe(t, n) { if (!t.alive || isHid(t) || G.tick - (t.spawnT || -99) < 4) return; t.st.stun = Math.max(t.st.stun || 0, G.tick + n); SK.title(t, '§c🛑 정지!', '§7' + Math.round(n / 2) / 10 + '초 동안 움직일 수 없어요'); },
  // ---------- 블록 얻기 · 떨어뜨리기 ----------
  scDrop(p, it, x, y, z) { G.spawnDrop(x, y, z, p, it); },
  scLuck(p, x, y, z) { SK.scDrop(p, choice(Object.keys(SC_SP)), x, y, z); },
  scPick(p, d) { // 바닥의 블록 (09_game step): 스크래치는 줍고, 적은 밟아서 없앰, 같은 팀은 그냥 지나감
    if (p.job === 'scratch') { if (!p.addItem(d.it, 1)) return false; p.actionbar('§b' + ITEMS[d.it].name + ' +1'); return true; }
    if (G.sameTeam(p.id, d.id.split(':b')[0])) return false; SK.mcs('scbreak', d); SK.vfx(['p', 'block', d.x, d.y + .2, d.z, 6, ITEMS[d.it].col]); p.actionbar('§7스크래치의 블록을 부쉈어요'); return true;
  },
  scFall(m) { // 고양이가 쓰러짐 (Mob.hurt): 넣은 블록 절반이 쏟아짐
    const p = G.entity(m.owner), s = m.sc; SK.mcs('scfall', m); if (!p || !s || s.clone || p.job !== 'scratch') return;
    const c = SK.sc(p), n = Math.ceil(c.n / 2), k = Math.ceil(c.sp.length / 2), out = [...Array(n).fill('sc_code')]; c.n -= n; c.tb = false; c.tc = 0;
    for (let i = 0; i < k; i++) { const id = c.sp.splice(randi(0, c.sp.length - 1), 1)[0]; out.push(Object.keys(SC_SP).find(q => SC_SP[q] === id)); }
    const o = s.gp || m, open = (x, z) => !SK.solid(x, o.y + .6, z) && [1, 2].some(d => SK.solid(x, o.y + .5 - d, z)); // 마지막으로 밟은 땅 위에 (용암에 빠졌으면 빠지기 직전 자리, 주울 수 있게)
    for (const it of out) { let x = o.x + rand(-.9, .9), z = o.z + rand(-.9, .9); if (!open(x, z)) { x = o.x; z = o.z; } SK.scDrop(p, it, x, o.y + .6, z); }
    p.actionbar('§c고양이가 쓰러졌어요 §f블록 ' + out.length + '개가 쏟아졌어요!');
  },
  // ---------- 고양이 ----------
  scHit(m, s, p, t, dmg, kb) {
    const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, a = dmg * s.k * (1 + (s.g - 1) * .6);
    G.damage(t, Math.round(a * 10) / 10, { type: 'mob', by: p.id, dx: dx / l, dz: dz / l, kbx: kb, fx: m.x, fz: m.z, mob: 1 });
  },
  scBody(m, s, p, dmg) { for (const t of SK.near(p, m.x, m.y + m.h / 2, m.z, .75 * s.g + .3)) { if (G.tick - (s.hitAt[t.id] ?? -99) < 10) continue; s.hitAt[t.id] = G.tick; SK.scHit(m, s, p, t, dmg, .3); } }, // 몸으로 부딪힘 (한 사람에게 0.5초마다)
  scClaw(m, s, p, dmg, all) {
    const f = lookVec(m.yaw, 0), y = m.y + m.h * .5; for (const t of SK.near(p, m.x, y, m.z, 1.9 * s.g + .3)) { const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz); if (!all && l > .6 && (dx * f.x + dz * f.z) / l < .2) continue; SK.scHit(m, s, p, t, dmg, .3); }
    s.fr = 1; SK.vfx(['p', 'sweep', m.x + f.x * .9 * s.g, y, m.z + f.z * .9 * s.g, s.g, m.yaw]);
  },
  scAim(m, s, p) { // 레이저가 지나가는 길: o 시작 · q 처음 닿은 적 / 벽 / 겨눈 자리
    const d = s.az, o = { x: m.x + d.x * .5 * s.g, y: m.y + SK.SC_EYE * s.g, z: m.z + d.z * .5 * s.g }, n = Math.min(s.ln, SK.SC_RNG), w = G.world.ray(o, d, n, B => B.solid); let l = w ? Math.max(0, w.t - .1) : n;
    for (const t of otherTargets(p)) { const h = rayAABB(o, d, t, l, .15 * s.g); if (h !== null) l = h; } return { o, q: { x: o.x + d.x * l, y: o.y + d.y * l, z: o.z + d.z * l } };
  },
  scBeam(a, m, s, q, n, t) { G.emitAndApply({ k: 'jev', j: 'scratch', y: 'beam', a, c: m.id, t: t ? t.id : undefined, by: m.owner, p: [m.x + s.az.x * .5 * s.g, m.y + SK.SC_EYE * s.g, m.z + s.az.z * .5 * s.g].map(r1), q: [q.x, q.y, q.z].map(r1), g: r1(s.g), n }); },
  // a: 1 따라 겨누는 조준선 (t = 겨눈 적, 모든 클라이언트가 고양이와 적의 지금 자리로 그림) · 2 고정된 조준선 · 0 발사
  scShoot(m, s, p) {
    const { q } = SK.scAim(m, s, p), r = SK.SC_BOOM * (1 + (s.g - 1) * .5); SK.scBeam(0, m, s, q, 0); SK.mcs('sczap', m); G.sound('sc_boom', q, 40, 1);
    for (const t of SK.near(p, q.x, q.y, q.z, r)) { // 가운데일수록 아픔
      const dx = t.x - q.x, dz = t.z - q.z, l = Math.hypot(dx, dz), f = clamp(1.15 - l / (r + .5), .4, 1), u = l > .3 ? { x: dx / l, z: dz / l } : s.az; G.damage(t, Math.round(5 * s.k * (1 + (s.g - 1) * .6) * s.next * f * 10) / 10, { type: 'mob', by: p.id, dx: u.x, dz: u.z, kbx: .7, fx: q.x - u.x, fz: q.z - u.z, mob: 1 });
    }
    s.next = 1;
  },
  scPush(m, t, s, up) { const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, o = { k: 'kb', t: t.id, dx: r1(dx / l), dz: r1(dz / l), s, up }; if (t.local) G.applyKb(t, o); else NET.emit(o); },
  scGrow(m, s, g) { const T = MOBT.cat, w = m.w, h = m.h; s.g = g; m.w = T.w * g; m.h = T.h * g; if (aabbBlocks(G.world, m, d => d.solid)) { m.w = w; m.h = h; } }, // 좁은 곳이면 몸 크기는 그대로 (그림만 커짐)
  scSplit(m, s, p, n) { // 복제: 남은 체력을 나눠 가짐
    n = Math.min(n, SK.SC_MAX - SK.scCats(p).length); if (n <= 0) return; m.hp = m.maxHp = Math.max(2, m.hp / (n + 1)); s.k = .7;
    for (let i = 0; i < n; i++) {
      const a = m.yaw + (n > 1 ? (i ? 1 : -1) : choice([-1, 1])) * 1.2, f = lookVec(a, 0), c = G.spawnMob('cat', p, m.x + f.x * .9, m.y + .1, m.z + f.z * .9); if (aabbBlocks(G.world, c, d => d.solid)) { c.x = c.px = m.x; c.z = c.pz = m.z; }
      c.sc = Object.assign({}, s, { clone: 1, pc: s.pc + 1, t: 0, hitAt: {}, lag: s.prog.includes('signal') ? 0 : 10 * (i + 1) }); // lag: 엇갈려 때리게 (동시에 맞으면 한 번만 들어감)
      c.hp = m.hp; c.maxHp = m.maxHp; c.life = m.life; c.yaw = m.yaw + (n > 1 ? (i ? .45 : -.45) : 0); if (s.g !== 1) SK.scGrow(c, c.sc, s.g); SK.scEx(c); G.fx('poof', c.x, c.y + .5, c.z);
    }
    SK.mcs('scpop', m);
  },
  scCat(m) { // Mob.tick (주인 쪽에서만)
    const s = m.sc, p = G.entity(m.owner); if (!s || !p || !p.alive || p.spectator || p.job !== s.job) { m.alive = false; G.fx('poof', m.x, m.y + .5, m.z); return; } // 주인이 죽거나 능력을 바꾸면 사라짐
    s.roll = 0; s.fr = 0; if (s.pause > G.tick) { m.life++; s.mv = null; SK.scMove(m, s); } else for (let i = G.tick < s.turbo ? 2 : 1; i > 0 && m.alive; i--) SK.scStep(m, s, p); // 터보 모드: 한 틱에 두 번
    if (G.tick < s.turbo && G.tick % 6 === 0) SK.vfx(['p', 'mccrit', m.x, m.y + .5, m.z, 2]); if (m.alive) SK.scEx(m);
  },
  scStep(m, s, p) {
    s.mv = null; s.fly = 0; const id = s.prog[s.pc];
    if (s.lag > 0) s.lag--; else if (!id) { if (s.loop && ++s.n < s.rn) { s.pc = s.at; s.t = 0; } else if (!s.done) { s.done = 1; s.hid = 0; m.life = Math.min(m.life, 12); } } // 스크립트 끝 → 처음으로 (rn 번) / 사라짐
    else if (SC_RUN[id](m, s, p, s.t++)) { s.pc++; s.t = 0; }
    SK.scMove(m, s);
  },
  scMove(m, s) {
    const hurt = m.hurtTime > 5, v = hurt ? null : s.mv; if (v) { m.vx = v.x; m.vz = v.z; if (s.fly) m.vy = v.y; }
    const g0 = m.onGround, x0 = m.x, z0 = m.z, r = moveAABB(G.world, m, m.vx, m.vy, m.vz, .6); m.onGround = r.ground; let jump = false; s.wall = 0;
    if (v && !s.fly && m.onGround && (r.hx || r.hz)) { // 1칸 턱은 뛰어오르고, 더 높으면 벽 (1 = x쪽, 2 = z쪽)
      const e = m.w / 2 + .3, hi = (x, z) => SK.solid(x, m.y + 1.2, z) || SK.solid(x, m.y + 1.9, z); if (r.hx && hi(m.x + Math.sign(v.x) * e, m.z)) s.wall |= 1; if (r.hz && hi(m.x, m.z + Math.sign(v.z) * e)) s.wall |= 2; jump = !s.wall;
    }
    if (r.hy && m.vy > 0) m.vy = 0; if (m.onGround && m.vy < 0) m.vy = 0; if (jump) m.vy = .42; else if (!s.fly) m.vy = (m.vy - .08) * .98; if (r.hx) m.vx = 0; if (r.hz) m.vz = 0;
    if (!v) { const k = g0 ? .546 : .91; m.vx *= k; m.vz *= k; } s.walk += Math.hypot(m.x - x0, m.z - z0);
    if (aabbBlocks(G.world, m, d => d.lava) || m.y < -20) m.hurt(4, { type: 'lava', nokb: true }); else if (m.onGround) s.gp = { x: m.x, y: m.y, z: m.z };
  },
  scEx(m) { const s = m.sc, id = s.pause > G.tick ? 'stop' : s.prog[s.pc]; m.ex = [s.fr || (s.mv && Math.floor(s.walk / 1.1) % 2) ? 1 : 0, id ? SC_ID.indexOf(id) : -1, r1(s.g), (s.hid ? 1 : 0) | (G.tick < s.turbo ? 2 : 0) | (s.pause > G.tick ? 4 : 0) | (s.roll ? 8 : 0), r1(m.hp / m.maxHp)]; },
});

JOB_HOOK.scratch = {
  tick(p) {
    const c = SK.sc(p); if (p.count('sc_code') < SK.SC_CAP && --c.w <= 0) { c.w = SK.SC_FREE; p.addItem('sc_code', 1); }
  },
  death(p) { if (SK.scCats(p).length) SK.scReset(p); },
  respawn(p) { const c = SK.scRoll(SK.sc(p)); c.nt = null; if (c.rs) { p.msg('§c🧩 고양이를 불러 둔 채로 죽어서 블록이 모두 사라졌어요 §7코드 블록 ' + c.rs + '개로 다시 시작해요'); c.rs = 0; } p.msg('§b🎲 이번 스크립트 §f' + SC_PRE.map((P, i) => P.ic + ' ' + P.va[c.va[i]].vn).join(' §7· §f')); }, // 부활할 때마다 바리에이션이 바뀜 (사용자 요청)
  hit(p, t) { if (!t || p.charge() <= .9 || G.sameTeam(t.id, p.id) || t.owner === p.id) return; p.addItem('sc_code', 1); if (Math.random() < SK.SC_LUCK) SK.scLuck(p, t.x, t.y + .8, t.z); },
  kill(p, v, pos) { p.addItem('sc_code', 3); p.actionbar('§b🧩 처치! 코드 블록 +3'); if (pos) SK.scLuck(p, pos.x, pos.y + .6, pos.z); },
  ev(ev, forMe) {
    if (ev.y === 'stun') { if (forMe && G.me) SK.scStunMe(G.me, ev.n); }
    else if (ev.y === 'note') { const near = G.me && (ev.t === G.me.id || ev.by === G.me.id), at = near ? null : { x: ev.p[0], y: ev.p[1], z: ev.p[2] }, k = Math.pow(2, SK.SC_AIM[ev.b] / 12); AU.sfx('pling', at, near ? .7 : 1, k); if (ev.b === 2) AU.sfx('nbell', at, near ? .4 : .6, k); } // 레이저 조준 음 (겨눠진 사람과 주인에게는 멀어도 또렷하게)
    else if (ev.y === 'beam') { const [x, y, z] = ev.q; G.beams = G.beams.filter(b => G.tick - b.t0 < 24 && !(b.a && b.c === ev.c)); const w = !ev.a && G.world.ray({ x, y: y + .1, z }, { x: 0, y: -1, z: 0 }, 3.5, B => B.solid); G.beams.push({ a: ev.a, c: ev.c, t: ev.t, by: ev.by, p: ev.p, q: ev.q, g: ev.g, n: ev.n, t0: G.tick, gr: w ? y + .1 - w.t : null }); if (!ev.a) { G.particles('mccloud', x, y, z, 8); G.particles('mccrit', x, y, z, 14); } } // 레이저: 조준선(a) / 발사 + 폭발 (SCR.beams)
  },
  panel(el, p) { SCW.draw(el, p); }, // 스크립트 창 (UI.jobPan, 나에게만)
};

// ---------- 스크립트 창: 스크래치 코드 화면 그대로 (사용자 요청: 액션바 한 줄 대신) ----------
// PC (왼쪽 위 창): 위 = 프리셋 탭 · 초록 깃발(실행 중이면 켜짐) · 정지 · 터보 모드 / 왼쪽 = 프리셋 / 가운데 = 블록 / 아래 = 고양이 상태 / 옆 = 방금 넣은 블록 설명 메모
// 폰 (핫바 오른쪽 위 = 마크 허기 자리, cp, 사용자 요청): 창 없이 작은 블록만, 블록 왼쪽 아래에 두 줄로 프리셋 · 터보까지 남은 블록 (.sct, 사용자 요청), 블록은 3초 동안 바뀐 게 없으면 흐려짐 (.dim, 사용자 요청)
// 블록은 넣은 것 + 다음에 들어갈 것(점선 ＋)만 보임. 실행 중인 블록은 노란 테두리(.glow), 반복하기의 숫자는 남은 횟수. 단위 1 = 1px 에 --u 배율
const SCW = {
  wd: new Map(), M: null, // 크기표: H 블록 높이 · hy 모자 위 여백 · hc 모자 곡선 · hh 모자 높이 · ft ㄷ자 아래 팔 · fs 글자 · ty 글자 줄 · ph/py/px 흰 칸 · IN 들여쓰기 · pd 좌우 여백 · r ＋ 크기
  PC: { H: 25, hy: 13, hc: 12, hh: 27, ft: 16, fs: 12, ty: 16.8, ph: 17, py: 4, px: 13, IN: 11, pd: 9, r: 7.5 },
  CP: { H: 18, hy: 9, hc: 9, hh: 19, ft: 8, fs: 11, ty: 13, ph: 13, py: 2.5, px: 9, IN: 9, pd: 7, r: 5.5 },
  tw(s) { let w = this.wd.get(s); if (w === undefined) { const c = this.cx || (this.cx = document.createElement('canvas').getContext('2d')); c.font = 'bold 12px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif'; w = c.measureText(s).width; if (!document.fonts || document.fonts.status === 'loaded') this.wd.set(s, w); } return Math.ceil(w * this.M.fs / 12); },
  parts(t) { return t.split(/(\([^)]*\))/).map(s => s.trim()).filter(Boolean).map(s => s[0] === '(' ? { s: s.slice(1, -1), p: 1, w: Math.max(this.M.ph + 1, this.tw(s.slice(1, -1)) + this.M.px) } : { s, w: this.tw(s) }); },
  wOf(t) { const P = this.parts(t); return P.reduce((a, q) => a + q.w, 0) + (P.length - 1) * 5 + this.M.pd * 2; },
  top(x, y, w, hat) { const c = this.M.hc; return hat ? 'M' + x + ' ' + y + 'c11 -' + c + ' 37 -' + c + ' 48 0H' + (x + w - 3) : 'M' + x + ' ' + (y + 3) + 'a3 3 0 0 1 3 -3h6l3 3.5h9l3 -3.5H' + (x + w - 3); }, // 위쪽 (홈 / 모자)
  bump: 'l-3 3.5h-9l-3 -3.5',
  path(x, y, w, h, hat) { return this.top(x, y, w, hat) + 'a3 3 0 0 1 3 3V' + (y + h - 3) + 'a3 3 0 0 1 -3 3H' + (x + 24) + this.bump + 'H' + (x + 3) + 'a3 3 0 0 1 -3 -3z'; },
  cpath(x, y, w, h, hin, h2) { const i = x + this.M.IN, a = y + h, b = a + hin, e = b + h2; return this.top(x, y, w) + 'a3 3 0 0 1 3 3V' + (a - 3) + 'a3 3 0 0 1 -3 3H' + (i + 24) + this.bump + 'H' + (i + 3) + 'a3 3 0 0 0 -3 3V' + (b - 3) + 'a3 3 0 0 0 3 3H' + (x + w - 3) + 'a3 3 0 0 1 3 3V' + (e - 3) + 'a3 3 0 0 1 -3 3H' + (x + 24) + this.bump + 'H' + (x + 3) + 'a3 3 0 0 1 -3 -3z'; }, // ㄷ자 블록 (반복하기)
  dark(h, k = .78) { return 'rgb(' + SK.scRgb(h).map(v => Math.round(v * 255 * k)) + ')'; },
  text(t, x, y) { const M = this.M; let o = ''; for (const q of this.parts(t)) { if (q.p) o += '<rect x="' + x + '" y="' + (y + M.py) + '" width="' + q.w + '" height="' + M.ph + '" rx="' + M.ph / 2 + '" class="pl"/>'; o += '<text x="' + (x + q.w / 2) + '" y="' + (y + M.ty) + '"' + (q.p ? ' class="pt"' : '') + '>' + esc(q.s) + '</text>'; x += q.w + 5; } return o; },
  g(cls, col, d, inn) { return '<g class="b ' + cls + '" style="--c:' + col + ';--d:' + this.dark(col) + '"><path d="' + d + '"/>' + inn + '</g>'; },
  block(b, d, x, y, w) { // 블록 하나 → svg
    const M = this.M, r = M.r, cx = x + w, cy = y + M.H / 2; this.at[b.k] = { d, y };
    return this.g('s' + b.st + (b.id === 'loop' ? ' lp' : '') + (this.nw === b.k ? ' new' : ''), SC_C[SC_B[b.id].c], d, this.text(SC_B[b.id].t, x + M.pd, y) + (b.st === 2 ? '<g class="add"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/><path d="M' + (cx - r * .53) + ' ' + cy + 'h' + r * 1.06 + 'm' + -r * .53 + ' ' + -r * .53 + 'v' + r * 1.06 + '"/></g>' : ''));
  },
  svg(c, cp) {
    const M = this.M = cp ? this.CP : this.PC, S = SK.scScript(c), H = M.H, W = b => this.wOf(SC_B[b.id].t), x = 3, fw = M.ph + 2; let y = M.hy, o = '', w = 0; this.at = {};
    { const hat = '클릭했을 때', t = this.tw(hat), bw = Math.max(52, t + fw + M.pd * 2); o += this.g('s1', SC_C.event, this.path(x, y, bw, M.hh, 1), this.flag(x + M.pd - 1, y + (M.hh - M.ph) / 2 - 1, M.ph / 17) + '<text x="' + (x + M.pd + fw + t / 2) + '" y="' + (y + M.ty + (cp ? .5 : .8)) + '">' + esc(hat) + '</text>'); y += M.hh; w = bw + x; }
    const stack = (L, x) => { let r = ''; for (const b of L) { const bw = W(b); r += this.block(b, this.path(x, y, bw, H), x, y, bw); y += H; w = Math.max(w, x + bw + (b.st === 2 ? M.r : 0)); } return r; };
    o += stack(S.init, x);
    if (S.loop) { // 반복하기가 나머지를 감쌈
      const y0 = y, bw = Math.max(W(S.loop), 84); y += H; const inn = stack([...S.run, ...S.sp], x + M.IN); o += this.block(S.loop, this.cpath(x, y0, bw, H, y - y0 - H, M.ft), x, y0, bw) + (cp ? '' : '<path class="lpa' + (S.loop.st === 1 ? ' on' : '') + '" d="M' + (x + bw - 18) + ' ' + (y + 11) + 'h7a3.5 3.5 0 0 0 0 -7h-4m0 -2.4l-2.6 2.4l2.6 2.4"/>') + inn; y += M.ft; w = Math.max(w, x + bw + (S.loop.st === 2 ? M.r : 0));
    } else o += stack([...S.run, ...S.sp], x);
    this.sw = cp ? w + 3 : Math.max(168, w + 9); this.sh = y + (cp ? 5 : 7); return '<svg class="' + (cp ? 'cp' : '') + '" viewBox="0 0 ' + this.sw + ' ' + this.sh + '" style="width:calc(' + this.sw + '*var(--u));height:calc(' + this.sh + '*var(--u))">' + o + '<path class="glow" d=""/></svg>';
  },
  flag(x, y, k = 1) { return '<path class="fl" transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M1.5 1v16M1.5 2q3.5 -2.4 7 0t6.5 0v8.5q-3 2.4 -6.5 0t-7 0z"/>'; },
  sk() { return '<div class="sch"><b></b><i class="f"><svg viewBox="0 0 19 19">' + this.flag(1, .5) + '</svg></i><i class="s"><svg viewBox="0 0 19 19"><path d="M6 1.5h7l4.5 4.5v7l-4.5 4.5h-7l-4.5 -4.5v-7z"/></svg></i><em></em></div><div class="scb"><div class="scc">' + SC_PRE.map(P => '<i>' + P.ic + '</i>').join('') + '</div><div class="scs"></div></div><div class="scm"></div><div class="scn"></div>'; },
  draw(el, p) {
    const c = SK.sc(p), P = SK.scP(c), sig = SK.scSig(c), S = SK.scCats(p), m = S.find(q => !q.sc.clone) || S[0], s = m && m.sc, nt = c.nt && G.tick - c.nt.t < 56 ? c.nt : null, now = performance.now(), dm = el.classList.contains('dmpan'), cp = !dm && document.body.classList.contains('mobile'); let w = el._w;
    if (!w || w.cp !== cp) { el.classList.remove('dim'); el._dim = false; el.innerHTML = cp ? '<div class="sct"><b></b><i></i></div><div class="scs"></div>' : this.sk(); const q = s => el.querySelector(s); w = el._w = { cp, box: q('.scs'), st: q('.sct') }; if (!cp) Object.assign(w, { tab: q('.sch b'), f: q('.sch .f'), s: q('.sch .s'), em: q('.sch em'), cat: [...q('.scc').children], mon: q('.scm'), note: q('.scn') }); }
    const set = (e, k, v, f) => { if (e['_' + k] !== v) { e['_' + k] = v; f(v); } }, tb = s && G.tick < s.turbo ? 'on' : c.tb ? 'rdy' : '', key = sig;
    if (w.key !== key) { // 블록이 바뀔 때만 다시 그림
      w.key = key; this.nw = nt && G.tick - nt.t < 5 ? nt.k : null; w.box.innerHTML = this.svg(c, cp); w.at = this.at; w.sh = this.sh; w.sw = this.sw; w.glow = w.box.querySelector('.glow'); w.num = w.box.querySelector('.lp .pt'); w.on = null; w.sz = 0;
      if (!cp) { w.tab.textContent = P.ic + ' ' + P.n + ' · ' + P.vn; w.cat.forEach((e, i) => e.classList.toggle('on', i === c.pre)); }
    }
    if (cp) { // 지금 상태 두 줄: 프리셋 / 터보까지 남은 코드 블록 수 (완성 전 = 빈 칸 수, 완성한 뒤 = 다시 충전할 3개)
      const left = tb === 'on' ? Math.ceil((s.turbo - G.tick) / 20) : c.n < 5 ? 5 - c.n : 3 - c.tc;
      set(w.st, 'h', P.ic + ' ' + P.n + ' · ' + P.vn + '|' + (tb === 'on' ? '⚡ 터보 모드 ' + left + '초' : tb ? '⚡ 터보 준비!' : '⚡ 터보까지 ' + left + '개') + '|' + tb, v => { const q = v.split('|'); w.st.children[0].textContent = q[0]; w.st.children[1].textContent = q[1]; w.st.children[1].className = q[2]; w.sz = 0; });
    }
    if (now > (w.sz || 0)) { // 화면 크기에 맞추기 (0.5초마다)
      w.sz = now + 500; const b = dm ? el.parentNode : $('hud'), bh = b.clientHeight, bw = b.clientWidth, tall = bh > bw;
      const u = cp ? Math.min(tall ? 1 : .9, bh * ((tall ? .2 : .3) + .02 * c.sp.length) / w.sh, $('hotbar').offsetWidth * .5 / w.sw) : Math.min(dm ? bh / 480 : clamp(bh / 760, .8, 1.3), (dm ? bh * .52 : Math.max(250, bh * .46)) / (Math.max(w.sh, 160) + 26), bw * (dm ? .33 : .34) / (w.sw + 30)); set(el, 'u', Math.round(u * 1000) / 1000, v => el.style.setProperty('--u', v + 'px'));
      if (cp) { // 핫바 바로 위 줄(하트 줄)에 바닥을 맞추고, 터치 버튼과 겹치면 그 왼쪽으로 비킴
        const B = $('bottom'), W = w.sw * u, H = w.sh * u, R0 = B.offsetLeft + B.offsetWidth / 2, base = B.offsetTop + $('hotbarWrap').offsetTop - 4; let r = R0;
        for (const k of Object.keys(TCTL.els).sort((a, b) => TCTL.lay[b].x - TCTL.lay[a].x)) { const e = TCTL.els[k], q = TCTL.lay[k].s / 2, x = e.offsetWidth * q, y = e.offsetHeight * q; if (x && e.offsetLeft - x < r && e.offsetLeft + x > r - W && e.offsetTop - y < base && e.offsetTop + y > base - H) { const n = e.offsetLeft - x - 6; if (n - W > R0 - B.offsetWidth) r = n; } }
        set(el, 'r', Math.round(R0 - r), v => { el.style.right = v + 'px'; }); const hc = $('heartsC'); set(el, 'lift', r - W - w.st.offsetWidth - 6 < R0 - B.offsetWidth + hc.offsetLeft + hc.offsetWidth + 6 ? 1 : 0, () => { }); // 비킨 자리가 하트와 겹치면 (세로 폰) 하트 줄 위로, 액션바는 그 위 (UI.jobPan --pl)
        set(el, 'ht', $('hotbarWrap').offsetHeight + 4 + (el._lift ? $('heartsRow').offsetHeight + 4 : 0), v => { el.style.bottom = v + 'px'; });
      }
    }
    const on = s && s.P === P && !(s.pause > G.tick) ? s.keys[s.pc] : null; if (w.on !== on) { w.on = on; w.glow.setAttribute('d', on && w.at[on] ? w.at[on].d : ''); }
    if (w.num) set(w.num, 'n', s && s.loop && s.P === P ? Math.max(1, s.rn - s.n) : P.rn || SK.SC_N, v => { w.num.textContent = v; }); // 남은 반복 횟수
    if (cp) { const k = key + (s ? s.t0 : ''); if (w.lk !== k) { w.lk = k; w.lt = now; } set(el, 'dim', now - w.lt > 3000, v => el.classList.toggle('dim', v)); return; }
    set(w.f, 'c', 'f' + (m ? ' on' : '') + (m && s.sig !== sig ? ' re' : ''), v => { w.f.className = v; }); set(w.s, 'c', 's' + (s && s.pause > G.tick ? ' on' : ''), v => { w.s.className = v; });
    set(w.em, 'h', tb || (c.n === 5 ? c.tc : -1), v => { w.em.className = tb; w.em.textContent = tb ? '⚡ 터보 모드' : c.n === 5 ? '⚡ ' + c.tc + '/3' : ''; });
    set(w.mon, 'h', m ? '<span>고양이 체력<i>' + Math.max(1, Math.ceil(m.hp)) + '</i></span>' + (S.length > 1 ? '<span>마리<i>' + S.length + '</i></span>' : '') : '', v => { w.mon.innerHTML = v; });
    set(w.note, 'h', nt ? nt.t + nt.x : '', v => { w.note.style.display = v ? 'block' : 'none'; if (v) { const a = nt.k && w.at[nt.k]; w.note.style.top = 'calc(' + (a ? a.y + 28 : 26) + '*var(--u))'; w.note.innerHTML = '<b>' + esc(nt.h) + '</b>' + esc(nt.x); w.note.style.animation = 'none'; void w.note.offsetWidth; w.note.style.animation = ''; } });
  },
};

// ---------- 그리기: 저리좀비켜(dude New)처럼 윤곽을 따라 옆면을 세운 두께 있는 입체 (사용자 요청) + 머리 위 실행 중인 블록 ----------
const SCR = {
  tex: null, lab: null, boom: null, L: [], edge: [], st: 0, K: 110, W: 1.62, D: .34, A: .74, // 칸 크기(svg 단위) · 칸의 실제 크기(칸) · 두께 · 그림이 앞에서 옆으로 돌아간 각도 (그림이 비스듬한 옆모습이라 앞과 옆에서 다 보이게)
  init() {
    if (this.st) return !!this.tex; this.st = 1; const S = 512 / this.K, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'); let n = 0;
    SCRATCH_CAT.forEach((q, i) => { const im = new Image(); im.onload = () => {
      c.drawImage(im, i * 512 + (55 - q.cx) * S, (55 - q.cy) * S, q.w * S, q.h * S);
      const s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, i * 512, 0, 512, 512, 0, 0, 128, 128); this.edge[i] = R.edgeOf(this.fill(g.getImageData(0, 0, 128, 128).data, 128), 128, 128);
      if (++n === SCRATCH_CAT.length) this.tex = R.gfx.makeTex(cv, true);
    }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.svg); });
    this.labels(); return false;
  },
  fill(D, w) { // 옆면 색: 까만 테두리 선을 바로 안쪽 색(주황 · 흰색)으로 채움 (옆면이 새까맣지 않게)
    for (let n = 0; n < 7; n++) { const S = D.slice(), ok = o => S[o + 3] > 200 && S[o] + S[o + 1] > 260; for (let y = 1; y < w - 1; y++) for (let x = 1; x < w - 1; x++) { const o = (y * w + x) * 4; if (D[o + 3] <= 200 || ok(o)) continue; const q = [o - 4, o + 4, o - w * 4, o + w * 4].find(ok); if (q !== undefined) { D[o] = S[q]; D[o + 1] = S[q + 1]; D[o + 2] = S[q + 2]; } } }
    return D;
  },
  labels() { // 블록 모양 이름표 (칸 512×64, 2줄 × 16)
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'), F = n => 'bold ' + n + 'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif'; c.textBaseline = 'middle';
    const dark = h => 'rgb(' + SK.scRgb(h).map(v => Math.round(v * 190)) + ')';
    SC_ID.forEach((id, i) => {
      const B = SC_B[id], P = B.t.split(/(\([^)]*\))/).map(s => s.trim()).filter(Boolean).map(s => s[0] === '(' ? [s.slice(1, -1), 1] : [s, 0]), x0 = (i & 1) * 512, y0 = (i >> 1) * 64; c.save(); c.translate(x0 + 3, y0 + 4); c.font = F(28);
      const wd = P.map(([s, p]) => c.measureText(s).width + (p ? 26 : 0)), w = Math.min(504, wd.reduce((a, b) => a + b, 0) + (P.length - 1) * 8 + 36), h = 48;
      c.beginPath(); c.moveTo(6, 0); c.lineTo(18, 0); c.lineTo(24, 6); c.lineTo(38, 6); c.lineTo(44, 0); c.lineTo(w - 6, 0); c.quadraticCurveTo(w, 0, w, 6); c.lineTo(w, h - 6); c.quadraticCurveTo(w, h, w - 6, h); c.lineTo(44, h); c.lineTo(38, h + 6); c.lineTo(24, h + 6); c.lineTo(18, h); c.lineTo(6, h); c.quadraticCurveTo(0, h, 0, h - 6); c.lineTo(0, 6); c.quadraticCurveTo(0, 0, 6, 0); c.closePath();
      c.fillStyle = SC_C[B.c]; c.fill(); c.lineWidth = 3; c.strokeStyle = dark(SC_C[B.c]); c.stroke(); let x = 18;
      P.forEach(([s, p], k) => { if (p) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 17, h / 2 + 1, 17, Math.PI / 2, Math.PI * 1.5); c.arc(x + wd[k] - 17, h / 2 + 1, 17, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.fillStyle = '#575e75'; } else c.fillStyle = '#fff'; c.fillText(s, x + (p ? 13 : 0), h / 2 + 2); x += wd[k] + 8; });
      this.L[i] = [x0 / 1024, y0 / 1024, (x0 + w + 6) / 1024, (y0 + 60) / 1024, (w + 6) / 60]; c.restore();
    });
    this.lab = R.gfx.makeTex(cv, true);
  },
  draw(alpha) {
    const C = []; for (const m of G.mobs) if (m.type === 'cat' && m.alive && m.ex) C.push(m); for (const m of G.rmobs.values()) if (m.type === 'cat' && m.ex) C.push(m);
    if (!C.length || !this.init()) return; const gfx = R.gfx, gl = gfx.gl, sb = this.bt || (this.bt = new Batch(30000)), cam = R.cam, eye = cam.eye, me = G.me, T = this.D / 2, W = this.W, WH = [.002, .002, .001], tick = G.tick + alpha;
    const L = C.map(m => {
      const l = m.local, x = l ? lerp(m.px, m.x, alpha) : m.x, y = l ? lerp(m.py, m.y, alpha) : m.y, z = l ? lerp(m.pz, m.z, alpha) : m.z, [fr, bl, g, fl, hp] = m.ex; m._ry = lerpA(m._ry === undefined ? m.yaw : m._ry, m.yaw, .3);
      const F = lookVec(m._ry, 0), ca = Math.cos(this.A), sa = Math.sin(this.A), n = { x: ca * F.x - sa * F.z, z: ca * F.z + sa * F.x }, r = { x: n.z, z: -n.x }; // n 그림이 보는 쪽 · r 그림의 오른쪽 (고양이가 보는 쪽 = 둘 사이)
      const a = fl & 8 ? tick * .75 : 0, co = Math.cos(a), si = Math.sin(a), hc = .76 * g, hop = !(fl & 8) && fr ? .05 * g : 0, al = me && (m.owner === me.id || G.sameTeam(m.owner, me.id));
      const P = (u, h, o) => { const v = h - hc, u1 = u * co + v * si, v1 = v * co - u * si; return [x + r.x * u1 + n.x * o, y + hc + v1 + hop, z + r.z * u1 + n.z * o]; }; // 구르기 = 그림 가운데를 축으로
      const d = Math.hypot(x - eye.x, y + hc - eye.y, z - eye.z), nr = me && m.owner === me.id ? clamp((d - 1.2 * g) / 1.5, .22, 1) : 1; // 바로 앞의 내 고양이는 흐리게 (시야를 안 가리게)
      return { m, x, y, z, fr, bl, g, fl, hp, P, am: (fl & 1 ? al ? .4 : .05 : 1) * nr, show: !(fl & 1) || al, d, col: m.hurtTime > 0 ? [1, .45, .45] : fl & 4 ? [.55, .55, .6] : fl & 2 && (tick >> 1) % 2 ? [1, 1, .55] : [1, 1, 1] };
    }).sort((a, b) => b.d - a.d);
    const X = (v, g) => (v / 128 - .5) * W * g, Y = (v, g) => (105.3 / this.K - v / 128) * W * g; gl.depthMask(true); sb.reset(); // 옆면
    for (const { P, g, fr, am, col } of L) { if (sb.nv + this.edge[fr].length * 12 > sb.cap - 64) { gfx.bind(); gfx.drawBatch(sb); sb.reset(); } sb.am = am; for (const [d, i, j, e, r, q, b] of this.edge[fr]) { // (한 마리에 꼭짓점 7000개쯤)
      const c = [r * col[0], q * col[1], b * col[2]], th = T * g, ln = [.02, .04, .1];
      for (const [p, n, cc] of [[th, th * .78, ln], [th * .78, -th * .78, c], [-th * .78, -th, ln]]) // 앞뒤 가장자리는 그림의 테두리 선, 가운데는 안쪽 색
        if (d < 2) { const x = X(i + d, g), a = d ? p : n, z = d ? n : p; sb.quad(P(x, Y(e, g), a), P(x, Y(e, g), z), P(x, Y(j, g), z), P(x, Y(j, g), a), WH, cc); } else { const y = Y(i + d - 2, g), a = d === 2 ? p : n, z = d === 2 ? n : p; sb.quad(P(X(j, g), y, a), P(X(e, g), y, a), P(X(e, g), y, z), P(X(j, g), y, z), WH, cc); } } }
    gfx.bind(); gfx.drawBatch(sb); sb.reset(); // 앞 · 뒤 그림
    for (const { P, g, fr, am, col } of L) { sb.am = am; const u = fr / 2, u1 = u + .5, a = -W / 2 * g, b = W / 2 * g, y0 = Y(128, g), y1 = Y(0, g), t = T * g; sb.quadUV(P(a, y0, t), P(b, y0, t), P(b, y1, t), P(a, y1, t), u, 0, u1, 1, col); sb.quadUV(P(b, y0, -t), P(a, y0, -t), P(a, y1, -t), P(b, y1, -t), u1, 0, u, 1, col); }
    gfx.bind(this.tex); gfx.drawBatch(sb); gfx.bind(); sb.reset(); sb.am = 1; gl.depthMask(false);
    // 체력 막대
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), rt = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], at = (x, y, z, u, v) => [x + rt[0] * u + up[0] * v, y + up[1] * v, z + rt[2] * u + up[2] * v];
    const S = L.filter(o => o.show && o.d < 40).map(o => { const h = clamp(o.d * .045, .09, 1.1); return { o, h, x: o.x, y: o.y + 1.5 * o.g + .16 + h * .6, z: o.z }; });
    for (const { o, h, x, y, z } of S) if (o.hp < 1) { sb.am = 1; const w = h * 1.9, v = -h * .72, t = h * .09; sb.quad(at(x, y, z, -w, v - t), at(x, y, z, w, v - t), at(x, y, z, w, v + t), at(x, y, z, -w, v + t), WH, [.2, 0, 0]); const e = -w + w * 2 * clamp(o.hp, 0, 1); sb.quad(at(x, y, z, -w, v - t), at(x, y, z, e, v - t), at(x, y, z, e, v + t), at(x, y, z, -w, v + t), WH, [.9, .15, .15]); }
    gfx.drawBatch(sb); sb.reset(); sb.am = 1;
    const img = (x, y, z, q, h) => { const w = h * q[4] / 2; sb.quadUV(at(x, y, z, -w, -h / 2), at(x, y, z, w, -h / 2), at(x, y, z, w, h / 2), at(x, y, z, -w, h / 2), q[0], q[1], q[2], q[3], [1, 1, 1]); };
    for (const { o, h, x, y, z } of S) if (o.bl >= 0 && this.L[o.bl]) img(x, y, z, this.L[o.bl], h); // 지금 실행 중인 블록
    sb.am = 1; gfx.bind(this.lab); gfx.drawBatch(sb); gfx.bind(); sb.reset();
  },
  aim(b, alpha) { // 따라 겨누는 조준선의 지금 자리: 고양이 → 겨눈 적 (벽에서 멈춤)
    const m = G.entity(b.c), t = G.entity(b.t); if (!m || !t) return null; const P = e => e.local ? [lerp(e.px, e.x, alpha), lerp(e.py, e.y, alpha), lerp(e.pz, e.z, alpha)] : [e.x, e.y, e.z], [x, my, z] = P(m), [tx, ty, tz] = P(t), y = my + SK.SC_EYE * b.g;
    const dx = tx - x, dy = ty + t.h * .5 - y, dz = tz - z, l = Math.hypot(dx, dy, dz) || 1, d = { x: dx / l, y: dy / l, z: dz / l }, w = G.world.ray({ x, y, z }, d, Math.min(l, SK.SC_RNG), B => B.solid), n = Math.max(.6 * b.g, w ? w.t - .1 : Math.min(l, SK.SC_RNG) - t.w / 2), k = .5 * b.g;
    return { p: [x + d.x * k, y + d.y * k, z + d.z * k], q: [x + d.x * n, y + d.y * n, z + d.z * n] };
  },
  beams(alpha) { // 레이저 (까만 테두리 · 색 · 흰 심, 폭발 그림과 같은 손그림 느낌) + 폭발 그림 (SCRATCH_BOOM, 사용자가 보낸 것)
    const tk = G.tick + alpha, B = G.beams.filter(b => tk >= b.t0 && tk - b.t0 < (b.a ? b.n + 3 : 16) && (!b.a || G.entity(b.c))); if (!B.length) return; const gfx = R.gfx, gl = gfx.gl, sb = R.bs, cam = R.cam, eye = cam.eye, WH = [.002, .002, .001], S = SCRATCH_BOOM, col = SK.scRgb(SC_C.my);
    if (!this.boom && !this.bim) { const im = this.bim = new Image(); im.onload = () => { this.boom = gfx.makeTex(im, true); }; im.src = S.tex; }
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), rt = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], at = (c, u, v) => [c[0] + rt[0] * u + up[0] * v, c[1] + up[1] * v, c[2] + rt[2] * u + up[2] * v]; gl.depthMask(false); sb.reset();
    const orb = (c, r, cc) => { for (let i = 0; i < 6; i++) { const A = j => [Math.cos(j * Math.PI / 6) * r, Math.sin(j * Math.PI / 6) * r], a = A(i * 2), b = A(i * 2 + 1), d = A(i * 2 + 2); sb.quad(at(c, 0, 0), at(c, ...a), at(c, ...b), at(c, ...d), WH, cc); } };
    for (const b of B) {
      const lv = b.a === 1 && this.aim(b, alpha) || b, t = tk - b.t0, [px, py, pz] = lv.p, [qx, qy, qz] = lv.q, dx = qx - px, dy = qy - py, dz = qz - pz, mx = (px + qx) / 2 - eye.x, my = (py + qy) / 2 - eye.y, mz = (pz + qz) / 2 - eye.z;
      let nx = dy * mz - dz * my, ny = dz * mx - dx * mz, nz = dx * my - dy * mx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const rib = (w, c, am) => { sb.am = am; sb.quad([px - nx * w, py - ny * w, pz - nz * w], [qx - nx * w, qy - ny * w, qz - nz * w], [qx + nx * w, qy + ny * w, qz + nz * w], [px + nx * w, py + ny * w, pz + nz * w], WH, c); };
      if (b.a) { // 따라 겨눌 때 = 가는 선 · 고정되면 = 굵고 하얀 심 + 맞을 자리 표시, 음이 날 때마다 커졌다 작아짐
        const L = b.a === 2, k = Math.min(1, t / b.n), hit = Math.max(0, 1 - (L ? t : t % (b.n / 2)) / 4), r = (L ? .22 + .08 * k : .1 + .12 * k) * b.g + hit * .08; if (L) { rib(.075, [.05, .05, .08], .5); rib(.055, col, .95); rib(.02, [1, 1, 1], 1); } else rib(.022 + hit * .02, col, .55);
        sb.am = 1; for (const [c, R1] of [[lv.p, r], [lv.q, L ? .2 + hit * .12 : .07]]) { orb(c, R1 + .035, [.05, .05, .08]); orb(c, R1, col); orb(c, R1 * .55, [1, 1, 1]); } }
      else if (t < 7) { const w = (t < 1 ? .5 + .5 * t : 1 - (t - 1) / 6) * .2 * b.g; rib(w + .05, [.03, .03, .05], 1); rib(w, col, 1); rib(w * .5, [1, 1, 1], 1); sb.am = 1; orb(b.p, w * 1.8 + .04, [.03, .03, .05]); orb(b.p, w * 1.8, [1, 1, 1]); }
    }
    sb.am = 1; gfx.bind(); gfx.drawBatch(sb); sb.reset(); if (!this.boom) return;
    for (const b of B) if (!b.a) {
      const k = Math.floor((tk - b.t0) * 50 / S.ms * S.n); if (k >= S.n) continue; const [x, y, z] = b.q, ex = eye.x - x, ey = eye.y - y, ez = eye.z - z, d = Math.hypot(ex, ey, ez) || 1, H = SK.SC_BOOM * 2.7 * (1 + (b.g - 1) * .5), lo = H * .4, li = b.gr === null ? 0 : clamp(lo - (y - b.gr), 0, .7), nd = b.gr === null ? 0 : lo - (y + li - b.gr), e1 = ey - li;
      const q = clamp(Math.max(Math.min(1.3 / d, .45), nd > 0 && e1 + lo > .1 ? nd / (e1 + lo) : 0), 0, .6), h = H * (1 - q), c = [x + ex * q, y + li + e1 * q, z + ez * q]; // 벽 · 바닥(gr)에 안 파묻히게 살짝 올리고 카메라 쪽으로 당긴 만큼 작게 (보이는 크기는 같음)
      const u = k % S.cols / S.cols, v = Math.floor(k / S.cols) / S.rows, l = -S.cx * h, t = S.cy * h; sb.quadUV(at(c, l, t - h), at(c, l + h, t - h), at(c, l + h, t), at(c, l, t), u, v, u + 1 / S.cols, v + 1 / S.rows, [1, 1, 1]);
    }
    gfx.bind(this.boom); gfx.drawBatch(sb); gfx.bind(); sb.reset();
  },
  drop(b, m, it) { const c = ITEMS[it].col, d = c.map(v => v * .75); b.box(m, -.2, -.08, -.1, .2, .08, .1, c); b.box(m, -.13, -.12, -.1, -.03, -.08, .1, d); }, // 바닥에 떨어진 블록 (R.frame)
};
SK.scRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
DRAW_T.push(alpha => { SCR.draw(alpha); if (G.beams.length) SCR.beams(alpha); });

BOT_JOB.scratch = (b, I, ai, t, dist, r) => {
  const c = SK.sc(b), H = SK.scCats(b).length; if (b.count('sc_code') && (c.n < 5 || !c.tb) && r < .5) botUse(b, 'sc_code'); for (const id in SC_SP) if (c.sp.length < 3 && b.count(id)) botUse(b, id);
  if (ai.scP === undefined || G.tick > ai.scT) { ai.scT = G.tick + 300; ai.scP = b.hp < 9 ? 2 : dist < 4 ? choice([0, 1, 1]) : choice([0, 0, 1, 2, 2]); } if (c.pre !== ai.scP) botUse(b, 'sc_next'); // 15초마다 어울리는 프리셋으로
  else if (c.n >= Math.min(4, 2 + H * 2) && dist < (SC_PRE[c.pre].k === 'laser' ? 22 : 14) && (!H || c.tb)) botUse(b, 'sc_flag'); if (dist < 3.5 && r < .12) botUse(b, 'sc_stop');
};
