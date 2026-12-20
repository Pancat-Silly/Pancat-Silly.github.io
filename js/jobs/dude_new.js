// ===================== dude (New) (dude_new) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 봇 행동 → BOT_JOB. 게임 엔진 쪽 훅(맞을 때·그리기 등)은 05~10 모듈에 그대로 있다
JOBS.dude_new = { name: 'dude', icon: '🎣', desc: '춤으로 모은 개구리에게 탄피 찾기 · 낚시를 시켜 버프와 총알을 만들고 한 방 권총 · 체력 40', kit: [['stone_sword'], ['dance'], ['pistol'], ['df_find'], ['df_fish']], maxHp: 40, tag: 'New',
  demo: ['stone_sword', 'dance', 'df_find', 'df_fish', 'jinju_crate', 'casing', 'palladium', 'pistol'] }; // New variant of dude: picked on the dude card (not in JOB_ORDER)

SOUNDS.jinju_crate = 'sounds/jobs/dude_new/jinju_crate.mp3'; // 사용자가 보낸 노래에서 딴 "진주나무 크레이트" (크레이트를 열 때)

// slot: 핫바에서 늘 들어가는 칸 (Player.addItem, 그 칸이 차 있으면 빈 칸). 크레이트 6번 · 총알 7번 · 탄피 8번 · 팔라듐 9번, 모두 개수 제한 없이 쌓임 (사용자 요청)
Object.assign(ITEMS, {
  dance: { name: '댄스', icon: '🕺', use: 'skill', cd: 15, group: 'dance', cast: 'dance', col: [.35, .75, .3], lore: '누르면 제자리 춤(못 움직임) · 1초마다 개구리가 하나씩 모여요 · 다시 누르면 그만두고 모인 개구리를 데려와요 · 개구리는 탄피 찾기와 낚시 시키기에 써요' },
  pistol: { name: '권총', icon: '🔫', use: 'gun', col: [.22, .22, .25], lore: '총알이 있을 때 꾹 눌러 조준(느려짐), 떼면 일직선으로 발사 · 플레이어를 맞히면 컷씬과 함께 바로 처치' },
  df_find: { name: '땅에 떨어진 탄피 찾기', hl: '탄피 찾기', icon: '🔍', use: 'skill', cd: .25, group: 'df_find', cast: 'dfFind', col: [.8, .62, .3], lore: '개구리를 보내 한 마리마다 10% 확률로 탄피를 찾아요 · 이어서 쓸 때마다 1마리 → 10% → 25% → 50% → 전부를 보내요 · 웅크리고 쓰면 1마리씩만 · 보낸 개구리는 사라져요' },
  df_fish: { name: '낚시 시키기', hl: '낚시', icon: '🎣', use: 'skill', cd: .25, group: 'df_fish', cast: 'dfFish', col: [.3, .55, .9], lore: '개구리를 낚시 보내요 · 3초마다 다 같이 낚고 한 마리마다 20% 확률로 진주나무 크레이트 · 낚시 보낸 개구리는 사라지지 않고 계속 낚아요 · 이어서 쓸 때마다 1마리 → 10% → 25% → 50% → 전부 · 웅크리고 쓰면 1마리씩만' },
  jinju_crate: { name: '진주나무 크레이트', icon: '📦', use: 'skill', cd: 2, group: 'jinju_crate', cast: 'dfCrate', consume: true, stack: true, slot: 5, col: [.9, .85, .8], lore: '열면 신속 · 힘 · 체력 증가 · 회복 중 하나 (죽기 전까지, 같은 게 또 나오면 1단계 더 높게) · 10% 확률로 팔라듐' },
  dude_bullet: { name: '총알', icon: '🔸', stack: true, slot: 6, col: [.85, .7, .3], lore: '권총 총알 · 탄피 1개 + 팔라듐 1개로 만들어요' },
  casing: { name: '탄피', icon: '🟤', use: 'skill', group: 'df_make', cast: 'dfMake', stack: true, slot: 7, col: [.78, .58, .25], lore: '팔라듐이 있을 때 사용하면 탄피 1개 + 팔라듐 1개로 총알 1개를 만들어요 · 웅크리고 쓰면 만들 수 있는 만큼 전부' },
  palladium: { name: '팔라듐', icon: '🟧', use: 'skill', group: 'df_make', cast: 'dfMake', stack: true, slot: 8, col: [.95, .45, .25], lore: '탄피가 있을 때 사용하면 탄피 1개 + 팔라듐 1개로 총알 1개를 만들어요 · 웅크리고 쓰면 만들 수 있는 만큼 전부' },
});
// 마크에 없는 아이템 그림 (늘 이 그림)
ART.PIX.casing = { always: 1, P: { K: [74, 48, 16], D: [140, 96, 34], M: [196, 146, 58], L: [240, 204, 112], H: [40, 28, 14] }, S: [
  '................', '......KKKK......', '.....KHHHHK.....', '.....KLHHDK.....', '.....KLMMDK.....', '.....KLMMDK.....', '.....KLMMDK.....', '.....KLMMDK.....',
  '.....KLMMDK.....', '.....KLMMDK.....', '.....KLMMDK.....', '.....KKKKKK.....', '....KLMMMMDK....', '....KKKKKKKK....', '................', '................'] };
