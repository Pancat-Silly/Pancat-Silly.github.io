// ===================== dude (New) (dude_new) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 봇 행동 → BOT_JOB. 게임 엔진 쪽 훅(맞을 때·그리기 등)은 05~10 모듈에 그대로 있다
JOBS.dude_new = { name: 'dude', icon: '🎣', desc: '춤으로 모은 개구리에게 탄피 찾기 · 낚시를 시켜 버프와 총알을 만들고 한 방 권총 · 체력 40', kit: [['stone_sword'], ['dance'], ['pistol'], ['df_find'], ['df_fish']], maxHp: 40, keep: [5, 6, 7, 8], tag: 'New',
  demo: ['stone_sword', 'dance', 'df_find', 'df_fish', 'jinju_crate', 'casing', 'palladium', 'pistol'] }; // New variant of dude: picked on the dude card (not in JOB_ORDER)

SOUNDS.df_run = 'sounds/jobs/dude_new/df_run.mp3'; // 사용자가 보낸 영상의 노래, "야! 제발 저리좀비켜"부터 30초 (저리좀비켜)
SOUNDS.jinju_crate = 'sounds/jobs/dude_new/jinju_crate.mp3'; // 사용자가 보낸 노래에서 딴 "진주나무 크레이트" (크레이트를 열 때)

