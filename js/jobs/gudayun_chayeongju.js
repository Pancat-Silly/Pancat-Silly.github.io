// ===================== 구다윤&차영주 (gudayun_chayeongju) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB
// 개발 도구 결과물(tools/modjobs_done/gudayun_chayeongju/)을 게임 코드로 옮긴 것. 동작 · 수치는 결과물 코드와 같다
// 두 인격이 한 몸: 차영주 모드(저항 2 · 근접 · 도발) ↔ 구다윤 모드(신속 1 · 점프 강화 1 · 빔). 여기스터디스왑교육원으로 1~3번 칸 능력이 통째로 바뀐다
// 지금 모드는 p.st.mode ('cha' | 'gu'), 모두에게는 SK.jv 상태 { m, g(기 모으는 중), b(경영학 무적) } → 다른 사람 머리 위 글자(badge) · 기 원 · 무적 반짝임
// 에셋 사진(구다윤.png · 차영주.png, 머리 위 가면)은 사용자 요청으로 머리 위 글자로 바꿈 (본인에게는 안 보임)
const GC_CHA = ['cyj_punch', 'cyj_glance', 'cyj_dash'], GC_GU = ['gdy_beam', 'gdy_scholar', 'gdy_mgmt'];
JOBS.gudayun_chayeongju = { name: '구다윤&차영주', icon: '🎭', desc: '미완성 직업 · 전환형 · 근접 차영주와 원거리 구다윤을 바꿔 가며 싸워요', kit: [['cyj_punch'], ['cyj_glance'], ['cyj_dash'], ['gc_swap']], maxHp: 20, wip: true,
  demo: [...GC_CHA, ...GC_GU, 'gc_swap'],
  groups: [
    { t: '👊 차영주 모드 · 처음 모습', ids: GC_CHA, pas: [['🛡️', '단단한 몸', '받는 피해가 늘 40% 줄어요']] },
    { t: '🔆 구다윤 모드', ids: GC_GU, pas: [['👟', '가벼운 몸', '늘 빠르고 높이 뛰어요 (신속 1 · 점프 강화 1)'], ['🎯', '조준', '웅크리면 화면이 확대돼요']] },
    { t: '🔄 공동 스킬', ids: ['gc_swap'] },
  ] };

Object.assign(ITEMS, {
  // 차영주
  cyj_punch: { name: '여기스터디사이버펀치', hl: '펀치', icon: '👊', use: 'skill', atk: true, cd: .8, group: 'cyj_punch', cast: 'gcPunch', lore: '앞의 적을 모두 때려요 · 가까울수록 아파요', tags: ['⚔ 3~8', '📏 3칸'] },
  cyj_glance: { name: '곁눈질', icon: '👀', use: 'skill', cd: 15, group: 'cyj_glance', cast: 'gcGlance', lore: '기를 모은 만큼 주위 적을 나에게 끌어와요', tags: ['📏 주위 6칸'], more: '5초까지 모을 수 있고, 다시 누르면 일찍 풀려요 · 모으는 동안 느려지고(구속 3) 받는 피해가 40% 줄어요 · 모으는 동안 다른 능력은 못 써요 · 쿨타임은 풀 때부터 돌아요' },
  cyj_dash: { name: '차라리 영을 주지', icon: '💨', use: 'skill', cd: 6, group: 'cyj_dash', cast: 'gcDash', lore: '앞으로 대쉬하고, 도착한 곳의 적을 1초 스턴시켜요', tags: ['📏 3칸'], more: '도착한 곳 2칸 안의 적이 스턴에 걸려요' },
  // 구다윤
  gdy_beam: { name: '여기스터디사이버평생빔', hl: '빔', aim: true, icon: '🔆', use: 'skill', atk: true, cd: 1.5, group: 'gdy_beam', cast: 'gcBeam', lore: '멀리서 맞힐수록 아픈 빔을 쏴요', tags: ['⚔ 2~10', '📏 45칸'], more: '35칸부터 최대 피해' },
  gdy_scholar: { name: '장학금 혜택', icon: '🎓', use: 'skill', cd: 20, group: 'gdy_scholar', cast: 'gcScholar', lore: '5초 동안 빔이 벽을 뚫고 바로 꽂혀요', more: '쓰는 순간 모든 적의 위치가 3초 동안 보여요' },
  gdy_mgmt: { name: '경영학 67%', icon: '📊', use: 'skill', cd: 20, group: 'gdy_mgmt', cast: 'gcMgmt', lore: '2초 동안 무적이에요 · 그 뒤 3초는 느려지고 능력을 못 써요', more: '무적인 동안 신속 2 · 그 뒤 구속 3' },
  // 공동
  gc_swap: { name: '여기스터디스왑교육원', hl: '스왑', icon: '🔄', use: 'skill', cd: 7, group: 'gc_swap', cast: 'gcSwap', lore: '차영주 ↔ 구다윤 모드를 바꿔요', more: '지금 모드의 능력이 진행 중이면 못 바꿔요 · 바꾸면 기본 공격 말고는 쿨타임 3초가 생겨요' },
});
Object.assign(ITEM_ART, {
  cyj_punch: { l: [['item/bone']], h: 1 }, cyj_glance: { l: [['item/ender_eye']] }, cyj_dash: { l: [['item/feather']] },
  gdy_beam: { l: [['item/blaze_rod']], h: 1 }, gdy_scholar: { l: [['item/gold_ingot']] }, gdy_mgmt: { l: [['item/writable_book']] }, gc_swap: { l: [['item/ender_pearl']] },
});

