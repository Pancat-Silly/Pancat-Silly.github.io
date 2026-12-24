// ===================== 4중인격 ESC 메뉴 (#pause): 게임 메뉴 · 설정 · 호스트 설정 =====================
// 게임 메뉴 = 큰 버튼(아이콘 · 이름 · 둘째 줄은 꼭 필요한 말만). 설정 줄 = 왼쪽 이름, 오른쪽 스위치 · 선택 버튼 · 슬라이더.
// 넓은 화면(PC · 가로 폰)은 왼쪽 분류(#pNav)로 바로 옮겨 다니고, 좁은 화면(세로 폰)은 분류 버튼(.pgo)을 눌러 한 단계씩 들어감.
// 넓은지는 css 의 @container(#pause 크기)가 정함: 화면을 CSS로 90° 돌린 폰에서도 맞음. JS는 mcWide()로 물어봄.
Object.assign(UI, {
  NAV: { // [페이지, 아이콘, 이름]
    set: [['set', '⚙️', '일반'], ['sound', '🔊', '소리'], ['video', '🖥️', '화면'], ['ctrl', '🎮', '조작'], ['pack', '🎨', '리소스팩']],
    host: [['match', '👑', '경기'], ['vote', '🗳️', '방장 투표'], ['cheat', '⚡', '치트'], ['chItem', '🎒', '아이템'], ['chJob', '⭐', '직업 특성'], ['chStat', '❤️', '체력 · 효과'], ['chMove', '🧭', '이동 · 경기']],
  },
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
        const sg = mk('span', 'mseg'); lb.append(sg); inp.tabIndex = -1;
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
    const head = (t, cls) => mk('div', 'phead' + (cls ? ' ' + cls : ''), t);
    const kbBox = [];
    if (!this.mobile) {
      kbBox.push([head('키 설정 <small>바꿀 칸을 누르고 새 키를 눌러요 · Esc = 없음</small>', 'pconly'), 'pfull']);
      for (const [a] of this.BINDS) { const bt = act(() => this.kbAsk(bt), 'mcw mckb pconly'); bt.dataset.act = a; kbBox.push(bt); }
      const rs = act(() => { localStorage.removeItem('apvp_keys'); this.kbLoad(); this.kbShow(); }, 'mcbtn pconly'); rs.textContent = '키 설정 초기화'; kbBox.push([rs, 'pfull']);
    }
    const jobNav = this.pjNav = act(() => { if (!G.match || CHEAT.ok()) this.pauseJobs(); }), specB = this.specBtn = act(() => this.toggleSpec());
    const infoB = this.infoBtn = act(() => { if (G.me) this.jobInfo(G.me.job); }); // 경기 중 · 봇전에서도 지금 능력의 설명과 시범
    $('pView').onchange = e => { R.third = +e.target.value; };
    big($('pResume'), '▶', '게임으로 돌아가기'); big($('pLobby'), '🚪', DEV.on ? '개발 도구로 돌아가기' : '로비로 돌아가기'); big($('pDeskX'), '🖥️', '게임 끄고 바탕화면으로');
    this.PAGES = {
      // [게임으로 돌아가기] / [내 능력 보기] / [게임 시작] / [관전하기][능력 바꾸기] / [호스트 설정][설정] / [로비로 돌아가기] (사용자 배치)
      main: { t: '게임 메뉴', up: null, el: [[$('pResume'), 'pfull'], [infoB, 'pfull gameonly'], [$('pStart'), 'pfull'], specB, jobNav, main('👑', '호스트 설정', 'match', '', 'gameonly'), main('⚙️', '설정', 'set', ''), [$('pLobby'), 'pfull']] },
      log: { t: '채팅 로그', up: null, /* 채팅창 📜로만 열고, 닫으면 바로 게임으로 (사용자 요청: ESC 메뉴에는 없음) */ el: [CHLOG.page()] },
      match: { t: '호스트 설정', g: 'host', up: 'main', el: [[note, 'pfull pnote'], [byIn('pMode'), 'pfull'], [byIn('pUniq'), 'pfull'], [byIn('pGod'), 'pfull'], [byIn('pNoAI'), 'pfull'], [byIn('pNoCd'), 'pfull'], [nav('🗳️ 방장 이전 투표', 'vote'), 'pfull'], [CHEAT.btn(), 'pfull']] },
      ...CHEAT.pages(nav),
      vote: { t: '방장 이전 투표', g: 'host', up: 'match', el: [[this.voteBox = Object.assign(mk('div'), { id: 'pVote' }), 'pfull']] },
      set: { t: '설정', g: 'set', up: 'main', el: [[byIn('pView'), 'pfull'], [byIn('pP2P'), 'pfull'], ...this.NAV.set.slice(1).map(([pg, ic, t]) => [nav(ic + ' ' + t, pg), 'pfull']), [$('pDeskX'), 'pfull gameonly']] },
      pack: { t: '리소스팩', g: 'set', up: 'set', el: [[$('packBox'), 'pfull']] },
      sound: { t: '소리 설정', g: 'set', up: 'set', el: [[byIn('vol'), 'pfull'], [byIn('vSfx'), 'pfull'], [byIn('vAb'), 'pfull']] },
      video: { t: '화면 설정', g: 'set', up: 'set', el: ['pFov', 'pRes', 'pHp', 'pBob', 'pDeath', 'pLock', 'pWinMode'].map(id => [byIn(id), 'pfull']) },
      ctrl: { t: '조작 설정', g: 'set', up: 'set', el: [...['sens', 'pAssist', 'pCtl', 'pMove', 'pSneakM', 'pEdit'].map(id => [byIn(id), 'pfull']), ...kbBox] },
    };
    for (const k of ['cheat', 'chItem', 'chJob', 'chStat', 'chMove']) this.PAGES[k].g = 'host';
    for (const k in this.PAGES) this.PAGES[k].el = this.PAGES[k].el.map(e => { const [el, cls] = Array.isArray(e) ? e : [e]; if (!el) return null; if (cls) el.classList.add(...cls.split(' ')); el.dataset.pg = k; grid.appendChild(el); return el; }).filter(Boolean);
    inner.textContent = ''; inner.appendChild(grid); // 페이지에 안 들어간 것은 버림
    $('pNav').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { AU.sfx('click'); this.mcPage(b.dataset.go); } };
    $('pClose').onclick = () => this.mcBack();
  },
  mcWide() { return getComputedStyle($('pNav')).display !== 'none'; },
  // 한 단계 뒤로 (↩ 버튼 · Esc). 왼쪽 분류가 보이면 분류끼리는 같은 단계라 바로 게임 메뉴로
  mcBack() {
    const set = document.body.classList.contains('setmenu'), P = this.PAGES[this.pg]; let up = P && P.up;
    if (up && P.g && this.mcWide()) up = 'main'; if (set && (this.pg === 'set' || up === 'main')) up = null;
    if (up) this.mcPage(up); else if (set) this.closeSettings(); else this.resume();
  },
  mcPage(pg) {
    CHEAT.onPage(pg); this.pg = pg; const P = this.PAGES[pg], root = $('pause'); $('pTitle').textContent = P.t;
    for (const k in this.PAGES) for (const el of this.PAGES[k].el) el.classList.toggle('pon', k === pg);
    root.classList.toggle('pmainpg', pg === 'main'); root.classList.toggle('pside', !!P.g); { const c = $('pClose'); c.textContent = pg === 'main' ? '✕' : '↩'; c.title = pg === 'main' ? '게임으로 돌아가기' : '뒤로'; }
    this.mcRefresh(); root.querySelector('.pgrid').scrollTop = 0; if (pg === 'log') CHLOG.draw(true);
    const on = $('pNav').querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  },
  mcRefresh() {
    $('pView').value = R.third | 0; for (const lb of document.querySelectorAll('#pause .mcw')) if (lb._mcShow) lb._mcShow(); this.kbShow();
    if (this.voteBox && this.pg === 'vote') this.voteDraw();
    CHEAT.refresh(); const big = this._big, me = G.me, host = G.isHost(), lock = G.match && !CHEAT.ok(); if (!big) return;
    { const g = this.PAGES[this.pg] && this.PAGES[this.pg].g, h = !g ? '' : this.NAV[g].filter(([p]) => !/^ch/.test(p) || CHEAT.ok()).map(([p, ic, t]) => '<button class="mcbtn' + (p === this.pg ? ' on' : '') + '" data-go="' + p + '"><i>' + ic + '</i><span>' + t + '</span></button>').join(''), n = $('pNav'); if (n._h !== h) { n._h = h; n.innerHTML = h; } }
    $('pSub').textContent = this.pg !== 'main' || G.phase !== 'game' ? '' : (G.practice ? '연습 (봇전)' : G.match ? '경기 중' : '자유대전') + (!G.practice && host ? ' · 👑 방장' : '');
    if (me && JOBS[me.job]) big(this.infoBtn, JOBS[me.job].icon, '내 능력 보기', esc(JOBS[me.job].name));
    this.pjNav.classList.toggle('dis', !!lock); big(this.pjNav, '🎲', '능력 바꾸기', lock ? '경기 중에는 못 바꿔요' : '');
    { // 방장에게 게임 시작 강조
      const st = $('pStart'), end = G.match && !G.practice, no = !G.practice && !host, go = !G.match && !G.practice && host; st.classList.toggle('hostgo', go); st.classList.toggle('dis', no);
      big(st, end ? '■' : '⚔️', G.practice ? '처음부터 다시 시작' : end ? '게임 종료' : '게임 시작', no ? '방장만 할 수 있어요' : end ? '자유대전으로 돌아가요' : go ? '시작하면 능력을 못 바꿔요' : '사망 수가 0이 돼요');
    }
    if (me) { const out = me.spectator && G.match && (me.deaths >= 11 || me.lateSpec); this.specBtn.classList.toggle('dis', !!out); big(this.specBtn, '👁️', me.spectator && !out ? '관전 끝내기' : out ? '관전 중' : '관전하기', out ? (me.lateSpec ? '경기가 끝나면 참가해요' : '이번 경기에서 탈락했어요') : ''); }
    if (this.JP && this.JP.now && lock) this.jobPickClose(); // 능력 바꾸기를 연 사이 경기가 시작됨
  },
  kbShow() {
    for (const bt of document.querySelectorAll('#pause .mckb')) {
      const a = bt.dataset.act, c = this.kb[a], w = this.kbWait === bt, dup = c && Object.entries(this.kb).some(([k, v]) => k !== a && v === c);
      bt.classList.toggle('wait', w); bt.innerHTML = '<span class="mcl"><b>' + this.BINDS.find(x => x[0] === a)[1] + '</b>' + (dup && !w ? '<small>다른 칸과 겹쳐요</small>' : '') + '</span><kbd' + (dup && !w ? ' class="dup"' : '') + '>' + (w ? '키를 누르세요' : esc(this.keyName(c))) + '</kbd>';
    }
  },
});