// slot: 핫바에서 늘 들어가는 칸 (Player.addItem, 그 칸이 차 있으면 빈 칸). 크레이트 6번 · 총알 7번 · 탄피 8번 · 팔라듐 9번, 모두 개수 제한 없이 쌓임 (사용자 요청)
Object.assign(ITEMS, {
  dance: { name: '댄스', icon: '🕺', use: 'skill', cd: 15, group: 'dance', cast: 'dance', col: [.35, .75, .3], lore: '누르면 제자리 춤(못 움직임) · 2초에 개구리가 세 마리씩 모여요 · 다시 누르면 그만두고 모인 개구리를 데려와요 · 개구리는 탄피 찾기와 낚시 시키기에 써요' },
  pistol: { name: '권총', icon: '🔫', use: 'gun', col: [.22, .22, .25], lore: '총알이 있을 때 꾹 눌러 조준(느려짐), 떼면 일직선으로 발사 · 플레이어를 맞히면 컷씬과 함께 바로 처치' },
  df_find: { name: '땅에 떨어진 탄피 찾기', icon: '🔍', use: 'skill', cd: .25, group: 'df_find', cast: 'dfFind', col: [.8, .62, .3], lore: '개구리를 보내 한 마리마다 10% 확률로 탄피를 찾아요 · 쓸 때마다 보낼 개구리가 1마리 → 10% → 25% → 50% → 전부로 늘어요 (웅크리고 쓰면 1마리씩 더) · 1초 동안 안 쓰면 그만큼 보내요 · 보낸 개구리는 사라져요' },
  df_fish: { name: '낚시 시키기', icon: '🎣', use: 'skill', cd: .25, group: 'df_fish', cast: 'dfFish', col: [.3, .55, .9], lore: '개구리를 낚시 보내요 · 3초마다 다 같이 낚고 한 마리마다 5% 확률로 진주나무 크레이트 · 낚시 중인 개구리가 25마리부터는 썩은 진주나무(꽝)가 섞여요 (25마리 1% → 100마리 이상 50%) · 낚시 보낸 개구리는 사라지지 않고 계속 낚아요 · 쓸 때마다 보낼 개구리가 1마리 → 10% → 25% → 50% → 전부로 늘어요 (웅크리고 쓰면 1마리씩 더) · 1초 동안 안 쓰면 그만큼 보내요' },
  jinju_crate: { name: '진주나무 크레이트', icon: '📦', use: 'skill', cd: 2, group: 'jinju_crate', cast: 'dfCrate', consume: true, stack: true, slot: 5, col: [.9, .85, .8], lore: '가지고 있는 크레이트를 한꺼번에 전부 열어요 · 하나마다 회복(60%) · 신속(5초, 최대 3) · 체력 증가(죽기 전까지) 중 하나, 같은 게 또 나오면 1단계 더 높게 · 10% 확률로 팔라듐 · 썩은 진주나무는 꽝' },
  dude_bullet: { name: '총알', icon: '🔸', stack: true, slot: 6, col: [.85, .7, .3], lore: '권총 총알 · 탄피 1개 + 팔라듐 1개로 만들어요' },
  casing: { name: '탄피', icon: '🟤', use: 'skill', group: 'df_make', cast: 'dfMake', stack: true, slot: 7, col: [.78, .58, .25], lore: '팔라듐이 있을 때 사용하면 탄피 1개 + 팔라듐 1개로 총알 1개를 만들어요 · 웅크리고 쓰면 만들 수 있는 만큼 전부' },
  palladium: { name: '팔라듐', icon: '🟧', use: 'skill', group: 'df_make', cast: 'dfMake', stack: true, slot: 8, col: [.95, .45, .25], aim: true, lore: '탄피가 있을 때 사용하면 탄피 1개 + 팔라듐 1개로 총알 1개를 만들어요 (웅크리고 쓰면 만들 수 있는 만큼 전부) · 두 번 연속으로 쓰면 저리좀비켜: 낚시 중인 개구리 10마리 + 팔라듐 1개로 5명이 벽을 뚫고 앞으로 달려가요 · 땅으로 떨어지지 않고 일직선 · 맞으면 4 피해, 닿아 있는 동안 계속 밀려남' },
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
  // toggle: dance in place (no moving / attacking, other skills locked) to the song while a frog joins every DF_DANCE_T ticks;
  // stopping keeps the frogs (p.frogs) for 탄피 찾기 / 낚시 시키기. Everyone sees it through 'dance' / 'dfrog' events (G.dancers, R.drawFrogs).
  // p.frogs 모아 둔 개구리 · p.frogF 낚시 중인 개구리 · p.frogT 다음에 낚는 틱 (죽으면 낚시 중인 것만 50~75% 사라짐, 킷을 새로 받으면 0: Player.giveKit)
  DF_FIND: .1, DF_FISH: .05, DF_FISH_T: 60, DF_STEP: [0, .1, .25, .5, 1], DF_STEP_T: 20, // 마리당 탄피 확률 · 크레이트 확률 · 낚는 간격(틱) · 쓸 때마다 늘어나는 보낼 개구리 비율 (0 = 1마리) · 마지막으로 쓰고 이만큼(틱) 지나면 보냄
  DF_LOSS: [.5, .75], // 죽으면 낚시 중인 개구리가 이 비율만큼 사라짐
  DF_CRATE: [ // 크레이트 결과 (w = 뽑힐 비율 %), 버프는 예전 댄스 버프 종류 · max 최대 단계 · sec 지속 시간(초, 없으면 죽기 전까지) — 신속은 최대 3 · 5초 (사용자 요청)
    { w: 20, t: '신속', c: '§b', eff: 'speed', max: 3, sec: 5 }, { w: 10, t: '체력 증가', c: '§e', eff: 'health_boost' }, // 회복 60 · 신속 20 % (사용자 요청)
    { w: 60, t: '회복', c: '§d', heal: 6 }, { w: 10, t: '팔라듐', c: '§6', item: 'palladium' },
  ],
  DF_ROT: [25, .01, 100, .5], // 썩은 진주나무(꽝): 낚시 중인 개구리가 25마리면 크레이트마다 1%, 100마리 이상이면 50%, 그 사이는 고르게 늘어남 (사용자 요청)
  dfRot(n) { const [a, pa, b, pb] = SK.DF_ROT; return n < a ? 0 : pa + (pb - pa) * Math.min(1, (n - a) / (b - a)); },
  DF_DANCE_T: 40 / 3, // 춤출 때 개구리 한 마리가 모이는 간격(틱): 예전 1초보다 1.5배 빠름 (사용자 요청)
  DF_RUN: { n: 10, w: 10, v: .25, t: 598, dmg: 4, push: .12, again: 40, h: 3, d: .45 }, // 저리좀비켜: 쓰는 개구리 · 두 번 연속으로 치는 시간(틱) · 속도(칸/틱) · 달리는 시간(노래 30초) · 피해 · 닿은 사람을 앞쪽으로 미는 속도(달리는 속도에 더함) · 같은 사람을 다시 치기까지(틱) · 그림 높이(칸)
  dance(p) {
    if (p.st.dance) return SK.danceEnd(p, true);
    p.st.dance = { t: G.tick, yaw: p.yaw, n: 0 }; p.sprinting = false; p.vx = p.vz = 0;
    G.emitAndApply({ k: 'dance', by: p.id, on: 1, yaw: r1(p.yaw) });
    p.actionbar('§a댄스 시작! §7다시 누르면 그만두고 개구리를 데려와요'); return 'nocd';
  },
  danceTick(p) {
    const d = p.st.dance; const a = G.tick - d.t; // the body keeps facing d.yaw (G.dancers); p.yaw is free for the orbit camera
    if (a > 0 && Math.floor(a / SK.DF_DANCE_T + 1e-6) > Math.floor((a - 1) / SK.DF_DANCE_T + 1e-6)) { // no frog limit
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
  // 쓸 때마다 보낼 개구리 수(p.st.dfQ[key] = { n, i, t })만 늘리고, 마지막으로 쓴 지 1초가 지나면 dfTick 이 그 수만큼 한 번에 보냄 (사용자 요청). 개구리는 보낼 때 빠짐 (보내기 전에 죽으면 그대로 남음)
  // 일반 = 지금 개구리의 DF_STEP 비율(올림, 적어도 1마리는 늘어남) · 웅크리면 +1마리. 봇 · Ai가 훔친 1회용은 바로 전부
  DF_GO: { find: 'dfFindGo', fish: 'dfFishGo' },
  dfAdd(p, key) {
    const Q = p.st.dfQ || (p.st.dfQ = {}), other = Q[key === 'find' ? 'fish' : 'find'], max = (p.frogs || 0) - (other ? other.n : 0);
    if (max < 1) { p.actionbar(p.frogs ? '§c남은 개구리가 없어요 §7모두 다른 곳에 보낼 예정이에요' : '§c모은 개구리가 없어요 §7댄스로 개구리를 모아요'); return false; }
    if (p.isBot || p.st.aiSteal) { SK[SK.DF_GO[key]](p, max); p.frogs -= max; return true; }
    const q = Q[key] || (Q[key] = { n: 0, i: 0 });
    if (p.sneaking) q.n = Math.min(max, q.n + 1); else { q.n = Math.min(max, Math.max(q.n + 1, Math.ceil(max * SK.DF_STEP[q.i] - 1e-9))); q.i = Math.min(q.i + 1, SK.DF_STEP.length - 1); }
    q.t = G.tick + SK.DF_STEP_T; if (p === G.me) AU.sfx('hat', p, .6, .8 + q.n / max * .6);
    p.actionbar(SK.dfBar(p)); if (p === G.me && !DEMO._in) UI.abS = 0; return true; // abS 0 = 늘 보이는 줄로 바로 돌아가 남은 초가 계속 바뀜
  },
  dfFind(p) { return SK.dfAdd(p, 'find'); },
  dfFish(p) { return SK.dfAdd(p, 'fish'); },
  dfFindGo(p, n) {
    let c = 0; for (let i = 0; i < n; i++) if (Math.random() < SK.DF_FIND) c++;
    const ops = []; for (let i = 0; i < Math.min(n, 12); i++) { const a = Math.random() * 6.283, r = rand(.8, 2.6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = SK.fangY(x, p.y + 1, z); if (y !== null && Math.abs(y - p.y) < 3) ops.push(['p', 'dust', x, y + .15, z, 4, [.45, .75, .3]], ['p', 'poof', x, y + .2, z, 2]); }
    if (c) { ops.push(['p', 'dust', p.x, p.y + 1.2, p.z, 12, [.95, .75, .3]]); p.addItem('casing', c); }
    if (ops.length) SK.vfx(...ops); SK.mcs(c ? 'dffound' : 'dfdig', p);
    const T = '개구리 ' + n + '마리'; if (c) p.msg('§6[탄피 찾기] §f' + T + ' → §6탄피 ' + c + '개'); p.actionbar(c ? '§6' + T + '가 탄피 ' + c + '개를 찾았어요!' : '§7' + T + '가 탄피를 못 찾았어요');
  },
  dfFishGo(p, n) { // 개구리나 연못은 안 그리고 액션바에 '낚시 중' 수만 보여 줌 (사용자 요청)
    if (!p.frogF) { p.frogT = G.tick + SK.DF_FISH_T; p.frogC = false; }
    p.frogF = (p.frogF || 0) + n; SK.mcs('dfcast', p); p.actionbar('§b개구리 ' + n + '마리를 낚시 보냈어요');
  },
  dfTick(p) { // SK.passive 가 매 틱: 3초마다 낚시 중인 개구리가 다 같이 낚음 (안 사라지고 계속) · 크레이트 버프 유지 · 모아 둔 보낼 개구리 보내기
    const Q = p.st.dfQ; if (Q) for (const k in Q) if (G.tick >= Q[k].t) { const n = Math.min(Q[k].n, p.frogs || 0); delete Q[k]; if (n > 0) { p.frogs -= n; SK[SK.DF_GO[k]](p, n); } }
    if (p.st.palT && G.tick >= p.st.palT) { p.st.palT = 0; SK.dfMakeGo(p); } // 팔라듐을 한 번만 썼음 → 총알 만들기
    if (p.frogF > 0 && G.tick >= p.frogT) {
      p.frogT = G.tick + SK.DF_FISH_T; p.frogC = true; let c = 0; for (let i = 0; i < p.frogF; i++) if (Math.random() < SK.DF_FISH) c++;
      if (c) { let r = 0; const q = SK.dfRot(p.frogF); for (let i = 0; i < c; i++) if (Math.random() < q) r++; const s = p.addItem('jinju_crate', c) && r && p.inv.find(s => s && s.id === 'jinju_crate'); if (s) s.rot = (s.rot || 0) + r; /* 썩은 것은 열어 봐야 앎 */ SK.mcs('dffound', p); } // 결과는 채팅에 안 띄움 (사용자 요청)
    }
    const B = p.st.dfB; if (B && G.tick % 20 === 0) for (const n in B) { const e = p.effects[n], a = B[n]; if (!e || e.t < 200 || e.amp < a) p.addEff(n, Math.max(a, e && e.t > 0 ? e.amp : a), e && e.amp > a && e.t > 0 ? e.t / 20 : 1e5); } // 다른 효과에 덮여도 다시 영구로 (정연도령 복권과 같음)
  },
  dfBar(p) { // 핫바 위에 늘 보이는 줄 (UI 'armed'): 모은 개구리 / 보낼 개구리 (있을 때만) / 낚시 중 + 그랩 차징과 같은 그래프 (1초에 한 칸, 낚는 순간 잠깐 꽉 참)
    const e = SK.DF_FISH_T - (p.frogT - G.tick), n = p.frogC && e < 8 ? 3 : clamp(Math.floor(e / SK.DF_FISH_T * 3), 0, 3);
    return '§a🐸 개구리 ' + (p.frogs || 0) + '마리' + ['find', 'fish'].map(k => { const q = p.st.dfQ && p.st.dfQ[k]; return q ? '\n§e' + (k === 'find' ? '🔍 탄피 찾기' : '🎣 낚시') + '에 보낼 개구리 ' + q.n + '마리 §7(' + Math.max(1, Math.ceil((q.t - G.tick) / 20)) + '초 뒤 출발)' : ''; }).join('') + (p.frogF ? '\n§b🎣 낚시 중 ' + p.frogF + '마리 §f: §a' + '▒'.repeat(n) + '§c' + '▒'.repeat(3 - n) : '');
  },
  dfCrate(p, slot) { // 가진 크레이트를 전부 한 번에 염 (사용자 요청)
    const st = p.st, L = SK.DF_CRATE, W = L.reduce((a, r) => a + r.w, 0), n = Math.max(1, slot ? slot.count : 1), N = L.map(() => 0), rot = Math.min(n, slot && slot.rot || 0); if (slot) { slot.count = 1; slot.rot = 0; } // 마지막 1개는 usePress 가 뺌 (consume)
    for (let i = rot; i < n; i++) { let x = Math.random() * W, j = L.findIndex(r => (x -= r.w) < 0); N[Math.max(0, j)]++; }
    G.sound('jinju_crate', p, 24); const out = []; // 쓰자마자 나옴, 결과는 채팅에만 (title 없음, 사용자 요청)
    L.forEach((R, j) => {
      const k = N[j]; if (!k) return; let t = R.t;
      if (R.sec) { // 시간 제한 버프: 끝나기 전에 또 나오면 1단계 더 높게 + 시간 새로
        const S = st.dfS || (st.dfS = {}), o = S[R.eff], a = Math.min(R.max, (o && o.end > G.tick ? o.lv : 0) + k); S[R.eff] = { lv: a, end: G.tick + R.sec * 20 }; p.addEff(R.eff, a - 1, R.sec); t += ' ' + a + ' §7(' + R.sec + '초)';
      } else if (R.eff) { const B = st.dfB || (st.dfB = {}), a = Math.min(9, (B[R.eff] === undefined ? -1 : B[R.eff]) + k); B[R.eff] = a; p.addEff(R.eff, a, 1e5); t += ' ' + (a + 1); if (R.eff === 'health_boost') p.heal(4 * k); }
      else if (R.heal) { p.heal(R.heal * k); t = '회복 +' + R.heal * k; } else { p.addItem(R.item, k); if (n > 1) t += ' ' + k + '개'; }
      out.push(R.c + t);
    });
    if (rot) out.push('§2썩은 진주나무' + (rot > 1 ? ' ' + rot + '개' : '') + ' §7(꽝)');
    p.msg('§e[진주나무 크레이트' + (n > 1 ? ' ' + n + '개' : '') + '] ' + out.join('§7 · ')); G.fx(rot < n ? 'totem' : 'poof', p.x, p.y + 1, p.z); return true;
  },
  dfMake(p, slot) { // 팔라듐을 두 번 연속으로 쓰면 저리좀비켜 (사용자 요청). 쓸 수 있을 때만(낚시 중 10마리) 두 번째를 잠깐 기다렸다가 총알을 만듦
    if (slot && slot.id === 'palladium' && !p.sneaking && !p.isBot && !p.st.aiSteal) {
      if (p.st.palT > G.tick) { p.st.palT = 0; return SK.dfRun(p); }
      if ((p.frogF || 0) >= SK.DF_RUN.n) { p.st.palT = G.tick + SK.DF_RUN.w; p.actionbar('§e한번 더 사용하면 개구리 ' + SK.DF_RUN.n + '마리에게 팔라듐을 던집니다'); return true; }
    }
    return SK.dfMakeGo(p);
  },
  // ---------- dude New: 저리좀비켜 ----------
  // 사용자가 보낸 영상의 달리는 5명(DFRUN 스프라이트, R.drawRuns)이 보는 쪽으로 벽을 뚫고 달려감. 모든 클라이언트가 같은 이벤트로 G.runs 를 따로 움직이고(dfRunTick), 피해는 쓴 사람 쪽에서만. 노래는 달려가는 자리에서 (dogLoops)
  dfRun(p) {
    const C = SK.DF_RUN; if ((p.frogF || 0) < C.n || p.count('palladium') < 1) { p.actionbar('§c낚시 중인 개구리 ' + C.n + '마리와 팔라듐 1개가 있어야 해요'); return false; }
    p.frogF -= C.n; p.take('palladium', 1); const d = lookVec(p.yaw, 0);
    G.emitAndApply({ k: 'jev', j: 'dude_new', y: 'run', by: p.id, p: [r1(p.x + d.x * 1.5), r1(p.y), r1(p.z + d.z * 1.5)], d: [Math.round(d.x * 1e4) / 1e4, Math.round(d.z * 1e4) / 1e4] });
    if (p === G.me && !DEMO._in) UI.abS = 0; return true; // 글 없음 (사용자 요청): '한번 더 사용하면 …'도 바로 치우고 늘 보이는 줄로
  },
  dfRunTick() {
    const C = SK.DF_RUN, W = G.world;
    G.runs = G.runs.filter(r => G.tick - r.t0 < C.t && G.entity(r.by));
    for (const r of G.runs) {
      r.px = r.x; r.py = r.y; r.pz = r.z; r.x += r.dx * C.v; r.z += r.dz * C.v; if (r.x < .5 || r.z < .5 || r.x > W.sx - .5 || r.z > W.sz - .5) { r.out = 1; continue; } // 맵 밖으로 나가면 안 보이고 노래만 멀어짐
      const wall = SK.solid(r.x, r.y + .2, r.z) || SK.solid(r.x, r.y + 1.2, r.z); // 중력 없음: 쓴 높이 그대로 일직선 (땅 · 벽을 뚫고, 낭떠러지에서도 안 떨어짐, 사용자 요청)
      if (wall !== !!r.w) { r.w = wall; G.particles('explosion', r.x, r.y + 1.2, r.z, 1); AU.sfx('explode', r, .3, 1.5); } if (wall && G.tick % 3 === 0) G.particles('block', r.x, r.y + rand(.3, 2.2), r.z, 8);
      if (!wall && G.tick % 4 === 0) G.particles('poof', r.x - r.dz * rand(-2, 2), r.y + .1, r.z + r.dx * rand(-2, 2), 2);
      const o = G.entity(r.by), touch = t => { const x = t.x - r.x, z = t.z - r.z, w = (t.w || .6) / 2; return Math.abs(x * r.dx + z * r.dz) <= 1.2 + w && Math.abs(x * r.dz - z * r.dx) <= 2.3 + w && t.y <= r.y + C.h && t.y + t.h >= r.y - .5; }; // 앞뒤 1.2칸 · 옆 2.3칸
      // 닿아 있는 동안 계속 앞으로 밀려남 (사용자 요청): 맞은 사람 쪽 클라이언트가 자기 플레이어 · 봇 · 몹을 직접 옮겨서 끊기지 않음. 옆으로는 움직일 수 있어서 비켜나면 벗어남
      for (const t of [G.me, ...G.bots, ...G.mobs]) {
        if (!t || !t.alive || t.spectator || t.id === r.by || isHid(t) || G.winCut || G.tick < (t.prot || 0) || G.sameTeam(t.id, r.by) || !touch(t) || (t.st && (t.st.selfMv || t.st.rewind || t.st.cutUntil > G.tick)) || SK.barred(t, { by: r.by })) continue;
        const v = t.vx * r.dx + t.vz * r.dz; if (v < 0) { t.vx -= v * r.dx; t.vz -= v * r.dz; } // 거슬러 달려도 안 버텨짐
        const k = C.v + ((t.x - r.x) * r.dx + (t.z - r.z) * r.dz < .9 ? C.push : -.05); // 맨 앞 사람 바로 앞(약 0.9칸)에 머물게 → 피해 판정에서 안 벗어남
        moveAABB(W, t, r.dx * k, 0, r.dz * k, t.step || .6);
      }
      if (!o.local) continue;
      for (const t of otherTargets(o)) {
        if (!touch(t) || G.tick - (r.hit[t.id] || -99) < C.again) continue;
        r.hit[t.id] = G.tick; SK.deal(t, C.dmg, o, 'magic', 0, { x: t.x - r.dx * 3, z: t.z - r.dz * 3 }); SK.np('mccrit', t.x, t.y + 1, t.z, 10);
      }
    }
  },
  dfMakeGo(p) { // 탄피 1 + 팔라듐 1 = 총알 1 (둘 중 아무거나 들고 사용)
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

JOB_HOOK.dude_new = {
  ev(ev) { if (ev.y === 'run') { const [x, y, z] = ev.p; G.runs.push({ by: ev.by, x, y, z, px: x, py: y, pz: z, dx: ev.d[0], dz: ev.d[1], t0: G.tick, hit: {} }); } },
  death(p) { if (p.frogF) p.frogF = Math.max(0, p.frogF - Math.round(p.frogF * rand(SK.DF_LOSS[0], SK.DF_LOSS[1]))); },
}; // 죽으면 낚시 중인 개구리의 50~75%가 사라짐 (모은 개구리는 그대로, 사용자 요청)

BOT_JOB.dude_new = (b, I, ai, t, dist, r, wantYaw) => {
  const d = b.st.dance; if (!d ? dist > 12 && r < .05 : dist < 6 || d.n >= 12) { botUse(b, 'dance'); return; } // dance while nobody is near, stop when someone comes or 12 frogs
  if (d) return; if ((b.frogF || 0) >= SK.DF_RUN.n && b.count('palladium') && dist > 3 && dist < 16 && Math.abs(t.y - b.y) < 2 && r < .05) { b.yaw = yawTo(t.x - b.x, t.z - b.z); SK.dfRun(b); return; }
  if (b.frogs > 0) botUse(b, r < .4 ? 'df_find' : 'df_fish'); else if (b.count('jinju_crate') && r < .2) botUse(b, 'jinju_crate'); else if (b.count('casing') && b.count('palladium')) botUse(b, 'casing');
};
