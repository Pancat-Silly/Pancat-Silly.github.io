// ===================== 4중인격: P2P 재연결 화면 (RECON) · 채팅 로그 (CHLOG) (사용자 요청) =====================
// 게임 도중 연결이 끊기면(방장이 나감 · 회선 끊김) 화면 전체에 'P2P 재연결 중!'을 띄우고 소리 블록으로 솔라시도! → 다시 연결될 때까지 게임을 멈추고 기다림
// (12_main.js 의 틱이 RECON.on 동안 안 돎, 연결은 NET 이 타이머로 계속 시도). 처음 접속할 때(아직 한 번도 연결된 적 없음) · 연습 모드에는 안 뜸
const RECON = {
  on: false, was: false, t0: 0,
  LOST() { return G.phase === 'game' && !G.practice && (NET.mode === 'p2p' || NET.mode === 'room') && !NET.online; },
  tick() {
    if (G.phase !== 'game' || G.practice || NET.mode === 'off') this.was = false; else if (NET.online) this.was = true;
    const on = this.was && this.LOST(); if (on !== this.on) on ? this.show() : this.hide(); if (!on) return;
    const s = Math.floor((performance.now() - this.t0) / 1000); this.st.textContent = NET.status; this.sec.textContent = s + '초째 기다리는 중' + '.'.repeat(1 + s % 3);
    if (s >= 6 && !this.btn._on) { this.btn._on = 1; this.btn.style.visibility = 'visible'; if (document.pointerLockElement) document.exitPointerLock(); } // 오래 걸리면 나갈 수 있게
  },
  // 솔 라 시 도! (소리 블록 1.0 = 파#, 숫자는 반음)
  jingle() { [[1, 0], [3, 150], [5, 300], [6, 450]].forEach(([n, t], i) => setTimeout(() => { const p = Math.pow(2, n / 12); AU.sfx('pling', null, 1, p); if (i === 3) AU.sfx('nbell', null, .7, p); }, t)); },
  show() {
    this.on = true; this.t0 = performance.now(); UI.keys = {}; UI.mouse.l = UI.mouse.r = false; if (UI.chatOpen) UI.closeChat(); UI.resetInput && (this.pz = UI.paused, UI.resetInput(), UI.paused = this.pz);
    let el = this.el; if (!el) {
      el = this.el = document.createElement('div'); el.id = 'recon'; el.innerHTML = '<div class="rcw"><div class="rcn"><i>솔</i><i>라</i><i>시</i><i>도!</i></div><h2>P2P 재연결 중!</h2><p class="rcs"></p><p class="rct"></p><small>다시 연결되면 이 자리에서 이어져요</small><button class="mcbtn">로비로 나가기</button></div>';
      this.st = el.querySelector('.rcs'); this.sec = el.querySelector('.rct'); this.btn = el.querySelector('button'); this.btn.onclick = () => { this.was = false; this.hide(true); UI.toLobby(); };
      for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation());
      for (const ev of ['keydown', 'keyup']) addEventListener(ev, e => { if (this.on) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // 기다리는 동안 게임 조작 막음
    }
    this.btn._on = 0; this.btn.style.visibility = UI.mobile ? 'visible' : 'hidden'; document.body.appendChild(el); this.jingle();
  },
  hide(quit) {
    this.on = false; if (this.el) this.el.remove(); UI.keys = {}; UI.mouse.l = UI.mouse.r = false; if (quit) return;
    if (G.phase === 'game') { AU.sfx('nbell', null, .8, Math.pow(2, 6 / 12)); UI.chat('§a다시 연결됐어요! §7(' + Math.max(1, Math.round((performance.now() - this.t0) / 1000)) + '초)'); if (!UI.mobile && !UI.paused && !document.pointerLockElement) UI.lock(); }
  },
};
setInterval(() => { if (APP === 'apvp') try { RECON.tick(); } catch (e) { console.error(e); } }, 200);

// 채팅 로그: UI.chat 으로 나온 모든 줄을 시각과 함께 기억 (창을 닫으면 사라짐). ESC → 채팅 로그 보기, 채팅창 옆 📜
const CHLOG = {
  L: [], MAX: 500, only: false,
  add(html, user) { this.L.push([Date.now(), html, user ? 1 : 0]); if (this.L.length > this.MAX) this.L.shift(); if (UI.pg === 'log' && UI.paused) this.draw(); },
  page() { const d = this.box = document.createElement('div'); d.id = 'chLog'; return [d, 'pfull']; },
  open() { UI.closeChat(); if (document.pointerLockElement) document.exitPointerLock(); UI.pause(); setTimeout(() => UI.mcPage('log'), 0); },
  draw(first) {
    const el = this.box; if (!el) return; const g = el.parentNode, end = first || g.scrollTop + g.clientHeight > g.scrollHeight - 30, p2 = n => String(n).padStart(2, '0');
    const L = this.L.filter(r => !this.only || r[2]);
    el.innerHTML = '<div class="clb"><button class="mcbtn' + (this.only ? '' : ' on') + '">전체</button><button class="mcbtn' + (this.only ? ' on' : '') + '">사람이 쓴 채팅만</button></div><div class="cll">' + (L.map(r => { const d = new Date(r[0]); return '<div><time>' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '</time><span>' + r[1] + '</span></div>'; }).join('') || '<p>아직 채팅이 없어요</p>') + '</div>';
    el.querySelectorAll('.clb button').forEach((b, i) => { b.onclick = () => { AU.sfx('click'); this.only = !!i; this.draw(true); }; }); if (end) g.scrollTop = g.scrollHeight; // 맨 아래 = 가장 최근
  },
};

// 귓속말: 채팅창 왼쪽 '모두에게'를 눌러 상대를 고르거나 /귓 이름 할말 (/w /msg /tell), 답장은 /답 할말 (/r). 이벤트 {k:'wh', t: 받는 사람 id, m} — 받는 사람 화면에만 보임
const WHIS = {
  to: null, last: null, // to: 지금 고른 상대 id (없으면 모두에게) · last: 마지막으로 나에게 귓속말한 사람
  list() { return [...G.remotes.values()].filter(r => r.id && r.ph === 'game').map(r => ({ id: r.id, name: r.name || '?' })); },
  fill() {
    const L = this.list(), s = $('chatTo'); if (this.to && !L.some(p => p.id === this.to)) L.push({ id: this.to, name: this.toName || '?', off: 1 });
    s.innerHTML = '<option value="">모두에게</option>' + L.map(p => '<option value="' + esc(p.id) + '">🤫 ' + esc(p.name) + (p.off ? ' (나감)' : '') + '</option>').join(''); s.value = this.to || ''; this.mark();
  },
  mark() { const w = !!this.to; $('chatbar').classList.toggle('wh', w); $('chatin').placeholder = w ? this.toName + ' 님에게만 보이는 귓속말' : '메시지 입력 · 귓속말은 /귓 이름 할말'; },
  pick(id) { const p = this.list().find(p => p.id === id); this.to = p ? id : null; this.toName = p ? p.name : ''; this.mark(); },
  // 보낼 글 처리. true = 여기서 끝남 (모두에게 보내지 않음)
  send(m) {
    const c = /^\/(귓속말|귓|w|msg|tell|답장|답|r)(?:\s+([\s\S]*))?$/i.exec(m);
    if (!c) { if (m[0] === '/') { UI.chat('§c없는 명령어예요. §7귓속말: /귓 이름 할말 · 답장: /답 할말'); return true; } if (!this.to) return false; this.go(this.to, this.toName, m); return true; }
    const rest = (c[2] || '').trim();
    if (/^(답장|답|r)$/i.test(c[1])) { if (!this.last) UI.chat('§c아직 나에게 귓속말한 사람이 없어요'); else if (!rest) UI.chat('§7사용법: /답 할말'); else this.go(this.last.id, this.last.name, rest); return true; }
    const L = this.list().sort((a, b) => b.name.length - a.name.length), low = rest.toLowerCase(); // 이름에 띄어쓰기가 있어도 되게 긴 이름부터
    const hit = L.filter(p => low === p.name.toLowerCase() || low.startsWith(p.name.toLowerCase() + ' '));
    if (!rest) UI.chat('§7사용법: /귓 이름 할말' + (L.length ? ' · 지금 있는 사람: ' + L.map(p => p.name).join(', ') : '')); else if (!hit.length) UI.chat('§c그런 이름의 플레이어가 없어요' + (L.length ? ' §7· 지금 있는 사람: ' + L.map(p => p.name).join(', ') : ''));
    else if (hit[1] && hit[1].name.toLowerCase() === hit[0].name.toLowerCase()) UI.chat('§c이름이 같은 사람이 여러 명이에요. §7채팅창 왼쪽 목록에서 골라 주세요');
    else { const t = rest.slice(hit[0].name.length).trim(); if (t) this.go(hit[0].id, hit[0].name, t); else UI.chat('§7사용법: /귓 ' + hit[0].name + ' 할말'); }
    return true;
  },
  go(id, name, m) {
    if (!this.list().some(p => p.id === id)) { if (this.to === id) this.to = null; UI.chat('§c' + name + ' 님이 방에 없어서 귓속말을 보내지 않았어요'); return; } // 나간 사람에게 쓰던 귓속말이 모두에게 새지 않게
    NET.emit({ k: 'wh', t: id, m }); this.line('§d🤫 나 → ' + G.nameOf(id), m);
  },
  onEvent(ev, from) { if (!G.me || ev.t !== G.me.id || from === G.me.id) return; const r = this.list().find(p => p.id === from); this.last = { id: from, name: r ? r.name : '?' }; this.line('§d🤫 ' + G.nameOf(from) + '§d → 나', String(ev.m).slice(0, 120)); AU.sfx('nbell', null, .5, 1.5); },
  line(head, m) { UI.chat(head + '§f> ' + m, true); const e = $('chat').lastChild; if (e) e.classList.add('wh'); },
};
