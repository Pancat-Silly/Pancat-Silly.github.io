// ===================== 슬라임 (slime) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 봇 행동 → BOT_JOB. 게임 엔진 쪽 훅(맞을 때·그리기 등)은 05~10 모듈에 그대로 있다
JOBS.slime = { name: '슬라임', icon: '🟦', desc: '체력이 곧 몸 크기 · 체력이 많을수록 크고 세고 빠르고, 다칠수록 작아져요 · 최대 체력 20', kit: [['slime_axe'], ['cutter']], maxHp: 20 }; // no armor / shield (removed on request)

Object.assign(ITEMS, {
  slime_axe: { name: '돌 도끼', icon: '🪓', dmg: 7, spd: .8, axe: true, slime: true, col: [.55, .55, .55], lore: '내 체력이 많을수록 더 세게 때리고, 멀리 닿고, 세게 밀쳐요' },
  slime_shield: { name: '방패', icon: '🛡️', use: 'shield', col: [.6, .45, .3] },
  cutter: { name: '절단기', icon: '✂️', use: 'skill', cd: .5, group: 'cutter', cast: 'cutter', lore: '주위 3칸 안 모두에게서 슬라임볼이 떨어지고 4칸 안 모두(나 포함) 1 피해 · 3초 빨라져요' },
  slimeball: { name: '슬라임볼', icon: '🟢', use: 'skill', cd: .5, group: 'slime', cast: 'slimeball', consume: true, stack: true, pick: true, lore: '체력 1 회복 + 2.5초 받는 피해 감소 (저항 1)' },
});

Object.assign(SK, {
  cutter(p) {
    p.addEff('speed', 0, 3);
    for (const t of G.targets()) if (dist3(t, p) <= 3) G.spawnDrop(t.x, t.y + 1, t.z, p);
    for (const t of G.targets()) if (dist3(t, p) <= 4) { if (t === p) p.hurt(1, { type: 'explosion', nokb: true, exact: true }); else G.damage(t, 1, { type: 'explosion', by: p.id, nokb: true }); }
    AU.sfx('splat', p); G.fx('slime', p.x, p.y + 1, p.z); return true;
  },
  slimeball(p) { p.heal(1); p.addEff('resistance', 0, 2.5); G.particles('heart', p.x, p.y + p.h, p.z); AU.sfx('eat', p); return true; },
});

BOT_JOB.slime = (b, I, ai, t, dist, r, wantYaw) => {
  if (dist < 3.5 && r < .3) botUse(b, 'cutter'); if (b.hp < 30) botUse(b, 'slimeball');
};
