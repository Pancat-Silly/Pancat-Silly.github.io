// ===================== 크리스마스 눈싸움 (LemonyMEF, Bedrock) — 랜덤블록 엔진 위의 모드 (35_rmode.js) =====================
// 원작 커맨드 체인에서 읽은 규칙:
// · 로비 버튼(최소 2명) -> "크리스마스 눈싸움" -> 당신의 팀은... (레드 / 블루 번갈아 나눔) -> 팀 유리 상자(레드 30 15 0 · 블루 -30 15 0) ->
//   > 3 < > 2 < > 1 < Start (유리 상자 사라짐). 흉갑: 레드 사슬 · 블루 금 (칸에 잠김), 눈덩이 16개
// · 180초 · 점수 1000 먼저 = 승리 (둘 다면 Tie!, 시간이 다 되면 Time Over!)
// · 점령 구역 3곳(갑옷 거치대 +3.5, 반경 3): 매 틱 누가 있으면 +2, 두 팀 다 있으면 -1, 주인 팀이 있으면 -1, 1~99면 -1 ->
//   100이면 그 팀 것(점령 알림 + 엔더드래곤 날갯짓 소리, 0으로). 주인 팀은 구역마다 매초 +5. 현수막 색 = 주인 (흰 / 빨강 / 하늘)
// · 웅크리면 눈을 모음 (매 틱 +1, 10이면 눈덩이 2개, 액션바 막대 · 눈 파는 소리), 눈덩이 피해 4 + 넉백, 같은 팀은 안 맞음
// · 자연 회복 없음 (gamerule naturalregeneration false), 낙하 피해 없음, 죽어도 아이템 유지 · 팀 상자 자리에서 다시 시작
// · 로비 '서버 설정': 날씨(레버) · 맨손 피격(레버) — 호스트만 바꿀 수 있음
// · 눈덩이는 처음엔 없음: 웅크려서 모음 (게임 설명 책 "각 플레이어는 눈덩이를 모아"; 맵의 '핫바 0칸 눈덩이 16개' 반복 블록은 꺼져 있음)
// · 점령 구역: 구역 거치대가 2틱마다 18°씩 돌며 ^^3.5^±3에 치명타 파티클 2개(= 점령 범위 둘레), 현수막도 2틱마다 22.5°씩 돌아감
//   (현수막 거치대가 16칸 줄을 지나며 방향별 현수막을 복사) — 팀 고르기 끝(10.7초)부터 게임이 끝나고 로비로 갈 때까지
// · 사용자 요청: 경기 중 핫바 2칸(눈덩이 · 맨손), 눈덩이는 한 칸에 무한히 쌓임, 꾹 누르면 연속으로 던짐(holdThrow)
RMODE.add('snow', (() => {
  const D = typeof MAP_SNOW !== 'undefined' ? MAP_SNOW : null;
  const NAME = '§2§l크§c리§2스§c마§2스 §c눈§2싸§c움', TN = ['', '§c레드팀', '§b블루팀'], TS = ['', '§l§c레드팀 §r점수', '§l§b블루팀 §r점수'];
  const BOX = [null, [28, 14, -2, 32, 17, 2], [-32, 14, -2, -28, 17, 2]];
  const LEV = { rain: [-1, 5, -92], fist: [1, 5, -92] };
  const T = p => RMODE.team(p), ZN = i => ['중앙', '왼쪽', '오른쪽'][i && (T(RG.me) === 2 ? 3 - i : i)]; // an area's name as my own team sees it from its base
  const banner = i => { const a = D.areas[i]; return D.banners.find(b => b[0] === Math.floor(a[0]) && b[2] === Math.floor(a[2])) || [Math.floor(a[0]), Math.floor(a[1]) + 3, Math.floor(a[2])]; };
  const inArea = (p, i) => { const a = D.areas[i], [x, y, z] = RG.mcOf(p); return Math.hypot(x - a[0], y - (a[1] + 3.5), z - a[2]) <= 3; };
  const box = (t, id) => { const [x0, y0, z0, x1, y1, z1] = BOX[t]; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!id || x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1) RW.setM(x, y, z, id); };
  const OPT = () => RG.gs.opts, GO = 17050; // GO: the round starts (원작 19.05초 — '준비하세요' 뒤에 그냥 서 있던 2초를 뺌, 사용자 요청)
  const M = {
    id: 'snow', D, name: '크리스마스 눈싸움', lobby: D ? D.pts.lobby : [0, 4, 0], lobbyYaw: 0,
    areas: { lobby: [-50, 0, -111, 49, 35, -50], arena: [-50, 0, -49, 49, 35, 37] },
    kit: [null, null, null, 'menu_multi', 'menu_start', 'menu_rbook', null, null, null],
    keys: ['sbanner|1', 'sbanner|12', 'sbanner|15', 'glass', 'lever|south|0', 'lever|south|1'],
    botNames: ['눈사람봇', '루돌프봇', '산타봇', '트리봇', '썰매봇', '양말봇', '선물봇', '레모니봇'],
    botTip: '레드팀과 블루팀으로 나뉘어 눈덩이를 던지며 구역을 점령해요. 최소 인원 2명.',
    friendly: true, noRegen: true, feedC: ['#fff', '#ff7a7a', '#6fd3ff'], feedI: '❄', dieT: '의 눈덩이에 맞아 쓰러졌어요',
    // host options (원작 값이 기본)
    defs: { rain: 0, fist: 1, time: 3, goal: 1000, dmg: 4, rng: 1, sb0: 0, gath: 2 },
    setup() {
      rItem('snowball', { name: '눈덩이', tex: 'item/snowball', stack: 1e9, use: 'throw', proj: 'snow', holdThrow: true });
      if (!RIT.chainmail_chestplate) rItem('chainmail_chestplate', { name: '사슬 흉갑', stack: 1, armor: { slot: 1, pts: 5, tough: 0 }, dur: 240, tex: 'item/chainmail_chestplate', tier: 'chainmail' });
      rItem('menu_start', { name: '§a§l게임 시작', stack: 1, tex: 'item/emerald', menu: 'start' }); rItem('menu_rbook', { name: '§e게임 설명 & 패치노트', stack: 1, tex: 'item/written_book', glint: true, menu: 'rbook' });
      RMODE.loadOpts();
    },
    pvp: p => !!RG.gs.opts.fist, // 맨손 피격
    hotN() { const me = RG.me; return T(me) && RG.gs.ph !== 'lobby' && RG.area(me) === 'arena' ? 2 : 9; }, // 경기 중 핫바: 눈덩이 · 맨손
    bookList() { const f = b => b.pages.filter(s => s.trim()).map(s => RBTX.page(s)); return [['게임 설명', RBTX.SNOW_RULE], ['패치노트', f(D.books[1]).concat(RBTX.SNOW_WEB)]]; },
    teams(L) { const team = {}; L.forEach((p, i) => team[p.id] = i % 2 ? 2 : 1); return { team, sc: [0, 0, 0], cap: D.areas.map(() => ({ c: 0, o: 0, h: 0 })), end: 0, why: '' }; },
    onPhase(ph, prev, fresh) {
      const gs = RG.gs;
      if (ph === 'intro') { for (const p of RMODE.mine()) { if (!T(p)) continue; p.clearInv(); p.clearEff(); p.hp = 20; p.mode = 'adventure'; } box(1, RBLK.K('glass')); box(2, RBLK.K('glass')); this.banners(); }
      if (ph === 'game') { box(1, 0); box(2, 0); }
      if (ph === 'end') RUI.actionbar('§a남은 시간 §c' + (gs.why === 'time' ? 'Time Over!' : gs.why === 'tie' ? 'Tie!' : 'Game Over!'));
      if (ph === 'lobby') { box(1, 0); box(2, 0); this.banners(); }
    },
    // the area banners are drawn by draw() (they turn), so their blocks stay empty
    banners() { D.areas.forEach((a, i) => { const b = banner(i); if (RW.getM(b[0], b[1], b[2])) RW.setM(b[0], b[1], b[2], 0); }); },
    // turning: from the end of the team pick until the round's tp back to the lobby (the chain sets / clears its redstone block)
    spinning() { const gs = RG.gs, el = RG.hostNow() - gs.t; return gs.ph === 'game' || (gs.ph === 'intro' && el >= 10700) || (gs.ph === 'end' && el < 3050); },
    draw(b) {
      const gs = RG.gs, rot = this.spinning() ? Math.floor(RG.tick / 2) % 16 : 0, n = v => v / 16;
      D.areas.forEach((a, i) => { const o = gs.ph === 'lobby' || !gs.cap ? 0 : gs.cap[i].o, bp = banner(i), P = RW.P(bp[0] + .5, bp[1], bp[2] + .5);
        const W = RBLK.WOOL[[15, 1, 12][o]] || 'white', pole = RBLK.tiles6('oak_planks'), flag = RBLK.tiles6(W + '_wool');
        let m = M4.T(M4.id(), P.x, P.y, P.z); m = M4.RY(m, -rot * Math.PI / 8); // Bedrock ground_sign_direction steps (22.5°)
        for (const q of [[n(7), 0, n(7), n(9), n(30), n(9), pole], [n(-2), n(28), n(7), n(18), n(30), n(9), pole], [n(-2), n(4), n(9), n(18), n(28), n(10), flag]]) RR.boxT(b, m, q[0] - .5, q[1], q[2] - .5, q[3] - .5, q[4], q[5] - .5, q[6]); });
    },
    phaseTick(el) {
      const gs = RG.gs, me = RG.me, mt = T(me), O = gs.opts, S = RMODE.snd.bind(RMODE), ti = RMODE.ti.bind(RMODE);
      if (RG.tick % 40 === 0) for (const k in LEV) { const id = RBLK.K('lever|south|' + (O[k] ? 1 : 0)); if (id && RW.getM(...LEV[k]) !== id) RW.setM(...LEV[k], id); } // the settings levers follow the host's options
      if (O.rain && RG.tick % 2 === 0 && RG.parts.length < 900) for (let i = 0; i < 6; i++) RG.parts.push({ x: me.x + rand(-14, 14), y: me.y + rand(6, 14), z: me.z + rand(-14, 14), vx: rand(-.01, .01), vy: -.12, vz: rand(-.01, .01), life: 90, s: .05, col: [1, 1, 1], g: 0 }); // 날씨: 눈이 내림
      // the area stands turn 18° every 2 ticks with a crit particle 3 blocks in front and behind, 3.5 up: a ring = the capture range
      if (this.spinning() && RG.tick % 2 === 0 && RG.tick !== this._pt) { this._pt = RG.tick; const yw = (RG.tick / 2) * 18 * Math.PI / 180;
        for (const a of D.areas) for (const f of [3, -3]) { const P = RW.P(a[0] - Math.sin(yw) * f, a[1] + 3.5, a[2] + Math.cos(yw) * f); if (RR.fxOk(P.x, P.y, P.z)) RG.parts.push({ x: P.x, y: P.y, z: P.z, vx: rand(-.04, .04), vy: rand(0, .06), vz: rand(-.04, .04), life: randi(8, 14), s: .06, col: [1, 1, 1], g: .004 }); } }
      if (gs.ph === 'intro') {
        // the start chain (ms from the button), title times as the commands set them
        const L = [
          [50, () => RUI.chat('§a웅크리고 있으면 눈덩이가 모입니다!')],
          [2150, () => { S('dig.chain'); ti('§2§l크§c리§2스§c마§2스      §r', '', [0, 40, 20]); }],
          [2650, () => { S('dig.chain'); ti(NAME, '', [0, 40, 20]); }],
          [4150, () => { S('random.levelup'); ti(NAME, 'By. LemonyMEF', [0, 30, 30]); }],
          [7150, () => ti('당신의 팀은...', '', [30, 60, 0])],
        ];
        for (let i = 0; i < 12; i++) L.push([8150 + i * 200, () => { S('note.hat'); ti('당신의 팀은...', TN[i % 2 ? 2 : 1], [0, 60, 20]); }]);
        L.push([10550, () => { S('note.pling', 1.5, 2); ti('당신의 팀은...', TN[mt] || '', [0, 60, 20]); for (const t of [1, 2]) RUI.chat(TN[t] + '§r: ' + RG.players().filter(p => T(p) === t).map(p => p.name).join(', ')); }]);
        L.push([11650, () => { for (const p of RMODE.mine()) { const t = T(p); if (!t) continue; RG.tp(p, D.pts[t === 1 ? 'red' : 'blue'], t === 1 ? 90 : -90); p.armor[1] = { id: t === 1 ? 'chainmail_chestplate' : 'golden_chestplate', n: 1 }; if (O.sb0) p.give({ id: 'snowball', n: O.sb0 }); } }, 1]);
        L.push([11750, () => { if (mt) S('portal.trigger'); }]);
        L.push([12750, () => { ti('준비하세요', '곧 시작합니다!', [0, 60, 20]); S('random.click'); }]);
        for (const [t, tt, pi] of [[GO - 3000, '§a>   3   <', 2], [GO - 2000, '§6>  2  <', 1.5], [GO - 1000, '§c> 1 <', 1]]) L.push([t, () => { ti(tt, '', [0, 60, 20]); S('note.harp', pi, 2); }]);
        RMODE.seq(el, L, 'i');
        return;
      }
      if (gs.ph === 'game') {
        RMODE.seq(el, [[0, () => { ti('§bStart', '', [0, 60, 20]); S('random.explode'); }]], 'g');
        if (!me.sh || me.sh < 2) RUI.actionbar('§a남은 시간 §r' + RMODE.mmss(gs.end - RG.hostNow()));
        // captured: message + wings (heard map-wide), banner colour
        const own = (gs.cap || []).map(c => c.o); if (this._own) own.forEach((o, i) => { if (!o || o === this._own[i]) return; RMODE.note('🚩 <b style="color:' + this.feedC[o] + '">' + ['', '레드팀', '블루팀'][o] + '</b><i>›</i>' + ZN(i) + ' 구역 점령'); S('mob.enderdragon.flap'); }); // (원작은 채팅 '점령지역의 한 구역이 점령당했습니다!')
        this._own = own;
        return;
      }
      if (gs.ph === 'end') {
        const TE = [0, 60, 20], why = gs.why;
        RMODE.seq(el, [
          [50, () => { ti(why === 'time' ? '§cTime Over!' : why === 'tie' ? '§cTie!' : '§cGame Over!', '', TE); S('block.bell.hit'); }],
          [3050, () => { for (const p of RMODE.mine()) { if (p.spectator) continue; RG.toSpawn(p); p.clearInv(); p.clearEff(); p.mode = 'adventure'; } }, 1],
          [3050, () => ti(why === 'time' ? '§c시간이 다 되었습니다.' : why === 'tie' ? '§6무승부' : gs.win === 1 ? '§c레드팀이 승리했습니다!' : '§b블루팀이 승리했습니다!', '', TE)],
        ], 'e');
      }
      if (gs.ph === 'lobby') this._own = undefined;
    },
    hostTick(el) {
      const gs = RG.gs, now = Date.now();
      switch (gs.ph) {
        case 'intro': if (el >= GO) RG.setPh('game', { end: now + (OPT().time || 3) * 60000 }); break; // §bStart
        case 'game': {
          const L = RG.players().filter(p => !p.spectator && p.alive !== false && T(p) && RG.area(p) === 'arena');
          gs.cap.forEach((C, i) => {
            const here = new Set(L.filter(p => inArea(p, i)).map(T)); C.h = (here.has(1) ? 1 : 0) | (here.has(2) ? 2 : 0); // who stands there (scoreboard · bots)
            if (here.size) C.c += 2; if (here.size > 1) C.c -= 1; if (C.o && here.has(C.o)) C.c -= 1; if (C.c >= 1 && C.c <= 99) C.c -= 1; C.c = Math.max(0, C.c);
            if (C.c >= 100) { const t = here.has(2) && C.o !== 2 ? 2 : here.has(1) && C.o !== 1 ? 1 : C.o; C.o = t; C.c = 0; }
          });
          const sec = Math.floor((el - 50) / 1000); if (sec > 0 && sec !== this._sec) { this._sec = sec; for (const C of gs.cap) if (C.o) gs.sc[C.o] += 5; } // +5 a second from 1 s after Start
          const r = gs.sc[1] >= (OPT().goal || 1000), b = gs.sc[2] >= (OPT().goal || 1000);
          if (r && b) RG.setPh('end', { win: 0, why: 'tie' }); else if (r) RG.setPh('end', { win: 1, why: 'score' }); else if (b) RG.setPh('end', { win: 2, why: 'score' });
          else if (now >= gs.end) RG.setPh('end', { win: 0, why: 'time' }); // Time Over = no winner (the chain's order: time first, scores override)
          if (gs.ph === 'game') { const A = RG.players(); if (!A.some(p => T(p) === 1)) RG.setPh('end', { win: 2, why: 'left' }); else if (!A.some(p => T(p) === 2)) RG.setPh('end', { win: 1, why: 'left' }); }
          break;
        }
        case 'end': if (el >= 5100) RG.setPh('lobby', { team: {}, win: null }); break; // start button back 5.1 s later
      }
    },
    areaRules(p, a) {
      const gs = RG.gs, t = T(p);
      if (a === 'lobby') { p.fire = 0; if (p.mode === 'survival') p.mode = 'adventure'; p.hp = Math.max(p.hp, 20); }
      if (gs.ph === 'lobby' && a === 'arena') RG.toSpawn(p);
      if (gs.ph === 'game' && t && a === 'arena') {
        // gather snow: sneak (on the ground) -> +1 a tick, 2 snowballs at 10
        if (p.sneaking && p.onGround) { p.sh = (p.sh || 0) + 1; if (p.sh % 2 === 0 && p.sh >= 2) { if (p === RG.me) { RUI.actionbar('§a눈 모으는 중 ' + '■'.repeat(p.sh / 2) + '§7' + '■'.repeat(5 - p.sh / 2) + (p.sh >= 10 ? ' §e눈덩이 +' + (OPT().gath || 2) : '')); RMODE.snd('dig.snow'); } } // the dig sound plays to the sneaking player only
          if (p.sh >= 10) { p.sh = 0; p.give({ id: 'snowball', n: OPT().gath || 2 }); } }
        else p.sh = 0;
        // 눈덩이는 핫바 첫 칸 하나에 다 모음 (핫바 2칸 · 무한 스택)
        let sb = 0; for (let i = 0; i < p.inv.length; i++) { const q = p.inv[i]; if (q && q.id === 'snowball' && i) { sb += q.n; p.inv[i] = null; } } if (sb) { const q = p.inv[0]; if (q && q.id === 'snowball') q.n += sb; else { const old = q; p.inv[0] = { id: 'snowball', n: sb }; if (old) p.give(old); } }
        if (RG.tick % 20 === 0 && !p.armor[1]) p.armor[1] = { id: t === 1 ? 'chainmail_chestplate' : 'golden_chestplate', n: 1 }; // item_lock: lock_in_slot
      }
    },
    respawn(p) { const t = T(p); if (t && RG.gs.ph !== 'lobby') RG.tp(p, D.pts[t === 1 ? 'red' : 'blue'], t === 1 ? 90 : -90); else RG.toSpawn(p); },
    // a snowball hit somebody (the thrower's client decides): 4 damage + knockback, not on your own team
    projHit(o, q) {
      if (o.kind !== 'snow' || RG.gs.ph !== 'game') return; const by = RG.byId(o.by); if (!by || RG.area(q) !== 'arena') return;
      if (T(by) && T(by) === T(q)) return; RG.hit(q, OPT().dmg || 4, { type: 'snow', by: o.by, kx: o.vx, kz: o.vz, from: { x: o.x - o.vx * 3, z: o.z - o.vz * 3 } });
    },
    interact(x, y, z, B) {
      const k = RB_KEYS[RW.getM(x, y, z)] || '';
      if (k.startsWith('lectern')) { const B2 = this.bookList(); RUI.open('book', { p: 0, pages: B2[x > 0 ? 0 : 1][1] }); return true; }
      if (x === 0 && y === 4 && z === -67) { RG.useBlock(x, y, z, RG.me); RMODE.askStart(); return true; }
      for (const n in LEV) { const [lx, ly, lz] = LEV[n]; if (x !== lx || y !== ly || z !== lz) continue;
        if (RG.gs.ph !== 'lobby') { RUI.chat('§7게임 중에는 바꿀 수 없어요'); return true; }
        if (!RG.isHost()) { RUI.chat('§c호스트만 바꿀 수 있어요'); RAU.play('anvil_land', 1, true); return true; }
        this.setOpt(n); return true; }
      return false;
    },
    // a server setting changed (lobby lever or Esc menu -> 호스트 설정): the lever follows, everyone gets the title
    setOpt(n) {
        RG.gs.opts[n] = RG.gs.opts[n] ? 0 : 1; RMODE.saveOpts(); RG.useBlock(...LEV[n], RG.me); RMODE.ti(n === 'rain' ? '날씨' : '맨손 피격', RG.gs.opts[n] ? '§a켜짐' : '§c꺼짐', [0, 20, 10]); RMODE.snd(RG.gs.opts[n] ? 'tile.piston.in' : 'tile.piston.out');
        RMODE.emit({ t: 'opt', n, v: RG.gs.opts[n] });
    },
    onEvent(ev) { if (ev.t === 'opt' && !RG.isHost()) RMODE.ti(ev.n === 'rain' ? '날씨' : '맨손 피격', ev.v ? '§a켜짐' : '§c꺼짐', [0, 20, 10]); },
    tag(p) { const t = T(p), ph = RG.gs.ph; return t && ph !== 'lobby' && ph !== 'intro' ? { c: this.feedC[t], pre: '' } : null; }, // name tags / player list in the team colour
    // ---------- intro cutscene: a flight over the arena with the title -> everybody in a row in a snowy field, then each team to its side ----------
    sceneOn: el => el >= 350 && el < 11650,
    fades: ph => ph === 'intro' ? [[350, 350], [7050, 400], [11650, 450]] : ph === 'end' ? [[3050, 450]] : [],
    scene(el, asp) {
      if (el < 7050) { const t = el / 1000, a = .5 + t * .13, C = RW.P(0, 7, 0), r = 27 - t * .9; return RMODE.aim({ x: C.x + Math.sin(a) * r * 1.2, y: C.y + 15 - t * .7, z: C.z + Math.cos(a) * r }, C, { tags: [] }); }
      const Y = RMODE.STAGE, A = RMODE.actors(asp), w = A.length ? A[0].slot.w : 0, go = RMODE.ease((el - 10550) / 600), done = el >= 10550, cnt = [0, 0, 0], N = t => A.filter(e => e.team === t).length, per = asp < 1 ? 2 : 4;
      for (const e of A) { const t = e.team, i = cnt[t]++, r = Math.floor(i / per), c = i % per, sx = (t === 1 ? -1 : 1) * (1.3 + c * 1.25); e.x = lerp(e.slot.x, sx, go); e.z = lerp(-e.slot.r * 1.2, -r * 1.3, go); e.y = Y; e.yaw = go > .02 && go < .9 ? (t === 1 ? Math.PI / 2 : -Math.PI / 2) * (e.slot.x < sx ? -1 : 1) * (t === 1 ? 1 : -1) : 0; e.heldId = done ? 'snowball' : ''; e.armorIds = done ? ['', t === 1 ? 'chainmail_chestplate' : 'golden_chestplate', '', ''] : []; }
      const side = Math.min(per, Math.max(N(1), N(2), 1)), w2 = (1.3 + (side - 1) * 1.25) * 2, t0 = RMODE.ease((el - 7050) / 3400), dz = lerp(RMODE.fit(w + .6, asp) + lerp(3, .6, t0), RMODE.fit(w2 + .8, asp) + 1, go), spin = clamp(Math.floor((el - 8150) / 200), -1, 11);
      return RMODE.aim({ x: lerp(-2.5, .4, t0) * (1 - go), y: Y + lerp(2.6, 1.9, t0), z: dz }, { x: 0, y: Y + 1.7, z: 0 }, { sky: [.06, .09, .2], tags: A.map(e => ({ x: e.x, y: e.y + 2.1, z: e.z, t: e.name, c: done ? this.feedC[e.team] : '' })), draw: (b, al, actor) => {
        const T6 = n => RBLK.tiles6(n), snow = T6('snow'), log = T6('oak_log'), leaf = T6('oak_leaves'), lamp = T6('shroomlight'), wool = [null, T6('red_wool'), T6('light_blue_wool')], hw = Math.ceil(Math.max(w, w2) / 2 + 10), R = done ? 3 : spin < 0 ? 0 : spin % 2 ? 2 : 1; // which side is lit: red / blue in turn with the roulette, both at the end
        for (let x = -hw; x < hw; x++) for (let z = -9; z < 8; z++) { const t = x < 0 ? 1 : 2, on = R & t, g = .62 + .12 * Math.cos(x * .5) * Math.cos(z * .6), c = !on ? [g * .8, g * .88, g] : t === 1 ? [g * 1.25, g * .62, g * .62] : [g * .5, g * .88, g * 1.3]; RR.boxT(b, null, x, Y - 1, z, x + 1, Y, z + 1, snow, c); }
        for (const [tx, tz, h] of [[-8.5, -6, 5], [-4.5, -7.5, 6], [4, -7.5, 5], [8.2, -5.8, 6], [0, -8.4, 4], [-12, -4, 6], [12, -4.4, 5]]) { RR.boxT(b, null, tx - .25, Y, tz - .25, tx + .25, Y + 1, tz + .25, log); for (let i = 0; i < h; i++) { const s = (h - i) / h * 1.7 + .2, y = Y + .9 + i * .75; RR.boxT(b, null, tx - s, y, tz - s, tx + s, y + .6, tz + s, leaf, [.45, .75, .5]); RR.boxT(b, null, tx - s * .9, y + .6, tz - s * .9, tx + s * .9, y + .72, tz + s * .9, snow); } const top = Y + .9 + h * .75; b.box(null, tx - .2, top, tz - .2, tx + .2, top + .4, tz + .2, [1, .85, .3]); }
        for (const t of [1, 2]) { const x = t === 1 ? -5.5 : 5.5, q = R & t ? 1 : .45; RR.boxT(b, null, x - .12, Y, -3.4, x + .12, Y + 4, -3.2, T6('oak_planks')); for (let i = 0; i < 3; i++) RR.boxT(b, null, x - .75, Y + 1.9 + i * .65, -3.2, x + .75, Y + 2.55 + i * .65, -3.1, wool[t], [q, q, q]); } // team banners
        for (const x of [-2.5, 2.5]) { RR.boxT(b, null, x - .1, Y, -4.6, x + .1, Y + 1.6, -4.4, T6('oak_planks')); RR.boxT(b, null, x - .25, Y + 1.6, -4.75, x + .25, Y + 2.1, -4.25, lamp, [1.1, 1.05, .9]); }
        for (let i = 0; i < 170; i++) { const r = k => RTEX.hash(i, k, 5), y = 7 - ((r(1) * 7 + el / 1000 * (.9 + r(2) * .7)) % 7); b.cube((r(3) - .5) * 20 + Math.sin(el / 900 + i) * .3, Y + y, r(4) * 14 - 7, .03, [1, 1, 1]); } // falling snow
        for (const e of A) actor(e);
      } });
    },
    side() {
      const gs = RG.gs, L = RG.players(), O = gs.opts;
      if (gs.ph !== 'game' && gs.ph !== 'end') return RMODE.side(NAME, [['서버 인원', L.length], ['날씨', O.rain ? '§a켜짐' : '§c꺼짐'], ['맨손 피격', O.fist ? '§a켜짐' : '§c꺼짐']]);
      // 구역마다 한 줄: 이름(우리 팀이 보는 방향) · 지금 주인 · 점령 진행 막대
      const me = T(RG.me) || 1, ord = me === 2 ? [2, 0, 1] : [1, 0, 2], CO = ['#e8e8e8', '#ff6b6b', '#5fcfff'], ON = ['중립', '레드', '블루'];
      const z = ord.map((i, k) => { const C = (gs.cap || [])[i] || { c: 0, o: 0, h: 0 }, h = C.h | 0, who = h === 3 ? 0 : h && h !== C.o ? h : 0, pc = Math.min(100, Math.floor(C.c / 5) * 5);
        const st = h === 3 ? '<span style="color:#ffd75e">⚔ 경합 중</span>' : who ? '<span style="color:' + CO[who] + '">' + ON[who] + ' 점령 중 ' + pc + '%</span>' : '<b style="color:' + CO[C.o] + '">' + (C.o ? '■ ' + ON[C.o] + ' 점령' : '□ 중립') + '</b>';
        return '<div class="rmz"><p><span>' + ZN(i) + '</span>' + st + '</p><u style="background:' + (C.o ? CO[C.o] + '88' : 'rgba(255,255,255,.18)') + '"><i style="width:' + pc + '%;background:' + (who ? CO[who] : '#ffd75e') + '"></i></u></div>'; }).join('');
      return RMODE.side(NAME, [[TS[1], gs.sc[1]], [TS[2], gs.sc[2]], ...(O.goal !== 1000 ? [['목표 점수', O.goal]] : []), ['남은 시간', RMODE.mmss(gs.end - RG.hostNow())]]) + z;
    },
    menu: {
      main({ B }) {
        const me = RG.me; let h = '';
        h += B('게임으로 돌아가기', () => this.pause(false), 'full');
        h += B('게임 시작', () => { this.pause(false); RMODE.askStart(); }, RG.gs.ph === 'lobby' ? '' : 'dis', '최소 인원 2명 · 혼자면 봇 수를 골라요');
        h += B(me.spectator ? '관전 끝내기' : '관전하기', () => { this.pause(false); this.spec(!me.spectator); }, me.spectator ? 'on' : '', '날아다니며 경기를 봐요');
        h += B('게임 설명 & 패치노트', () => this.menuTo(() => RMODE.books()));
        h += B('시점: ' + ['1인칭', '3인칭 (뒤)', '3인칭 (앞)'][RR.third | 0], () => { RR.third = (RR.third + 1) % 3; this.menuDraw(); });
        h += B('설정...', () => this.menuGo('set'));
        h += RMODE.hostBtn(this, B, '눈덩이 위력 · 시작 눈덩이 · 시간 · 목표 점수 · 날씨 · 봇 난이도');
        if (SITE.inFrame) h += B('§c게임 끄고 바탕화면으로', () => { RAU.stopBgm(); SITE.toParent({ t: 'close' }); }, 'full');
        return h;
      },
      host(m) {
        const { B, O, host } = m, opt = (n, label, tip) => B(label + ': ' + (O[n] ? '§a켜짐' : '§c꺼짐'), () => { if (!host) return; if (RG.gs.ph !== 'lobby') { this.chat('§7게임 중에는 바꿀 수 없어요'); return; } M.setOpt(n); this.menuDraw(); }, (O[n] ? 'on' : '') + (host && RG.gs.ph === 'lobby' ? '' : ' dis'), tip);
        return RMODE.hostPage(this, m, opt('rain', '날씨', '켜면 눈이 내려요 (로비의 레버와 같아요)') + opt('fist', '맨손 피격', '켜면 맨손으로도 상대를 때릴 수 있어요 (로비의 레버와 같아요)')
          + RMODE.optRow(this, m, 'dmg', '눈덩이 위력', [[2, '약함 (2)'], [4, '보통 (4)'], [7, '강함 (7)'], [10, '아주 강함 (10)'], [20, '한 방 (20)']], '맞으면 받는 피해 (체력 20) · 원작은 4')
          + RMODE.optRow(this, m, 'rng', '눈덩이 거리', [[.6, '아주 짧게'], [.8, '짧게'], [1, '보통 (마인크래프트)'], [1.25, '멀리']], '던지는 힘 · 보통은 마인크래프트와 똑같아요')
          + RMODE.optRow(this, m, 'sb0', '시작 눈덩이', [0, 8, 16, 32, 64].map(n => [n, n ? n + '개' : '없음']), '원작은 없음 (웅크려서 모으기)')
          + RMODE.optRow(this, m, 'gath', '한 번에 모으는 눈덩이', [1, 2, 4, 8].map(n => [n, n + '개']), '원작은 2개')
          + RMODE.optRow(this, m, 'time', '제한 시간', [1, 2, 3, 4, 5, 7, 10].map(n => [n, n + '분']), '원작은 3분')
          + RMODE.optRow(this, m, 'goal', '목표 점수', [300, 500, 1000, 1500, 2000].map(n => [n, n + '점']), '먼저 모으면 승리 · 원작은 1000점'));
      },
    },
    // ---------- bots: every team spreads over the three areas (zones()), walks there by RNAV, throws while moving, gathers when out of snowballs ----------
    // one area per bot, once a second: near + not ours / contested first, less when teammates (people too) are already on it, so left and right aren't abandoned
    zones(t) {
      const c = this._zn || (this._zn = {}); if (c[t] && c[t].t > RG.tick - 20 && c[t].t <= RG.tick && c[t].g === RG.gs.t) return c[t].m;
      const old = c[t] && c[t].g === RG.gs.t ? c[t].m : {}, m = {}, cap = RG.gs.cap || [], load = D.areas.map(() => 0), all = RG.players().filter(p => T(p) === t && !p.spectator && p.alive !== false), B = all.filter(p => RG.bots.includes(p));
      for (const p of all) if (!B.includes(p)) D.areas.forEach((a, i) => { if (inArea(p, i)) load[i]++; });
      const want = D.areas.map((a, i) => { const C = cap[i] || { o: 0, h: 0 }, foe = (C.h | 0) & (t === 1 ? 2 : 1); return C.o !== t ? 20 : foe ? 24 : 0; });
      const sc = (p, i) => { const a = D.areas[i], P = RW.P(a[0], a[1] + 3, a[2]); return Math.hypot(P.x - p.x, P.z - p.z) * .5 + load[i] * 15 - want[i] - (old[p.id] === i ? 9 : 0); };
      const L = B.slice(); while (L.length) { let bi = 0, bz = 0, bs = 1e9; L.forEach((p, k) => D.areas.forEach((a, i) => { const s = sc(p, i); if (s < bs) { bs = s; bi = k; bz = i; } })); m[L[bi].id] = bz; load[bz]++; L.splice(bi, 1); }
      c[t] = { t: RG.tick, g: RG.gs.t, m }; return m;
    },
    bot(b, I, A, L) {
      const t = T(b); if (!t || RG.gs.ph !== 'game') return; const now = RG.tick;
      const balls = b.count('snowball'), bi = b.inv.findIndex(s => s && s.id === 'snowball'); if (bi >= 0) RBOT.hold(b, bi);
      const zi = this.zones(t)[b.id] || 0, a = D.areas[zi], c = RW.P(a[0], a[1] + 3, a[2]), inz = inArea(b, zi);
      const en = RG.players().filter(p => p !== b && !p.spectator && p.alive !== false && T(p) && T(p) !== t && RG.area(p) === 'arena');
      let tg = null, bd = 1e9, bs = 1e9; for (const p of en) { const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z); if (d > 22) continue; const s = d - (inArea(p, zi) ? 7 : 0) - (A.tg === p.id ? 3 : 0); if (s < bs && RBOT.los(b, p)) { bs = s; bd = d; tg = p; } } A.tg = tg ? tg.id : null;
      // aim + throw (also while walking: A.face keeps the eyes on the enemy)
      if (tg && balls > 0 && (bd < 15 || inz)) {
        const tt = bd / (1.4 * (RG.gs.opts.rng || 1)), lead = tt * (L.turn > .9 ? 1 : .6), px = tg.x + (tg.x - tg.px) * lead, pz = tg.z + (tg.z - tg.pz) * lead, drop = .5 * .03 * tt * tt, err = (1 - L.turn) * .25;
        RMODE.look(b, px + rand(-err, err) * bd * .1, tg.y + 1.2 + drop, pz + rand(-err, err) * bd * .1, L.turn * 1.5); A.face = b.yaw;
        const off = Math.abs(wrapA(Math.atan2(-(px - b.x), pz - b.z) - b.yaw)); if (!(A.thT > now) && off < .25) { A.thT = now + Math.round(randi(5, 9) * L.atk); const s = b.inv[bi]; RG.throwProj(b, 'snow'); s.n--; if (!s.n) b.inv[bi] = null; b.swingAnim(); }
      } else if (tg && bd < 3 && RG.gs.opts.fist) { RMODE.look(b, tg.x, tg.y + 1, tg.z, 1); A.face = b.yaw; if (b.atkCd <= 0) { b.tryAttack(tg); b.atkCd = Math.round(randi(6, 11) * L.atk); } }
      // out of snowballs: sneak until there are a few again (more when it's quiet); on the way to the area only when really empty
      if (!balls) A.gath = true; else if (balls >= (tg ? 4 : inz ? 12 : 6)) A.gath = false; else if (inz && !tg && balls < 8) A.gath = true;
      if (A.gath && b.onGround) { A.nav = null; I.sneak = true; if (tg && bd < 14) I.s = Math.sin((now + A.off * 9) / 12) > 0 ? .8 : -.8; return; }
      const r = RNAV.to(b, I, A, 'z' + zi, (x, y, z) => { const q = RW.mc(x, y, z); return Math.hypot(q[0] + .5 - a[0], q[1] - a[1] - 3.5, q[2] + .5 - a[2]) < 2.3; }, { h: (x, y, z) => Math.hypot(x - c.x, (y - c.y) * 1.5, z - c.z), every: 80 });
      if (r === 'there') { // hold the area: sidestep around its middle
        const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz); if (!(A.sd > now)) { A.sd = now + randi(12, 30); A.sw = Math.random() < .5 ? 1 : -1; }
        if (d > 1.9) RNAV.walk(b, I, A, dx, dz, .7); else if (tg) RNAV.walk(b, I, A, -dz * A.sw + dx * .3, dx * A.sw + dz * .3, .8); else { if (Math.random() < .05) A.ly = rand(-Math.PI, Math.PI); if (A.ly !== undefined) b.yaw = lerpA(b.yaw, A.ly, .12); }
        if (b.hx && tg) I.jump = true;
      }
      if (A.face !== undefined && A.face !== null && I.f < .7) I.sprint = false;
    },
  };
  return D ? M : null;
})());
