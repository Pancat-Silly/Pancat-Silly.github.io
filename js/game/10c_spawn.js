// ===================== 스폰포인트 (SPAWN): 게임에 들어가면 맵의 자리 중 하나를 알아서 랜덤으로 정함 (사용자 요청: 고르는 화면 없이) =====================
// 자리 = MAPS[].sp (G.pads). 개인전은 사람마다, 팀전은 팀마다 하나이고 한 번 정하면 맵이 바뀌거나 다시 들어올 때까지 그대로. 빈 자리부터 뽑고, 다 찼으면 같이 씀.
//   내 것: me.pad (G.pads 번호, -1 = 아직 없음) · me.padT (정한 시각) → presence sp [맵, 번호, 시각]. 팀끼리 겹치면 먼저 정한 쪽이 주인.
//   팀전: 팀에서 가장 먼저 정한 것이 팀 스폰포인트 → 나머지 팀원은 그걸 씀 (sync).
// 나의 부활은 모두 Player.respawn → ensure()를 지나므로, 스폰포인트가 없으면 어디서 부활하든(입장 · 맵 변경 · 관전 끝 · 경기 시작) 그때 정해진다.
const SPAWN = {
  // ---------- 주인 ----------
  key(p) { return G.ffa ? p.id : 't' + p.persona; },
  units() { // 팀(개인전은 사람) → { key, i, t }
    const U = new Map(), add = (p, i, t) => { if (!G.pads[i]) return; const k = this.key(p), u = U.get(k); if (!u || t < u.t) U.set(k, { key: k, i, t }); };
    for (const p of [G.me, ...G.bots]) if (p && p.pad >= 0) add(p, p.pad, p.padT || 0);
    if (!G.practice) for (const r of G.remotes.values()) if (r.ph === 'game' && Array.isArray(r.sp) && r.sp[0] === G.map) add(r, r.sp[1], +r.sp[2] || 0);
    return U;
  },
  owners() { const O = new Map(); for (const u of this.units().values()) { const o = O.get(u.i); if (!o || u.t < o.t || (u.t === o.t && u.key < o.key)) O.set(u.i, u); } return O; }, // 스폰포인트 번호 → 주인 (개인전은 먼저 온 사람)
  any() { const O = this.owners(), L = G.pads.map((p, i) => i), E = L.filter(i => !O.has(i)), Q = E.length ? E : L; return Q[randi(0, Q.length - 1)]; }, // 랜덤: 빈 곳부터, 다 찼으면 아무 데나
  team(me) { // 우리 팀이 이미 쓰는 스폰포인트. 다른 팀이 먼저 정한 자리면(동시에 정함) 빈 곳이 있는 한 안 따라감
    const T = !G.ffa && !G.practice && this.units().get(this.key(me)); if (!T) return null; const O = this.owners();
    return O.get(T.i).key === T.key || G.pads.every((p, i) => O.has(i)) ? T : null;
  },
  // ---------- 정하기 ----------
  ensure(me) { // Player.respawn (나)
    if (G.pads[me.pad]) return; const T = this.team(me); if (T) this.take(T.i, T.t); else this.take(this.any(), Date.now()); this.bots();
  },
  take(i, t) { const me = G.me, o = this.owners().get(i); me.padS = !G.ffa && !!o && o.key !== this.key(me); me.pad = i; me.padT = t; }, // padS: 다 차서 다른 팀과 같이 쓰는 자리 (sync 가 옮기지 않게)
  bots() { // 봇전: 팀(개인전은 봇)마다 남은 스폰포인트를 하나씩, 되도록 서로 멀리
    const me = G.me; if (!G.practice || !me || !G.pads[me.pad]) return; const U = new Map([[this.key(me), me.pad]]), used = [me.pad], d = (i, j) => dist3(G.pads[i], G.pads[j]);
    for (const b of G.bots) {
      const k = this.key(b); if (!U.has(k)) { const L = G.pads.map((p, i) => i).filter(i => !used.includes(i)).map(i => [i, Math.min(...used.map(j => d(i, j)))]).sort((a, c) => c[1] - a[1]), i = L.length ? L[randi(0, Math.ceil(L.length / 2) - 1)][0] : randi(0, G.pads.length - 1); used.push(i); U.set(k, i); }
      const was = b.pad; b.pad = U.get(k); b.padT = Date.now(); if (was !== b.pad) b.respawn();
    }
  },
  sync() { // G.step 0.5초마다 (온라인 팀전): 팀 스폰포인트 따라가기 · 동시에 정한 자리는 늦은 팀이 다른 곳으로
    const me = G.me; if (!me || G.phase !== 'game' || G.winCut || DEMO._in || G.ffa || me.pad < 0) return;
    const was = me.pad, T = this.team(me); if (T && (was !== T.i || me.padT !== T.t)) this.take(T.i, T.t);
    if (!G.match && !me.padS) { const O = this.owners(), o = O.get(me.pad); if (o && o.key !== this.key(me) && !G.pads.every((p, i) => O.has(i))) { me.pad = -1; this.ensure(me); } }
    if (me.pad !== was && !G.match && me.alive && !me.spectator && G.tick - me.spawnT <= 60) { SK.onDeath(me); me.effects = {}; me.st = {}; me.respawn(); } // 방금 들어왔으면 새 자리로 바로, 이미 돌아다니는 중이면 다음 부활부터
  },
};