Object.assign(SK, {
  GC_R_GLANCE: 6, GC_BEAM_FULL: 35, GC_PIERCE_T: 100, GC_PUNCH_MIN: 3, GC_PUNCH_MAX: 8, // 곁눈질 범위 · 빔 최대 피해 거리 · 장학금 벽 통과 5초 · 펀치 피해
  GC_BLUE: [.4, .7, 1], GC_BEAM: [.3, .8, 1],
  gcMode(p) { return p.st.mode || 'cha'; },
  gcBeamDmg(d) { return Math.round((2 + 8 * Math.min(d / SK.GC_BEAM_FULL, 1)) * 10) / 10; },
  // 빔 색 = 그 거리에서 맞으면 줄 피해 (사용자 요청): 하늘색(2) → 노란색(6) → 빨간색(10, 35칸부터)
  gcBeamCol(d) { const k = clamp(d / SK.GC_BEAM_FULL, 0, 1) * 2, C = [SK.GC_BEAM, [1, .85, .2], [1, .18, .12]], i = k < 1 ? 0 : 1; return C[i].map((v, j) => lerp(v, C[i + 1][j], k - i)); },
  gcBar(p, m) { p.actionbar && p.actionbar(m); },
  gcSync(p) { const st = p.st; SK.jv(p, { m: SK.gcMode(p), g: st.glance ? 1 : 0, b: G.tick < (st.bmEnd || 0) && G.tick < (st.bmInv || 0) ? Math.max(0, st.bmInv - G.tick) : 0 }); }, // b = 남은 무적 틱
  // 다른 능력을 못 쓰는 때: 기 모으는 중 · 경영학 후유증
  gcLocked(p) {
    if (p.st.glance) { SK.gcBar(p, '§c기를 모으는 중이에요 §7곁눈질을 다시 누르면 풀려요'); return true; }
    if (G.tick < (p.st.lockUntil || 0)) { SK.gcBar(p, '§c경영학 후유증이에요 §7' + Math.ceil((p.st.lockUntil - G.tick) / 20) + '초 뒤에 쓸 수 있어요'); return true; }
    return false;
  },
  // 지금 모드의 능력이 진행 중인지 (스왑 막기)
  gcRunning(p) { const st = p.st, now = G.tick; return SK.gcMode(p) === 'cha' ? !!st.glance || !!(st.taunt && now < st.taunt.until) : now < (st.scholarEnd || 0) || now < (st.bmEnd || 0); },
  // 끌어당기기 (도발): t 를 p 쪽으로 (다른 사람이면 네트워크로)
  gcPull(t, p, s) { const dx = p.x - t.x, dz = p.z - t.z, l = Math.hypot(dx, dz) || 1, o = { k: 'kb', t: t.id, dx: r1(dx / l), dz: r1(dz / l), s, up: 0 }; if (t.local) G.applyKb(t, o); else NET.emit(o); },
  // ---------- 차영주 ----------
  gcPunch(p) {
    const f = lookVec(p.yaw, 0), ey = p.y + p.eye;
    const list = otherTargets(p, 3).filter(t => { const dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz) || .001; return (dx * f.x + dz * f.z) / l > .3 && Math.hypot(dx, dz) <= 3 + t.w / 2 && Math.abs(t.y + t.h / 2 - ey) < 2.6; });
    G.sound('swing_', p); SK.vfx(['p', 'sweep', p.x + f.x, p.y + p.h * .5, p.z + f.z, 1, p.yaw]); // 마크 휘두르기와 똑같이: 보는 방향 1칸 앞 · 몸 가운데 높이 (Player.sweepAttack) · 모두에게
    if (!list.length) return true; // 헛손질도 쿨타임 (결과물은 0.8초 쿨 없이 연타됐음)
    for (const t of list) {
      const dd = Math.min(3, dist3(p, t)), dmg = Math.round((SK.GC_PUNCH_MIN + (SK.GC_PUNCH_MAX - SK.GC_PUNCH_MIN) * (1 - dd / 3)) * 10) / 10;
      SK.deal(t, dmg, p, 'melee', .6); G.fx('mccrit', t.x, t.y + 1, t.z);
    }
    G.sound('hit_', p); return true;
  },
  gcGlance(p) {
    if (p.st.glance) { SK.gcRelease(p); return 'nocd'; }
    if (SK.gcLocked(p)) return false;
    p.st.glance = { start: G.tick }; SK.gcSync(p); SK.mcs('charge', p); SK.gcBar(p, '§b기를 모으는 중... (다시 누르면 풀림)');
    return 'nocd'; // 쿨타임은 기를 풀 때 시작
  },
  // 곁눈질 풀기 (5초 다 참 / 다시 눌러 일찍) → 6칸 안 적이 모은 시간만큼 도발
  gcRelease(p) {
    const st = p.st, g = st.glance; if (!g) return; st.glance = null; SK.gcSync(p);
    const secs = Math.min(5, (G.tick - g.start) / 20); p.clearEff('slowness'); p.setCd('cyj_glance', 15);
    SK.vfx(['r', p.x, p.y + .2, p.z, SK.GC_R_GLANCE, [.5, .7, 1], 40, 'mcspell'], ['r', p.x, p.y + .2, p.z, SK.GC_R_GLANCE / 2, [.5, .7, 1], 20, 'mcspell'], ['p', 'mcmagic', p.x, p.y + 1.2, p.z, 16]); G.sound('anvil_', p);
    if (secs < .3) { SK.gcBar(p, '§7기가 흩어졌어요'); return; }
    const list = otherTargets(p, SK.GC_R_GLANCE).filter(t => t.kind !== 'mob');
    st.taunt = { list, until: G.tick + Math.round(secs * 20) };
    SK.gcBar(p, '§b곁눈질! §f' + list.length + '명 도발 (' + secs.toFixed(1) + '초)');
    for (const t of list) SK.vfx(['p', 'mcangry', t.x, t.y + 2, t.z, 4], ['l', p.x, p.y + 1.2, p.z, t.x, t.y + 1.2, t.z, SK.GC_BLUE, .5, 'mcmagic']); // 끌려가는 줄
  },
  gcDash(p) {
    if (SK.gcLocked(p)) return false;
    const fx = p.x, fz = p.z; SK.blink(p, 3); G.sound('swing_', p);
    SK.vfx(['p', 'mccloud', fx, p.y + .4, fz, 8], ['p', 'mccloud', (fx + p.x) / 2, p.y + .4, (fz + p.z) / 2, 6], ['p', 'mccloud', p.x, p.y + .4, p.z, 10]);
    G.after(2, () => {
      if (!p.alive) return; const list = otherTargets(p, 2).filter(t => t.kind !== 'mob');
      for (const t of list) { SK.effOn(t, 'slowness', 9, 1); SK.effOn(t, 'weakness', 4, 1); SK.effOn(t, 'glowing', 0, 1); SK.vfx(['p', 'mccrit', t.x, t.y + 1.2, t.z, 10], ['r', t.x, t.y + 2.1, t.z, .45, [1, .9, .35], 8, 'mcspell']); } // 스턴 = 결과물 api.stun 그대로
      if (list.length) { G.sound('anvil_', p); SK.gcBar(p, '§e스턴! §f' + list.length + '명'); }
    });
    return true;
  },
  // ---------- 구다윤 ----------
  gcBeam(p) {
    const e = { x: p.x, y: p.y + p.eye, z: p.z }, d = lookVec(p.yaw, p.pitch), maxD = 45; // 웅크려도 사거리는 그대로 (사용자 요청)
    G.sound('bow_', p, undefined, .6);
    if (G.tick < (p.st.scholarEnd || 0)) { // 장학금 혜택 중: 벽을 뚫는 즉발 빔 (조준선과 적 몸 사이 거리)
      let best = null, bp = 1e9;
      for (const t of otherTargets(p, maxD + 2)) for (const h of [.3, .9, 1.5]) { // 발 · 몸통 · 머리 높이
        const cx = t.x - e.x, cy = t.y + h - e.y, cz = t.z - e.z, pr = cx * d.x + cy * d.y + cz * d.z; if (pr < 0 || pr > maxD) continue;
        if (Math.hypot(cx - d.x * pr, cy - d.y * pr, cz - d.z * pr) < 1 && pr < bp) { best = t; bp = pr; }
      }
      const len = best ? bp : maxD, end = { x: e.x + d.x * len, y: e.y + d.y * len, z: e.z + d.z * len };
      { const n = Math.max(1, Math.ceil(len / 5)), at = s => [e.x + d.x * s, e.y - .1 * (1 - s / len) + d.y * s, e.z + d.z * s]; // 5칸씩 나눠 거리(피해)별 색
        SK.vfx(...Array.from({ length: n }, (_, i) => ['l', ...at(Math.min(len, i ? len * i / n : .6)), ...at(len * (i + 1) / n), SK.gcBeamCol(len * (i + 1) / n), .35, 'sq'])); }
      G.emitAndApply({ k: 'jev', j: 'gudayun_chayeongju', y: 'zap', by: p.id, p: [r1(end.x), r1(end.y), r1(end.z)], d: r1(len) }); // 바로 꽂히는 빔도 거리만큼 올라가는 음
      if (best) { const dmg = SK.gcBeamDmg(dist3(p, best)); SK.deal(best, dmg, p, 'magic', .5, e); SK.np('mcspark', best.x, best.y + 1, best.z, 18, SK.gcBeamCol(dist3(p, best))); SK.gcBar(p, '§b관통 빔! §f' + dmg + ' 피해'); }
      else SK.gcBar(p, '§7관통 빔이 빗나갔어요');
      return true;
    }
    SK.bolt(p, { speed: 1.8, gravity: 0, size: .35, life: Math.round(maxD / 36 * 20), color: SK.GC_BEAM, trail: 5, shape: 'gcShot',
      onHit(t, pos) { const dmg = SK.gcBeamDmg(dist3(e, pos)); SK.deal(t, dmg, p, 'magic', .5, e); SK.np('mcspark', pos.x, pos.y, pos.z, 18, SK.gcBeamCol(dist3(e, pos))); SK.gcBar(p, '§b빔 적중! §f' + dmg + ' 피해'); } });
    return true;
  },
  // 빔 소리 (브롤스타즈 파이퍼처럼, 사용자 요청): 멀리 갈수록 = 피해가 셀수록 높은 음. 35칸에서 가장 높음. 쏜 사람은 늘 또렷하게, 다른 사람은 총알 자리에서
  gcNote(by, pos, d) { const k = Math.min(1, d / SK.GC_BEAM_FULL), mine = G.me && by === G.me.id; AU.sfx('pling', mine ? null : pos, mine ? .3 + k * .2 : .9, Math.pow(2, -.75 + k * 1.75)); },
  gcScholar(p) {
    if (SK.gcLocked(p)) return false;
    let n = 0; for (const t of otherTargets(p)) if (t.kind !== 'mob') { SK.effOn(t, 'glowing', 0, 3); n++; }
    p.st.scholarEnd = G.tick + SK.GC_PIERCE_T; SK.mcs('scholar', p); SK.np('mchappy', p.x, p.y + 1, p.z, 18);
    SK.title(p, '§6장학금 혜택!', '§7' + SK.GC_PIERCE_T / 20 + '초 동안 빔이 벽을 통과합니다'); SK.gcBar(p, '§e발광 ' + n + '명');
    return true;
  },
  gcMgmt(p) {
    if (SK.gcLocked(p)) return false;
    const st = p.st, id = G.tick + ':' + Math.random(); st.bmId = id; st.bmEnd = G.tick + 100; st.bmInv = G.tick + 40;
    p.addEff('speed', 1, 2); p.addEff('resistance', 4, 2); // 저항 5 = 받는 피해 -100%
    SK.mcs('guard', p); SK.np('mctotem', p.x, p.y + 1, p.z, 30); SK.gcBar(p, '§a경영학 67%! §f2초 무적'); SK.gcSync(p);
    G.after(40, () => {
      if (!p.alive || st.bmId !== id) return;
      p.addEff('slowness', 2, 3); st.lockUntil = G.tick + 60; SK.gcSync(p); SK.np('mceffect', p.x, p.y + 1, p.z, 14, [.35, .42, .5]); SK.gcBar(p, '§c후유증... 3초간 스킬 봉인');
    });
    return true;
  },
  // 핫바를 그 모드 능력으로 맞춤: 두 모드 능력을 모두 걷어 내고 1~3번 칸(다른 게 있으면 빈칸)에 → 몇 번을 불러도 중복되지 않음
  gcKit(p, mode) {
    const all = [...GC_CHA, ...GC_GU], at = []; p.inv.forEach((s, i) => { if (s && all.includes(s.id)) { p.inv[i] = null; at.push(i); } });
    (mode === 'cha' ? GC_CHA : GC_GU).forEach((id, i) => { let k = at[i]; if (k === undefined) k = !p.inv[i] ? i : p.inv.findIndex(s => !s); if (k >= 0) p.inv[k] = mkSlot(id, 1); });
  },
  // ---------- 공동: 모드 전환 (1~3번 능력을 그 자리에서 바꿈) ----------
  gcSwap(p) {
    if (SK.gcRunning(p)) { SK.gcBar(p, '§c능력이 진행 중이에요 §7끝난 뒤에 바꿀 수 있어요'); return false; }
    const mode = SK.gcMode(p), to = mode === 'cha' ? GC_GU : GC_CHA;
    SK.gcKit(p, mode === 'cha' ? 'gu' : 'cha');
    for (const id of to.slice(1)) p.setCd(id, Math.max(3, p.cdLeft(id) / 20)); // 기본 공격(첫 번째)은 빼고 3초
    if (mode === 'cha') p.clearEff('resistance'); else { p.clearEff('speed'); p.clearEff('jump_boost'); }
    p.st.mode = mode === 'cha' ? 'gu' : 'cha'; SK.gcSync(p);
    SK.mcs('swap', p); SK.np('mcportal', p.x, p.y + 1, p.z, 40);
    SK.title(p, p.st.mode === 'cha' ? '§c차영주' : '§b구다윤', '§7모드 전환');
    return true;
  },
});

