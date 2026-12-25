// ===================== 4중인격 로비 화면 (첫 화면 · 멀티플레이 설정 · 봇전 설정) + 능력 선택 / 능력 정보 =====================
// #menu holds one page at a time (UI.page): home (네 개의 큰 버튼) · multi · join (인격 선택 → 난입하기!) · bot · dev. 능력 선택(#jobPick)과 능력 정보(#jobInfo)는 #menu 밖의
// 전체 화면이라 로비 · 봇전 설정 · 경기 중 ESC → 능력 바꾸기가 모두 같은 화면을 쓴다 (UI.jobPick).
// UI.job = null means 🎲 랜덤 (the default): UI.enter draws a job then, and the choice comes back in the lobby (UI.jobSel).
// 직업 패시브 (능력 정보 → 패시브 칸): [아이콘, 이름, 한 줄 설명, 자세히(선택)]. 능력 설명이나 아래 체력 · 갑옷 칸에 이미 나온 말은 적지 않는다. 직업에 JOBS.<id>.passive 가 있으면 그게 먼저 (커스텀 · 새 직업). 새 직업을 넣으면 여기에도 적는다
const JOB_PASSIVE = {
  rusher: [['👟', '빠른 발', '1칸 높이는 걸어서 올라가요']],
  spider: [['🕸️', '벽 타기', '벽에 붙어서 앞으로 가면 벽을 타고 올라가요']],
  randomizer: [['🏹', '운명의 화살', '라운드마다 화살을 20 · 10 · 5 · 2 · 0개 중 하나만큼 받아요']],
  suno: [['🎫', '무료 V4 이용권', '부활할 때마다 3개로 채워져요']],
  mefab3: [['⛓️', '차징', '웅크리면 힘이 모이고, 일어서면 사라져요']],
  slime: [['🟦', '말랑한 몸', '체력이 많을수록 크고 세고 빠르고 높이 뛰어요']],
  summoner: [['🐕', '충견', '나를 때린 적도 10초 동안 개들이 먼저 물어요']],
  ai: [['👓', '1회용 능력', '훔친 능력은 죽으면 사라지고 ai 안경이 돌아와요']],
  bilcorner: [['📱', '팔로워', '1초마다 1~2명, 능력을 쓸 때마다 6명쯤 늘어요'], ['💀', '팔로워 100명', '1초마다 2 피해를 받아요 · 이때 죽으면 50%로 쉰팝 각성', '피해는 갑옷과 저항을 무시해요 · 각성하면 체력이 가득 차고 최대 체력은 12가 돼요 · 때리는 피해 +3, 신속 1 · 내 위치가 늘 보여요 · 오징어튀김이 더 세게로 바뀌어요']],
  dude: [['🐸', '개구리 다리', '늘 높이 뛰어요 (점프 강화 2)']],
  dude_new: [['🐸', '모은 개구리', '죽어도 남지만, 낚시 중이던 개구리는 50~75%가 사라져요']],
  jemwenti: [['💜', '영혼 폭발', '적을 처치하면 주위가 터지고 쿨타임이 2초 줄어요', '쓰러진 자리 5칸 안의 적에게 3 피해 · 모든 능력의 쿨타임이 줄어요']],
  yuntomman: [['💣', '자폭 타이머', '적을 때리면 +1초, 처치하면 +10초', '자폭하면 12칸 안의 적에게 10 피해 · 폭탄 설치로 더 세져요'], ['🛡️', '마지막 3초', '자폭 3초 전부터 무적이에요'], ['🌀', '마학 2008', '체력이 많을수록 공격을 잘 피해요 (최대 50%)']],
  susu: [['🔺', '삼각형의 무게중심', '각도가 줄수록 덜 다쳐요 (최대 36%)'], ['⏳', '사격 잠김', '부활하고 3초 동안은 쏠 수 없어요'], ['😵', '전투불능', '각도가 0°가 되면 5초 동안 못 움직여요', '절반 조각기만 쓸 수 있어요 · 끝나면 각도가 180°로 돌아와요']],
  scratch: [['🧩', '블록 줍기', '바닥에 떨어진 블록을 밟으면 주워요', '5초마다 코드 블록이 저절로 1개 생겨요 (10개까지) · 적이 먼저 밟으면 블록이 부서져요'], ['🔄', '처음부터 다시', '죽으면 블록이 모두 사라지고 코드 블록 3개로 다시 시작해요', '스크립트에 넣은 블록과 특수 블록도 사라져요 · 고른 프리셋은 그대로예요'], ['🎲', '바뀌는 스크립트', '부활할 때마다 프리셋의 스크립트가 랜덤으로 바뀌어요', SC_PRE.map(P => P.n + ' = ' + P.va.map(v => v.vn).join(' / ')).join(' · ')]],
  gudayun_chayeongju: [['🎭', '두 인격', '처음엔 차영주 모드예요 · 지금 인격은 머리 위 이름으로 보여요']],
};
const JOB_EXTRA = { // items a job gets while playing (능력 정보 → 얻는 아이템)
  randomizer: ['baghak', 'arrow', 'pot_res', 'pot_spd', 'shield', 'dia_sword'], suno: ['v4', 'runsuno'], slime: ['slimeball'], bilcorner: ['harder'],
  dude: ['crate', 'pot_heal', 'pot_turtle', 'pot_fire', 'pot_swift', 'aglet', 'boots'], dude_new: ['jinju_crate', 'dude_bullet', 'casing', 'palladium'], scratch: ['sc_clone', 'sc_rep', 'sc_grow', 'sc_glide'],
};
Object.assign(UI, {
  // ---------- pages ----------
  PG: { home: 'mgHome', multi: 'mgMulti', join: 'mgJoin', bot: 'botSetup', dev: 'mgDev' }, pgNow: 'home',
  page(k) { this.pgNow = k; for (const n in this.PG) $(this.PG[n]).classList.toggle('hide', n !== k); G.syncMap(); /* 봇전 화면 뒤에는 봇전 맵 */ this.menuDirty = true; this.refreshMenu(); },
  toast(html) { const t = $('mToast'); if (!t) return; t.innerHTML = html; t.classList.add('on'); clearTimeout(this._mtT); this._mtT = setTimeout(() => t.classList.remove('on'), 4500); },
  // ---------- 방 설정 팝업: 아무도 없는 방에 처음 들어와 방장이 됐고 첫 화면에 있으면 한 번 (같은 방 코드는 한 번만, 다른 화면에 있으면 안 뜸) ----------
  _rpDone: new Set(), _rpGen: -1, _rpAt: 0,
  roomPopTick() {
    const el = $('roomPop'), open = !el.classList.contains('hide');
    if (open) { if (!G.isHost() || G.phase !== 'menu' || NET.mode === 'off') this.roomPopClose(); return; }
    if (DEV.on || NET.mode === 'off' || !NET.online || this._rpGen === NET.gen) { if (!NET.online) this._rpAt = 0; return; }
    if (!this._rpAt) this._rpAt = Date.now(); if (NET.mode !== 'p2p' && Date.now() - this._rpAt < 1500) return; // 같은 브라우저 탭 · 방: 먼저 와 있는 사람이 보일 시간
    const hid = id => { const x = $(id); return !x || x.classList.contains('hide'); };
    const no = !G.isHost() || G.remotes.size || this._rpDone.has(NET.rc) || G.phase !== 'menu' || this.pgNow !== 'home' || !hid('jobPick') || !hid('jobInfo') || !hid('pause') || TCTL.editing;
    if (no) { this._rpGen = NET.gen; this._rpAt = 0; this._rpDone.add(NET.rc); return; }
    if ($('boot') || $('apDl') || $('pkUp') || $('sitePatch') || $('askBox') || !hid('newJobPop')) return; // 먼저 뜬 창이 닫히면
    this._rpGen = NET.gen; this._rpAt = 0; this._rpDone.add(NET.rc); this.modeSync(); $('rpRoom').textContent = NET.rc; el.classList.remove('hide');
  },
  roomPopClose() { $('roomPop').classList.add('hide'); this.menuDirty = true; },
  bindLobby() {
    $('rpOk').onclick = () => { AU.init(); AU.sfx('click'); this.roomPopClose(); };
    const click = (id, fn) => { $(id).onclick = () => { AU.init(); AU.sfx('click'); fn(); }; };
    click('btnMulti', () => this.page('multi')); click('btnPractice', () => this.botSetup(true)); click('btnDev', () => this.page('dev'));
    click('btnPlay', () => this.page('join')); click('jnGo', () => this.enter(false)); click('jnChg', () => this.pickMine()); click('btnJob', () => this.pickMine());
    for (const b of document.querySelectorAll('#menu [data-home]')) b.onclick = () => { AU.sfx('click'); this.page('home'); };
    click('jpX', () => this.jobPickClose()); click('jpGo', () => this.jobPickDone()); click('jiX', () => this.jobInfoClose());
    $('jiSnd').onclick = () => { AU.init(); DEMO.setSnd(!DEMO.snd); try { localStorage.setItem('apvp_demosnd', DEMO.snd ? '1' : '0'); } catch (e) { } this.jiSndUI(); };
    try { DEMO.snd = localStorage.getItem('apvp_demosnd') !== '0'; } catch (e) { }
    // Esc = one step back (능력 정보 → 능력 선택 → where it was opened; lobby pages → first screen)
    addEventListener('keydown', e => {
      if (e.code !== 'Escape' && e.code !== 'Enter') return; if (typeof DESK !== 'undefined' && DESK.hidden()) return;
      const info = !$('jobInfo').classList.contains('hide'), pick = !$('jobPick').classList.contains('hide'); if (document.getElementById('askBox') || !$('newJobPop').classList.contains('hide')) return;
      if (!$('roomPop').classList.contains('hide')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { AU.sfx('click'); this.roomPopClose(); } return; }
      if (info || pick) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; AU.sfx('click'); if (e.code === 'Enter') this.jobPickDone(); else if (info) this.jobInfoClose(); else this.jobPickClose(); return; }
      if (e.code === 'Escape' && G.phase === 'menu' && $('pause').classList.contains('hide') && this.pgNow !== 'home') { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.target.blur(); return; } AU.sfx('click'); if (DEV.T) { DEV.tutEnd(); return; } if (this.pgNow === 'bot' && this.bsSheet()) { this.bsShut(); return; } this.page('home'); }
    }, true);
  },
  myJobText() { const J = this.job && JOBS[this.job]; return J ? J.name + (J.tag ? ' ' + J.tag : '') : '랜덤'; },
  homeUI() { // the small text under each big button
    const J = this.job && JOBS[this.job], n = G.remotes.size; $('mtJobI').textContent = J ? J.icon : '🎲'; $('mtJob').textContent = J ? J.name + (J.tag ? ' ' + J.tag : '') : '랜덤';
    $('mtRoom').textContent = this.name + ' · 방 ' + this.room; $('mtPlay').textContent = NET.mode === 'off' || !NET.online ? (NET.busy || /연결 중/.test(NET.status) ? '연결 중…' : '오프라인') : '방 ' + this.room + ' · ' + (n ? '나 포함 ' + (n + 1) + '명' : '아직 나 혼자');
    $('mtPlay').title = NET.status; $('btnPlay').classList.toggle('live', !!n);
    // 멀티플레이 → 인격 선택: who is already in each team · 개인전 covers the cards
    const ffa = !!G.ffa, rs = [...G.remotes.values()]; $('jnFfa').classList.toggle('hide', !ffa); $('personas').inert = ffa; $('jnNote').textContent = ffa ? '' : '팀전에서는 같은 인격끼리 한 팀이에요';
    for (const b of $('personas').children) { const t = rs.filter(r => r.persona === +b.dataset.i).map(r => r.name); b.lastChild.textContent = ffa ? '' : t.join(', '); }
    $('jnMe').textContent = '내 능력: ' + (J ? J.icon : '🎲') + ' ' + this.myJobText() + ' · ' + $('mtPlay').textContent;
    // 직업당 1명인 방에서 내 능력을 아레나의 누가 쓰고 있으면 난입 못 함 → 옆 '능력 바꾸기'
    const who = J && NET.mode !== 'off' && this.takenJobs()[this.job], go = $('jnGo'), k = who ? 'x' + who + this.job : 'o';
    if (go._k !== k) { go._k = k; go.disabled = !!who; go.classList.toggle('busy', !!who); go.innerHTML = who ? '이미 누가 쓰고 있는 능력이에요!<small>' + esc(who) + ' 님이 ' + esc(J.name) + ' 사용 중 · 한 능력당 1명만 쓸 수 있어요</small>' : '난입하기!'; $('jnChg').classList.toggle('hot', !!who); }
  },
  // ---------- job list ----------
  jobIds: [],
  addJobButton(id) { // (name kept: mod · upload · built-in code registers jobs through this)
    if (!this.jobIds.includes(id)) this.jobIds.push(id); const dev = j => { const J = JOBS[j]; return DEV_JOBS.has(j) || (J && (J.custom || J.uploaded || J.builtin)) ? 1 : 0; };
    this.jobIds = this.jobIds.filter(j => JOBS[j]).map((j, i) => [j, i]).sort((a, b) => dev(a[0]) - dev(b[0]) || a[1] - b[1]).map(a => a[0]); // finished jobs first, then 개발중 · custom · uploaded in the order they came
    if (this.JP) this.jobPickDraw();
  },
  jobCatOf(id) { const J = JOBS[id]; return J && ORIG_JOBS.has(id) && !J.custom && !J.uploaded && !J.builtin ? 'orig' : 'new'; },
  jobDesc(J) { return String(J.desc || '').replace(/^(미완성 직업|커스텀)\s*·\s*/, ''); },
  jobTags(J) { return (J.tag ? '<small class="jtag">' + esc(J.tag) + '</small>' : '') + (J.uploaded ? '<small class="upl">업로드됨</small>' : J.wip ? '<small class="wip">' + (J.custom && !J.builtin ? '커스텀' : '미완성') + '</small>' : ''); },
  randomJob(not) { const tk = NET.mode !== 'off' ? this.takenJobs() : {}, all = this.jobIds.filter(id => JOBS[id] && !JOBS[id].uploaded && (!JOBS[id].custom || JOBS[id].builtin)), free = all.filter(id => !tk[id] && id !== not); return choice(free.length ? free : all); },
  // ---------- 능력 선택 ----------
  // o = { title, cur (null = 🎲), now (id that gets the "지금" label), random, taken() -> {id: name}, note, add (＋ 새로 추가하기), done(id) }
  JP: null,
  jobPick(o) {
    this.JP = Object.assign({ random: true, taken: () => ({}) }, o); const P = this.JP; P.pick = P.cur || null; P.cat = P.pick ? this.jobCatOf(P.pick) : this.jobCat || (DEV.on ? 'new' : 'orig');
    $('jpT').textContent = P.title || '능력 선택'; $('jpNote').textContent = P.note || ''; $('jobPick').classList.remove('hide'); this.jobPickDraw(); $('jobs').scrollTop = 0;
    const s = $('jobs').querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
  },
  pickMine() { // my own job (첫 화면 → 능력 선택; 봇전도 이 능력을 씀)
    this.jobPick({ cur: this.job, add: true, free: true, taken: () => NET.mode !== 'off' ? this.takenJobs() : {}, note: NET.mode !== 'off' && G.uniq ? '파란 테두리 = 멀티플레이에서 누가 쓰고 있는 능력 (봇전에서는 쓸 수 있어요)' : '',
      done: id => { this.job = this.jobSel = id; this.jobT = Date.now(); if (id && JOBS[id].uploaded) this.toast('⚠ 방장이 임의로 업로드한 능력이라 원활하게 작동하지 않을 수도 있어요'); this.refreshMenu(); } });
  },
  jobPickClose() { this.jobInfoClose(); $('jobPick').classList.add('hide'); this.JP = null; },
  jobPickDone() { const P = this.JP; if (!P || (P.pick && !P.free && P.taken()[P.pick]) || (!P.pick && !P.random) || (P.now && P.pick === P.now)) return; const id = P.pick; this.jobPickClose(); P.done(id); },
  jobPickDraw() {
    const P = this.JP, el = $('jobs'); if (!P) return; const y = el.scrollTop, tk = P.taken(); if (P.pick && !JOBS[P.pick]) P.pick = null;
    $('jpCats').innerHTML = JOB_CATS.map(([k, n, svg]) => '<button class="mcbtn jcat' + (k === P.cat ? ' on' : '') + '" data-cat="' + k + '" title="' + n + '">' + svg + '<span>' + n + '</span></button>').join('');
    let h = P.random ? '<button class="mcbtn job jrand' + (P.pick ? '' : ' sel') + '" data-id=""><i>🎲</i><span class="jt"><b>랜덤</b><small class="desc">시작할 때 아무 능력이나 하나 골라요</small></span></button>' : '';
    for (const id of this.jobIds) { const J = JOBS[id]; if (!J || this.jobCatOf(id) !== P.cat) continue; const t = id !== P.now && tk[id];
      h += '<button class="mcbtn job' + (id === P.pick ? ' sel' : '') + (t ? P.free ? ' busy' : ' taken' : '') + (DEV.on && DEV.editId === id ? ' editing' : '') + '" data-id="' + esc(id) + '"><i>' + esc(J.icon) + '</i><span class="jt"><b>' + esc(J.name) + this.jobTags(J) + (id === P.now ? '<small class="jnow">지금</small>' : '') + '</b><small class="desc">' + esc(this.jobDesc(J)) + '</small>'
        + (t ? '<small class="tk">사용 중: ' + esc(t) + '</small>' : '') + '</span><span class="jkit">' + J.kit.filter(k => k && ITEMS[k[0]] && k[0] !== 'arrow').slice(0, 6).map(k => '<u>' + ART.iconHTML(k[0]) + '</u>').join('') + '</span>' + (t && P.free ? '<small class="jbusy">🤖 봇전만 가능 · 멀티플레이에서 사용 중</small>' : '') + (DEV.on ? '<span class="jedit" data-edit="' + esc(id) + '" title="이 직업 수정하기 (개발 도구)">✏️</span>' : '') + '</button>'; }
    if (P.add && P.cat === 'new') h += '<button class="mcbtn job jobnew" data-new="1"><i>＋</i><span class="jt"><b>능력 새로 추가하기</b><small class="desc">내 AI로 능력을 만들어 테스트해요 (시스템 수정 요청도 가능)</small></span></button>';
    el.innerHTML = h; el.scrollTop = y; this.jobPickFoot();
    for (const b of $('jpCats').children) b.onclick = () => { AU.init(); AU.sfx('click'); P.cat = this.jobCat = b.dataset.cat; el.scrollTop = 0; this.jobPickDraw(); };
    for (const b of el.children) {
      b.onclick = e => { AU.init(); AU.sfx('click'); if (b.dataset.new) { if (DEV.on) { this.jobPickClose(); this.page('dev'); } else $('newJobPop').classList.remove('hide'); return; }
        const ed = e.target.closest('[data-edit]'); if (ed) { this.jobPickClose(); this.page('dev'); DEV.edit(ed.dataset.edit); return; }
        P.pick = b.dataset.id || null; for (const c of el.children) c.classList.toggle('sel', c === b); this.jobPickFoot(); };
      b.ondblclick = () => { if (b.dataset.new) return; this.jobPickDone(); };
    }
  },
  jobPickFoot() {
    const P = this.JP, J = P.pick && JOBS[P.pick], t = P.pick && P.pick !== P.now && P.taken()[P.pick], go = $('jpGo');
    $('jpCur').innerHTML = '<i>' + (J ? esc(J.icon) : '🎲') + '</i><span><b>' + (J ? esc(J.name) + this.jobTags(J) : '랜덤') + '</b>' + (t ? '<small class="tk' + (P.free ? ' bl' : '') + '">' + (P.free ? '멀티플레이에서 ' + esc(t) + ' 님이 사용 중 · 봇전에서만 쓸 수 있어요' : '사용 중: ' + esc(t)) + '</small>' : J && J.uploaded ? '<small>⚠ 방장이 임의로 업로드한 능력이에요</small>' : '') + '</span>' + (J ? '<button class="mcbtn jinf" id="jpInfo" title="능력 자세히 보기" aria-label="능력 자세히 보기">i</button>' : '');
    go.disabled = (!!t && !P.free) || (!!P.now && P.pick === P.now); if (J) $('jpInfo').onclick = () => { AU.init(); AU.sfx('click'); this.jobInfo(P.pick); };
  },
  // ---------- 능력 정보 ----------
  passiveHTML(id, J, GR) { // 패시브 칸 (JOB_PASSIVE · JOBS.passive) · GR = 모습별로 나눈 직업이면 '공통 패시브'
    const L = J.passive || JOB_PASSIVE[id] || [], h = GR ? '<h3>공통 패시브</h3>' : '<h3>패시브</h3>'; if (!L.length) return GR ? '' : h + '<p class="jid">패시브 없음</p>';
    return h + this.pasRows(L);
  },
  // 한 줄 = 아이콘 · 이름 · 딱지(피해 · 거리 · 쿨타임) · 짧은 설명. 나머지(more)는 누르면 펼쳐지는 '자세히'. play = 시범이 있음
  jiRow(o) {
    const tag = o.play || o.more ? 'button' : 'div';
    return '<' + tag + ' class="jir' + (o.x ? ' x' : '') + '"' + (o.id ? ' data-id="' + esc(o.id) + '"' : '') + (o.more ? ' aria-expanded="false"' : '') + '><span class="ic">' + o.ic + '</span><span class="tx"><b>' + o.name + o.chips + '</b>' + (o.txt || o.more ? '<span>' + esc(o.txt || '') + (o.more ? ' <u class="mb"></u>' : '') + '</span>' : '')
      + (o.more ? '<span class="more">' + String(o.more).split(' · ').map(s => '<i>' + esc(s) + '</i>').join('') + '</span>' : '') + '</span>' + (o.play ? '<span class="pl">▶</span>' : '') + '</' + tag + '>';
  },
  pasRows(L) { return L.map(([ic, n, d, more]) => this.jiRow({ ic: esc(ic), name: esc(n), chips: '<em class="k">패시브</em>', txt: d, more })).join(''); },
  jobInfo(id) {
    const J = JOBS[id]; if (!J) return; const el = $('jobInfo'), play = DEMO.itemsOf(id), bg = $('jiBg'), cv = $('cv');
    if (!DEMO.on) { try { R.frame(0, 0); bg.width = 480; bg.height = Math.max(1, Math.round(480 * cv.height / Math.max(1, cv.width))); bg.getContext('2d').drawImage(cv, 0, 0, bg.width, bg.height); } catch (e) { } } // the canvas moves into the demo box: keep a still picture of what was behind
    $('jiT').innerHTML = '<i>' + esc(J.icon) + '</i> ' + esc(J.name) + this.jobTags(J);
    const row = (iid, kind, extra) => { const D = ITEMS[iid]; if (!D) return ''; const chips = [kind && '<em class="k">' + kind + '</em>', itemDmg(D) > 1 && '<em title="피해">⚔ ' + itemDmg(D) + '</em>', ...(D.tags || []).map(t => '<em>' + esc(t) + '</em>'), D.cd >= 1 && '<em title="쿨타임">⏱ ' + D.cd + '초</em>', D.consume && '<em>1회용</em>'].filter(Boolean).join('');
      return this.jiRow({ id: iid, ic: ART.iconHTML(iid), name: itemNameHTML(iid), chips, txt: D.lore, more: D.more, play: play.includes(iid), x: extra }); };
    const GR = J.groups, kit = GR ? GR.flatMap(g => g.ids) : J.kit.filter(Boolean).map(k => k[0]), ex = (JOB_EXTRA[id] || []).filter(i => ITEMS[i] && !kit.includes(i)); let first = true;
    const kitRow = i => { const D = ITEMS[i]; if (!D) return ''; const w = !D.use || (D.dmg && D.use === 'skill'); const k = w && D.dmg ? (first ? '주 무기' : '무기') : D.atk ? '기본 공격' : D.use === 'skill' ? '능력' : D.use ? '무기' : '아이템'; if (w && D.dmg) first = false; return row(i, k); };
    const body = GR ? GR.map(g => { first = true; return '<h3>' + esc(g.t) + '</h3>' + g.ids.map(kitRow).join('') + this.pasRows(g.pas || []); }).join('') : J.kit.filter(Boolean).map(k => kitRow(k[0])).join(''); // J.groups: 모습마다 따로 (정연도령)
    $('jiList').innerHTML = '<p class="jid">' + esc(this.jobDesc(J)) + '</p>' + body + (J.off ? row(J.off, '보조손') : '') + this.passiveHTML(id, J, GR) + (ex.length ? '<h3>얻는 아이템</h3>' + ex.map(i => row(i, '', 1)).join('') : '');
    const A = { iron: '철 갑옷', chain: '사슬 갑옷', leather: '가죽 갑옷' }; $('jiMeta').innerHTML = ['❤️ 체력 ' + (J.maxHp || 20), J.armor && '🛡️ ' + (A[J.armor] || '갑옷'), J.boots && '👢 다이아 부츠', J.speedMul && J.speedMul !== 1 && '💨 이동 속도 ' + Math.round(J.speedMul * 100) + '%'].filter(Boolean).map(t => '<span>' + t + '</span>').join('');
    el.classList.remove('hide'); $('jiList').scrollTop = 0; this.jiSndUI(); $('jiDemo').classList.toggle('none', !play.length);
    for (const b of $('jiList').querySelectorAll('button.jir')) b.onclick = e => { AU.init(); if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); // 펼치기 · 접기
      const i = play.indexOf(b.dataset.id); if (i >= 0 && !e.target.closest('.mb,.more')) DEMO.go(i); }; // '자세히' 글자만 누르면 시범은 그대로
    DEMO.start($('jiDemo'), id, iid => { const D = ITEMS[iid]; $('jiCap').innerHTML = ART.iconHTML(iid) + ' ' + itemNameHTML(iid); for (const r of $('jiList').querySelectorAll('.jir')) r.classList.toggle('on', r.dataset.id === iid); });
  },
  jiSndUI() { $('jiSnd').textContent = DEMO.snd ? '🔊' : '🔇'; },
  jobInfoClose() { DEMO.stop(); $('jobInfo').classList.add('hide'); },
});