ART.PIX.palladium = { always: 1, P: { K: [92, 30, 16], D: [176, 62, 30], M: [226, 98, 50], L: [255, 158, 96], W: [255, 214, 176] }, S: [
  '................', '................', '................', '................', '.....KKKKKKKKK..', '....KWLLLLLLLKK.', '...KWLLLLLLLKDK.', '..KWLLLLLLLKDDK.',
  '.KLLLLLLLLKDDK..', '.KMMMMMMMMKDK...', '.KMMMMMMMMKK....', '.KKKKKKKKKK.....', '................', '................', '................', '................'] };

Object.assign(SK, {
  // ---------- dude New: 댄스 ----------
  // toggle: dance in place (no moving / attacking, other skills locked) to the song while a frog joins every second;
  // stopping keeps the frogs (p.frogs) for 탄피 찾기 / 낚시 시키기. Everyone sees it through 'dance' / 'dfrog' events (G.dancers, R.drawFrogs).
  // p.frogs 모아 둔 개구리 · p.frogF 낚시 중인 개구리 · p.frogT 다음에 낚는 틱 (죽어도 그대로, 킷을 새로 받으면 0: Player.giveKit)
  DF_FIND: .1, DF_FISH: .2, DF_FISH_T: 60, DF_STEP: [0, .1, .25, .5, 1], DF_STEP_T: 100, // 마리당 탄피 확률 · 크레이트 확률 · 낚는 간격(틱) · 이어서 쓸 때 보내는 비율 (0 = 1마리) · 이만큼(틱) 안 쓰면 다시 1마리부터
  DF_OPEN_T: 30, // 크레이트를 여는 시간(틱, "진주나무 크레이트" 소리가 끝날 때)
  DF_CRATE: [ // 크레이트 결과 (w = 뽑힐 비율 %), 버프는 예전 댄스 버프 종류
    { w: 30, t: '신속', c: '§b', eff: 'speed' }, { w: 20, t: '힘', c: '§c', eff: 'strength' }, { w: 30, t: '체력 증가', c: '§e', eff: 'health_boost' },
    { w: 10, t: '회복 +6', c: '§d', heal: 6 }, { w: 10, t: '팔라듐', c: '§6', item: 'palladium' },
  ],
  dance(p) {
    if (p.st.dance) return SK.danceEnd(p, true);
    p.st.dance = { t: G.tick, yaw: p.yaw, n: 0 }; p.sprinting = false; p.vx = p.vz = 0;
    G.emitAndApply({ k: 'dance', by: p.id, on: 1, yaw: r1(p.yaw) });
    p.actionbar('§a댄스 시작! §7다시 누르면 그만두고 개구리를 데려와요'); return 'nocd';
  },
  danceTick(p) {
    const d = p.st.dance; const a = G.tick - d.t; // the body keeps facing d.yaw (G.dancers); p.yaw is free for the orbit camera
    if (a > 0 && a % 20 === 0) { // no frog limit
      for (let k = 0; k < 8; k++) { // a random free spot on the ground around the dancer
        const ang = Math.random() * Math.PI * 2, r = rand(2, 5.5), x = p.x + Math.cos(ang) * r, z = p.z + Math.sin(ang) * r, gy = SK.fangY(x, p.y + 1, z);
        if (gy === null || Math.abs(gy - p.y) > 3) continue;
        d.n++; G.emitAndApply({ k: 'dfrog', by: p.id, x: r1(x), y: r1(gy), z: r1(z), yaw: r1(d.yaw + rand(-.35, .35)) }); break;
      }
      p.actionbar('§a🐸 개구리 ' + d.n + '마리');
    }
  },
  danceEnd(p, reward) {
    const d = p.st && p.st.dance; if (!d) return false; p.st.dance = null; G.emitAndApply({ k: 'dance', by: p.id, on: 0 });
    if (!reward) return false;
    p.frogs = (p.frogs || 0) + d.n; p.msg('§a[댄스] §f개구리 ' + d.n + '마리를 데려왔어요 §7(모은 개구리 ' + p.frogs + '마리)');
    if (d.n) AU.sfx('levelup', p); p.setCd('dance', ITEMS.dance.cd); return 'nocd';
  },
  // ---------- dude New: 개구리 쓰기 ----------
  dfSend(p, key) { // 보낼 개구리 수: 이어서 쓸 때마다 DF_STEP 순서(지금 있는 개구리 기준, 올림), 웅크리면 늘 1마리 (순서는 그대로). 봇 · Ai가 훔친 1회용은 전부
    const n = p.frogs || 0; if (n < 1) { p.actionbar('§c모은 개구리가 없어요 §7댄스로 개구리를 모아요'); return 0; }
    if (p.isBot || p.st.aiSteal) { p.frogs = 0; return n; } if (p.sneaking) { p.frogs = n - 1; return 1; }
    const A = p.st.dfS || (p.st.dfS = {}), S = A[key] && G.tick - A[key].t < SK.DF_STEP_T ? A[key] : (A[key] = { i: 0 }), k = Math.max(1, Math.ceil(n * SK.DF_STEP[S.i] - 1e-9));
    p.frogs = n - k; S.i = p.frogs ? (S.i + 1) % SK.DF_STEP.length : 0; S.t = G.tick; return k;
  },
  dfNext(p, key) { const S = p.st.dfS && p.st.dfS[key]; return p.frogs && S && S.i && !p.sneaking ? ' §7(다음: ' + (S.i === SK.DF_STEP.length - 1 ? '전부' : SK.DF_STEP[S.i] * 100 + '%') + ')' : ''; },
  dfFind(p) {
    const n = SK.dfSend(p, 'find'); if (!n) return false; let c = 0; for (let i = 0; i < n; i++) if (Math.random() < SK.DF_FIND) c++;
    const ops = []; for (let i = 0; i < Math.min(n, 12); i++) { const a = Math.random() * 6.283, r = rand(.8, 2.6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = SK.fangY(x, p.y + 1, z); if (y !== null && Math.abs(y - p.y) < 3) ops.push(['p', 'dust', x, y + .15, z, 4, [.45, .75, .3]], ['p', 'poof', x, y + .2, z, 2]); }
    if (c) { ops.push(['p', 'dust', p.x, p.y + 1.2, p.z, 12, [.95, .75, .3]]); p.addItem('casing', c); }
    if (ops.length) SK.vfx(...ops); SK.mcs(c ? 'dffound' : 'dfdig', p);
    const T = '개구리 ' + n + '마리'; if (c) p.msg('§6[탄피 찾기] §f' + T + ' → §6탄피 ' + c + '개'); p.actionbar((c ? '§6' + T + '가 탄피 ' + c + '개를 찾았어요!' : '§7' + T + '가 탄피를 못 찾았어요') + SK.dfNext(p, 'find')); return true;
  },
  dfFish(p) { // 개구리나 연못은 안 그리고 액션바에 '낚시 중' 수만 보여 줌 (사용자 요청)
    const n = SK.dfSend(p, 'fish'); if (!n) return false;
    if (!p.frogF) { p.frogT = G.tick + SK.DF_FISH_T; p.frogC = false; }
    p.frogF = (p.frogF || 0) + n; SK.mcs('dfcast', p); p.actionbar('§b개구리 ' + n + '마리를 낚시 보냈어요' + SK.dfNext(p, 'fish')); return true;
  },
  dfTick(p) { // SK.passive 가 매 틱: 3초마다 낚시 중인 개구리가 다 같이 낚음 (안 사라지고 계속) · 크레이트 버프 유지
    if (p.frogF > 0 && G.tick >= p.frogT) {
      p.frogT = G.tick + SK.DF_FISH_T; p.frogC = true; let c = 0; for (let i = 0; i < p.frogF; i++) if (Math.random() < SK.DF_FISH) c++;
      if (c) { p.addItem('jinju_crate', c); SK.mcs('dffound', p); p.msg('§b[낚시] §f개구리 ' + p.frogF + '마리 → §e진주나무 크레이트 ' + c + '개'); }
    }
    const B = p.st.dfB; if (B && G.tick % 20 === 0) for (const n in B) { const e = p.effects[n], a = B[n]; if (!e || e.t < 200 || e.amp < a) p.addEff(n, Math.max(a, e && e.t > 0 ? e.amp : a), e && e.amp > a && e.t > 0 ? e.t / 20 : 1e5); } // 다른 효과에 덮여도 다시 영구로 (정연도령 복권과 같음)
  },
  dfBar(p) { // 핫바 위에 늘 보이는 두 줄 (UI 'armed'): 모은 개구리 / 낚시 중 + 그랩 차징과 같은 그래프 (1초에 한 칸, 낚는 순간 잠깐 꽉 참)
    const e = SK.DF_FISH_T - (p.frogT - G.tick), n = p.frogC && e < 8 ? 3 : clamp(Math.floor(e / SK.DF_FISH_T * 3), 0, 3);
    return '§a🐸 개구리 ' + (p.frogs || 0) + '마리' + (p.frogF ? '\n§b🎣 낚시 중 ' + p.frogF + '마리 §f: §a' + '▒'.repeat(n) + '§c' + '▒'.repeat(3 - n) : '');
  },
  dfCrate(p) {
    const st = p.st, L = SK.DF_CRATE; let x = Math.random() * L.reduce((a, r) => a + r.w, 0), R = L[0]; for (const r of L) if ((x -= r.w) < 0) { R = r; break; }
    G.sound('jinju_crate', p, 24); SK.np('dust', p.x, p.y + 1.2, p.z, 8, [.95, .9, .8]);
    G.after(SK.DF_OPEN_T, () => {
      if (p.st !== st) { p.addItem('jinju_crate', 1); return; } // 여는 중에 죽으면 크레이트를 돌려줌
      let t = R.t, sub = '죽기 전까지';
      if (R.eff) { const B = st.dfB || (st.dfB = {}), a = B[R.eff] === undefined ? 0 : Math.min(9, B[R.eff] + 1), up = B[R.eff] !== undefined; B[R.eff] = a; p.addEff(R.eff, a, 1e5); t += ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][a]; if (up) sub += ' · 한 단계 더 높아졌어요'; if (R.eff === 'health_boost') p.heal(4); }
      else if (R.heal) { p.heal(R.heal); sub = '체력을 바로 회복했어요'; } else { p.addItem(R.item, 1); sub = '탄피와 합치면 총알이 돼요'; }
      SK.title(p, R.c + t, '§f' + sub); p.msg('§e[진주나무 크레이트] ' + R.c + t); G.fx('totem', p.x, p.y + 1, p.z);
    });
    return true;
  },
  dfMake(p) { // 탄피 1 + 팔라듐 1 = 총알 1 (둘 중 아무거나 들고 사용)
    const m = Math.min(p.count('casing'), p.count('palladium')); if (m < 1) { p.actionbar('§c탄피 1개와 팔라듐 1개가 있어야 해요 §7(탄피 ' + p.count('casing') + ' · 팔라듐 ' + p.count('palladium') + ')'); return false; }
    const k = p.sneaking || p.isBot ? m : 1; p.take('casing', k); p.take('palladium', k); p.addItem('dude_bullet', k); SK.mcs('dfmake', p); SK.np('crit', p.x, p.y + 1.1, p.z, 8); p.actionbar('§6총알 ' + k + '개를 만들었어요!'); return true;
  },
  // ---------- dude New: 권총 ----------
  // one bullet, hitscan in a straight line (aim time doesn't matter). Hitting a player starts the 컷씬 for the shooter and the target
  // (G.cut, R.cutFrame: camera eases to the side while the shooter raises the gun hand 0.977s -> black 0.088s -> red 1.167s: the shot, bullet through the head, the middle of the fall at 0.25x), then the target dies.
  CUT_T: [0.977, 0.088, 1.167], /* 검은 화면 = 효과음 dudeshot 중간의 무음 구간(0.977~1.065초) */ CUT_FALL: .6, // CUT_FALL = 쓰러지는 동작 전체 길이(초, 원래 속도). 빨간 화면에서는 가운데만 0.25배속
  gunFire(p) {
    if (p.count('dude_bullet') < 1) return; p.take('dude_bullet', 1);
    if (p.st.aiSteal && p.st.aiSteal.ids.pistol !== undefined) SK.aiAfterUse(p, p.inv.find(s => s && s.id === 'pistol'), true); // Ai: stolen 권총 is one-use
    const o = { x: p.x, y: p.y + p.eye - .1, z: p.z }, d = lookVec(p.yaw, p.pitch), MAX = 80; const wall = G.world.ray(o, d, MAX, B => B.solid); let lim = wall ? wall.t : MAX, hit = null;
    for (const t of otherPlayers(p, MAX + 2)) { const h = rayAABB(o, d, t, lim, .05); if (h !== null && h < lim) { lim = h; hit = t; } }
    const e = { x: o.x + d.x * lim, y: o.y + d.y * lim, z: o.z + d.z * lim };
    G.emitAndApply({ k: 'gshot', a: [r1(o.x), r1(o.y), r1(o.z)], b: [r1(e.x), r1(e.y), r1(e.z)] });
    const safe = hit && ((hit.local ? G.tick < (hit.prot || 0) : hit.protF) || G.sameTeam(p.id, hit.id)); // won't die -> no 컷씬
    if (!hit || safe) { AU.sfx('explode', p, .35, 2); return; }
    // the target dies right away (respawn waits for the 컷씬 to end, Player.die), the shooter blinks in place, invulnerable (prot)
    const n = Math.round((SK.CUT_T[0] + SK.CUT_T[1] + SK.CUT_T[2]) * 20); p.st.cutUntil = G.tick + n; p.prot = G.tick + n; if (hit.local) hit.st.cutUntil = G.tick + n;
    G.emitAndApply({ k: 'gcut', by: p.id, tid: hit.id, a: [r1(p.x), r1(p.y), r1(p.z), r1(yawTo(hit.x - p.x, hit.z - p.z))], b: [r1(hit.x), r1(hit.y), r1(hit.z), r1(yawTo(p.x - hit.x, p.z - hit.z))] });
    G.damage(hit, 1000, { type: 'magic', by: p.id, nokb: true, exact: true, noinvul: true });
    if (hit.local && hit.alive) G.emitAndApply({ k: 'gcutx', by: p.id, tid: hit.id }); // survived (revive, resistance…) -> no 컷씬; a remote target checks itself (09_game 'gcut')
  },
  onGunCancel(ev) { // 'gcutx': the target didn't die -> stop the 컷씬, free the shooter + target
    if (G.cut && G.cut.tid === ev.tid) { G.cut = null; document.body.classList.remove('apvpcut'); }
    for (const q of [G.me, ...G.bots]) { if (!q) continue; if (q.id === ev.tid) q.st.cutUntil = 0; if (q.id === ev.by) { q.st.cutUntil = 0; q.prot = 0; } }
  },
});

BOT_JOB.dude_new = (b, I, ai, t, dist, r, wantYaw) => {
  const d = b.st.dance; if (!d ? dist > 12 && r < .05 : dist < 6 || d.n >= 12) { botUse(b, 'dance'); return; } // dance while nobody is near, stop when someone comes or 12 frogs
  if (d) return; if (b.frogs > 0) botUse(b, r < .4 ? 'df_find' : 'df_fish'); else if (b.count('jinju_crate') && r < .2) botUse(b, 'jinju_crate'); else if (b.count('casing') && b.count('palladium')) botUse(b, 'casing');
};
