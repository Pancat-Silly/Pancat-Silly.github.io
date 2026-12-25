// ===================== 4중인격 봇전 설정 (#botSetup): 봇마다 능력 · 팀 · 세부 난이도 · 능력치 =====================
// UI.botL = [{ n: 이름 번호(BOT_NAMES), j: 능력, t: 팀(PERSONAS 번호), lv: [판단, 조준, 공격, 능력](BOT_DT, 2 · 3 · 4 = 쉬움 · 보통 · 어려움), hp: 최대 체력(null = 능력 기본), dmg: 공격력 배수, spd: 속도 배수 }]
// 넓은 화면(PC · 가로 폰)은 왼쪽 봇 목록 + 오른쪽 #bsEd(고른 봇), 좁은 화면(세로 폰)은 봇을 누르면 #bsEd가 화면을 덮음 (css @container bots, .eding).
// 위쪽 간단 / 고급(UI.botAdv, 기본 간단): 간단 = 난이도(botLv)와 봇 능력만, 봇은 모두 적이고 고급에서 정한 값은 안 씀(남겨 두었다가 고급으로 오면 그대로) → 들어갈 때 botPlay()가 정함.
// 게임 모드(팀전 · 개인전)는 봇전 전용(UI.botFfa): 들어갈 때 G.ffa를 바꾸고 로비로 오면 방 설정으로 되돌림 (UI.roomFfa).
const BOT_ST = { // 능력치: 이름, 고를 수 있는 값, 보여 주는 글
  hp: ['❤️ 체력', [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 200], v => v],
  dmg: ['⚔️ 공격력', [.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5], v => Math.round(v * 100) + '%'],
  spd: ['👟 이동 속도', [.5, .6, .7, .8, .9, 1, 1.1, 1.2, 1.3, 1.4, 1.5], v => Math.round(v * 100) + '%'],
};
Object.assign(UI, {
  BOT_MAX: 15, botMap: 0 /* 봇전 맵 (MAPS 번호, 방 설정과 따로) */, botL: null, botAdv: false, botFfa: false, roomFfa: null, bsSel: null, LV_T: ['쉬움', '보통', '어려움'],
  botPool() { return this.jobIds.filter(id => JOBS[id]); }, // every job of 능력 선택 (JOB_ORDER + custom · uploaded · dev-tool jobs)
  botRandJobs(n) { const pool = this.botPool(); let bag = []; const out = []; for (let i = 0; i < n; i++) { if (!bag.length) bag = pool.slice().sort(() => Math.random() - .5); out.push(bag.pop()); } return out; },
  botName(i) { const n = BOT_NAMES[i % BOT_NAMES.length]; return i < BOT_NAMES.length ? n : n + (1 + (i / BOT_NAMES.length | 0)); },
  // ---------- 저장 · 불러오기 ----------
  botLoad(s) { // s = localStorage apvp. 예전 저장(botJobs = 능력 이름만)은 처음 한 번 새 형식으로
    this.botAdv = !!s.botAdv; this.botFfa = !!s.botFfa; this.botMap = MAPS[s.botMap] ? s.botMap : 0; const L = Array.isArray(s.bots) ? s.bots : Array.isArray(s.botJobs) ? s.botJobs.map(j => ({ j })) : null; if (!L) { this.botL = null; return; }
    this.botL = []; for (const o of L.slice(0, this.BOT_MAX)) if (o && typeof o.j === 'string') this.botL.push(this.botNew(o));
  },
  botNew(o = {}) { // 빠진 값 · 이상한 값은 기본으로 채움. 새 봇의 팀 = 내 팀이 아닌 팀 중 봇이 가장 적은 팀
    const L = this.botL || [], int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d, num = (v, S) => S.includes(v) ? v : 1; let n = int(o.n, 0, 99, -1); if (n < 0 || L.some(b => b.n === n)) for (n = 0; L.some(b => b.n === n); n++);
    const cnt = i => L.filter(b => b.t === i).length, free = PERSONAS.map((P, i) => i).filter(i => i !== this.persona).sort((a, b) => cnt(a) - cnt(b) || a - b);
    const lv = Array.isArray(o.lv) && o.lv.length === 4 ? o.lv.map((v, i) => int(v, BOT_DT[i].min, 5, 3)) : Array(4).fill(this.botLv + 2);
    return { n, j: o.j, t: int(o.t, 0, PERSONAS.length - 1, free[0]), lv, hp: Number.isFinite(o.hp) && o.hp >= 1 && o.hp <= 200 ? o.hp : null, dmg: num(o.dmg, BOT_ST.dmg[1]), spd: num(o.spd, BOT_ST.spd[1]) };
  },
  botLvOf(o) { const v = o.lv[0]; return v >= 2 && v <= 4 && o.lv.every(x => x === v) ? v - 2 : -1; }, // -1 = 세부 난이도를 따로 고침
  botHp(o) { return o.hp || (JOBS[o.j] && JOBS[o.j].maxHp) || 20; },
  botAlly(o) { return this.botAdv && !this.botFfa && o.t === this.persona; },
  botPlay() { // 실제로 들어갈 봇: 고급 = botL 그대로, 간단 = 능력만 가져오고 나머지는 기본 (팀은 내 팀이 아닌 팀에 차례로)
    if (this.botAdv) return this.botL; const foe = PERSONAS.map((P, i) => i).filter(i => i !== this.persona);
    return this.botL.map((o, i) => ({ n: o.n, j: o.j, t: foe[i % foe.length], lv: Array(4).fill(this.botLv + 2), hp: null, dmg: 1, spd: 1 }));
  },
  // ---------- 화면 ----------
  botSetup(on) {
    if (!on) { this.page('home'); return; }
    if (!this.botL) { this.botL = []; for (const j of this.botRandJobs(3)) this.botL.push(this.botNew({ j })); }
    for (const o of this.botL) if (!JOBS[o.j]) o.j = this.botRandJobs(1)[0]; // a saved job that no longer exists (mod job …) -> random
    this.botL = this.botL.filter(o => o.j); $('botSetup').classList.remove('eding'); this.page('bot');
  },
  botCur() { return this.botL.find(o => o.n === this.bsSel) || this.botL[0] || null; },
  bsSheet() { return $('botSetup').classList.contains('eding') && getComputedStyle($('bsEd')).position === 'absolute'; }, // 좁은 화면에서 봇 설정이 덮고 있는지
  bsShut() { $('botSetup').classList.remove('eding'); },
  renderBotSetup() {
    const L = this.botL, adv = this.botAdv, cur = this.botCur(), ffa = this.botFfa, lv0 = L.length ? this.botLvOf(L[0]) : -1, seg = (id, v) => { for (const b of $(id).children) b.classList.toggle('on', +b.dataset.v === v); }; this.bsSel = cur ? cur.n : null;
    $('botSetup').classList.toggle('simple', !adv); seg('bsLvl', adv ? 1 : 0); $('bsAllT').textContent = adv ? '전체 난이도' : '난이도';
    seg('bsMap', this.botMap); seg('bsMode', ffa ? 1 : 0); seg('bsAll', !adv ? this.botLv : L.every(o => this.botLvOf(o) === lv0) ? lv0 : -1); $('bsMineR').classList.toggle('hide', ffa); for (const b of $('bsMine').children) b.classList.toggle('on', +b.dataset.t === this.persona);
    $('bsN').textContent = L.length + '/' + this.BOT_MAX + '명';
    let h = L.map(o => { const J = JOBS[o.j]; if (!J) return ''; const face = '<span class="bsic">' + esc(J.icon) + '</span><b>' + esc(J.name) + (J.tag ? ' <small class="bstag">' + esc(J.tag) + '</small>' : '') + '</b>';
      if (!adv) return '<div class="bsbot" data-n="' + o.n + '" title="눌러서 능력 바꾸기" style="--c:#6b6661"><span class="bsx" title="이 봇 빼기">✕</span><small>' + esc(this.botName(o.n)) + '</small>' + face + '</div>';
      const P = PERSONAS[o.t], v = this.botLvOf(o), ally = this.botAlly(o);
      return '<div class="bsbot' + (o === cur ? ' sel' : '') + (ally ? ' ally' : '') + '" data-n="' + o.n + '" title="눌러서 이 봇 설정하기" style="--c:' + (ffa ? '#6b6661' : P.color) + '"><span class="bsx" title="이 봇 빼기">✕</span><small>' + esc(this.botName(o.n)) + '</small>' + (ffa ? '' : '<small class="bst">' + (ally ? '우리 팀' : esc(P.name)) + '</small>')
        + face + '<span class="bsch"><em class="v' + v + '">' + (v < 0 ? '세부 조절' : this.LV_T[v]) + '</em><em>❤ ' + this.botHp(o) + '</em>' + (o.dmg !== 1 ? '<em>⚔ ' + BOT_ST.dmg[2](o.dmg) + '</em>' : '') + (o.spd !== 1 ? '<em>👟 ' + BOT_ST.spd[2](o.spd) + '</em>' : '') + '</span></div>'; }).join('');
    if (L.length < this.BOT_MAX) h += '<button class="mcbtn bsadd" title="봇 추가">＋</button>';
    { const el = $('bsList'); if (el._h !== h) { el._h = h; el.innerHTML = h; } } this.bsEdSync(cur);
    const al = L.filter(o => this.botAlly(o)).length, foe = L.length - al; $('bsGo').disabled = !foe;
    $('bsSub').textContent = !L.length ? '봇을 한 명 이상 넣어 주세요' : !foe ? '적이 없어요 · 봇의 팀을 바꿔 주세요' : '내 능력 ' + this.myJobText() + (!adv ? ' · 봇 ' + foe + '명 모두 적' : ffa ? ' · 봇 ' + foe + '명 · 개인전' : ' · 우리 팀 봇 ' + al + '명 · 적 ' + foe + '명');
  },
  bsEdSync(o) { // 오른쪽(좁은 화면은 덮는) 봇 설정: 만들어 둔 칸의 값만 바꿈 (슬라이더를 끄는 중에도 안 끊기게)
    const ed = $('bsEd'); ed.classList.toggle('none', !o); if (!o) { this.bsShut(); return; } const J = JOBS[o.j]; if (!J) return;
    $('beNm').textContent = this.botName(o.n); $('beJob').innerHTML = '<i>' + esc(J.icon) + '</i><b>' + esc(J.name) + this.jobTags(J) + '</b><small>바꾸기</small>';
    $('beTeamH').classList.toggle('hide', this.botFfa); $('beTeam').classList.toggle('hide', this.botFfa); for (const b of $('beTeam').children) { const i = +b.dataset.t; b.classList.toggle('on', i === o.t); b.lastChild.textContent = i === this.persona ? '우리 팀' : ''; }
    const v = this.botLvOf(o); for (const b of $('bePre').children) b.classList.toggle('on', +b.dataset.v === v);
    for (const r of $('beDt').children) { const x = o.lv[+r.dataset.k]; for (const b of r.querySelectorAll('button')) { const bv = +b.dataset.v; b.classList.toggle('on', bv ? bv <= x : !x); b.setAttribute('aria-pressed', bv === x); } }
    for (const r of $('beSt').children) { const k = r.dataset.k, S = this.botSteps(o, k), x = k === 'hp' ? this.botHp(o) : o[k], i = Math.max(0, S.indexOf(x)), inp = r.querySelector('input'); inp.max = S.length - 1; inp.value = i; inp.style.setProperty('--p', i / (S.length - 1) * 100 + '%');
      const def = k === 'hp' ? !o.hp : x === 1; r.querySelector('output').innerHTML = BOT_ST[k][2](x) + (def ? '<small>기본</small>' : ''); r.querySelector('[data-d="-1"]').disabled = !i; r.querySelector('[data-d="1"]').disabled = i === S.length - 1; }
    $('beNote').textContent = [!o.lv[2] && '직접 때리지 않아요', !o.lv[3] ? '능력을 안 써요' : o.lv[3] === 5 && '능력 쿨타임이 25% 짧아요'].filter(Boolean).join(' · ');
    $('beCopy').disabled = this.botL.length < 2;
  },
  botSteps(o, k) { const S = BOT_ST[k][1]; if (k !== 'hp') return S; return [...new Set([...S, this.botHp({ j: o.j }), this.botHp(o)])].sort((a, b) => a - b); }, // 능력의 기본 체력도 고를 수 있게
  botSetSt(o, k, i) { const S = this.botSteps(o, k), v = S[clamp(i, 0, S.length - 1)]; if (k === 'hp') o.hp = v === this.botHp({ j: o.j }) ? null : v; else o[k] = v; },
  bindBotSetup() {
    const click = () => { AU.init(); AU.sfx('click'); }, done = () => { this.save(); this.renderBotSetup(); }, cur = () => this.botCur(), job = o => this.jobPick({ title: this.botName(o.n) + '의 능력', cur: o.j, done: id => { o.j = id || this.botRandJobs(1)[0]; done(); } });
    const teams = id => { $(id).innerHTML = PERSONAS.map((P, i) => '<button class="bstb" data-t="' + i + '" style="--c:' + P.color + '"><i></i><b>' + P.name + '</b><small></small></button>').join(''); }; teams('bsMine'); teams('beTeam');
    const pre = this.LV_T.map((t, i) => '<button data-v="' + i + '">' + t + '</button>').join(''); $('bsAll').innerHTML = pre; $('bePre').innerHTML = pre;
    $('beDt').innerHTML = BOT_DT.map((D, k) => '<div class="bedt" data-k="' + k + '"><span>' + D.name + '</span><div class="belv" role="group" aria-label="' + D.name + '">' + (D.min ? '' : '<button class="z" data-v="0">안 함</button>') + [1, 2, 3, 4, 5].map(v => '<button data-v="' + v + '" title="' + (v === 1 ? '아주 낮음' : v === 5 ? '어려움보다 셈' : this.LV_T[v - 2]) + '">' + v + '</button>').join('') + '</div></div>').join('');
    $('beSt').innerHTML = Object.keys(BOT_ST).map(k => '<div class="best" data-k="' + k + '"><span>' + BOT_ST[k][0] + '</span><button class="mcbtn" data-d="-1" aria-label="줄이기">−</button><input type="range" min="0" step="1" aria-label="' + BOT_ST[k][0].slice(3) + '"><button class="mcbtn" data-d="1" aria-label="늘리기">＋</button><output></output></div>').join('');
    $('bsLvl').onclick = e => { const b = e.target.closest('button'); if (!b) return; click(); this.botAdv = b.dataset.v === '1'; this.bsShut(); done(); };
    // 왼쪽: 게임 모드 · 내 팀 · 전체 난이도 · 봇 목록
    $('bsMap').innerHTML = MAPS.map((M, i) => '<button data-v="' + i + '" title="' + M.d + '">' + M.ic + ' ' + M.n + '</button>').join('');
    $('bsMap').onclick = e => { const b = e.target.closest('button'); if (!b) return; click(); this.botMap = +b.dataset.v; G.syncMap(); done(); };
    $('bsMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; click(); this.botFfa = b.dataset.v === '1'; done(); };
    $('bsMine').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.persona = +b.dataset.t; AU.init(); AU.play(PERSONAS[this.persona].snd); done(); };
    $('bsAll').onclick = e => { const b = e.target.closest('button'); if (!b) return; click(); const was = this.botLv; this.botLv = +b.dataset.v; for (const o of this.botL) if (this.botAdv || this.botLvOf(o) === was) o.lv = Array(4).fill(this.botLv + 2); /* 간단에서 바꾸면 고급에서 따로 고친 봇은 그대로 */ done(); };
    $('bsList').onclick = e => {
      if (e.target.closest('.bsadd')) { click(); const j = this.botL.length < this.BOT_MAX && this.botRandJobs(1)[0]; if (j) { const o = this.botNew({ j }); this.botL.push(o); this.bsSel = o.n; } done(); return; }
      const c = e.target.closest('.bsbot'); if (!c) return; click(); const n = +c.dataset.n; if (e.target.closest('.bsx')) { this.botDel(n); return; }
      this.bsSel = n; if (!this.botAdv) { job(this.botCur()); return; } $('botSetup').classList.add('eding'); $('beBody').scrollTop = 0; this.renderBotSetup();
    };
    $('bsRand').onclick = () => { click(); const R = this.botRandJobs(this.botL.length); this.botL.forEach((o, i) => { o.j = R[i]; }); done(); };
    // 봇 하나
    $('beX').onclick = () => { click(); this.bsShut(); }; $('beDel').onclick = () => { click(); this.bsShut(); if (cur()) this.botDel(cur().n); };
    $('beJob').onclick = () => { const o = cur(); if (!o) return; click(); job(o); };
    $('beTeam').onclick = e => { const b = e.target.closest('button'), o = cur(); if (!b || !o) return; click(); o.t = +b.dataset.t; done(); };
    $('bePre').onclick = e => { const b = e.target.closest('button'), o = cur(); if (!b || !o) return; click(); o.lv = Array(4).fill(+b.dataset.v + 2); done(); };
    $('beDt').onclick = e => { const b = e.target.closest('button'), o = cur(); if (!b || !o) return; click(); o.lv[+b.closest('.bedt').dataset.k] = +b.dataset.v; done(); };
    $('beSt').onclick = e => { const b = e.target.closest('button'), o = cur(); if (!b || !o) return; click(); const r = b.closest('.best'); this.botSetSt(o, r.dataset.k, +r.querySelector('input').value + +b.dataset.d); done(); };
    $('beSt').oninput = e => { const o = cur(); if (!o) return; this.botSetSt(o, e.target.closest('.best').dataset.k, +e.target.value); done(); };
    $('beReset').onclick = () => { const o = cur(); if (!o) return; click(); Object.assign(o, { lv: Array(4).fill(3), hp: null, dmg: 1, spd: 1 }); done(); };
    $('beCopy').onclick = () => { const o = cur(); if (!o) return; click(); for (const b of this.botL) if (b !== o) Object.assign(b, { lv: o.lv.slice(), hp: o.hp, dmg: o.dmg, spd: o.spd }); done(); this.toast('모든 봇의 난이도와 능력치를 <b>' + esc(this.botName(o.n)) + '</b>와 똑같이 맞췄어요'); };
    $('bsBack').onclick = () => { AU.sfx('click'); this.botSetup(false); };
    $('bsGo').onclick = () => { if (!this.botL.some(o => !this.botAlly(o))) return; this.save(); this.enter(true, this.botPlay()); };
  },
  botDel(n) { const i = this.botL.findIndex(o => o.n === n); if (i < 0) return; this.botL.splice(i, 1); if (this.bsSel === n) { const o = this.botL[i] || this.botL[i - 1]; this.bsSel = o ? o.n : null; } this.save(); this.renderBotSetup(); },
});
