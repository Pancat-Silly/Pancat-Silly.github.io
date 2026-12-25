// ===================== 스크래치 (scratch) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB · 그리기 → SCR (DRAW_T)
// 코드 블록(재화)으로 프리셋의 블록을 하나씩 채우고, 초록 깃발을 누르면 고양이(MOBT.cat)가 그 스크립트를 위에서부터 한 블록씩 실행한다.
//   고양이는 진짜 스크래치처럼 융통성이 없음: '쪽 보기'는 그 순간의 방향만 보고, 블록마다 걸리는 시간이 있고, 용암에도 들어감 (사용자와 정한 규칙)
// 만든 상태는 p.sc (Player.giveKit 에서 지움, 죽어도 남음): { pre 프리셋, n 넣은 블록 수, sp 붙인 특수 블록, tb 터보 준비, tc 터보 충전, w 다음 공짜 블록까지 }
// 고양이 한 마리의 실행 상태는 m.sc (주인 쪽 클라이언트에만), 모두에게 보이는 모습은 m.ex = [모양, 실행 중인 블록, 크기, 플래그, 체력 비율] (presence 의 몹 배열 끝, 09_game)
SOUNDS.sc_meow = 'sounds/jobs/scratch/meow.mp3'; // 사용자가 보낸 스프라이트의 Meow

const SC_C = { motion: '#4C97FF', looks: '#9966FF', sound: '#CF63CF', event: '#FFBF00', control: '#FFAB19', my: '#FF6680' }; // 스크래치 3.0 블록 색
// 블록: n 짧은 이름(핫바 위) · t 고양이 머리 위 글(괄호 = 흰 칸) · d 넣을 때 설명
const SC_B = {
  move: { n: '움직이기', c: 'motion', t: '(10) 만큼 움직이기', d: '보는 쪽으로 달려가요' },
  claw: { n: '할퀴기', c: 'my', t: '할퀴기', d: '앞을 할퀴어요' },
  forever: { n: '무한 반복', c: 'control', t: '무한 반복하기', d: '9초 동안 처음부터 되풀이해요' },
  point: { n: '적 쪽 보기', c: 'motion', t: '(적) 쪽 보기', d: '가까운 적 쪽으로 돌아서요' },
  meow: { n: '야옹', c: 'sound', t: '(야옹) 재생하기', d: '주위 적을 밀치고 1.5초 동안 느리게 해요' },
  turn: { n: '돌기', c: 'motion', t: '↻ (15) 도 돌기', d: '빙글빙글 구르면서 닿은 적을 베어요' },
  bounce: { n: '벽에 튕기기', c: 'motion', t: '벽에 닿으면 튕기기', d: '벽에 튕길 때마다 더 아파져요' },
  wait: { n: '닿을 때까지', c: 'control', t: '(적) 까지 기다리기', d: '적이 다가올 때까지 기다렸다 기습해요' },
  hide: { n: '숨기기', c: 'looks', t: '숨기기', d: '적에게 거의 안 보여요' },
  grow: { n: '크기 키우기', c: 'looks', t: '크기를 (10) 만큼 바꾸기', d: '더 크고 세져요' },
  clone: { n: '복제하기', c: 'control', t: '(나 자신) 복제하기', d: '체력을 나눠 가진 분신이 생겨요' },
  signal: { n: '신호 보내기', c: 'event', t: '(공격) 신호 보내기', d: '분신들이 같은 적에게 한꺼번에 덤벼요' },
  owner: { n: '주인에게', c: 'motion', t: '(주인) 으로 이동하기', d: '내 옆으로 순간이동해요' },
  say: { n: '말풍선', c: 'looks', t: '(야옹~!) 말하기', d: '투사체를 막는 말풍선을 띄워요' },
  rep: { n: '10번 반복', c: 'control', t: '(10) 번 반복하기', d: '주위를 열 번 할퀴어요' },
  glide: { n: '미끄러지기', c: 'motion', t: '(1) 초 동안 미끄러지기', d: '적이 있던 자리로 날아가요' },
  stop: { n: '멈추기', c: 'control', t: '멈추기 (모두)', d: '' },
};
const SC_ID = Object.keys(SC_B); // 네트워크로 보내는 번호 = 이 순서 (뒤에만 추가)
// 프리셋: add = 코드 블록으로 채우는 순서 · run = 스크립트 안의 순서 (init = 반복하기 전에 한 번) · tr 고를 때 나는 음(반음)
const SC_PRE = [
  { k: 'chase', n: '추적', ic: '🏃', tr: 0, d: '적을 쫓아가 할퀴어요', add: ['move', 'claw', 'forever', 'point', 'meow'], run: ['point', 'move', 'claw', 'meow'] },
  { k: 'saw', n: '톱날', ic: '🌀', tr: 3, d: '굴러다니며 벽에 튕겨요', add: ['move', 'turn', 'forever', 'bounce', 'claw'], run: ['move', 'bounce', 'turn', 'claw'] },
  { k: 'mine', n: '지뢰', ic: '💣', tr: 5, d: '숨어서 기다리다 기습해요', add: ['claw', 'wait', 'hide', 'grow', 'meow'], run: ['grow', 'hide', 'wait', 'claw', 'meow'] },
  { k: 'clone', n: '분신', ic: '👥', tr: 7, d: '셋으로 나뉘어 덤벼요', add: ['move', 'claw', 'clone', 'forever', 'signal'], init: ['clone'], run: ['signal', 'move', 'claw'] },
  { k: 'guard', n: '경호', ic: '🛡️', tr: 10, d: '내 곁에서 지켜 줘요', add: ['owner', 'say', 'forever', 'meow', 'claw'], run: ['owner', 'say', 'claw', 'meow'] },
];
const SC_SP = { sc_clone: 'clone', sc_rep: 'rep', sc_grow: 'grow', sc_glide: 'glide' }; // 특수 블록 아이템 → 블록

