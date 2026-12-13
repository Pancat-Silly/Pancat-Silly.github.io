// ===================== 정연도령 (jeongyeon) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB
// 목숨마다 모드가 바뀐다: 홀수번째 목숨(사망 0·2·4 …) = 뱅학도령(꼬깔콘 안 씀) · 짝수번째 목숨(사망 1·3·5 …) = 정연집합(꼬깔콘 씀)
// 모드별 능력은 SK.JY_MODES.<모드>.kit 에 넣는다(지금은 틀만 있음). 부활할 때 JOB_HOOK.respawn 이 그 모드 킷으로 핫바를 바꾼다
JOBS.jeongyeon = { name: '정연도령', icon: '🌽', desc: '미완성 직업 · 홀수번째 목숨은 뱅학도령, 짝수번째 목숨은 꼬깔콘을 쓴 정연집합으로 변해요', kit: [['stone_sword']], maxHp: 20, wip: true };

Object.assign(SK, {
  JY_CONE: [[.95, .72, .25], [.78, .45, .12]], // 꼬깔콘 색 (밝은 줄 · 어두운 줄)
  // 모드: bh = 뱅학도령, jy = 정연집합. kit = 그 모드의 핫바(JOBS.kit 형식), maxHp = 그 모드 최대 체력, hat = 꼬깔콘
  JY_MODES: {
    bh: { name: '뱅학도령', color: '§e', hat: false, maxHp: 20, kit: [['stone_sword']] },
    jy: { name: '정연집합', color: '§6', hat: true, maxHp: 20, kit: [['stone_sword']] },
  },
  // 목숨 번호 = 사망 수 + 1 → 홀수번째 목숨이면 뱅학도령. 다른 사람 화면은 부활 때 보낸 jv 상태(m)를 먼저 봄
  jyMode(e) {
    if (!e.local) { const v = G.jvis.get(e.id); if (v && v.j === 'jeongyeon' && v.s && v.s.m) return v.s.m; }
    if (e.jyForce) return e.jyForce; // 테스트용: p.jyForce = 'bh' | 'jy'
    return (e.deaths | 0) % 2 ? 'jy' : 'bh';
  },
  // 지금 목숨의 모드로 핫바 · 최대 체력을 맞춤 (부활할 때마다)
  jyApply(p) {
    const id = SK.jyMode(p), M = SK.JY_MODES[id]; p.st.jy = id;
    p.inv = new Array(9).fill(null); M.kit.forEach((k, i) => { if (k) p.inv[i] = mkSlot(k[0], k[1] || 1); }); if (p.sel > 8) p.sel = 0;
    p.st.modHp = (M.maxHp || 20) - (JOBS.jeongyeon.maxHp || 20); p.hp = p.maxHp(); p.updAttr();
    SK.jv(p, { m: id }); // 꼬깔콘 · 모드 표시를 모두에게
    SK.title(p, M.color + M.name, '§7' + ((p.deaths | 0) + 1) + '번째 목숨');
  },
  // 꼬깔콘: 머리 위에 층층이 좁아지는 원뿔 (10_render.js drawPlayer 의 JOB_HOOK.head 에서 부름, 머리 좌표 = 픽셀 단위)
  jyHat(b, hm, tint) {
    let m = M4.T(hm, 0, 8, 0); m = M4.RZ(m, .12); m = M4.RX(m, -.08); // 살짝 기울여 씀
    const C = SK.JY_CONE, N = 6, H = 1.3;
    for (let i = 0; i < N; i++) { const r = 3 * (1 - i / N) + .3, c = C[i % 2]; b.box(m, -r, i * H, -r, r, (i + 1) * H, r, tint(c)); }
  },
});

JOB_HOOK.jeongyeon = {
  respawn(p) { SK.jyApply(p); },
  tick(p) { if (!p.st.jy) SK.jyApply(p); }, // 경기 시작 · 능력 바꾸기 직후 등 respawn 전에 st 가 비었을 때
  head(b, hm, e, tint) { if (SK.JY_MODES[SK.jyMode(e)].hat) SK.jyHat(b, hm, tint); }, // 모든 클라이언트: 정연집합이면 꼬깔콘
};

BOT_JOB.jeongyeon = (b, I, ai, t, dist) => {
  const m = b.st.jy || SK.jyMode(b);
  if (m === 'bh') { /* 뱅학도령 능력 사용 (능력이 정해지면) */ }
  else { /* 정연집합 능력 사용 (능력이 정해지면) */ }
};
