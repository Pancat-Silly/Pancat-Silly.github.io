// ===================== 얼빙 (ice_wizard) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 봇 행동 → BOT_JOB. 게임 엔진 쪽 훅(맞을 때·그리기 등)은 05~10 모듈에 그대로 있다
JOBS.ice_wizard = { name: '얼빙', icon: '🧊', desc: '제어형 · 상대를 얼음 감옥에 가두고 싸워요', kit: [['frost'], ['icejail']] };

Object.assign(ITEMS, {
  frost: { name: '서리 검', icon: '❄️', dmg: 6, spd: 1.6, sword: true, frost: true, col: [.6, .85, 1], lore: '꽉 찬 공격으로 맞히면 1초 동안 느려져요' },
  icejail: { name: '얼음 감옥', icon: '🧊', use: 'skill', cd: 10, group: 'ice', cast: 'icejail', lore: '가장 가까운 적을 약 5초 동안 얼음벽에 가둬요', tags: ['📏 15칸'], more: '벽은 7×7칸, 높이 4칸 · 감옥 안에서 내가 때리는 피해 +3, 적이 때리는 피해 -4' },
});

Object.assign(SK, {
  icejail(p) {
    AU.sfx('anvil', p, .8);
    const t = nearestOf(p, otherPlayers(p, 15)); if (!t) { p.fail('§c15칸 안에 적이 없어요'); return true; }
    G.emitAndApply({ k: 'ice', x: Math.floor(t.x), y: Math.floor(t.y + .1), z: Math.floor(t.z), by: p.id });
    G.sound('anvil_', t);
    return true;
  },
});

BOT_JOB.ice_wizard = (b, I, ai, t, dist, r, wantYaw) => {
  if (dist < 14) botUse(b, 'icejail');
};