JOBS.scratch = { name: '스크래치', icon: '🐱', desc: '미완성 직업 · 소환형 · 블록을 모아 코딩한 고양이가 대신 싸워요', kit: [['sc_cursor'], ['sc_flag'], ['sc_code', 3], ['sc_next'], ['sc_stop']], keep: [5, 6, 7, 8], wip: true,
  demo: ['sc_cursor', 'sc_flag', 'sc_code', 'sc_next', 'sc_stop'] };

Object.assign(ITEMS, {
  sc_cursor: { name: '마우스 커서', icon: '🖱️', dmg: 5, spd: 1.6, col: [.95, .95, .95], lore: '때리면 코드 블록을 얻어요', more: '끝까지 모은 공격으로 때리면 1개 · 처치하면 3개 · 가끔 특수 블록도 떨어져요' },
  sc_flag: { name: '초록 깃발', aim: true, icon: '🚩', use: 'skill', cd: 8, group: 'sc_flag', cast: 'scFlag', col: [.3, .75, .34], lore: '고양이를 불러 넣어 둔 블록대로 싸우게 해요', tags: ['⚔ 4', '❤️ 20'], more: '블록이 덜 모여도 실행돼요 · 다시 누르면 고양이가 바뀐 스크립트로 새로 시작해요 · 고양이가 쓰러지면 넣은 블록 절반이 바닥에 쏟아져요' },
  sc_code: { name: '코드 블록', icon: '🧩', use: 'skill', stack: true, consume: true, slot: 2, group: 'sc_code', cast: 'scPut', col: [.3, .59, 1], lore: '지금 프리셋에 다음 블록을 하나 넣어요', more: '5개를 다 넣으면 다음 깃발은 터보 모드 (5초 동안 두 배 속도) · 다 넣은 뒤에는 3개마다 터보 모드를 다시 충전해요 · 5초마다 1개씩 생겨요 (10개까지)' },
  sc_next: { name: '프리셋 바꾸기', icon: '🔀', use: 'skill', group: 'sc_next', cast: 'scNext', col: [.6, .4, 1], lore: '다음 프리셋으로 바꿔요 · 다음 깃발부터 적용돼요', more: '추적 · 톱날 · 지뢰 · 분신 · 경호 순서 · 웅크리고 쓰면 거꾸로 · 넣은 블록 개수는 그대로예요' },
  sc_stop: { name: '정지 버튼', icon: '🛑', use: 'skill', cd: 14, group: 'sc_stop', cast: 'scStop', col: [.93, .35, .35], lore: '고양이와 주위 적을 1초 동안 멈춰요', tags: ['📏 주위 5칸'], more: '고양이 주위 3칸에 있는 적도 멈춰요' },
  // 특수 블록 (바닥에서 주움): 스크립트 맨 뒤에 붙임
  sc_clone: { name: '복제하기 블록', icon: '🟧', use: 'skill', stack: true, consume: true, slot: 5, group: 'sc_sp', cast: 'scAttach', col: [1, .67, .1], lore: '스크립트 맨 뒤에 붙이면 분신이 하나씩 늘어요', more: '고양이는 모두 5마리까지 · 분신은 체력을 나눠 가져요' },
  sc_rep: { name: '10번 반복 블록', icon: '🟨', use: 'skill', stack: true, consume: true, slot: 6, group: 'sc_sp', cast: 'scAttach', col: [1, .75, 0], lore: '스크립트 맨 뒤에 붙이면 주위를 열 번 할퀴어요', tags: ['⚔ 3 × 5번'] },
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
  ART.PIX.sc_rep = blk([255, 191, 0], [204, 153, 0], [255, 222, 120]); ART.PIX.sc_grow = blk([153, 102, 255], [119, 77, 203], [192, 160, 255]);
}
ART.PIX.sc_next = { always: 1, P: { b: [51, 115, 204], B: [76, 151, 255], p: [119, 77, 203], P: [153, 102, 255], o: [207, 139, 23], O: [255, 171, 25], W: [255, 255, 255], K: [60, 60, 70] }, S: [
  '................', '.bbbbbbbbb......', '.bBBBBBBBb...K..', '.bBBBBBBBb..KWK.', '.bbbbbbbbb.KWWWK', '.pppppppppKKKWKK', '.pPPPPPPPPp.KWK.', '.pPPPPPPPPp.KWK.',
  '.ppppppppppKKWKK', '.ooooooooo.KWWWK', '.oOOOOOOOo..KWK.', '.oOOOOOOOo...K..', '.ooooooooo......', '................', '................', '................'] };
ART.PIX.sc_stop = { always: 1, P: { D: [184, 72, 72], R: [236, 89, 89], L: [255, 150, 150] }, S: [
  '................', '.....DDDDDD.....', '....DLLLLLLD....', '...DLRRRRRRRD...', '..DLRRRRRRRRRD..', '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.',
  '.DLRRRRRRRRRRRD.', '.DLRRRRRRRRRRRD.', '.DRRRRRRRRRRRRD.', '..DRRRRRRRRRRD..', '...DRRRRRRRRD...', '....DRRRRRRD....', '.....DDDDDD.....', '................'] };

Object.assign(SK.MCS, { // 마크식 능력 소리
  scflag: [[0, 'nbit', 0, .5], [2, 'nbit', 7, .5], [4, 'nbell', 12, .6]], scput: [[0, 'click', 0, .4], [0, 'nxylo', 0, .7]], scfull: [[0, 'nbell', 0, .6], [2, 'nbell', 4, .6], [4, 'nbell', 7, .6], [6, 'nbell', 12, .8]],
  scclaw: [[0, 'atk_weak', 5, .6]], scbounce: [[0, 'nxylo', 0, .7], [0, 'hat', 0, .4]], scsig: [[0, 'nbell', 7, .7], [3, 'nbell', 7, .7]], scpop: [[0, 'pop', 0, .7]], scgrow: [[0, 'nflute', 0, .6], [2, 'nflute', 4, .6], [4, 'nflute', 7, .6]],
  scstop: [[0, 'bass', 0, 1], [0, 'nbit', -12, .6], [2, 'nbit', -17, .6]], scfall: [[0, 'nbit', 0, .5], [3, 'nbit', -3, .5], [6, 'nbit', -7, .6]], scbreak: [[0, 'glass', 5, .4]],
});

// ---------- 스크립트 실행기: 블록 = (고양이 m, 상태 s, 주인 p, 이 블록을 시작한 뒤 지난 틱 a) → 끝났으면 true ----------
// s.mv = 이번 틱에 움직일 속도 (없으면 마찰로 멈춤), s.fly = 중력 없이
const SC_RUN = {
  move(m, s, p, a) {
    const f = lookVec(m.yaw, 0), v = s.saw ? .42 : .44; s.mv = { x: f.x * v, z: f.z * v }; if (s.saw) SK.scBody(m, s, p, 6);
    if (a > 1 && !s.saw && SK.near(p, m.x, m.y + m.h / 2, m.z, .55 * s.g + .3).length) return true; // 몸이 부딪히면 멈춤
    return (s.wall && (s.prog.includes('bounce') || a > 5)) || a >= (s.saw ? 8 : 15);
  },
  claw(m, s, p, a) {
    const f = lookVec(m.yaw, 0); if (a === 0) { s.hid = 0; SK.mcs('scclaw', m); } if (s.saw) { s.roll = 1; s.mv = { x: f.x * .3, z: f.z * .3 }; } else if (a < 3 && !s.all) s.mv = { x: f.x * .26, z: f.z * .26 }; // 톱날은 멈추지 않고 구르며
    if (a === 2) { SK.scClaw(m, s, p, 4 * s.next, s.all); s.next = 1; } return a >= 6;
  },
  point(m, s, p, a) { if (a === 0) { const t = SK.scFoe(m, p); if (t) m.yaw = yawTo(t.x - m.x, t.z - m.z); } return a >= 3; }, // 이 순간의 방향만
  meow(m, s, p, a) {
    const y = m.y + m.h * .5; if (a === 0) { s.hid = 0; G.sound('sc_meow', m, 24, 1); }
    if (a % 3 === 0) SK.vfx(['r', m.x, y, m.z, (1 + a * .4) * s.g, [.81, .39, .81], 14 + a * 3]);
    if (a === 1) for (const t of SK.near(p, m.x, y, m.z, 3.4 * s.g)) { const [k, up] = { mine: [.4, .8], guard: [.9, .3] }[s.k0] || [.12, 0]; SK.scPush(m, t, k, up); if (t.kind !== 'mob') SK.effOn(t, 'slowness', 1, 1.5); } // 지뢰는 위로 띄우고 경호는 멀리 밀어냄, 나머지는 쫓아가기 좋게 살짝만
    return a >= 6;
  },
  turn(m, s, p, a) { const f = lookVec(m.yaw, 0); s.roll = 1; m.yaw += .21; s.mv = { x: f.x * .2, z: f.z * .2 }; SK.scBody(m, s, p, 6); return a >= 4; }, // 60도씩 돌아서 큰 원을 그리며 구름
  bounce(m, s, p, a) {
    if (a === 0 && s.wall) { // 부딪힌 벽에서 튕겨 나옴
      const f = lookVec(m.yaw, 0), x = s.wall & 1 ? -f.x : f.x, z = s.wall & 2 ? -f.z : f.z; m.yaw = yawTo(x, z); s.wall = 0; s.bn = Math.min(5, s.bn + 1);
      SK.mcs('scbounce', m, s.bn * 2); SK.vfx(['p', 'mccrit', m.x, m.y + .7, m.z, 6]);
    }
    return a >= 1;
  },
  wait(m, s, p, a) { const r = 2.3 * s.g; if (!otherTargets(p).some(t => Math.hypot(t.x - m.x, t.z - m.z) < r && Math.abs(t.y - m.y) < 1.8)) return false; s.next = 2; s.all = 1; m.life = Math.max(m.life, 40); return true; }, // 기습
  hide(m, s, p, a) { if (a === 2) { G.fx('poof', m.x, m.y + .5, m.z); s.hid = 1; } return a >= 4; },
  grow(m, s, p, a) { if (a === 0) { SK.scGrow(m, s, Math.min(2.2, s.g * 1.35)); SK.mcs('scgrow', m); SK.vfx(['p', 'mcspell', m.x, m.y + .8, m.z, 8, [.6, .4, 1]]); } return a >= 7; },
  clone(m, s, p, a) { if (a === 3) SK.scSplit(m, s, p, s.pc < s.at ? 2 : 1); return a >= 7; },
  signal(m, s, p, a) { // 내 고양이 모두가 이 블록 다음부터 같이 시작
    if (a === 0) SK.mcs('scsig', m); if (a < 3) return false; const t = SK.scFoe(m, p);
    for (const c of SK.scCats(p)) { const q = c.sc; if (t) c.yaw = yawTo(t.x - c.x, t.z - c.z); q.next = 1.5; if (c !== m) { q.pc = s.pc + 1; q.t = 0; } SK.vfx(['p', 'mchappy', c.x, c.y + 1.3, c.z, 4]); }
    return true;
  },
  owner(m, s, p, a) {
    if (a === 1) { G.fx('poof', m.x, m.y + .5, m.z); const f = lookVec(p.yaw + .85, 0), o = { x: m.x, y: m.y, z: m.z }; // 앞을 안 가리게 비스듬히
      Object.assign(m, { x: p.x + f.x * 1.3, y: p.y + .05, z: p.z + f.z * 1.3 });
      if (aabbBlocks(G.world, m, d => d.solid)) { m.x = p.x; m.z = p.z; if (aabbBlocks(G.world, m, d => d.solid)) Object.assign(m, o); } m.px = m.x; m.py = m.y; m.pz = m.z; m.vx = m.vy = m.vz = 0; m.yaw = p.yaw; }
    return a >= 5;
  },
  say(m, s, p, a) { if (a === 0) { G.emitAndApply({ k: 'jev', j: 'scratch', y: 'say', by: p.id, p: [r1(m.x), r1(m.y), r1(m.z)], n: s.loop ? 22 : 70 }); SK.mcs('scpop', m, 5); } return a >= 7; },
  rep(m, s, p, a) { // 가까운 적에게 다가가며 열 번 (맞는 건 0.5초에 한 번)
    s.hid = 0; s.roll = 1; if (a % 5 === 0) { const t = SK.scFoe(m, p, 5); if (t) m.yaw = yawTo(t.x - m.x, t.z - m.z); s.near = !!t; SK.mcs('scclaw', m, a / 5 % 5); SK.scClaw(m, s, p, 3, true); }
    if (s.near) { const f = lookVec(m.yaw, 0); s.mv = { x: f.x * .22, z: f.z * .22 }; } return a >= 49;
  },
  glide(m, s, p, a) {
    if (a === 0) { const t = SK.scFoe(m, p, 20); s.to = t ? { x: t.x, y: t.y + .2, z: t.z } : null; s.hid = 0; if (t) { m.yaw = yawTo(t.x - m.x, t.z - m.z); SK.mcs('toss', m); } } if (!s.to) return a >= 3;
    const n = Math.max(1, 14 - a), dx = s.to.x - m.x, dy = s.to.y - m.y, dz = s.to.z - m.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(1, l / n); s.mv = { x: dx / l * v, y: dy / l * v, z: dz / l * v }; s.fly = 1; SK.scBody(m, s, p, 4); return a >= 13;
  },
};

Object.assign(SK, {
  SC_LIFE: 180, SC_MINE: 600, SC_TURBO: 100, SC_MAX: 5, SC_CAP: 10, SC_FREE: 100, SC_LUCK: .08, // 반복하는 고양이 9초 · 지뢰 30초 · 터보 5초 · 분신까지 최대 마리 · 공짜 블록은 10개까지, 5초마다 · 때릴 때 특수 블록이 떨어질 확률
  sc(p) { return p.sc || (p.sc = { pre: 0, n: p.job === 'scratch' ? 0 : 5, sp: [], tb: false, tc: 0, w: SK.SC_FREE }); }, // (Ai가 훔친 깃발은 완성된 추적)
  scCats(p) { return G.mobs.filter(m => m.type === 'cat' && m.owner === p.id && m.alive && m.sc); },
  scMine(t, p) { return t.type === 'cat' && (t.owner === p.id || G.sameTeam(t.owner, p.id)); }, // 우리 편 고양이는 겨냥하지 않음 (내 앞을 막아도 뒤의 적을 때림)
  scFoe(m, p, r = 28) { return nearestOf(m, otherPlayers(p).filter(t => dist3(t, m) < r)) || nearestOf(m, otherTargets(p).filter(t => dist3(t, m) < r)); },
  // ---------- 핫바 아이템 ----------
  scPut(p) {
    const c = SK.sc(p), P = SC_PRE[c.pre];
    if (c.n < 5) {
      const B = SC_B[P.add[c.n++]]; SK.mcs('scput', p, c.n * 2 - 2);
      if (c.n === 5) { c.tb = true; c.tc = 0; SK.mcs('scfull', p); p.actionbar('§a스크립트 완성! §f다음 깃발은 §e⚡ 터보 모드§f예요'); } else p.actionbar('§f[' + B.n + '] §7' + B.d);
      return 'nocd';
    }
    if (c.tb) return p.fail('§c스크립트가 이미 완성됐어요 §7초록 깃발로 실행해요');
    if (++c.tc >= 3) { c.tb = true; c.tc = 0; SK.mcs('scfull', p); p.actionbar('§e⚡ 터보 모드 충전 완료!'); } else { SK.mcs('scput', p, 10 + c.tc * 2); p.actionbar('§e⚡ 터보 모드 충전 ' + c.tc + '/3'); }
    return 'nocd';
  },
  scNext(p) { // 틱 틱: 프리셋마다 음이 다름 (나에게만)
    const c = SK.sc(p), P = SC_PRE[c.pre = (c.pre + (p.sneaking ? SC_PRE.length - 1 : 1)) % SC_PRE.length], k = Math.pow(2, P.tr / 12);
    if (p === G.me) { AU.sfx('hat', null, .9, k); AU.sfx('nxylo', null, .5, k); } p.actionbar('§e' + P.ic + ' ' + P.n + ' §7' + P.d); return 'nocd';
  },
  scAttach(p, slot) {
    const c = SK.sc(p), id = SC_SP[slot.id]; if (c.sp.length >= 3) return p.fail('§c특수 블록은 3개까지 붙일 수 있어요');
    c.sp.push(id); SK.mcs('scput', p, 14); p.actionbar('§d[' + SC_B[id].n + '] §f스크립트 맨 뒤에 붙였어요'); return 'nocd';
  },
  scFlag(p) {
    const c = SK.sc(p), P = SC_PRE[c.pre]; if (!c.n && !c.sp.length) return p.fail('§c넣은 블록이 없어요 §7코드 블록을 먼저 넣어요');
    for (const m of SK.scCats(p)) { m.alive = false; G.fx('poof', m.x, m.y + .5, m.z); }
    const has = new Set(P.add.slice(0, c.n)), loop = has.has('forever'), init = (P.init || []).filter(b => has.has(b)), prog = [...init, ...P.run.filter(b => has.has(b)), ...c.sp];
    const f = lookVec(p.yaw, 0), m = G.spawnMob('cat', p, p.x + f.x * 1.2, p.y + .1, p.z + f.z * 1.2); if (aabbBlocks(G.world, m, d => d.solid)) { m.x = m.px = p.x; m.z = m.pz = p.z; }
    m.yaw = p.yaw; m.life = has.has('wait') ? SK.SC_MINE : loop ? SK.SC_LIFE : 600;
    m.sc = { job: p.job, k0: P.k, prog, at: init.length, loop, pc: 0, t: 0, k: 1, g: 1, bn: 0, next: 1, hitAt: {}, saw: has.has('turn'), all: has.has('turn') || P.k === 'guard' ? 1 : 0, turbo: c.tb ? G.tick + SK.SC_TURBO : 0, wall: 0, walk: 0 };
    SK.scEx(m); G.fx('poof', m.x, m.y + .5, m.z); SK.mcs('scflag', p); if (c.tb) SK.vfx(['r', m.x, m.y + .1, m.z, 1.2, [1, .85, .2], 18, 'mccrit']);
    p.actionbar(c.tb ? '§e⚡ 터보 모드! §f' + P.n + ' 실행' : '§a▶ ' + P.n + ' 실행'); c.tb = false; return true;
  },
  scStop(p) {
    const C = SK.scCats(p), L = otherPlayers(p).filter(t => dist3(t, p) <= 5 || C.some(m => dist3(t, m) <= 3)); if (!C.length && !L.length) return p.fail('§c멈출 고양이도 적도 없어요 §7적이 5칸 안에 있을 때 써요');
    for (const m of C) m.sc.pause = G.tick + 20; for (const t of L) SK.scStun(t, 20);
    SK.mcs('scstop', p); SK.vfx(['r', p.x, p.y + .2, p.z, 2.5, [.93, .35, .35], 24], ['r', p.x, p.y + .2, p.z, 5, [.93, .35, .35], 40]); p.actionbar(L.length ? '§c🛑 §f적 ' + L.length + '명을 멈췄어요' : '§c🛑 §f고양이를 멈췄어요'); return true;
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
    const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, a = dmg * s.k * (1 + (s.g - 1) * .6) * (1 + .15 * s.bn);
    G.damage(t, Math.round(a * 10) / 10, { type: 'mob', by: p.id, dx: dx / l, dz: dz / l, kbx: kb, fx: m.x, fz: m.z, mob: 1 });
  },
  scBody(m, s, p, dmg) { for (const t of SK.near(p, m.x, m.y + m.h / 2, m.z, .75 * s.g + .3)) { if (G.tick - (s.hitAt[t.id] ?? -99) < 10) continue; s.hitAt[t.id] = G.tick; SK.scHit(m, s, p, t, dmg, .3); } }, // 몸으로 부딪힘 (한 사람에게 0.5초마다)
  scClaw(m, s, p, dmg, all) {
    const f = lookVec(m.yaw, 0), y = m.y + m.h * .5; for (const t of SK.near(p, m.x, y, m.z, 1.9 * s.g + .3)) { const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz); if (!all && l > .6 && (dx * f.x + dz * f.z) / l < .2) continue; SK.scHit(m, s, p, t, dmg, .3); }
    s.fr = 1; SK.vfx(['p', 'sweep', m.x + f.x * .9 * s.g, y, m.z + f.z * .9 * s.g, s.g, m.yaw]);
  },
  scPush(m, t, s, up) { const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, o = { k: 'kb', t: t.id, dx: r1(dx / l), dz: r1(dz / l), s, up }; if (t.local) G.applyKb(t, o); else NET.emit(o); },
  scGrow(m, s, g) { const T = MOBT.cat, w = m.w, h = m.h; s.g = g; m.w = T.w * g; m.h = T.h * g; if (aabbBlocks(G.world, m, d => d.solid)) { m.w = w; m.h = h; } }, // 좁은 곳이면 몸 크기는 그대로 (그림만 커짐)
  scSplit(m, s, p, n) { // 복제: 남은 체력을 나눠 가짐
    n = Math.min(n, SK.SC_MAX - SK.scCats(p).length); if (n <= 0) return; m.hp = m.maxHp = Math.max(2, m.hp / (n + 1)); s.k = .7;
    for (let i = 0; i < n; i++) {
      const a = m.yaw + (n > 1 ? (i ? 1 : -1) : choice([-1, 1])) * 1.2, f = lookVec(a, 0), c = G.spawnMob('cat', p, m.x + f.x * .9, m.y + .1, m.z + f.z * .9); if (aabbBlocks(G.world, c, d => d.solid)) { c.x = c.px = m.x; c.z = c.pz = m.z; }
      c.sc = Object.assign({}, s, { clone: 1, pc: s.pc + 1, t: 0, hitAt: {}, lag: s.k0 === 'clone' ? 0 : 10 * (i + 1) }); // lag: 엇갈려 때리게 (동시에 맞으면 한 번만 들어감)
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
    if (s.lag > 0) s.lag--; else if (!id) { if (s.loop) { s.pc = s.at; s.t = 0; } else if (!s.done) { s.done = 1; s.hid = 0; m.life = Math.min(m.life, 12); } } // 스크립트 끝 → 처음으로 / 사라짐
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
  scEx(m) { const s = m.sc, id = s.pause > G.tick ? 'stop' : s.prog[s.pc]; m.ex = [s.fr || (s.mv && Math.floor(s.walk / 1.1) % 2) ? 1 : 0, id ? SC_ID.indexOf(id) : -1, r1(s.g), (s.hid ? 1 : 0) | (G.tick < s.turbo ? 2 : 0) | (s.pause > G.tick ? 4 : 0) | (s.roll || (s.saw && s.mv) ? 8 : 0), r1(m.hp / m.maxHp)]; },
});

JOB_HOOK.scratch = {
  tick(p) {
    const c = SK.sc(p); if (!G.jvis.has(p.id)) G.jvis.set(p.id, { j: 'scratch', s: {}, t0: G.tick }); // 내 화면의 스크립트 줄 (badge). 남에게는 안 보냄
    if (p.count('sc_code') < SK.SC_CAP && --c.w <= 0) { c.w = SK.SC_FREE; p.addItem('sc_code', 1); }
  },
  hit(p, t) { if (!t || p.charge() <= .9 || G.sameTeam(t.id, p.id) || t.owner === p.id) return; p.addItem('sc_code', 1); if (Math.random() < SK.SC_LUCK) SK.scLuck(p, t.x, t.y + .8, t.z); },
  kill(p, v, pos) { p.addItem('sc_code', 3); p.actionbar('§b🧩 처치! 코드 블록 +3'); if (pos) SK.scLuck(p, pos.x, pos.y + .6, pos.z); },
  ev(ev, forMe) {
    if (ev.y === 'stun') { if (forMe && G.me) SK.scStunMe(G.me, ev.n); }
    else if (ev.y === 'say') { const [x, y, z] = ev.p; G.barriers = G.barriers.filter(b => !(b.sc && b.by === ev.by)); G.barriers.push({ by: ev.by, x, y, z, r: 2.4, t0: G.tick, end: G.tick + ev.n, sc: 1 }); } // 말풍선 방패 = 결계 (G.barriers)
  },
  // 하트 위: 프리셋 [넣은 블록 …][다음 블록][ ] + 특수 블록 · 지금 실행 중인 블록은 노란 테두리
  badge(e, st, age, tg, self) {
    if (!self || tg !== e) return ''; const c = SK.sc(e), P = SC_PRE[c.pre], m = SK.scCats(e).find(q => !q.sc.clone), run = m && m.sc.k0 === P.k ? m.sc.prog[m.sc.pc] : null, q = (id, k) => '<q class="' + (k || '') + (run === id ? ' on' : '') + '" style="--c:' + SC_C[SC_B[id].c] + '">' + SC_B[id].n + '</q>';
    return '<span class="jb scr"><b>' + P.ic + ' ' + P.n + '</b>' + P.add.map((id, i) => i < c.n ? q(id) : i === c.n ? q(id, 'nx') : '<q class="em"></q>').join('') + c.sp.map(id => q(id, 'sp')).join('') + (c.tb ? '<em>⚡ 터보</em>' : c.n === 5 ? '<em class="off">⚡ ' + c.tc + '/3</em>' : '') + '</span>';
  },
};

// ---------- 그리기: 저리좀비켜(dude New)처럼 윤곽을 따라 옆면을 세운 두께 있는 입체 (사용자 요청) + 머리 위 실행 중인 블록 ----------
const SCR = {
  tex: null, lab: null, L: [], edge: [], st: 0, K: 110, W: 1.62, D: .34, A: .74, // 칸 크기(svg 단위) · 칸의 실제 크기(칸) · 두께 · 그림이 앞에서 옆으로 돌아간 각도 (그림이 비스듬한 옆모습이라 앞과 옆에서 다 보이게)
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
  labels() { // 블록 모양 이름표 (칸 512×64, 2줄 × 16) + 말풍선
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
    { const y = 15 * 64 - 64; c.save(); c.translate(4, y + 4); c.lineWidth = 4; c.fillStyle = '#fff'; c.strokeStyle = '#c4c9d6'; c.font = F(44); const w = c.measureText('야옹~!').width + 56; c.beginPath(); c.moveTo(24, 0); c.lineTo(w - 24, 0); c.quadraticCurveTo(w, 0, w, 24); c.lineTo(w, 64); c.quadraticCurveTo(w, 88, w - 24, 88); c.lineTo(70, 88); c.lineTo(36, 114); c.lineTo(42, 88); c.lineTo(24, 88); c.quadraticCurveTo(0, 88, 0, 64); c.lineTo(0, 24); c.quadraticCurveTo(0, 0, 24, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#575e75'; c.fillText('야옹~!', 28, 46); c.restore(); this.say = [0, y / 1024, (w + 8) / 1024, (y + 122) / 1024, (w + 8) / 122]; }
    this.lab = R.gfx.makeTex(cv, true);
  },
  draw(alpha) {
    const C = [], B = G.barriers.filter(b => b.sc && G.tick < b.end); for (const m of G.mobs) if (m.type === 'cat' && m.alive && m.ex) C.push(m); for (const m of G.rmobs.values()) if (m.type === 'cat' && m.ex) C.push(m);
    if ((!C.length && !B.length) || !this.init()) return; const gfx = R.gfx, gl = gfx.gl, sb = R.bs, cam = R.cam, eye = cam.eye, me = G.me, T = this.D / 2, W = this.W, WH = [.002, .002, .001], tick = G.tick + alpha;
    const L = C.map(m => {
      const l = m.local, x = l ? lerp(m.px, m.x, alpha) : m.x, y = l ? lerp(m.py, m.y, alpha) : m.y, z = l ? lerp(m.pz, m.z, alpha) : m.z, [fr, bl, g, fl, hp] = m.ex; m._ry = lerpA(m._ry === undefined ? m.yaw : m._ry, m.yaw, .3);
      const F = lookVec(m._ry, 0), ca = Math.cos(this.A), sa = Math.sin(this.A), n = { x: ca * F.x - sa * F.z, z: ca * F.z + sa * F.x }, r = { x: n.z, z: -n.x }; // n 그림이 보는 쪽 · r 그림의 오른쪽 (고양이가 보는 쪽 = 둘 사이)
      const a = fl & 8 ? tick * .75 : 0, co = Math.cos(a), si = Math.sin(a), hc = .76 * g, hop = !(fl & 8) && fr ? .05 * g : 0, al = me && (m.owner === me.id || G.sameTeam(m.owner, me.id));
      const P = (u, h, o) => { const v = h - hc, u1 = u * co + v * si, v1 = v * co - u * si; return [x + r.x * u1 + n.x * o, y + hc + v1 + hop, z + r.z * u1 + n.z * o]; }; // 구르기 = 그림 가운데를 축으로
      const d = Math.hypot(x - eye.x, y + hc - eye.y, z - eye.z), nr = me && m.owner === me.id ? clamp((d - 1.2 * g) / 1.5, .22, 1) : 1; // 바로 앞의 내 고양이는 흐리게 (시야를 안 가리게)
      return { m, x, y, z, fr, bl, g, fl, hp, P, am: (fl & 1 ? al ? .4 : .05 : 1) * nr, show: !(fl & 1) || al, d, col: m.hurtTime > 0 ? [1, .45, .45] : fl & 4 ? [.55, .55, .6] : fl & 2 && (tick >> 1) % 2 ? [1, 1, .55] : [1, 1, 1] };
    }).sort((a, b) => b.d - a.d);
    const X = (v, g) => (v / 128 - .5) * W * g, Y = (v, g) => (105.3 / this.K - v / 128) * W * g; gl.depthMask(true); sb.reset(); // 옆면
    for (const { P, g, fr, am, col } of L) { sb.am = am; for (const [d, i, j, e, r, q, b] of this.edge[fr]) {
      const c = [r * col[0], q * col[1], b * col[2]], th = T * g, ln = [.02, .04, .1];
      for (const [p, n, cc] of [[th, th * .78, ln], [th * .78, -th * .78, c], [-th * .78, -th, ln]]) // 앞뒤 가장자리는 그림의 테두리 선, 가운데는 안쪽 색
        if (d < 2) { const x = X(i + d, g), a = d ? p : n, z = d ? n : p; sb.quad(P(x, Y(e, g), a), P(x, Y(e, g), z), P(x, Y(j, g), z), P(x, Y(j, g), a), WH, cc); } else { const y = Y(i + d - 2, g), a = d === 2 ? p : n, z = d === 2 ? n : p; sb.quad(P(X(j, g), y, a), P(X(e, g), y, a), P(X(e, g), y, z), P(X(j, g), y, z), WH, cc); } } }
    gfx.bind(); gfx.drawBatch(sb); sb.reset(); // 앞 · 뒤 그림
    for (const { P, g, fr, am, col } of L) { sb.am = am; const u = fr / 2, u1 = u + .5, a = -W / 2 * g, b = W / 2 * g, y0 = Y(128, g), y1 = Y(0, g), t = T * g; sb.quadUV(P(a, y0, t), P(b, y0, t), P(b, y1, t), P(a, y1, t), u, 0, u1, 1, col); sb.quadUV(P(b, y0, -t), P(a, y0, -t), P(a, y1, -t), P(b, y1, -t), u1, 0, u, 1, col); }
    gfx.bind(this.tex); gfx.drawBatch(sb); gfx.bind(); sb.reset(); sb.am = 1; gl.depthMask(false);
    // 말풍선 방패 (얇은 흰 돔) · 체력 막대
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), rt = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], at = (x, y, z, u, v) => [x + rt[0] * u + up[0] * v, y + up[1] * v, z + rt[2] * u + up[2] * v];
    for (const b of B) { const k = Math.min(1, (b.end - tick) / 5, (tick - b.t0 + 1) / 3), q = (i, j) => { const h = i / 6 * Math.PI / 2, w = j / 16 * Math.PI * 2; return [b.x + Math.cos(w) * Math.cos(h) * b.r, b.y + .05 + Math.sin(h) * (b.r + .5), b.z + Math.sin(w) * Math.cos(h) * b.r]; }; sb.am = .17 * k; for (let i = 0; i < 6; i++) for (let j = 0; j < 16; j++) sb.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), WH, i % 2 === j % 2 ? [1, 1, 1] : [.86, .82, 1]); }
    const S = L.filter(o => o.show && o.d < 40).map(o => { const h = clamp(o.d * .045, .09, 1.1); return { o, h, x: o.x, y: o.y + 1.5 * o.g + .16 + h * .6, z: o.z }; });
    for (const { o, h, x, y, z } of S) if (o.hp < 1) { sb.am = 1; const w = h * 1.9, v = -h * .72, t = h * .09; sb.quad(at(x, y, z, -w, v - t), at(x, y, z, w, v - t), at(x, y, z, w, v + t), at(x, y, z, -w, v + t), WH, [.2, 0, 0]); const e = -w + w * 2 * clamp(o.hp, 0, 1); sb.quad(at(x, y, z, -w, v - t), at(x, y, z, e, v - t), at(x, y, z, e, v + t), at(x, y, z, -w, v + t), WH, [.9, .15, .15]); }
    gfx.drawBatch(sb); sb.reset(); sb.am = 1;
    const img = (x, y, z, q, h) => { const w = h * q[4] / 2; sb.quadUV(at(x, y, z, -w, -h / 2), at(x, y, z, w, -h / 2), at(x, y, z, w, h / 2), at(x, y, z, -w, h / 2), q[0], q[1], q[2], q[3], [1, 1, 1]); };
    for (const { o, h, x, y, z } of S) if (o.bl >= 0 && this.L[o.bl]) img(x, y, z, this.L[o.bl], h); // 지금 실행 중인 블록
    for (const b of B) { const d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z), h = clamp(d * .06, .5, 1.3); sb.am = Math.min(1, (b.end - tick) / 4); img(b.x, b.y + 2.5 + h * .7, b.z, this.say, h); }
    sb.am = 1; gfx.bind(this.lab); gfx.drawBatch(sb); gfx.bind(); sb.reset();
  },
  drop(b, m, it) { const c = ITEMS[it].col, d = c.map(v => v * .75); b.box(m, -.2, -.08, -.1, .2, .08, .1, c); b.box(m, -.13, -.12, -.1, -.03, -.08, .1, d); }, // 바닥에 떨어진 블록 (R.frame)
};
SK.scRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
DRAW_T.push(alpha => SCR.draw(alpha));

BOT_JOB.scratch = (b, I, ai, t, dist, r) => {
  const c = SK.sc(b), H = SK.scCats(b).length; if (b.count('sc_code') && (c.n < 5 || !c.tb) && r < .5) botUse(b, 'sc_code'); for (const id in SC_SP) if (c.sp.length < 3 && b.count(id)) botUse(b, id);
  if (ai.scP === undefined || G.tick > ai.scT) { ai.scT = G.tick + 300; ai.scP = b.hp < 9 ? 4 : dist < 4 ? choice([1, 2, 4]) : choice([0, 0, 1, 3]); } if (c.pre !== ai.scP) botUse(b, 'sc_next'); // 15초마다 어울리는 프리셋으로
  else if (c.n >= Math.min(3, 1 + H * 2) && dist < 14 && (!H || c.tb)) botUse(b, 'sc_flag'); if (dist < 3.5 && r < .12) botUse(b, 'sc_stop');
};