JOB_HOOK.gudayun_chayeongju = {
  tick(p) {
    const st = p.st, now = G.tick, mode = SK.gcMode(p);
    if (!st.gcInit) { st.gcInit = 1; SK.gcSync(p); } // 경기 시작 · 능력 바꾸기 직후 (respawn 전)
    if (now % 10 === 0) { // 모드별 상시 효과
      if (mode === 'cha') p.addEff('resistance', 1, 1.5);
      else { p.addEff('jump_boost', 0, 1.5); if (now >= (st.bmEnd || 0)) p.addEff('speed', 0, 1.5); }
    }
    if (st.bmInv && now === st.bmInv) SK.gcSync(p); // 무적 끝 (반짝임 끄기)
    const g = st.glance; // 곁눈질: 기 모으는 중
    if (g) {
      if (now >= g.start + 100) SK.gcRelease(p);
      else { const t0 = now - g.start; if (t0 % 10 === 0) { p.addEff('slowness', 2, 1); p.addEff('resistance', 1, 1); SK.gcBar(p, '§b기 모으는 중 ' + (t0 / 20).toFixed(1) + ' / 5.0초'); } }
    }
    const ta = st.taunt; // 곁눈질 뒤 도발: 적을 내 쪽으로 끌어당김
    if (ta) {
      if (now >= ta.until) st.taunt = null;
      else if (now % 4 === 0) for (const t of ta.list) { if (!t.alive || t.kind === 'mob' || t.spectator) continue; if (dist3(p, t) > 2.5) { SK.gcPull(t, p, .45); if (now % 8 === 0) SK.np('mcangry', t.x, t.y + 2, t.z, 1); } }
    }
  },
  ev(ev) { if (ev.y === 'zap') { const n = Math.max(1, Math.round(ev.d / 5.4)); for (let i = 0; i < n; i++) G.after(i, () => SK.gcNote(ev.by, { x: ev.p[0], y: ev.p[1], z: ev.p[2] }, i * 5.4)); } },
  respawn(p) { p.st.mode = 'cha'; SK.gcKit(p, 'cha'); /* 구다윤 모드로 죽어도 핫바까지 차영주로 (예전엔 구다윤 아이템이 남아 스왑하면 중복됐음) */ p.st.gcInit = 1; SK.gcSync(p); },
  // 모든 클라이언트: 기 모으는 원 · 경영학 무적 반짝임
  vis(e, s, age, now) {
    if (s.g && now % 5 === 0) { SK.srRing(e.x, e.y + .1, e.z, SK.GC_R_GLANCE, SK.GC_BLUE, 20, 'mcspell'); G.particles('mcportal', e.x, e.y + 1, e.z, 4); }
    if (s.b && age < s.b && now % 3 === 0) G.particles('mctotem', e.x, e.y + 1, e.z, 3);
  },
  // 머리 위 지금 인격 이름 (다른 사람에게만, 사용자 요청: 사진 대신 글자 · 본인은 안 보임)
  badge(e, s, age, tg, self) { if (self || tg !== e || !s) return ''; return s.m === 'gu' ? '<span class="jb gc gu">구다윤</span>' : '<span class="jb gc cha">차영주</span>'; },
  // 구다윤 웅크려 조준: 화면 확대
  zoom(p) { return SK.gcMode(p) === 'gu' && p.sneaking ? .3 : 1; }, // 약 3.3배 (마크 망원경은 10배라 PvP엔 너무 큼) · 감도도 같이 낮아짐 (UI.look) · 조준경 테두리 #scopeOv
};

