// ===================== 4중인격 치트 (사용자 요청) =====================
// 방장이 ESC → 설정 → 호스트 설정에서 '치트 활성화'를 3번 누르면 켜지고 버튼이 '치트 메뉴'로 바뀜. 켜지는 순간 방에 있는 모두에게 토템 소리 + 맨 위에 '치트 활성화됨!' 3초.
// · 상태 on · all(모두에게 열어 주기)은 방장이 정하고, 이벤트 {k:'cheat'}로 바로, presence ch: [켜짐, 모두]로 계속 알림 → 늦게 들어온 사람 · 방장이 바뀐 뒤에도 유지 (onPresence → sync)
// · 쓸 수 있는 사람 = ok(): 방장, all이면 모두. 모든 기능은 내 플레이어(G.me)에만 적용되고 각자 자기 화면에서 처리됨 (모두 모으기만 방장이 이벤트로)
// · 계속 켜 두는 것(무적 · 쿨타임 없음 · 날기 …)은 f 에 있고 엔진이 CHEAT.has(p, 이름)으로 물어봄. 치트가 꺼지거나 권한이 없어지면 바로 안 먹힘
// · 직업 특성은 JOB[직업](p) → [{n: 이름, v: 지금 값, b: [[버튼 글, 하는 일], …]}]. 새 직업에 수치(중첩 · 게이지 …)가 있으면 여기에 추가한다
const CHEAT = {
  on: false, all: false, n: 0, f: {}, amt: 1, job: null, lv: 1, dur: 300, note: '', banT: -1e9,
  // ---------- 권한 · 상태 ----------
  ok() { return this.on && !DEMO._in && G.phase === 'game' && !!G.me && (this.all || G.isHost()); },
  has(p, k) { return p === G.me && !!this.f[k] && this.ok(); },
  reset() { this.on = this.all = false; this.n = 0; this.drop(); },
  drop() { this.f = {}; this.note = ''; if (G.me) G.me.jyForce = null; }, // 계속 켜 두는 치트 모두 끔 (받은 아이템 · 효과는 죽을 때까지 남음)
  send(ev) { ev.k = 'cheat'; G.emitAndApply(ev); },
  onEvent(ev, from, self) {
    if (!self && ![...G.remotes.values()].some(r => r.id === from && G.isRemoteHost(r))) return; // 방장이 보낸 것만
    const could = this.ok(), me = G.me;
    if (ev.a === 'on') { this.on = true; this.all = false; this.banner(); }
    else if (ev.a === 'off') { this.reset(); if (G.phase === 'game') UI.chat('§e치트가 꺼졌어요'); }
    else if (ev.a === 'all') { this.on = true; this.all = !!ev.v; if (G.phase === 'game') UI.chat(ev.v ? '§6방장이 치트 메뉴를 모두에게 열어 줬어요 §7· 메뉴 → 설정 → 치트' : '§e이제 치트 메뉴는 방장만 쓸 수 있어요'); }
    else if (ev.a === 'tp' && G.phase === 'game' && me && !G.winCut) for (const p of [me, ...G.bots]) if (p.id !== ev.by && p.alive && !p.spectator) { const a = Math.random() * 6.28; this.tp(p, ev.p[0], ev.p[1], ev.p[2], Math.cos(a) * 1.5, Math.sin(a) * 1.5); }
    if (could && !this.ok()) this.drop(); this.redraw();
  },
  sync(ch) { // 방장 presence 를 따름
    const on = !!(ch && ch[0]), all = !!(ch && ch[1]); if (on === this.on && all === this.all) return; const could = this.ok(), was = this.on; this.on = on; this.all = all; if (could && !this.ok()) this.drop();
    if (on && !was) setTimeout(() => { if (this.on && G.phase === 'game' && performance.now() - this.banT > 5000) UI.chat('§6이 방은 치트가 켜져 있어요' + (this.all ? ' §7· 메뉴 → 설정 → 치트' : '')); }, 1500); // 켜진 뒤에 들어온 사람
    this.redraw();
  },
  banner() {
    this.banT = performance.now(); if (G.phase !== 'game') return; AU.sfx('totem', null); const me = G.me; if (me) G.particles('totem', me.x, me.y + 1, me.z, 40);
    let el = $('chBan'); if (el) el.remove(); el = document.createElement('div'); el.id = 'chBan'; el.textContent = '치트 활성화됨!'; document.body.appendChild(el); setTimeout(() => el.remove(), 3000);
  },
  // ---------- 호스트 설정의 버튼 ----------
  btn() { const b = this.B = document.createElement('button'); b.className = 'mcbtn gameonly'; b.id = 'pCheat'; b.onclick = () => this.press(); return b; },
  press() {
    if (this.ok()) { AU.sfx('click'); UI.mcPage('cheat'); return; } if (this.on || !G.isHost()) return;
    if (++this.n < 3) AU.sfx('click'); else { this.n = 0; this.send({ a: 'on' }); } this.refresh();
  },
  onPage(pg) { if (pg !== 'match') this.n = 0; if (pg !== UI.pg) this.note = ''; },
  refresh() { // UI.mcRefresh 가 부름
    const b = this.B; if (!b) return; const ok = this.ok(), host = G.isHost(); b.classList.toggle('dis', !ok && (this.on || !host)); b.classList.toggle('chon', ok);
    b.textContent = ok ? '⚡ 치트 메뉴...' : this.on ? '치트 메뉴 (방장만)' : !host ? '치트 활성화 (방장만)' : this.n ? '치트 활성화 (' + this.n + '/3)' : '치트 활성화';
    if (/^ch/.test(UI.pg || '')) { if (!ok) { setTimeout(() => { if (/^ch/.test(UI.pg || '') && !this.ok()) UI.mcPage('match'); }, 0); return; } this.draw(); }
  },
  redraw() { UI.menuDirty = true; if (UI.paused && UI.PAGES) UI.mcRefresh(); },
  // ---------- 치트 메뉴 ----------
  pages(nav) {
    const box = this.box = {}, mk = k => { const d = box[k] = document.createElement('div'); d.className = 'chbox' + (k === 'cheat' ? '' : ' ch2'); d.onclick = e => { const b = e.target.closest('[data-c]'); if (b && !b.classList.contains('dis')) this.click(b); }; return [d, 'pfull']; };
    return {
      cheat: { t: '치트', up: 'set', el: [mk('cheat'), nav('🎒 아이템 받기...', 'chItem'), nav('⭐ 내 직업 특성...', 'chJob'), nav('❤️ 체력 · 전투 · 효과...', 'chStat'), nav('🧭 이동 · 경기...', 'chMove')] },
      chItem: { t: '아이템 받기', up: 'cheat', el: [mk('chItem')] }, chJob: { t: '내 직업 특성', up: 'cheat', el: [mk('chJob')] },
      chStat: { t: '체력 · 전투 · 효과', up: 'cheat', el: [mk('chStat')] }, chMove: { t: '이동 · 경기', up: 'cheat', el: [mk('chMove')] },
    };
  },
  click(b) { const fn = this.fns[+b.dataset.c]; if (!fn || !this.ok()) return; AU.sfx('click'); this.note = ''; try { const r = fn(); if (typeof r === 'string') this.note = r; } catch (e) { console.error(e); this.note = '지금은 쓸 수 없어요'; } UI.mcRefresh(); },
  // 그리기 도우미: 누르면 할 일을 fns 에 모으고 버튼에는 번호만
  b(html, fn, cls) { this.fns.push(fn); return '<button class="mcbtn' + (cls ? ' ' + cls : '') + '" data-c="' + (this.fns.length - 1) + '">' + html + '</button>'; },
  h(t, v) { return '<div class="chh"><b>' + t + '</b>' + (v !== undefined && v !== '' ? '<i>' + v + '</i>' : '') + '</div>'; },
  row(L, cls = '') { return '<div class="chr' + cls + '">' + L.join('') + '</div>'; },
  tog(name, k) { return this.b(name + ': ' + (this.f[k] ? '켜짐' : '꺼짐'), () => { this.f[k] = !this.f[k]; if (k === 'nocd' && this.f[k]) G.me.cds = {}; }, this.f[k] ? 'on' : ''); },
  pick(L, cur, set) { return this.row(L.map(([t, v]) => this.b(t, () => set(v), v === cur ? 'on' : ''))); },
  draw() {
    const el = this.box && this.box[UI.pg]; if (!el || !G.me) return; this.fns = [];
    const h = (this.note ? '<p class="chn">' + esc(this.note) + '</p>' : '') + (G.me.spectator && UI.pg !== 'cheat' && UI.pg !== 'chMove' ? '<p class="chn">관전 중에는 쓸 수 없어요</p>' : this['pg_' + UI.pg](G.me)); if (el._h !== h) { el._h = h; el.innerHTML = h; }
  },
  pg_cheat() {
    if (!G.isHost()) return '<p>방장이 치트 메뉴를 열어 줘서 쓸 수 있어요 · 내 플레이어에게만 적용돼요</p>'; if (G.practice) return '<p>내 플레이어에게만 적용돼요</p>' + this.row([this.b('치트 끄기', () => this.off())]);
    return this.row([this.b('👥 다른 사람도 치트 메뉴 쓰게 하기: ' + (this.all ? '켜짐' : '꺼짐'), () => this.send({ a: 'all', v: this.all ? 0 : 1 }), this.all ? 'on' : '')])
      + '<p>' + (this.all ? '방에 있는 모두가 설정 → 치트에서 나와 똑같이 치트를 쓸 수 있어요' : '지금은 방장인 나만 쓸 수 있어요 · 켜면 모두의 설정에 치트 탭이 생겨요') + '</p>' + this.row([this.b('치트 끄기', () => this.off())]);
  },
  off() { this.send({ a: 'off' }); UI.mcPage('match'); },
  // ---------- 아이템 ----------
  COMMON: ['stone_sword', 'iron_sword', 'dia_sword', 'bow', 'arrow', 'shield'],
  OWN: new Set(['mole_edit', 'mole_blade', 'mole_pierce', 'mole_hole', 'mole_toggle', 'hs_swap']), // 그 직업의 상태가 있어야만 도는 것: 다른 직업에게는 안 줌
  itemsOf(j) { const J = JOBS[j]; if (!J) return []; return [...new Set([...J.kit.map(k => k && k[0]), J.off, ...(J.groups || []).flatMap(g => g.ids || []), ...(JOB_EXTRA[j] || [])])].filter(id => id && ITEMS[id] && (j === G.me.job || !this.OWN.has(id))); },
  give(id) {
    const p = G.me, D = ITEMS[id], many = D.stack || id === 'runsuno', n = many ? this.amt : 1; if (!many && p.inv.some(s => s && s.id === id) && D.use === 'skill') return D.name + ': 이미 갖고 있어요';
    return p.addItem(id, n) ? '✔ ' + D.name + (n > 1 ? ' ' + n + '개' : '') + ' 받았어요' : '핫바가 꽉 찼어요 · 위에서 필요 없는 아이템을 눌러 버려 주세요';
  },
  pg_chItem(p) {
    const jobs = UI.botPool(), cur = this.job && (this.job === '*' || JOBS[this.job]) ? this.job : p.job, ids = cur === '*' ? this.COMMON.filter(id => ITEMS[id]) : this.itemsOf(cur);
    const ic = id => ART.iconHTML(id) + ' ';
    return this.h('지금 핫바', '누르면 버려요') + this.row(p.inv.map((s, i) => s ? this.b(ic(s.id) + (s.count > 1 ? s.count : ''), () => { const D = ITEMS[s.id]; if (p.st.aiSteal) delete p.st.aiSteal.ids[s.id]; p.inv[i] = null; return D.name + ' 버렸어요'; }, 'sm') : '<span class="che"></span>'), ' ch9')
      + this.row([this.b('기본 능력으로 되돌리기', () => { const fr = p.frogs, ff = p.frogF, hp = p.hp; SK.onDeath(p); p.giveKit(true); jobHook(p, 'respawn'); p.frogs = fr; p.frogF = ff; p.hp = Math.min(p.maxHp(), hp); return '핫바를 처음 상태로 되돌렸어요'; })])
      + this.h('한 번에 받는 개수', '겹치는 아이템만') + this.pick([['1개', 1], ['10개', 10], ['64개', 64]], this.amt, v => { this.amt = v; })
      + this.h('어떤 직업의 아이템?', cur === '*' ? '공용 무기' : JOBS[cur].name + (cur === p.job ? ' (내 직업)' : '')) + this.row([this.b('⚔️', () => { this.job = '*'; }, 'sm' + (cur === '*' ? ' on' : '')), ...jobs.map(j => this.b(esc(JOBS[j].icon), () => { this.job = j; }, 'sm' + (cur === j ? ' on' : '')))])
      + '<div class="chg">' + ids.map(id => this.b(ic(id) + '<span>' + esc(ITEMS[id].name) + '</span>', () => this.give(id))).join('') + '</div>';
  },
  // ---------- 직업 특성 ----------
  it(p, id, L = [1, 10]) { return { n: ITEMS[id].icon + ' ' + ITEMS[id].name, v: p.count(id) + '개', b: L.map(n => ['+' + n, () => p.addItem(id, n) ? 0 : '핫바가 꽉 찼어요']) }; },
  JOB: {
    dude_new: p => { const C = CHEAT, fish = n => { if (!p.frogF) { p.frogT = G.tick + SK.DF_FISH_T; p.frogC = false; } p.frogF = Math.max(0, (p.frogF || 0) + n); }; return [
      { n: '🐸 모은 개구리', v: (p.frogs || 0) + '마리', b: [...[1, 10, 100].map(n => ['+' + n, () => { p.frogs = (p.frogs || 0) + n; }]), ['0으로', () => { p.frogs = 0; }]] },
      { n: '🎣 낚시 중인 개구리', v: (p.frogF || 0) + '마리', b: [...[1, 10, 100].map(n => ['+' + n, () => fish(n)]), ['0으로', () => { p.frogF = 0; }]] },
      C.it(p, 'casing'), C.it(p, 'palladium'), C.it(p, 'dude_bullet'), C.it(p, 'jinju_crate')]; },
    dude: p => [CHEAT.it(p, 'crate'), CHEAT.it(p, 'pot_heal')],
    jeongyeon: p => [
      { n: '🎭 모습', v: p.jyForce ? '고정' : '목숨마다 바뀜', b: [['뱅학도령', () => CHEAT.jy(p, 'bh')], ['정연집합', () => CHEAT.jy(p, 'jy')], ['원래대로', () => CHEAT.jy(p, null)]] },
      ...(p.st.jy === 'bh' ? [{ n: '💰 돈', v: SK.jyWon(p.st.won || 0), b: [100, 1000, 10000].map(n => ['+' + n + '만', () => { p.st.won = (p.st.won || 0) + n * 1e4; }]) },
      { n: '🥤 갈증', v: (p.st.thirst ?? SK.JY_THIRST) + '/' + SK.JY_THIRST, b: [['가득 채우기', () => { if (p.st.drink) return '물을 마시는 중이에요'; p.st.thirst = SK.JY_THIRST; if (!p.inv.some(s => s && s.id === 'jy_song')) SK.jySwap(p, 'jy_water', 'jy_song'); }]] }] : [])],
    mole_bonchan: p => { const m = p.st.mb, u = m && m.u; return [{ n: '🕳️ 지하 시간', v: u ? Math.ceil(Math.max(0, m.ug) / 20) + '초' : '지상', b: [30, 300].map(n => ['+' + n + '초', () => { if (!(p.st.mb && p.st.mb.u)) return '땅속에 있을 때만 늘릴 수 있어요'; p.st.mb.ug += n * 20; SK.mbSync(p); }]) }]; },
    seryong: p => [
      { n: '🎓 입학증 처치 수', v: (p.st.srKills || 0) + ' (피해 +' + (p.st.srKills ? .5 * p.st.srKills + .5 : 0) + ')', b: [...[1, 5, 20].map(n => ['+' + n, () => { p.st.srKills = (p.st.srKills || 0) + n; }]), ['0으로', () => { p.st.srKills = 0; }]] },
      { n: '👹 귀멸 최대 체력', v: '+' + (p.st.srHp || 0), b: [['+5', () => { p.st.srHp = (p.st.srHp || 0) + 5; p.heal(5); }], ['+20', () => { p.st.srHp = (p.st.srHp || 0) + 20; p.heal(20); }]] }],
    slime: p => [{ n: '🟦 몸 크기 (체력)', v: Math.ceil(p.hp), b: [['아주 작게', 2], ['작게', 8], ['보통', 20], ['거대', 40]].map(([t, n]) => [t, () => { p.st.modHp = Math.max(0, n - 20); p.hp = n; p.updAttr(); }]) }, CHEAT.it(p, 'slimeball')],
    bilcorner: p => [
      { n: '📱 팔로워', v: p.st.awaken ? '각성함' : (p.st.fol || 0) + '명', b: [...[10, 50].map(n => ['+' + n, () => { SK.addFollowers(p, n); }]), ['0으로', () => { p.st.fol = p.st.folU = 0; p.st.follow100 = false; }]] },
      { n: '✨ 쉰팝 각성', v: p.st.awaken ? '켜짐' : '꺼짐', b: [['바로 각성', () => { if (p.st.awaken) return '이미 각성했어요'; p.st.follow100 = true; for (let i = 0; i < 200 && !SK.bilRevive(p); i++); }]] }],
    suno: p => [CHEAT.it(p, 'v4'), CHEAT.it(p, 'runsuno')],
    randomizer: p => [CHEAT.it(p, 'arrow', [10, 64]), CHEAT.it(p, 'baghak'), CHEAT.it(p, 'pot_res'), CHEAT.it(p, 'pot_spd')],
    360: p => [{ n: '0️⃣ 숫자 0 대박', v: '원래 10%', b: [['가천대 합격!', () => { const r = Math.random; Math.random = () => 0; try { SK.rod0(p); } finally { Math.random = r; } }]] }],
    mefab3: () => [{ n: '⛓️ 그랩 차징', v: CHEAT.f.charge ? '늘 가득' : '원래대로', b: [[CHEAT.f.charge ? '끄기' : '차징 없이 바로 쓰기', () => { CHEAT.f.charge = !CHEAT.f.charge; }]] }],
    ai: p => [{ n: '👓 같은 사람 다시 훔치기', v: '원래 30초', b: [['대기 시간 없애기', () => { p.st.aiLast = {}; delete p.cds.ai_glasses; }]] }],
    spider: p => [{ n: '🕷️ 거미', v: G.mobs.filter(m => m.owner === p.id && m.type !== 'dog').length + '마리', b: [['거미 떼 부르기', () => { SK.colony(p); }], ['큰 거미 부르기', () => { SK.egg(p); }]] }],
    summoner: p => [{ n: '🐕 개', v: G.mobs.filter(m => m.owner === p.id && m.type === 'dog').length + '마리', b: [['2마리 더 부르기', () => { const old = G.mobs.filter(m => m.type === 'dog' && m.owner === p.id && m.alive); if (old.length >= 20) return '개는 20마리까지만 부를 수 있어요'; for (const m of old) m.owner = '-'; SK.dogs(p); for (const m of old) m.owner = p.id; }], ['1분 더 있게 하기', () => { for (const m of G.mobs) if (m.type === 'dog' && m.owner === p.id) m.life += 1200; }]] }],
    rusher: p => [{ n: '🌩️ 번개 자국', v: p.st.trailUntil > G.tick ? Math.ceil((p.st.trailUntil - G.tick) / 20) + '초' : '없음', b: [['1분 동안 남기기', () => { p.st.trailUntil = G.tick + 1200; p.st.trailLast = null; }]] }],
    policer: p => [{ n: '🚓 진압 강화', v: '신속 6 · 때리는 피해 +6', b: [['30초 켜기', () => { p.addEff('speed', 5, 30); p.addEff('strength', 1, 30); }]] }],
    viggle: p => [{ n: '🚀 360도 회전', v: p.st.spinArmed ? '준비됨' : '없음', b: [['바로 준비', () => { p.st.spinArmed = true; }]] }],
    jemwenti: p => { const now = G.tick, a = SK.jwAllayOn(p), b = p.st.barrier && p.st.barrier.until > now; return [
      { n: '👻 알레이', v: a ? Math.ceil((p.st.allay.until - now) / 20) + '초' : '없음', b: [['부르기', () => { SK.jwUlt(p); }], ['+1분', () => { if (!SK.jwAllayOn(p)) return '알레이를 먼저 불러 주세요'; p.st.allay.until += 1200; p.st.allay.hp = 40; SK.jwSync(p); }]] },
      { n: '🟣 그림자 방벽', v: b ? Math.ceil((p.st.barrier.until - now) / 20) + '초' : '없음', b: [['1분 켜기', () => { p.st.barrier = { until: G.tick + 1200 }; SK.jwSync(p); }]] }]; },
    yuntomman: p => [
      { n: '💣 자폭까지', v: p.st.boomAt === undefined ? '-' : Math.ceil((p.st.boomAt - G.tick) / 20) + '초', b: [30, 300].map(n => ['+' + n + '초', () => { if (p.st.dying) return '이미 자폭 중이에요'; p.st.boomAt = (p.st.boomAt === undefined ? G.tick + SK.YT_BOOM_T : p.st.boomAt) + n * 20; SK.ytSync(p); }]) },
      { n: '🧨 폭탄 중첩', v: (p.st.bombs || 0) + '개 (피해 +' + (p.st.bombs || 0) * 30 + '%)', b: [['+1', () => { p.st.bombs = (p.st.bombs || 0) + 1; SK.ytSync(p); }], ['+10', () => { p.st.bombs = (p.st.bombs || 0) + 10; SK.ytSync(p); }], ['0으로', () => { p.st.bombs = 0; SK.ytSync(p); }]] }],
    susu: p => { const full = () => { p.st.angle = 180; if (p.st.down) SK.ssUp(p); SK.ssSync(p); }; return [{ n: '🔺 각도', v: Math.round(p.st.angle ?? 180) + '°', b: [['180°로', full], [CHEAT.f.angle ? '안 줄어들기 끄기' : '안 줄어들게', () => { CHEAT.f.angle = !CHEAT.f.angle; full(); }]] }]; },
    hideseek: p => [{ n: '🙈 모드', v: SK.hsMode(p) === 'block' ? '블록' : '술래', b: [['바로 바꾸기', () => { SK.hsSwap(p); delete p.cds.hs_swap; }]] }, { n: '📍 피뢰침', v: SK.hsRods(p).length + '개', b: [['모두 없애기', () => { SK.hsClear(p); }]] },
      { n: '👁️ 다음 저주', v: p.st.hsNext === undefined ? '랜덤' : ['방향저주', 'HP저주', '투명감지'][p.st.hsNext], b: [...['방향저주', 'HP저주', '투명감지'].map((n, i) => [n, () => { p.st.hsNext = i; }]), ['랜덤', () => { delete p.st.hsNext; }]] }],
    scratch: p => { const c = SK.sc(p), P = SK.scP(c); return [
      { n: '🧩 스크립트', v: P.n + ' ' + c.n + '/5', b: [['완성 + 터보', () => { c.n = 5; c.tb = true; c.tc = 0; }], ['비우기', () => { c.n = 0; c.sp = []; c.tb = false; c.tc = 0; }]] },
      { n: '🔀 프리셋', v: P.ic + ' ' + P.n, b: SC_PRE.map((q, i) => [q.n, () => { c.pre = i; }]) },
      { n: '🎲 바리에이션', v: P.vn, b: SC_PRE[c.pre].va.map((q, i) => [q.vn, () => { c.va[c.pre] = i; }]) },
      { n: '🟧 특수 블록', v: c.sp.map(id => SC_B[id].n).join(' · ') || '없음', b: [...Object.values(SC_SP).map(id => [SC_B[id].n, () => { if (c.sp.length >= 3) return '3개까지만 붙일 수 있어요'; c.sp.push(id); }]), ['떼기', () => { c.sp = []; }]] }]; },
    gudayun_chayeongju: p => [{ n: '🎭 인격', v: SK.gcMode(p) === 'cha' ? '차영주' : '구다윤', b: [['바로 바꾸기', () => { if (SK.gcSwap(p) === false) return '능력을 쓰는 중에는 못 바꿔요'; for (const id of [...GC_CHA, ...GC_GU]) delete p.cds[id]; }], ['후유증 없애기', () => { p.st.lockUntil = 0; p.clearEff('slowness'); }]] }],
  },
  jy(p, m) { p.jyForce = m; const lot = p.st.jyLot; SK.onDeath(p); if (p.st.drink || p.st.lotto) p.st.drink = p.st.lotto = 0; SK.jyApply(p); if (lot) p.st.jyLot = lot; },
  pg_chJob(p) {
    const L = this.JOB[p.job] ? this.JOB[p.job](p) : [];
    return '<p>' + esc(JOBS[p.job].icon + ' ' + JOBS[p.job].name) + '</p>' + L.map(r => this.h(r.n, r.v) + this.row(r.b.map(([t, fn]) => this.b(t, fn)))).join('')
      + (L.length ? '' : '<p>이 직업은 따로 바꿀 수치가 없어요 · 아래 쿨타임을 써 보세요</p>') + this.h('⏱️ 쿨타임') + this.row([this.b('모두 초기화', () => { p.cds = {}; return '능력 쿨타임을 모두 초기화했어요'; }), this.tog('쿨타임 없음', 'nocd')])
      + this.row([this.b('능력 바꾸기 (경기 중에도 가능)...', () => UI.pauseJobs())]);
  },
  // ---------- 체력 · 전투 · 효과 ----------
  EF: ['speed', 'strength', 'resistance', 'regeneration', 'jump_boost', 'slow_falling', 'fire_resistance', 'glowing'],
  pg_chStat(p) {
    const f = this.f;
    return this.h('❤️ 체력', Math.ceil(p.hp) + ' / ' + p.maxHp() + (p.st.abs > 0 ? ' · 보호막 ' + Math.ceil(p.st.abs) : '')) + this.row([this.b('가득 회복', () => { p.hp = p.maxHp(); p.fire = 0; for (const n of ['poison', 'weakness', 'slowness']) p.clearEff(n); }), this.b('최대 +10', () => { SK.addMaxHp(p, 10); p.heal(10); }), this.b('최대 −10', () => { SK.addMaxHp(p, -Math.min(10, p.maxHp() - 2)); }), this.b('보호막 +10', () => { p.st.abs = Math.min(100, (p.st.abs || 0) + 10); })])
      + this.h('🛡️ 전투') + this.row([this.tog('무적', 'god'), this.tog('쿨타임 없음', 'nocd'), this.tog('낙하 피해 없음', 'nofall')])
      + this.h('⚔️ 내가 주는 피해') + this.pick([['그대로', 1], ['2배', 2], ['5배', 5], ['한 방', 999]], f.dmg || 1, v => { f.dmg = v === 1 ? 0 : v; })
      + this.h('🧪 효과', '누르면 걸고, 다시 누르면 풀려요') + this.pick([['1단계', 0], ['2단계', 1], ['3단계', 2], ['5단계', 4], ['10단계', 9]], this.lv, v => { this.lv = v; }) + this.pick([['30초', 30], ['5분', 300], ['죽을 때까지', 1e5]], this.dur, v => { this.dur = v; })
      + '<div class="chg">' + this.EF.map(n => { const e = p.effects[n], on = e && e.t > 0; return this.b('<i class="chd" style="background:' + EFF[n][1] + '"></i><span>' + EFF[n][0] + (on ? ' ' + roman(e.amp) : '') + '</span>', () => { const e = p.effects[n]; p.clearEff(n); if (!e || e.amp !== this.lv) p.addEff(n, this.lv, this.dur); }, on ? 'on' : ''); }).join('') + '</div>'
      + this.row([this.b('효과 모두 지우기', () => { p.clearEff(); p.st.dfB = p.st.dfS = p.st.jyLot = null; p.hp = Math.min(p.hp, p.maxHp()); })]);
  },
  // ---------- 이동 · 경기 ----------
  tp(p, x, y, z, ox = 0, oz = 0) { const W = G.world, free = (x, z) => x > 1 && z > 1 && x < W.sx - 1 && z < W.sz - 1 && !aabbBlocks(W, { x, y, z, w: p.w, h: p.h }, d => d.solid); if (free(x + ox, z + oz)) { x += ox; z += oz; } p.x = p.px = x; p.y = p.py = y; p.z = p.pz = z; p.vx = p.vy = p.vz = 0; p.fallDist = 0; G.fx('poof', x, y + 1, z); AU.sfx('teleport', p); },
  pg_chMove(p) {
    const f = this.f, T = G.players().filter(q => q !== p && q.alive && !q.spectator), host = G.isHost(); let h = '';
    if (p.spectator) return this.row([this.b(G.match && (p.deaths >= 11 || p.lateSpec) ? '부활해서 경기에 참가하기' : '관전 끝내고 참가하기', () => { p.deaths = p.deaths >= 11 ? 0 : p.deaths; p.lateSpec = p.outSpec = p.spectator = false; p.cds = {}; p.effects = {}; p.giveKit(true); p.respawn(); return '다시 참가했어요'; })]);
    h += this.h('🕊️ 움직임') + this.row([this.tog('날기', 'fly'), this.tog('낙하 피해 없음', 'nofall')]) + (f.fly ? '<p>점프 = 위로 · 웅크리기 = 아래로 · 달리기 = 빠르게</p>' : '')
      + this.h('👟 이동 속도') + this.pick([['그대로', 1], ['1.5배', 1.5], ['2배', 2], ['3배', 3]], f.speed || 1, v => { f.speed = v === 1 ? 0 : v; })
      + this.h('🌀 순간이동', '누르면 그 사람 옆으로') + this.row([this.b('내 스폰 지점', () => { const q = G.pads[p.pad]; if (!q) return '아직 스폰포인트가 없어요'; this.tp(p, q.x, q.y, q.z); return '스폰 지점으로 왔어요'; }), ...(host ? [this.b(G.practice ? '모든 봇 데려오기' : '모두 내 자리로 모으기', () => { this.send({ a: 'tp', by: p.id, p: [r1(p.x), r1(p.y), r1(p.z)] }); return '모두 내 자리로 불렀어요'; })] : [])])
      + '<div class="chg">' + T.map(q => this.b('<span>' + esc(q.name) + '</span>', () => { const e = G.entity(q.id); if (!e || !e.alive) return '지금은 갈 수 없어요'; this.tp(p, e.x, e.y, e.z, Math.sin(e.yaw) * 1.5, -Math.cos(e.yaw) * 1.5); return e.name + ' 옆으로 왔어요'; })).join('') + '</div>';
    if (G.match) h += this.h('🏁 경기', '내 사망 ' + p.deaths + '회') + this.row([this.b('내 사망 수 0으로', () => { p.deaths = 0; }), ...(host && G.matchT0 ? [this.b('남은 시간 +5분', () => { G.matchT0 += 300000; return '경기 시간을 5분 늘렸어요'; })] : [])]);
    return h;
  },
  // ---------- 매 틱 ----------
  tick(p) { if (this.f.angle && p.job === 'susu' && p.st.angle < 180 && !p.st.down && this.ok()) { p.st.angle = 180; SK.ssSync(p); } },
  flyMove(p) { // false = 보통 물리 (땅 위 · 끌려가는 중 · 묶인 중)
    const st = p.st, I = p.inp; if (st.pulled || st.sucked || st.dance || st.spin || st.droneUp || st.hid || (st.mb && (st.mb.u || st.mb.tr)) || st.frz > G.tick || st.stun > G.tick || st.cutUntil > G.tick || (p.onGround && !I.jump)) return false;
    let f = I.f, s = I.s; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } const v = (p.sprinting ? .8 : .42) * (this.f.speed || 1), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    p.vx = p.vx * .6 + (-sy * f - cy * s) * v * .4; p.vz = p.vz * .6 + (cy * f - sy * s) * v * .4; p.vy = p.vy * .5 + ((I.jump ? .42 : 0) - (I.sneak ? .42 : 0)) * .5;
    const top = G.world.sy + 8; if (p.y > top && p.vy > 0) p.vy = 0; const r = moveAABB(G.world, p, p.vx, p.vy, p.vz, p.step); p.hx = r.hx || r.hz; if (r.hx) p.vx = 0; if (r.hz) p.vz = 0; if (r.hy) p.vy = r.ground ? -.0784 : 0; // 땅에 닿으면 보통 물리가 이어받음 (마크처럼 아래로 조금 눌러야 서 있음)
    p.x = clamp(p.x, 1, G.world.sx - 1); p.z = clamp(p.z, 1, G.world.sz - 1); p.onGround = r.ground; p.fallDist = 0; SK.envTick(p); return true;
  },
};
