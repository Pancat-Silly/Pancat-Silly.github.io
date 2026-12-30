// game hooks: NET serves whichever app runs in this page (4중인격 = G, 랜덤블록 서바이벌 = RG)
const NG = () => APP === 'rbs' ? RG : G;
const NB = d => APP === 'rbs' ? RG.onBlob(d) : UPJ.onBlob(d);
// ===================== networking (artifact room presence / BroadcastChannel / offline) =====================
const NET = {
  mode: 'off', status: '오프라인', rc: 'main', peerKey: null, peers: new Map(), out: [], seq: 0, seen: {}, room: null, bc: null, filter: false, onChange: null,
  gen: 0, peer: null, conns: new Map(), hostConn: null, isHost: false, latest: new Map(), evI: new Map(), mine: null, mineJ: {}, byes: [], online: false,
  set(st, ok) { this.status = st; if (ok !== undefined) this.online = ok; if (this.online) this.busy = false; if (this.onChange) this.onChange(); },
  isArtifact() { return !!(window.claude && typeof window.claude.use === 'function'); },
  async connect(code) {
    this.rc = (code || 'main').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30) || 'main';
    this.disconnect(); const gen = ++this.gen; this.busy = true; // busy: connecting / reconnecting (랜덤블록 shows a splash)
    this.set('연결 확인 중…', false);
    for (let i = 0; i < 30 && !this.isArtifact(); i++) await new Promise(r => setTimeout(r, 100));
    if (gen !== this.gen) return;
    if (this.isArtifact()) return this.connectRoom(gen);
    // standalone (hosted elsewhere / opened as file): P2P via PeerJS, else same-browser tabs
    if (await this.loadPeer()) { if (gen !== this.gen) return; this.mode = 'p2p'; this.peerKey = uid(10); this.hostId = (APP === 'rbs' ? 'rbs2p2-' + (RMODE_ID ? RMODE_ID + '-' : '') : 'apvp4-') + this.rc.replace(/[^a-z0-9]/g, '') + '-host'; this.tryHost(gen); this.watchArtifact(gen); return true; }
    let bc = null; try { if (window.BroadcastChannel) bc = new BroadcastChannel((APP === 'rbs' ? 'rbs2p2-' + (RMODE_ID ? RMODE_ID + '-' : '') : 'apvp-') + this.rc); } catch (e) { bc = null; }
    if (bc) {
      this.mode = 'bc'; this.peerKey = uid(10); this.bc = bc;
      bc.onmessage = e => { const d = e.data; if (!d || d.peer === this.peerKey) return; if (d.blob) { this.onBlob(d.blob); return; } if (d.bye) this.leave(d.peer); else this.recv(d.peer, d.pres); };
      this.set('같은 브라우저 탭끼리만 연결 · 방 ' + this.rc, true); this.watchArtifact(gen); return true;
    }
    this.mode = 'off'; this.busy = false; this.set('오프라인 (연습 모드만 가능)', false); this.watchArtifact(gen); return false;
  },
  watchArtifact(gen) { const t = setInterval(() => { if (gen !== this.gen) return clearInterval(t); if (this.isArtifact()) { clearInterval(t); this.connect(this.rc); } }, 1000); },
  async connectRoom(gen) {
    this.mode = 'room'; this.set('실시간 방에 연결 중…', false);
    let room = null; try { room = await window.claude.use('room'); } catch (e) { room = null; }
    if (gen !== this.gen) return;
    if (!room) { this.mode = 'off'; this.busy = false; this.set('⚠ 실시간 연결을 쓸 수 없어요. 공개 링크로 열었거나 로그인하지 않은 경우예요. 공유받은 Claude 계정으로 로그인해서 열어 주세요. (연습 모드는 가능)', false); return false; }
    let nr = null; this.filter = false;
    try { nr = await room.join((APP === 'rbs' ? 'rbs2p2-' + (RMODE_ID ? RMODE_ID + '-' : '') : 'apvp-') + this.rc); } catch (e) { nr = room; this.filter = true; }
    if (gen !== this.gen) { if (nr && nr.leave && !this.filter) nr.leave().catch(() => { }); return; }
    this.room = nr;
    const err = e => { const c = e && e.code; if (gen !== this.gen) return; this.busy = false; this.set(c === 'not_granted' || c === 'revoked' ? '⚠ 이 계정/링크는 실시간 방에 들어갈 수 없어요 (' + c + '). 공개 링크가 아니라, 공유받은 사람으로 로그인해서 열어야 해요.' : '⚠ 연결 오류 (' + c + ') · 잠시 후 다시 시도해 주세요', false); };
    try {
      nr.onPeers(ch => {
        if (gen !== this.gen) return;
        for (const p of ch.joined.concat(ch.updated)) { if (p.isMe && p.sameTab) { this.peerKey = p.peer; continue; } this.recv(p.peer, p.presence); }
        for (const p of ch.left) this.leave(p.peer);
        this.roomStatus();
      }, err);
      nr.onConnection(ok => { if (gen !== this.gen) return; clearTimeout(this.offT); if (ok) { this.online = true; this.roomStatus(); } else this.offT = setTimeout(() => { if (gen === this.gen) { this.online = false; this.roomStatus(); } }, 2000); }, err);
    } catch (e) { err({ code: 'exception' }); }
    return true;
  },
  roomStatus() { if (this.mode !== 'room') return; const n = this.countPeers(); this.set(this.online ? '🟢 온라인 · 방 ' + this.rc + ' · 나 포함 ' + (n + 1) + '명' : '재연결 중…'); },
  countPeers() { let n = 0; for (const p of this.peers.values()) if (p.pres && p.pres.nid) n++; return n; },
  // ---------- PeerJS (standalone hosting) ----------
  loadPeer() {
    if (window.Peer) return Promise.resolve(true);
    const urls = ['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
    return new Promise(res => {
      let i = 0; const next = () => { if (window.Peer) return res(true); if (i >= urls.length) return res(false); const sc = document.createElement('script'); sc.src = urls[i++]; sc.onload = () => res(!!window.Peer); sc.onerror = next; document.head.appendChild(sc); };
      next(); setTimeout(() => res(!!window.Peer), 9000);
    });
  },
  tryHost(gen) {
    if (gen !== this.gen) return; this.isHost = false; this.set('P2P 연결 중… · 방 ' + this.rc, false);
    let pr; try { pr = new Peer(this.hostId, { debug: 0 }); } catch (e) { return this.p2pFail(gen); }
    this.peer = pr;
    pr.on('open', () => { if (gen !== this.gen) return pr.destroy(); if (this.isHost) return this.p2pStatus(); /* 중계 서버에만 다시 붙은 것(reconnect): 살아 있는 연결들을 지우면 안 됨 (모두 나간 걸로 보였음) */ this.isHost = true; this.conns.clear(); this.latest.clear(); this.evI.clear(); this.p2pStatus(); });
    pr.on('connection', conn => {
      conn.on('open', () => { if (gen !== this.gen) return; this.link(conn); this.conns.set(conn.connectionId, conn); this.tx(conn, { b: [...this.latest.entries()], q: 1 }); this.p2pStatus(); });
      conn.on('data', d => {
        if (gen !== this.gen || !d || !(d = this.rx(conn, d))) return; conn.last = this.rxT = performance.now(); if (conn.bq.length) this.pump(conn);
        if (d.ping) { this.tx(conn, { pong: d.ping }); return; } if (d.pong) { this.alive(d.pong); conn.rtt = this.rttAvg(conn.rtt, performance.now() - d.pong); return; } if (!d.peer) return; conn.pk = d.peer; if (d.q) conn.q = 1;
        if (d.blob) { for (const c of this.conns.values()) if (c !== conn && c.open) this.txBlob(c, d.blob); this.onBlob(d.blob); return; }
        const pres = d.dl ? this.undelta(conn, d.peer, d.dl) : d.pres; if (!pres) return; if (!d.dl) conn.got.set(d.peer, pres);
        this.relay(d.peer, pres); this.recv(d.peer, pres);
        const now = performance.now(); for (const c of this.conns.values()) if (c !== conn && now - c.sentT >= 25) this.flush(c, now); // 받는 대로 바로 전달 (예전엔 방장의 다음 틱까지 기다림 → 방장이 창을 내리면 모두 느려졌음)
      });
      conn.drop = () => drop(); const drop = () => { if (!this.conns.has(conn.connectionId)) return; this.conns.delete(conn.connectionId); if (conn.pk) { this.latest.delete(conn.pk); this.evI.delete(conn.pk); this.byes.push(conn.pk); this.leave(conn.pk); } this.p2pStatus(); };
      conn.on('close', drop); conn.on('error', e => { if (e && e.type === 'message-too-big') return; drop(); try { conn.close(); } catch (x) { } }); // 너무 큰 메시지 하나 때문에 멀쩡한 사람을 빼지 않음 (tx가 나눠 보내서 원래 안 남). 진짜 오류면 상대도 바로 다시 붙게 닫음
    });
    pr.on('error', e => {
      if (gen !== this.gen) return;
      if (e.type === 'unavailable-id') { if (this.isHost) this.dropAll(); try { pr.destroy(); } catch (x) { } this.joinHost(gen); } // 내가 중계하다 끊긴 사이 다른 사람이 이어받았음 → 그 사람에게 붙음
      else if (!this.isHost) { try { pr.destroy(); } catch (x) { } this.p2pFail(gen); }
    });
    pr.on('disconnected', () => { if (gen === this.gen && this.isHost) { try { pr.reconnect(); } catch (e) { } } });
  },
  joinHost(gen) {
    if (gen !== this.gen) return; let pr; try { pr = new Peer({ debug: 0 }); } catch (e) { return this.p2pFail(gen); }
    this.peer = pr; this.isHost = false;
    pr.on('open', () => {
      if (gen !== this.gen) return pr.destroy();
      const conn = pr.connect(this.hostId, { serialization: 'json', reliable: true }); this.link(conn); this.hostConn = conn;
      const to = setTimeout(() => { if (!conn.open && gen === this.gen) { try { pr.destroy(); } catch (e) { } this.retryHost(gen); } }, 8000);
      conn.on('open', () => { clearTimeout(to); this.lastHost = performance.now(); this.p2pStatus(); });
      conn.on('data', d => {
        if (gen !== this.gen || !d) return; this.lastHost = this.rxT = performance.now(); if (conn.bq.length) this.pump(conn); if (!(d = this.rx(conn, d))) return; if (d.q) conn.q = 1;
        if (d.ping) { this.tx(conn, { pong: d.ping }); return; } if (d.pong) { this.alive(d.pong); this.rtt = this.rttAvg(this.rtt, performance.now() - d.pong); return; } if (d.blob) { this.onBlob(d.blob); return; }
        if (d.b) for (const [pk, full, dl] of d.b) { const pres = dl ? this.undelta(conn, pk, dl) : full; if (!pres) continue; if (!dl) conn.got.set(pk, pres); if (pk !== this.peerKey) this.recv(pk, pres); }
        if (d.bye) for (const pk of d.bye) { conn.got.delete(pk); this.leave(pk); }
      });
      conn.lost = () => { if (gen !== this.gen || conn._lost) return; conn._lost = true; clearTimeout(to); this.dropAll(); try { pr.destroy(); } catch (e) { } this.retryHost(gen); };
      conn.on('close', conn.lost);
    });
    pr.on('disconnected', () => { if (gen === this.gen) { try { pr.reconnect(); } catch (e) { } } });
    pr.on('error', e => { if (gen !== this.gen) return; if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') { if (this.hostConn && this.hostConn.open) return; } try { pr.destroy(); } catch (x) { } this.retryHost(gen); });
  },
  retryHost(gen) { this.hostConn = null; this.busy = true; this.set(performance.now() - this.wokeT < 60000 ? '연결이 끊겨서 다시 연결하는 중…' : '방장이 나가서 다시 연결 중…', false); setTimeout(() => this.tryHost(gen), 400 + Math.random() * 1600); },
  p2pFail(gen) { this.busy = true; this.set('⚠ P2P 서버에 연결하지 못했어요. 다시 시도 중…', false); setTimeout(() => this.tryHost(gen), 4000); },
  p2pStatus() { const n = this.countPeers(); let gh = this.isHost; try { if (APP !== 'rbs') gh = G.isHost(); } catch (e) { } this.set('🟢 온라인(P2P' + (gh ? '·방장' : this.isHost ? '·중계' : '') + ') · 방 ' + this.rc + ' · 나 포함 ' + (n + 1) + '명', true); },
  disconnect() {
    this.gen++;
    if (this.room && this.room.leave && !this.filter) { try { const p = this.room.leave(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    if (this.bc) { try { this.bc.postMessage({ peer: this.peerKey, bye: 1 }); this.bc.close(); } catch (e) { } }
    if (this.peer) { try { this.peer.destroy(); } catch (e) { } }
    this.room = null; this.bc = null; this.peer = null; this.hostConn = null; this.rtt = null; this.conns.clear(); this.latest.clear(); this.evI.clear(); this.isHost = false;
    for (const k of [...this.peers.keys()]) this.leave(k); this.mode = 'off'; this.online = false; this.busy = false;
  },
  // side channel for big one-off data (uploaded job files): not part of presence (that one is limited to ~4KB)
  blob(d) {
    if (this.mode === 'bc' && this.bc) { try { this.bc.postMessage({ peer: this.peerKey, blob: d }); } catch (e) { } }
    else if (this.mode === 'p2p') {
      if (this.isHost) { for (const c of this.conns.values()) if (c.open) this.txBlob(c, d); }
      else if (this.hostConn && this.hostConn.open) this.txBlob(this.hostConn, d);
    }
  },
  emit(ev) {
    if (this.mode === 'off') return; ev.i = ++this.seq; ev.ts = NG().tick; this.out.push(ev);
  },
  // ---------- 보내기 ----------
  // room(Claude 방): presence 하나에 4KB까지이고 중간 것이 빠질 수 있음 → 이벤트를 30틱 동안 계속 다시 실어 보냄 (예전 방식)
  // p2p · bc: 순서대로 빠짐없이 가는 연결 → 이벤트는 한 번만, presence는 바뀐 칸만 (예전엔 같은 이벤트를 약 30번 보냈고, 3.8KB가 넘으면 이벤트를 버렸음)
  send(pres) {
    if (this.mode === 'off') return;
    // 한 프레임에 틱이 몰려 여러 번 돌 때(느려졌을 때) presence 를 연달아 보내지 않음: 40ms 에 한 번 (이벤트는 다음 presence 에 실려 감)
    const pt = performance.now(); if (pt - (this.sentT || 0) < 40) return; this.sentT = pt;
    pres.rc = this.rc; pres.v = 3; if (this.mode === 'p2p') pres.pg = this.isHost ? 0 : this.rtt == null ? -1 : Math.round(this.rtt); // 핑 (방장까지 왕복 ms): 다른 사람의 Tab 목록에 보임
    if (this.mode === 'room') return this.sendRoom(pres);
    if (typeof SITE_VER !== 'undefined') pres.sv = SITE_VER; // 내 사이트 버전: 더 낮은 버전인 사람이 보고 새로고침 (verSeen)
    pres.T = Math.round(pt); // 보낸 시각 (받는 쪽 NetClock: 도착이 들쭉날쭉해도 움직임이 고르게)
    const H = this.mode === 'p2p' && !this.isHost ? this.hostConn : null;
    if (this.mode === 'p2p' && !this.isHost && (!H || !H.open || !this.canSend(H))) { this.out = this.trimEv(this.out); return; } // 연결이 밀렸음: 이벤트는 갖고 있다가 다음에
    const o = this.pack(pres);
    if (H && !H.q) { this.out = this.out.filter(e => NG().tick - e.ts < 30); this.tx(H, { peer: this.peerKey, q: 1, pres: Object.assign({}, o, { e: this.outEv() }) }); return; } // 중계하는 사람이 예전 버전이면 예전 방식
    const e = this.outEv(); this.out = [];
    if (this.bc) { try { this.bc.postMessage({ peer: this.peerKey, pres: Object.assign({}, o, { e }) }); } catch (x) { } }
    else if (this.isHost) { this.relay(this.peerKey, Object.assign({}, o, { e })); for (const c of this.conns.values()) this.flush(c, pt); }
    else { const [full, dl] = this.delta(H, this.peerKey, o, e); this.tx(H, dl ? { peer: this.peerKey, q: 1, dl } : { peer: this.peerKey, q: 1, pres: full }); }
  },
  outEv() { return this.out.map(e => { const o = Object.assign({}, e); delete o.ts; return o; }); },
  sendRoom(pres) {
    const now = NG().tick; this.out = this.out.filter(e => now - e.ts < 30); pres.e = this.outEv();
    const enc = this.enc || (this.enc = new TextEncoder()), sz = x => enc.encode(x).length; let s = JSON.stringify(pres);
    while (sz(s) > 3800 && pres.e.length) { pres.e.shift(); this.out.shift(); s = JSON.stringify(pres); }
    if (sz(s) > 3800) { pres.m = []; s = JSON.stringify(pres); }
    if (this.room) { try { const pr = this.room.presence(JSON.parse(s)); if (pr && pr.catch) pr.catch(e => { if (e && e.code === 'invalid_argument') console.warn('presence', e.message); }); } catch (e) { } }
  },
  // 내 presence의 복사본. 안 바뀐 칸은 지난번 값을 그대로 가리킴 → delta가 !== 로 바뀐 칸을 바로 앎
  pack(pres) {
    const o = {}, m = this.mine || {}, J = this.mineJ; for (const k in pres) { const v = pres[k]; if (v === undefined || k === 'e') continue; if (v === null || typeof v !== 'object') { o[k] = v; continue; } const j = JSON.stringify(v); if (J[k] === j && m[k]) o[k] = m[k]; else { J[k] = j; o[k] = JSON.parse(j); } }
    return this.mine = o;
  },
  // 그 연결에 마지막으로 보낸 것(c.sent)과 달라진 칸만: [전체, null] 또는 [null, { d: 바뀐 칸, x: 없어진 칸, e: 이벤트 }]
  delta(c, pk, o, e) {
    const k0 = c.q ? c.sent.get(pk) : null; c.sent.set(pk, o); if (!k0) return [Object.assign({}, o, { e }), null];
    const d = {}, x = []; for (const k in o) if (o[k] !== k0[k]) d[k] = o[k]; for (const k in k0) if (!(k in o)) x.push(k);
    const r = { d }; if (x.length) r.x = x; if (e.length) r.e = e; return [null, r];
  },
  undelta(c, pk, dl) { const b = c.got.get(pk); if (!b) return null; const o = Object.assign({}, b, dl.d); for (const k of dl.x || []) delete o[k]; o.e = dl.e || []; c.got.set(pk, o); return o; },
  // 연결마다: q 새 방식을 아는 상대 · sent/got 마지막으로 주고받은 presence · pend 새 presence가 있는 사람 · ev 아직 못 보낸 이벤트 (사람별)
  link(c) { c.q = 0; c.sent = new Map(); c.got = new Map(); c.pend = new Set(); c.ev = new Map(); c.bye = []; c.sentT = 0; c.frN = 0; c.fr = new Map(); c.bq = []; c.bqK = new Set(); },
  // 중계: 한 사람의 presence를 받아 모든 연결에 보낼 것으로 표시. 이벤트는 처음 보는 것만 연결마다 쌓아 둠 → presence를 건너뛰어도 이벤트는 안 빠짐
  relay(pk, pres) {
    const last = this.evI.get(pk) || 0, evs = (pres.e || []).filter(e => e.i > last).sort((a, b) => a.i - b.i); if (evs.length) this.evI.set(pk, evs[evs.length - 1].i);
    const o = Object.assign({}, pres); delete o.e; this.latest.set(pk, o); const t = NG().tick;
    for (const c of this.conns.values()) { if (c.pk === pk) continue; c.pend.add(pk); if (evs.length) { let q = c.ev.get(pk); if (!q) c.ev.set(pk, q = []); for (const e of evs) q.push([e, t]); } }
  },
  // 그 연결에 밀린 것 보내기. 보내기 버퍼가 밀려 있으면 이번엔 건너뜀 (presence는 늘 최신 상태라 옛것은 버려도 됨)
  flush(c, now) {
    for (const pk of this.byes) for (const q of this.conns.values()) { q.bye.push(pk); q.pend.delete(pk); q.ev.delete(pk); q.sent.delete(pk); } this.byes.length = 0;
    if (!c.open || (!c.pend.size && !c.bye.length)) return;
    if (!this.canSend(c)) { for (const [pk, q] of c.ev) if (q.length > 40) c.ev.set(pk, this.trimEv(q)); return; }
    const m = { b: [], q: 1 }; if (c.bye.length) m.bye = c.bye.splice(0);
    for (const pk of c.pend) { const o = this.latest.get(pk); if (!o) continue; const q = c.ev.get(pk), e = q ? q.map(a => a[0]) : [], [full, dl] = this.delta(c, pk, o, e); m.b.push(dl ? [pk, null, dl] : [pk, full]); }
    c.pend.clear(); c.ev.clear(); c.sentT = now; this.tx(c, m);
  },
  // 오래 밀린 이벤트 정리: 소리 · 파티클 같은 장식은 1.5초, 나머지(피해 · 블록 · 사망 …)는 10초
  DECO: new Set(['pt', 'snd', 'syn', 'mcs', 'jfx', 'title', 'dfx', 'srbeam', 'gshot', 'dfrog']),
  trimEv(L) { const t = NG().tick; return L.filter(a => { const q = Array.isArray(a), e = q ? a[0] : a, age = t - (q ? a[1] : a.ts); return age < (this.DECO.has(e.k) ? 30 : 200); }); },
  // PeerJS의 json 연결은 16300바이트가 넘는 메시지를 안 보내고 오류를 냄 → 넘을 것 같으면 글자 조각으로 나눠 보내고 rx에서 합침
  FR: 5000, // 한 조각 글자 수 (한글 3바이트씩이어도 15000바이트)
  split(c, m) {
    const s = JSON.stringify(m); if (s.length < this.FR || (s.length < 15500 && (this.enc || (this.enc = new TextEncoder())).encode(s).length < 15500)) return [m];
    const f = ++c.frN, n = Math.ceil(s.length / this.FR), L = []; for (let i = 0; i < n; i++) L.push({ f, i, n, s: s.slice(i * this.FR, (i + 1) * this.FR) }); return L;
  },
  tx(c, m) { try { if (c.open) for (const q of this.split(c, m)) c.send(q); } catch (e) { } },
  rx(c, d) { // 다 모이면 원래 메시지, 아직이면 null (파일 조각 사이에 다른 메시지가 끼어 올 수 있어서 번호 f마다 따로 모음)
    if (d.f === undefined) return d; if (d.i === 0) { c.fr.set(d.f, []); if (c.fr.size > 8) c.fr.delete(c.fr.keys().next().value); }
    const F = c.fr.get(d.f); if (!F) return null; if (F.length !== d.i || typeof d.s !== 'string') { c.fr.delete(d.f); return null; }
    F.push(d.s); if (F.length < d.n) return null; c.fr.delete(d.f); try { return JSON.parse(F.join('')); } catch (e) { return null; }
  },
  // 업로드한 직업 파일(d.h, 몇 MB까지)은 두 조각씩 일정한 속도로(20ms마다) → 받는 동안에도 움직임 · 공격이 사이사이 바로 감.
  // 한꺼번에 몰아 보내면 WebRTC가 패킷을 잃고 십몇 초씩 멎음. 나머지(맵 받기 …)는 이벤트와 순서가 맞아야 해서 바로 보냄
  txBlob(c, d) { const m = { peer: this.peerKey, blob: d }; if (!d.h) { this.tx(c, m); return; } const k = d.h + ':' + d.i; if (c.bqK.has(k)) return; /* 같은 조각이 이미 줄에 있음 */ c.bqK.add(k); const L = this.split(c, m); L.forEach((q, i) => c.bq.push([q, i === L.length - 1 ? k : null])); this.pump(c); },
  pump(c) { // 창을 내리면 타이머가 느려져서, 상대에게서 뭔가 받을 때마다도 부름
    if (!c.bq.length || !c.open) { if (!c.open) { c.bq.length = 0; c.bqK.clear(); } return; } const now = performance.now(), dc = c.dataChannel;
    if (now - (c.bqT || 0) >= 18 && !(dc && dc.bufferedAmount > 12000)) { c.bqT = now; for (let i = 0; i < 2 && c.bq.length; i++) { const [q, k] = c.bq.shift(); if (k) c.bqK.delete(k); try { c.send(q); } catch (e) { } } }
    if (!c.bqW && c.bq.length) { c.bqW = true; setTimeout(() => { c.bqW = false; this.pump(c); }, 20); }
  },
  // 보내기 버퍼가 밀렸나: WebRTC bufferedAmount + PeerJS 자체 버퍼 (bufferSize)
  canSend(c) { const dc = c.dataChannel; return !(dc && dc.bufferedAmount > 32768) && !(c.bufferSize > 0); },
  // 핑: 1초마다 상대에게 시각을 보내고 돌아오면 왕복 시간 (방장 → 각 연결 c.rtt, 참가자 → NET.rtt)
  pingTick() {
    const now = performance.now(); if (this.mode !== 'p2p' || now - (this.pingT || 0) < 900) return; this.pingT = now;
    if (this.isHost) { for (const c of this.conns.values()) this.tx(c, { ping: now }); }
    else if (this.hostConn && this.hostConn.open) this.tx(this.hostConn, { ping: now });
  },
  // 핑 숫자 (ms, 모르면 null): 나 = 방장(중계)까지 왕복, 다른 사람 = 그 사람이 알린 값
  pingMe() { return this.mode !== 'p2p' ? null : this.isHost ? 0 : this.rtt == null ? null : Math.round(this.rtt); },
  // 핑 아이콘 (자체 제작 픽셀 그림, 마크 Tab 목록처럼 안테나 막대 4칸): n = 켜진 칸 0~4 (0 = 아직 모름), 글꼴과 상관없이 모든 기기에서 같은 모양
  pingIcon(n, c) {
    let s = ''; for (let i = 0; i < 4; i++) { const h = 3 + i * 3, x = i * 4, y = 12 - h, on = i < n; s += '<path fill="#000" fill-opacity=".55" d="M' + (x + 1) + ' ' + (y + 1) + 'h3v' + h + 'h-3z"/><path fill="' + (on ? c : '#666') + '" d="M' + x + ' ' + y + 'h3v' + h + 'h-3z"/>'; } // 높이 3 · 6 · 9 · 12 (한 칸에 3씩)
    return '<svg class="pgi" viewBox="0 0 16 13" shape-rendering="crispEdges" aria-hidden="true">' + s + '</svg>';
  },
  // 핑 표시 (아이콘 + 숫자): 같은 브라우저 탭끼리면 '로컬', 실시간 방(artifact)은 잴 수 없음
  pingHTML(ms) {
    if (this.mode === 'bc') return '<span class="png" style="color:#9cf">로컬</span>'; if (this.mode !== 'p2p') return '<span class="png" style="color:#888">-</span>';
    if (ms == null) return '<span class="png" style="color:#aaa">' + this.pingIcon(0) + ' 재는 중…</span>';
    const c = ms < 80 ? '#5f5' : ms < 160 ? '#ee5' : ms < 300 ? '#fa4' : '#f55', b = ms < 80 ? 4 : ms < 160 ? 3 : ms < 300 ? 2 : 1;
    return '<span class="png" style="color:' + c + '">' + this.pingIcon(b, c) + ' ' + ms + 'ms</span>';
  },
  rttAvg(old, v) { return old == null ? v : old * .7 + v * .3; },
  // 방장 이름 (게임의 방장 = presence H): 나면 '나'
  hostName() { if (this.mode === 'off') return ''; try { if (NG().isHost()) return '나'; } catch (e) { } const g = NG(); for (const p of this.peers.values()) if (p.pres && (g.presHost ? g.presHost(p.pres) : p.pres.H)) return p.pres.n || '플레이어'; return '?'; },
  // 다른 사람의 핑 (presence pg)
  pingOf(peer) { const p = this.peers.get(peer); const v = p && p.pres ? p.pres.pg : undefined; return typeof v === 'number' && v >= 0 ? v : null; },
  // 내 핑 글자
  myPing() { if (this.mode === 'bc') return '같은 브라우저'; if (this.mode !== 'p2p') return ''; if (this.isHost) return '0ms (P2P 중계)'; return this.rtt == null ? '재는 중…' : Math.round(this.rtt) + 'ms'; },
  netLine() { if (this.mode === 'off' || !this.online) return ''; const h = this.hostName(), pg = this.myPing(); return '👑 방장: ' + h + (pg ? ' · 📶 핑 ' + pg : ''); },
  onBlob(d) { if (d && d.nv) { this.verSeen(d.nv, true); return; } NB(d); },
  // 같은 방에서 나보다 높은 버전을 봄 (들어온 사람의 presence sv, 또는 다른 사람의 새 버전 알림 nv): 실제 사이트의 version.json에도 새 버전이 있을 때만 newVer (5초 뒤 새로고침).
  // 사이트에 없으면(미리보기 · 아직 배포 중 …) 20초 → 최대 3분 간격으로 다시 확인. 같은 버전 때문에 방금 새로고침했으면 3분 동안 안 함 (옛 파일이 다시 와서 계속 새로고침되는 것 방지)
  nvBusy: false, nvNext: 0, nvWait: 20000,
  verSeen(ver, told) {
    if (this.nvDone || this.nvBusy || (!told && performance.now() < this.nvNext) || typeof SITE_VER === 'undefined' || typeof SITE === 'undefined' || typeof ver !== 'string' || ver === SITE_VER) return;
    if (!/^\d{4}\.\d\d\.\d\d-\d+-\d+$/.test(ver) || SITE.verCmp(ver, SITE_VER) <= 0) return;
    this.nvBusy = true;
    SITE.liveVer().then(v => {
      this.nvBusy = false; let r = []; try { r = JSON.parse(sessionStorage.getItem('net_nv') || '[]'); } catch (e) { }
      if (v && SITE.verCmp(v, SITE_VER) > 0 && !(r[0] === v && Date.now() - r[1] < 180000)) { this.newVer(v); if (this.nvDone) return; }
      this.nvNext = performance.now() + this.nvWait; this.nvWait = Math.min(this.nvWait * 2, 180000);
    });
  },
  // 새 버전: 누군가(나 포함) 새 버전 알림을 받으면 같은 방 모두에게 알리고 5초 뒤 다 같이 새로고침
  newVer(ver) {
    if (!ver || this.nvDone || (this.mode !== 'p2p' && this.mode !== 'bc')) return;
    this.nvDone = ver; this.blob({ nv: ver });
    let d = document.getElementById('netVerNote'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'netVerNote';
    d.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:2147483000;background:rgba(0,0,0,.82);color:#fff;border:2px solid #ffd54a;border-radius:10px;padding:12px 20px;font:600 16px/1.5 sans-serif;text-align:center;pointer-events:none;text-shadow:0 1px 0 #000';
    document.body.appendChild(d);
    const end = performance.now() + 5000;
    const tick = () => { const s = Math.ceil((end - performance.now()) / 1000); d.innerHTML = '🆕 새 버전이 나왔어요! <b style="color:#ffd54a">v' + String(ver).replace(/[^0-9.\-]/g, '') + '</b><br><span style="font-weight:400;font-size:14px">' + Math.max(0, s) + '초 뒤에 모두 새로고침돼요</span>'; if (s > 0) setTimeout(tick, 200); else this.reloadAll(); };
    tick();
  },
  reloadAll() { try { sessionStorage.setItem('net_nv', JSON.stringify([this.nvDone, Date.now()])); } catch (e) { } if (typeof SITE !== 'undefined' && SITE.inFrame) SITE.toParent({ t: 'reload' }); else location.reload(); setTimeout(() => location.reload(), 1500); },
  recv(peer, pres) {
    if (!pres || pres.v !== 3) return; if (this.filter && pres.rc !== this.rc) return; if (pres.sv) this.verSeen(pres.sv);
    const first = !this.peers.has(peer);
    this.peers.set(peer, { pres, t: performance.now() });
    if (first) { if (this.mode === 'room') this.roomStatus(); else if (this.mode === 'p2p' && this.online) this.p2pStatus(); }
    const nid = pres.nid; if (!nid || (NG().me && nid === NG().me.id)) return;
    const evs = (pres.e || []).slice().sort((a, b) => a.i - b.i);
    if (this.seen[nid] === undefined) { this.seen[nid] = evs.length ? evs[evs.length - 1].i : 0; }
    else for (const ev of evs) if (ev.i > this.seen[nid]) { this.seen[nid] = ev.i; try { NG().onEvent(ev, nid); } catch (e) { console.error(e); } }
    NG().onPresence(peer, pres, first);
  },
  leave(peer) { const p = this.peers.get(peer); this.peers.delete(peer); if (p) { NG().onLeave(peer, p.pres); if (this.mode === 'room') this.roomStatus(); else if (this.mode === 'p2p' && this.online) this.p2pStatus(); } },
  // ---------- 멈췄다 돌아옴 (안드로이드 크롬을 내렸다가 다시 열기, 폰 잠금 …) ----------
  // 멈춘 동안에는 아무것도 못 받아서, 돌아온 첫 틱에 모두 '15초 동안 소식 없음'으로 내보내고 멀쩡한 연결도 끊었음
  // → 돌아오면 시각을 다시 세고 핑을 보내 확인(probe): 답이 오면 그대로 이어 하고, 없으면 조용히 다시 붙음. 재연결 화면은 RECON (11k)
  wokeT: -1e9, wakeW: 0, probe: null, hush: false,
  wakeCheck() { const w = Date.now(), gap = w - (this.wakeW || w); this.wakeW = w; if (gap > 4000) this.woke(); },
  woke() {
    const now = performance.now(); this.wokeT = now; for (const p of this.peers.values()) p.t = now; for (const c of this.conns.values()) if (c.last) c.last = now; if (this.lastHost) this.lastHost = now;
    if (this.mode === 'p2p' && this.online && (this.peers.size || (this.hostConn && !this.isHost))) { this.probe = { t: now, gen: this.gen }; this.pingT = 0; this.pingTick(); }
  },
  alive(t) { if (this.probe && t >= this.probe.t) this.probe = null; }, // 돌아온 뒤에 보낸 핑의 답만 (멈춘 사이 쌓여 있던 메시지는 안 침)
  // 연결돼 있는 줄 알지만 사실 끊긴 듯: 이 기기의 인터넷이 꺼졌거나(2초), 중계하는 사람에게서 5초 동안 아무것도 안 옴. (중계하는 나는 상대가 폰을 내린 것과 구별이 안 돼서 인터넷이 꺼졌을 때만)
  silent() { if (this.mode !== 'p2p' || !this.online || !this.rxT) return false; const q = performance.now() - this.rxT; return navigator.onLine === false ? q > 2000 : !this.isHost && !!this.hostConn && q > 5000; },
  // 중계하는 내가 중계 서버와 끊긴 채로 남지 않게 (인터넷이 꺼진 동안 자동 재접속이 실패하면 아무도 못 들어옴)
  hostCare() {
    const pr = this.peer, now = performance.now(); if (!this.isHost || !pr || !pr.disconnected || navigator.onLine === false) { this.careT = 0; return; } if (!this.careT) { this.careT = this.careN = now; return; }
    if (now - this.careT > 9000 && !this.conns.size) { this.careT = 0; const gen = this.gen; this.dropAll(); try { pr.destroy(); } catch (e) { } this.retryHost(gen); } else if (now - this.careN > 3000) { this.careN = now; try { pr.reconnect(); } catch (e) { } }
  },
  probeTick() {
    this.hostCare(); const P = this.probe; if (!P) return; if (P.gen !== this.gen || !this.online) { this.probe = null; return; } this.pingTick(); const w = performance.now() - P.t;
    if (!this.isHost) { if (w > 3000 && this.hostConn && this.hostConn.lost) { this.probe = null; this.hostConn.lost(); } }
    else if (w > (this.peer && this.peer.disconnected ? 3000 : 10000)) { // 중계하던 나: 다른 사람들이 다시 붙을 시간을 준 뒤에도 답이 없으면 새로 연결 (그사이 다른 사람이 이어받았으면 그쪽으로)
      this.probe = null; const gen = this.gen, pr = this.peer; this.dropAll(); try { pr.destroy(); } catch (e) { } this.retryHost(gen); }
  },
  dropAll() { // 모두와 끊김: '나갔습니다'는 재연결 뒤에도 안 돌아온 사람만 (RECON.left)
    this.isHost = false; this.online = false; const L = [...this.conns.values()]; this.conns.clear(); for (const c of L) try { c.close(); } catch (e) { }
    this.hush = true; try { for (const k of [...this.peers.keys()]) this.leave(k); } finally { this.hush = false; }
  },
  tickTimeouts() {
    this.wakeCheck(); this.probeTick();
    if (this.mode === 'p2p') {
      const now = performance.now();
      if (!this.isHost && this.hostConn && this.hostConn.open && this.hostConn.lost && now - (this.lastHost || now) > 12000) this.hostConn.lost();
      if (this.isHost) for (const c of [...this.conns.values()]) if (c.last && now - c.last > 20000 && c.drop) { try { c.close(); } catch (e) { } c.drop(); }
    }
    if (this.mode !== 'bc' && this.mode !== 'p2p') return; const now = performance.now(); for (const [k, p] of this.peers) if (now - p.t > 15000) this.leave(k); },
  others() { return [...this.peers.values()].map(p => p.pres); },
};

document.addEventListener('visibilitychange', () => { if (!document.hidden) NET.wakeCheck(); }); // 돌아오자마자 (첫 틱보다 먼저)
addEventListener('online', () => NET.woke()); // 인터넷이 다시 켜짐: 바로 확인
setInterval(() => { if (NET.mode !== 'off') NET.wakeCheck(); else NET.wakeW = 0; }, 500);

// ===================== remote players =====================
// 보낸 시각(T) → 내 시계. 가장 빨리 온 것을 기준(off)으로 삼아 도착이 들쭉날쭉해도(핑 흔들림) 보낸 간격 그대로 재생하고,
// 재생을 늦추는 시간(delay)은 보내는 간격 + 흔들린 만큼만 (좋은 회선은 짧게, 나쁜 회선은 길게)
class NetClock {
  constructor() { this.off = null; this.lt = 0; this.itv = 50; this.jit = 0; this.delay = 110; }
  at(T) { // 이 presence를 놓을 내 시각
    const now = performance.now(); if (typeof T !== 'number') return now; // 예전 버전: 도착한 시각
    const d = now - T; if (this.off === null || Math.abs(d - this.off) > 2000) { this.off = d; this.jit = 0; } else { this.off = Math.min(d, this.off + .25); const g = T - this.lt; if (g > 0 && g < 400) this.itv += (g - this.itv) * .1; }
    this.lt = T; this.jit = Math.max(Math.min(d - this.off, 300), this.jit * .98); this.delay += (clamp(this.itv * 1.3 + this.jit + 8, 70, 260) - this.delay) * .08; return T + this.off;
  }
}
// 위치 기록: t 순서로 쌓고 그 시각의 모습을 이어서 돌려줌. 한 번에 snap칸 넘게 움직였으면(순간이동 · 부활) 사이를 미끄러지지 않고 바로
class NetTrack {
  constructor(snap) { this.b = []; this.snap = snap; this.o = {}; }
  push(t, x, y, z, yaw, pitch) { const b = this.b, l = b[b.length - 1]; if (l && t <= l.t) t = l.t + .01; b.push({ t, x, y, z, yaw, pitch }); if (b.length > 30) b.shift(); }
  sample(rt) {
    const b = this.b, n = b.length; if (!n) return null; let i = n - 1; while (i > 0 && b[i].t > rt) i--; const a = b[i], c = b[i + 1], o = this.o;
    if (!c || rt <= a.t) return Object.assign(o, a); const k = (rt - a.t) / (c.t - a.t); if (Math.abs(c.x - a.x) + Math.abs(c.y - a.y) + Math.abs(c.z - a.z) > this.snap) return Object.assign(o, a);
    o.x = lerp(a.x, c.x, k); o.y = lerp(a.y, c.y, k); o.z = lerp(a.z, c.z, k); o.yaw = lerpA(a.yaw, c.yaw, k); o.pitch = lerp(a.pitch, c.pitch, k); return o;
  }
}
const NETK = dt => 1 - Math.pow(.65, clamp(dt, 1, 100) / 16.667); // 60fps에서 .35씩 따라가던 것을 화면 주사율과 상관없이 같은 빠르기로
class Remote {
  constructor(peer, pres) { this.peer = peer; this.id = pres.nid; this.kind = 'player'; this.local = false; this.clk = new NetClock(); this.trk = new NetTrack(24); this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.pitch = 0; this.trail = []; this.alive = true; this.dist = 0; this.upd(pres); }
  upd(p) {
    this.name = p.n || '플레이어'; this.skin = p.sk || ''; this.persona = p.pe | 0; this.job = p.j; this.jt = p.jt || 0; this.ph = p.ph; this.hv = Array.isArray(p.hv) ? p.hv : null; if (p.hs) this.hs = p.hs; this.H = p.H | 0; this.mt = p.mt | 0; this.sp = p.sp; /* 스폰포인트 [맵, 번호, 정한 시각] */ HS_MUS.heard(this, p.ht); /* 숨바꼭질 테마곡 시작 시각 */ this.deaths = p.d | 0; this.mobs = Array.isArray(p.m) ? p.m : [];
    const s = p.s; if (!s) return;
    this.trk.push(this.clk.at(p.T), s[0], s[1], s[2], s[3], s[4]);
    this.hp = s[5]; this.maxHp = s[6]; this.flags = s[7]; this.swingN = s[8]; this.heldId = s[9]; this.scale = s[10] || 1; this.offId = s[11]; this.armorType = s[12] || null; this.drawT = s[13] || 0;
    this.spectator = !!(this.flags & 16); this.sneaking = !!(this.flags & 1); this.blocking = !!(this.flags & 2); this.glowing = !!(this.flags & 4); this.protF = !!(this.flags & 128); this.burning = !!(this.flags & 64); this.rewindF = !!(this.flags & 256); this.alive = !(this.flags & 512); this.lateF = !!(this.flags & 1024); this.dcF = !!(this.flags & 2048); this.hidF = !!(this.flags & 4096); /* 4096: 땅속에 숨음 (isHid) */ /* 2048: 데스캠을 보는 중 (안 보임) */ // 1024: 경기 도중에 들어와 관전 // 512: dead, waiting for the 권총 컷씬 to end
    if (this.flags & 8) { if (!this._hurtF) this.hurtTime = 10; this._hurtF = true; } else this._hurtF = false;
    if (this.swingN !== this._lastSwing) { this._lastSwing = this.swingN; this.swingT = 6; }
    if (!this.trk.b[1]) { this.x = s[0]; this.y = s[1]; this.z = s[2]; }
  }
  get w() { return 0.6 * this.scale; } get h() { return (this.sneaking ? 1.5 : 1.8) * this.scale; } get eye() { return 1.62 * this.scale; }
  interp() {
    const q = this.trk.sample(performance.now() - this.clk.delay); if (!q) return; const ox = this.x, oz = this.z;
    this.x = q.x; this.y = q.y; this.z = q.z; this.yaw = q.yaw; this.pitch = q.pitch;
    this.dist += Math.hypot(this.x - ox, this.z - oz);
  }
}

// 데스크톱(부모 창)이 새 버전을 찾으면 게임 창에 알려 줌 → 같은 방 모두에게 (NET.newVer)
addEventListener('message', e => { const m = e.data; if (m && m.site && m.t === 'nv' && e.source === window.parent && e.source !== window) NET.newVer(m.ver); });
setInterval(() => NET.pingTick(), 1000); // 핑은 게임 밖(로비)에서도 잼