// 구다윤 빔 총알 (모든 클라이언트, 사용자 요청): 살짝 큰 단순한 사각형 하나 + 작은 네모 꼬리 · 색은 피해에 따라(gcBeamCol), 크기는 최대 피해에서 +20% · 3틱(5.4칸)마다 한 음씩 올라감
VBOLT_TICK.gcShot = b => {
  const sp = Math.hypot(b.vx, b.vy, b.vz), d = b.age * sp; b.col = SK.gcBeamCol(d);
  if (b.age > 1) for (let i = 1; i <= 3; i++) G.particles('sq', b.x - b.vx * i / 3, b.y - b.vy * i / 3, b.z - b.vz * i / 3, 1, SK.gcBeamCol(d - sp * i / 3));
  if (b.age % 3 === 1) SK.gcNote(b.id.slice(0, b.id.lastIndexOf(':v')), { x: b.x, y: b.y, z: b.z }, d);
};
DRAW_HOOKS.push((b, alpha) => { const q = 1 - alpha; for (const v of G.vbolts) if (v.s === 'gcShot' && v.age > 0) b.cube(v.x - v.vx * q, v.y - v.vy * q, v.z - v.vz * q, .17 * (1 + .2 * Math.min(1, v.age * Math.hypot(v.vx, v.vy, v.vz) / SK.GC_BEAM_FULL)), v.col); });

BOT_JOB.gudayun_chayeongju = (b, I, ai, t, dist) => {
  if (SK.gcMode(b) === 'cha') {
    if (dist < 3) botUse(b, 'cyj_punch'); else if (dist < 9 && Math.random() < .03) botUse(b, 'cyj_dash');
    if (Math.random() < .01) botUse(b, 'cyj_glance');
    if (b.st.glance && (dist < 4 || G.tick - b.st.glance.start > 60)) botUse(b, 'cyj_glance'); // 가까이 오면 일찍 풀기
    if (dist > 12 && Math.random() < .01) botUse(b, 'gc_swap');
  } else {
    if (dist > 5) botUse(b, 'gdy_beam'); if (Math.random() < .01) botUse(b, 'gdy_scholar');
    if (dist < 5 && Math.random() < .01) botUse(b, 'gdy_mgmt'); if (dist < 5 && Math.random() < .02) botUse(b, 'gc_swap');
  }
};
