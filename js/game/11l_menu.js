// ===================== 4중인격 ESC 메뉴 (#pause): 게임 메뉴 · 설정 · 호스트 설정 =====================
// 게임 메뉴 = 막대 없이 가운데 제목 글자 + 큰 버튼(아이콘 · 이름 · 둘째 줄은 꼭 필요한 말만). 설정 줄 = 왼쪽 이름, 오른쪽 스위치 · 선택 버튼 · 슬라이더.
// 설정 = 호스트 설정 (· 치트를 쓸 수 있으면 치트) ── 구분선 ── 내 설정 (사용자 요청: 호스트 설정이 일반보다 위). 넓은 화면(PC · 가로 폰)은 왼쪽 분류(#pNav)로 바로 옮겨 다니고,
// 좁은 화면(세로 폰)은 설정 첫 페이지의 분류 버튼(.pnv)을 눌러 한 단계씩 들어감.
// 모바일 설정 = 화면 전체, 왼쪽 위 ✕(닫기 · 안쪽 페이지는 ↩) + 지금 메뉴 이름. PC 설정 = 화면 가운데 80%(.pwin), 왼쪽 분류 맨 아래에 흰 닫기 버튼(.nx), 스크롤 없음(mcFit). 설정 배경 = 거무스름하게 + 블러, 뒤쪽 화면의 버튼은 숨김 (사용자 요청)
// 넓은지는 css 의 @container(.pwin 크기)가 정함: 화면을 CSS로 90° 돌린 폰에서도 맞음. JS는 mcWide()로 물어봄.
Object.assign(UI, {
  NAV: [['match', '👑', '호스트 설정'], ['cheat', '⚡', '치트'], null, ['set', '⚙️', '일반'], ['sound', '🔊', '소리'], ['video', '🖥️', '화면'], ['ctrl', '🎮', '조작'], ['pack', '🎨', '리소스팩']], // 설정의 분류 [페이지, 아이콘, 이름] · null = 구분선 (그 위는 게임 안에서만)
  mcTab(pg) { while (pg && !this.NAV.some(n => n && n[0] === pg)) pg = this.PAGES[pg] && this.PAGES[pg].up; return pg; }, // 그 페이지가 속한 분류
  mcPause() {
    const inner = document.querySelector('#pause .inner'), PCT = new Set(['vol', 'vSfx', 'vAb']);
    const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
    const SUB = { pP2P: '끄면 봇전만 할 수 있어요', pNoAI: '봇이 가만히 서 있어요', pUniq: '같은 능력을 여러 명이 써도 되는지', pLock: '게임을 누르면 브라우저가 전체화면이 돼요' };
    const note = $('pRoomNote'); inner.appendChild(note); // 줄 안에 있던 '방장만 …' 을 페이지 맨 위로
    // ---------- 설정 줄 ----------
    for (const lb of inner.querySelectorAll(':scope > label')) {
      const inp = lb.querySelector('input,select'); if (!inp) continue;
      const name = inp.id === 'sens' ? (this.mobile ? '터치 감도' : '마우스 감도') : [...lb.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
      const kind = inp.tagName === 'SELECT' ? 'sel' : inp.type === 'range' ? 'rng' : 'chk';
      lb.textContent = ''; lb.classList.add('mcw', 'mc-' + kind);
      lb.append(mk('span', 'mcl', '<b>' + esc(name) + '</b>' + (SUB[inp.id] ? '<small>' + SUB[inp.id] + '</small>' : '')), inp);
      let show;
      if (kind === 'chk') { const sw = mk('span', 'msw', '<i></i><u></u>'); lb.append(sw); show = () => { sw.lastChild.textContent = inp.checked ? '켜짐' : '꺼짐'; lb.classList.toggle('on', inp.checked); }; }
      else if (kind === 'sel') {
        const sg = mk('span', inp.id === 'pMap' ? 'mseg x4' : 'mseg'); lb.append(sg); inp.tabIndex = -1;
        [...inp.options].forEach((o, i) => { const b = mk('button', '', esc(o.text)); b.type = 'button'; b.onclick = e => { e.preventDefault(); if (inp.disabled || inp.selectedIndex === i) return; inp.selectedIndex = i; inp.dispatchEvent(new Event('change', { bubbles: true })); show(); AU.sfx('click'); }; sg.append(b); });
        show = () => [...sg.children].forEach((b, i) => { b.classList.toggle('on', i === inp.selectedIndex); b.disabled = inp.disabled; b.setAttribute('aria-pressed', i === inp.selectedIndex); });
      } else {
        const v = mk('output', 'mval'); lb.append(v);
        show = () => { const x = +inp.value; v.textContent = PCT.has(inp.id) ? Math.round(x * 100) + '%' : +inp.step < 1 ? x.toFixed(2) : Math.round(x); inp.style.setProperty('--p', (x - inp.min) / (inp.max - inp.min) * 100 + '%'); };
      }
      lb._mcShow = () => { show(); lb.classList.toggle('dis', !!inp.disabled); };
      inp.addEventListener('input', lb._mcShow); inp.addEventListener('change', lb._mcShow); lb._mcShow();
    }
    // ---------- 버튼 ----------
    const grid = mk('div', 'pgrid'), byIn = id => { const e = $(id); return e && (e.closest('label') || e); };
    const big = (b, ic, t, sub) => { b.classList.add('mcbtn', 'mbig'); const h = '<i>' + ic + '</i><span><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>'; if (b._h !== h) { b._h = h; b.innerHTML = h; } return b; }; this._big = big;
    const act = (fn, cls) => { const b = mk('button', cls || ''); b.onclick = fn; return b; };
    const nav = (txt, pg, cls) => { const m = /^(\p{Extended_Pictographic}️?)\s*(.*?)(\.\.\.)?$/u.exec(txt); return big(act(() => { AU.sfx('click'); this.mcPage(pg); }, 'pgo' + (cls ? ' ' + cls : '')), m ? m[1] : '▶', m ? m[2] : txt); };
    const main = (ic, t, pg, sub, cls) => { const b = nav(ic + ' ' + t, pg, cls); b.classList.remove('pgo'); return big(b, ic, t, sub); };
    const tab = pg => { const [, ic, t] = this.NAV.find(n => n && n[0] === pg); return nav(ic + ' ' + t, pg, 'pnv'); }; // 분류 버튼: 왼쪽 분류가 없는 좁은 화면에서만
    const head = (t, cls) => mk('div', 'phead' + (cls ? ' ' + cls : ''), t);
    const kbBox = [];
    if (!this.mobile) {
      kbBox.push([head('키 설정 <small>바꿀 칸을 누르고 새 키를 눌러요 · Esc = 없음</small>', 'pconly'), 'pfull pkh']);
      const rs = act(() => { localStorage.removeItem('apvp_keys'); this.kbLoad(); this.kbShow(); }, 'mcbtn pconly'); rs.textContent = '키 설정 초기화'; kbBox.push([rs, 'pfull pkr']);
      for (const [a] of this.BINDS) { const bt = act(() => this.kbAsk(bt), 'mcw mckb pconly'); bt.dataset.act = a; kbBox.push(bt); }
    }
    const jobNav = this.pjNav = act(() => { if (!G.match || CHEAT.ok()) this.pauseJobs(); }), specB = this.specBtn = act(() => this.toggleSpec());
    const infoB = this.infoBtn = act(() => { if (G.me) this.jobInfo(G.me.job); }, 'mcbtn pinf'), jobRow = mk('div', 'pjob'); infoB.textContent = 'ⓘ'; jobRow.append(jobNav, infoB); // ⓘ = 지금 능력의 설명과 시범 (경기 중 · 봇전에서도)
    $('pView').onchange = e => { R.third = +e.target.value; };
    big($('pResume'), '▶', '게임으로 돌아가기'); big($('pLobby'), '🚪', DEV.on ? '개발 도구로 돌아가기' : '로비로 돌아가기'); big($('pDeskX'), '🖥️', '게임 끄고 바탕화면으로');
    this.PAGES = {
      // [게임으로 돌아가기] / [게임 시작] / [관전하기][능력 바꾸기 · ⓘ] / [설정] / [로비로 돌아가기] (사용자 배치)
      main: { t: '게임 메뉴', up: null, el: [[$('pResume'), 'pfull'], [$('pStart'), 'pfull'], specB, jobRow, [main('⚙️', '설정', 'set', ''), 'pfull'], [$('pLobby'), 'pfull']] },
      log: { t: '채팅 로그', up: null, /* 채팅창 📜로만 열고, 닫으면 바로 게임으로 (사용자 요청: ESC 메뉴에는 없음) */ el: [CHLOG.page()] },
      match: { t: '호스트 설정', up: 'set', el: [[note, 'pfull pnote'], [byIn('pMap'), 'pfull'], [byIn('pMode'), 'pfull'], [byIn('pUniq'), 'pfull'], [byIn('pGod'), 'pfull ph'], [byIn('pNoAI'), 'pfull ph'], [byIn('pNoCd'), 'pfull ph'], [nav('🗳️ 방장 이전 투표', 'vote'), 'pfull ph'], [CHEAT.btn(), 'pfull ph']] /* ph = PC 창에서는 반 칸 */ },
      ...CHEAT.pages(nav),
      vote: { t: '방장 이전 투표', up: 'match', el: [[this.voteBox = Object.assign(mk('div'), { id: 'pVote' }), 'pfull']] },
      set: { t: '설정', up: 'main', el: [[tab('match'), 'pfull gameonly'], [this.chNav = tab('cheat'), 'pfull gameonly'], [mk('div', 'pline pnv'), 'pfull gameonly'], [byIn('pView'), 'pfull'], [byIn('pP2P'), 'pfull'], ...['sound', 'video', 'ctrl', 'pack'].map(pg => [tab(pg), 'pfull']), [$('pDeskX'), 'pfull gameonly']] },
      pack: { t: '리소스팩', up: 'set', el: [[$('packBox'), 'pfull']] },
      sound: { t: '소리 설정', up: 'set', el: [[byIn('vol'), 'pfull'], [byIn('vSfx'), 'pfull'], [byIn('vAb'), 'pfull']] },
      video: { t: '화면 설정', up: 'set', el: [...['pFov', 'pRes', 'pDeath'].map(id => [byIn(id), 'pfull']), ...['pHp', 'pBob', 'pLock', 'pWinMode'].map(id => [byIn(id), 'pfull ph'])] },
      ctrl: { t: '조작 설정', up: 'set', el: [...['sens', 'pAssist', 'pCtl', 'pMove', 'pSneakM', 'pEdit'].map(id => [byIn(id), 'pfull']), ...kbBox] },
    };
    for (const k in this.PAGES) this.PAGES[k].el = this.PAGES[k].el.map(e => { const [el, cls] = Array.isArray(e) ? e : [e]; if (!el) return null; if (cls) el.classList.add(...cls.split(' ')); el.dataset.pg = k; grid.appendChild(el); return el; }).filter(Boolean);
    inner.textContent = ''; inner.appendChild(grid); // 페이지에 안 들어간 것은 버림
    $('pNav').onclick = e => { const b = e.target.closest('button'); if (!b) return; AU.sfx('click'); if (b.dataset.go) this.mcPage(b.dataset.go); else this.mcClose(); };
    $('pClose').onclick = () => { AU.sfx('click'); this.mcBack(); };
    if (window.ResizeObserver) new ResizeObserver(() => { if (this.pg && !$('pause').classList.contains('hide')) { this.mcHead(); this.mcFit(); } }).observe($('pause')); // 창 크기 · 폰 방향이 바뀌면 다시 맞춤
  },
  mcWide() { return getComputedStyle($('pNav')).display !== 'none'; },
  // 한 단계 위 페이지 (없으면 null = 메뉴를 닫음). 왼쪽 분류가 보이면 분류끼리는 같은 단계라 바로 게임 메뉴로 (분류 안의 페이지는 그 분류로)
  mcUp() {
    const set = document.body.classList.contains('setmenu'), P = this.PAGES[this.pg]; let up = P && P.up;
    if (up && this.mcTab(this.pg) === this.pg && this.mcWide()) up = 'main'; return set && (this.pg === 'set' || up === 'main') ? null : up;
  },
  mcBack() { const up = this.mcUp(); if (up) this.mcPage(up); else if (document.body.classList.contains('setmenu')) this.closeSettings(); else this.resume(); }, // ↩ · Esc
  mcClose() { if (document.body.classList.contains('setmenu')) this.closeSettings(); else this.mcPage('main'); }, // 설정 닫기: 연 곳(타이틀 화면 · 게임 메뉴)으로
  mcHead() { // 제목 + 왼쪽 위 버튼: 설정을 나가면 ✕, 설정 안에서 한 단계 뒤로 가면 ↩
    const up = this.mcUp(), out = !up || up === 'main', c = $('pClose'); $('pTitle').textContent = this.pg === 'set' && this.mcWide() ? '일반 설정' : this.PAGES[this.pg].t;
    c.textContent = out ? '✕' : '↩'; c.title = out ? '닫기' : '뒤로'; c.setAttribute('aria-label', c.title); c.classList.toggle('x', out);
  },
  // PC 설정 창은 스크롤이 없게: 넘치면 줄을 촘촘하게(f1 → f2), 그래도 넘치면(아주 작은 창) 줄임. 왼쪽 분류와 내용은 따로 (페이지를 옮겨도 분류 크기는 그대로)
  mcFit() {
    for (const e of [$('pNav'), document.querySelector('#pause .pgrid')]) {
      e.classList.remove('f1', 'f2'); e.style.zoom = ''; if (this.mobile || !this.mcTab(this.pg)) continue; const over = () => e.scrollHeight > e.clientHeight + 1;
      for (const c of ['f1', 'f2']) if (over()) e.classList.add(c); for (let z = .95; z > .5 && over(); z -= .05) e.style.zoom = z;
    }
  },
  mcPage(pg) {
    CHEAT.onPage(pg); this.pg = pg; const root = $('pause');
    for (const k in this.PAGES) for (const el of this.PAGES[k].el) el.classList.toggle('pon', k === pg);
    const tb = this.mcTab(pg); root.classList.toggle('pmainpg', pg === 'main'); root.classList.toggle('pside', !!tb); root.classList.toggle('ptab', tb === pg); this.mcHead();
    this.mcRefresh(); root.querySelector('.pgrid').scrollTop = 0; if (pg === 'log') CHLOG.draw(true);
    const on = $('pNav').querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  },
  mcRefresh() {
    $('pView').value = R.third | 0; for (const lb of document.querySelectorAll('#pause .mcw')) if (lb._mcShow) lb._mcShow(); this.kbShow();
    if (this.voteBox && this.pg === 'vote') this.voteDraw();
    CHEAT.refresh(); const big = this._big, me = G.me, host = G.isHost(), lock = G.match && !CHEAT.ok(); if (!big) return;
    { const tb = this.mcTab(this.pg), set = document.body.classList.contains('setmenu'), L = set ? this.NAV.slice(this.NAV.indexOf(null) + 1) : this.NAV.filter(n => !n || n[0] !== 'cheat' || CHEAT.ok()), n = $('pNav'); this.chNav.classList.toggle('off', !CHEAT.ok());
      const h = !tb ? '' : L.map(x => !x ? '<div class="pline"></div>' : '<button class="mcbtn' + (x[0] === tb ? ' on' : '') + '" data-go="' + x[0] + '"><i>' + x[1] + '</i><span>' + x[2] + '</span></button>').join('') + '<button class="mcbtn nx">닫기</button>'; if (n._h !== h) { n._h = h; n.innerHTML = h; } }
    $('pSub').textContent = this.pg !== 'main' || G.phase !== 'game' ? '' : (G.practice ? '연습 (봇전)' : G.match ? '경기 중' : '자유대전') + (!G.practice && host ? ' · 👑 방장' : '');
    if (me && JOBS[me.job]) { const t = '내 능력 보기: ' + JOBS[me.job].name; if (this.infoBtn.title !== t) { this.infoBtn.title = t; this.infoBtn.setAttribute('aria-label', t); } }
    this.pjNav.classList.toggle('dis', !!lock); big(this.pjNav, '🎲', '능력 바꾸기', lock ? '경기 중에는 못 바꿔요' : '');
    { // 방장에게 게임 시작 강조
      const st = $('pStart'), end = G.match && !G.practice, no = !G.practice && !host, go = !G.match && !G.practice && host; st.classList.toggle('hostgo', go); st.classList.toggle('dis', no);
      big(st, end ? '■' : '⚔️', G.practice ? '처음부터 다시 시작' : end ? '게임 종료' : '게임 시작', no ? '방장만 할 수 있어요' : end ? '자유대전으로 돌아가요' : go ? '시작하면 능력을 못 바꿔요' : '사망 수가 0이 돼요');
    }
    if (me) { const out = me.spectator && G.match && (me.deaths >= 11 || me.lateSpec); this.specBtn.classList.toggle('dis', !!out); big(this.specBtn, '👁️', me.spectator && !out ? '관전 끝내기' : out ? '관전 중' : '관전하기', out ? (me.lateSpec ? '경기가 끝나면 참가해요' : '이번 경기에서 탈락했어요') : ''); }
    if (this.JP && this.JP.now && lock) this.jobPickClose(); // 능력 바꾸기를 연 사이 경기가 시작됨
    this.mcFit();
  },
  kbShow() {
    for (const bt of document.querySelectorAll('#pause .mckb')) {
      const a = bt.dataset.act, c = this.kb[a], w = this.kbWait === bt, dup = c && Object.entries(this.kb).some(([k, v]) => k !== a && v === c);
      bt.classList.toggle('wait', w); bt.innerHTML = '<span class="mcl"><b>' + this.BINDS.find(x => x[0] === a)[1] + '</b>' + (dup && !w ? '<small>다른 칸과 겹쳐요</small>' : '') + '</span><kbd' + (dup && !w ? ' class="dup"' : '') + '>' + (w ? '키를 누르세요' : esc(this.keyName(c))) + '</kbd>';
    }
  },
});
