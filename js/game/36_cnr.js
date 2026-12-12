// ===================== 경찰과 도둑 V1.1 (LemonyMEF, Bedrock) — 랜덤블록 엔진 위의 모드 (35_rmode.js) =====================
// 원작 커맨드 체인에서 읽은 규칙 (1.1 벨런스 패치 월드):
// · 로비 버튼(최소 2명) -> 맵 로딩중 -> 선택된 맵은... (맵 1~6 중 랜덤; 원작 1.1은 1~5만 뽑지만 사용자 요청으로 6도) -> 당신의 직업은...
// · 경찰 수: 2~5명 1 · 6~9명 2 · 10~15명 3 · 16~20명 4 · 그 이상 5. 수갑(검): 2~5명 다이아 · 6~15명 철 · 16명~ 돌
// · 도둑이 먼저 맵 위(80 50 30)로 떨어지고 "경찰이온다" 뒤에 경찰이 떨어짐 (낙하 피해 없음), 그때 아이템: 경찰 수갑 + 공중부양 16 + 전자발찌 1,
//   도둑 돌 곡괭이(금 블록만 캠) + 전파마비 1 + 도망쳐라! 1 (아이템 우클릭 = 사용, 0.8초 공용 쿨타임)
// · 효과(매초): 모두 포화 · 경찰 재생 100 + 신속 (5명 이하 II, 그 위 I) · 도둑 성급함 II + 나약함 II + 재생 I · 로비 나약함 100
// · 금고: 금 블록(금고 갑옷 거치대 +3)을 캐면 남은 금고 -1, 55틱 뒤 다시 생김 (12개 다 털리면 도둑 승리)
// · 감옥: 도둑은 죽으면 감옥(스폰 거치대 +3)에서 다시 시작. 석재 벽돌(모든 종류) 위 = 감옥. 도둑이 모두 감옥이면 경찰 승리,
//   경찰이 석재 벽돌을 밟으면 80 50 30으로 보냄. 감옥 철문은 밖의 버튼으로만 열림
// · 3분이 지나면 Time Over -> 원작 체인대로 경찰 승리 (원작 규칙 책에는 도둑 승리라고 쓰여 있어서, 다시 쓴 책 RBTX.CNR_RULE에는 실제대로 경찰 승리로 적음)
// 맵 아이콘·커스텀 텍스처(mef:team*)는 쓰지 않음 (사용자 요청): 능력 아이템은 바닐라 아이템 그림
RMODE.add('cnr', (() => {
  const D = typeof MAP_CNR !== 'undefined' ? MAP_CNR : null; if (D) for (const m of D.maps) m.name = RBTX.MAP[m.name] || m.name;
  const JAILB = new Set(['stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks']); // detect stonebrick -1 (any data)
  const LOAD = ['§6도둑들이 탈옥하는 중...', '§6경찰들이 출동하는 중...', '§6경찰들이 근무 중에 딴짓하는 중...', '§6금고를 닦는 중...', '§6LemonyMEF가 커맨드를 짜는 중...', '§6도둑이 곡괭이를 챙기는 중...', '§6경찰들이 장비를 챙기는 중...', '§6경찰들이 수갑을 챙기는 중...', '§6도둑들이 계획을 세우는 중...', '§6맵을 불러오는 중...'];
  const ABTXT = '§l특수 능력 설명§r\n§b경찰§r\n[1] 전자발찌: 모든 도둑이 느려지고(3초) 모든 경찰이 신속(5초)을 얻어요\n[2] 공중부양: 1초 동안 공중으로 떠올라요\n§6도둑§r\n[1] 도망쳐라!: 신속(2초)을 얻어요\n[2] 전파마비: 모든 경찰을 1.5초 동안 마비시켜요';
  const COPS = n => n <= 5 ? 1 : n <= 9 ? 2 : n <= 15 ? 3 : n <= 20 ? 4 : 5;
  const SWORD = n => n <= 5 ? 'diamond_sword' : n <= 15 ? 'iron_sword' : 'stone_sword';
  const T = p => RMODE.team(p); // 1 경찰 · 2 도둑
  const OPT = () => RG.gs.opts, TM = () => (OPT().time || 3) * 60000; // host options (M.defs); one round lasts TM
  const REV = () => RG.gs.pick ? 7000 : 9950; // intro: the map is revealed (a map the host picked skips the roulette)
  const TOUR = 2; // s per stop of the camera over the map (vault, jail)
  const COPT = 7400; // the cops drop 7.4 s after the thieves (경찰이온다)
  const mapOf = () => D.maps.find(m => m.n === RG.gs.map) || D.maps[0];
  const fl = a => a.map(Math.floor);
  const goldAt = () => { const v = fl(mapOf().vault); return [v[0], v[1] + 3, v[2]]; };
  const jailPt = () => { const j = mapOf().jail; return [j[0], j[1] + 3, j[2]]; };
  const onBrick = p => JAILB.has(RMODE.standOn(p)); // the map's own check (right under the feet)
  // in jail = the first solid block below (up to 3) is a jail brick, so jumping in there doesn't count as being out for a moment
  const jailed = p => { const [x, y, z] = RG.mcOf(p).map((v, i) => i === 1 ? Math.floor(v - .5) : Math.floor(v)); for (let d = 0; d < 3; d++) { const id = RW.getM(x, y - d, z); if (id && BL[id].solid) return JAILB.has(RB_KEYS[id]); } return false; };
  const M = {
    id: 'cnr', D, name: '경찰과 도둑', lobby: D ? D.pts.lobby : [0, 5, 0], lobbyYaw: 0,
    areas: { lobby: [-26, 0, -18, 0, 20, 30], arena: [50, 0, -6, 118, 66, 70] },
    kit: [null, null, null, 'menu_multi', 'menu_start', 'menu_rbook', null, null, null],
    keys: ['gold_block'],
    botNames: ['도둑봇', '경찰봇', '금고봇', '수갑봇', '탈옥봇', '순찰봇', '레모니봇', '곡괭이봇'],
    botTip: '경찰과 도둑으로 나뉘어요 (5명 이하면 경찰 1명). 최소 인원 2명.',
    // host options: map 0 = random, sword '' = by the number of cops (original), cops 0 = by the number of players (original)
    defs: { map: 0, sword: '', cops: 0, time: 3, gold: 12, abil: 1 },
    setup() {
      // ability items (vanilla item art; the map's own icons are not used)
      rItem('cnr_lev', { name: '§b공중부양', tex: 'item/feather', mode: 'lev' }); rItem('cnr_band', { name: '§b전자발찌', tex: 'item/chain', mode: 'band' });
      rItem('cnr_jam', { name: '§6전파마비', tex: 'item/redstone', mode: 'jam' }); rItem('cnr_run', { name: '§6도망쳐라!', tex: 'item/sugar', mode: 'run' });
      rItem('menu_start', { name: '§a§l게임 시작', stack: 1, tex: 'item/emerald', menu: 'start' }); rItem('menu_rbook', { name: '§e게임 규칙 & 정보', stack: 1, tex: 'item/written_book', glint: true, menu: 'rbook' });
      RMODE.loadOpts();
    },
    pvp: p => true, feedC: ['#fff', '#7fd4ff', '#ffb04a'], feedI: '🔗', dieT: '에게 잡혔어요 · 감옥',
    canEdit(x, y, z, me) { const g = goldAt(); return RG.gs.ph === 'game' && T(me) === 2 && x === g[0] && y === g[1] && z === g[2] && RB_KEYS[RW.getM(x, y, z)] === 'gold_block' && !!me.held() && me.held().id === 'stone_pickaxe'; }, // can_destroy: gold_block
    bookList() { const B = D.books; const f = b => b.pages.filter(s => s.trim()).map(s => RBTX.page(s)); const cred = B.find(b => b.pages.join('').includes('Urbanattic')), pat = B.find(b => b.pages.join('').includes('2021')) || B.find(b => b.title === '패치 노트');
      return [['게임 규칙', RBTX.CNR_RULE], ['만든 사람들', f(cred)], ['패치노트', f(pat).concat(RBTX.CNR_WEB)]].filter(b => b[1] && b[1].length); },
    teams(L) {
      const O = OPT(), n = L.length, k = O.cops ? Math.min(O.cops, n - 1) : COPS(n), team = {}; L.forEach((p, i) => team[p.id] = i < k ? 1 : 2);
      const pool = D.pool && D.pool.length ? D.pool : [1, 2, 3, 4, 5]; const pick = D.maps.some(m => m.n === O.map) ? 1 : 0; return { team, map: pick ? O.map : pool[randi(0, pool.length - 1)], pick, ld: 0, online: n, gold: O.gold || 12, gr: 0, end: 0, why: '' };
    },
    // a map's blocks (x, then z, then y)
    cells(m) {
      const [, , , sx, sy, sz] = m.box, bin = atob(m.rle), n = sx * sy * sz, A = new Uint16Array(n); let p = 0, i = 0;
      const vi = () => { let v = 0, s = 0, c; do { c = bin.charCodeAt(p++); v += (c & 127) * 2 ** s; s += 7; } while (c & 128); return v; };
      while (p < bin.length && i < n) { const v = vi(), r = vi(); A.fill(v, i, i + r); i += r; } return A;
    },
    // picture of a map for the host's map list / the map roulette: drawn from the map data + the current textures' average colours (isometric, seen
    // from the south-east), so no image files; kept until the textures change (RUI.iconCache is renewed then)
    preview(n) {
      if (this._pvK !== RUI.iconCache) { this._pvK = RUI.iconCache; this._pv = {}; this._avg = {}; } if (this._pv[n]) return this._pv[n];
      const m = D.maps.find(q => q.n === n), [ox, oy, oz, sx, sy, sz] = m.box, A = this.cells(m), U = 4, W = (sx + sz) * U, H = (sx + sz) * U / 2 + sy * U, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), px = new Uint32Array(im.data.buffer);
      const avg = t => { if (this._avg[t]) return this._avg[t]; const [a, b] = RTEX.xy(t), d = RTEX.g.getImageData(a, b, 16, 16).data; let r = 0, G = 0, B = 0, k = 0; for (let i = 0; i < 1024; i += 4) if (d[i + 3] > 60) { r += d[i]; G += d[i + 1]; B += d[i + 2]; k++; } k = k || 1; return this._avg[t] = [r / k, G / k, B / k]; };
      const col = (t, s) => { const a = avg(t); return (255 << 24 | Math.min(255, a[2] * s) << 16 | Math.min(255, a[1] * s) << 8 | Math.min(255, a[0] * s)) >>> 0; }, ink = {}, inkOf = id => ink[id] || (ink[id] = [col(BL[id].tiles[4] || BL[id].tiles[0], 1), col(BL[id].tiles[0], .82), col(BL[id].tiles[3] || BL[id].tiles[0], .64)]);
      const hid = id => !id || BL[id].invisible || RB_KEYS[id] === 'bedrock', at = (x, y, z) => x >= sx || y >= sy || z >= sz ? 0 : A[(y * sz + z) * sx + x], op = id => !hid(id) && BL[id].full && BL[id].opaque;
      const sxy = (x, y, z) => [(x - z + sz - 1) * U, (x + z) * U / 2 + (sy - 1 - y) * U];
      for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) { const id = at(x, y, z); if (hid(id)) continue; const T = !op(at(x, y + 1, z)), S = !op(at(x, y, z + 1)), E = !op(at(x + 1, y, z)); if (!T && !S && !E) continue;
        const B = BL[id], [X, Y] = sxy(x, y, z), k = inkOf(id), low = B.cross || !B.full && B.boxes && Math.max(...B.boxes.map(b => b[4])) <= .3; // top-left of the cube's 2U x 2U picture
        for (let a = 0; a < 2 * U; a++) { const e = a < U ? (U - 1 - a) / 2 : (a - U) / 2, t0 = Math.ceil(e), t1 = U - 1 - Math.floor(e); if (B.cross && (a < U - 1 || a > U)) continue;
          if (T) { const o = low ? U - 1 : 0; for (let b = t0; b <= t1; b++) px[(Y + b + o) * W + X + a] = k[0]; } if (!low && (a < U ? S : E)) for (let b = t1 + 1; b <= t1 + U && Y + b < H; b++) px[(Y + b) * W + X + a] = k[a < U ? 1 : 2]; } }
      g.putImageData(im, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = "bold 30px 'Malgun Gothic',sans-serif"; // where the vault and the jail are
      for (const [pt, t, cl] of [[m.vault, '금고', '#ffd84a'], [m.jail, '감옥', '#8fd3ff']]) { const [X, Y] = sxy(Math.floor(pt[0]) - ox, Math.floor(pt[1]) + 3 - oy, Math.floor(pt[2]) - oz), tx = clamp(X + U, 40, W - 40), ty = Math.max(20, Y - 28); g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(X + U, Y + U); g.lineTo(tx, ty + 15); g.stroke(); g.strokeStyle = cl; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#000'; g.lineWidth = 6; g.strokeText(t, tx, ty); g.fillStyle = cl; g.fillText(t, tx, ty); }
      let y0 = 0; const now = new Uint32Array(g.getImageData(0, 0, W, H).data.buffer); while (y0 < H - 260 && !now.subarray(y0 * W, (y0 + 1) * W).some(v => v)) y0++; // cut the empty sky off
      const o = document.createElement('canvas'); y0 = Math.max(0, y0 - 8); o.width = W; o.height = H - y0; o.getContext('2d').drawImage(c, 0, -y0); return this._pv[n] = o.toDataURL();
    },
    // the map is loaded into the empty play area (structure load) when the round starts; late joiners load it on their first tick
    // open places of the play area for 표면만 그리기 (RSURF): the drop point, above the map, the jail and the vault
    surf(m) { const L = [D.pts.drop]; if (m) { const b = m.box; L.push([b[0] + b[3] / 2, b[1] + b[4] - 1, b[2] + b[5] / 2]); for (const p of [m.jail, m.vault]) if (p) for (let y = 0; y < 5; y++) L.push([p[0], p[1] + y, p[2]]); } return L; },
    stamp() {
      const m = mapOf(), key = RG.gs.rnd + ':' + m.n; if (this._st === key) return; this._st = key;
      const [ox, oy, oz, sx, , sz] = m.box, A = this.cells(m); RW.w.paste(...RW.ix(ox, oy, oz), sx, sz, A); RSURF.build(this.surf(m));
      RB_SIGNS.length = 0; for (const s of D.signs.concat(m.signs || [])) RB_SIGNS.push(s); RR.signs = RR.signFix(); if (RR.signTex) RR.signTex.length = 0;
      RG.be.clear(); this._ji = null; this._rl = null; this._rg = this.reachCell(goldAt(), 4.3); const j = this.jinfo(); this._rb = j.btn ? this.reachCell(j.btn, 2.9) : () => false;
    },
    onPhase(ph, prev, fresh) {
      if (ph === 'intro') { this.stamp(); for (const p of RMODE.mine()) { if (!T(p)) continue; p.clearInv(); p.clearEff(); p.hp = 20; p.mode = 'adventure'; } }
      if (ph === 'game') this.stamp();
      if (ph === 'end') RUI.actionbar(RG.gs.why === 'time' ? '§a남은 시간 §c§lTIME OVER!' : '§a남은 시간 §c§lGAME OVER!');
      if (ph === 'lobby' && prev && prev !== 'lobby') RG.title('', '');
    },
    // timelines = the original command chains (repeater delays traced block by block; ms from the start button / from the thieves' drop)
    phaseTick(el) {
      const gs = RG.gs, me = RG.me, mt = T(me), S = RMODE.snd.bind(RMODE), ti = RMODE.ti.bind(RMODE), T1 = [20, 40, 0], T0 = [0, 40, 0];
      if (gs.ph === 'intro') {
        // a set (lineup) for the job draw, then pictures of the maps, then a flight over the picked map (scene() below)
        const R = REV(); RMODE.loadTick(this._st === gs.rnd + ':' + gs.map);
        const L = [[150, () => { if (OPT().abil) RUI.chat(ABTXT); }], [1350, () => ti('당신의 직업은...', '', T1)]];
        // 당신의 직업은... : 12 hat ticks 0.2 s apart (도둑 / 경찰), then your job with a pling
        for (let i = 0; i < 12; i++) L.push([2850 + i * 200, () => { S('note.hat'); ti('당신의 직업은...', i % 2 ? '§b경찰' : '§6도둑', T0); }]);
        L.push([5250, () => { S('note.pling', 1.5); ti('당신의 직업은...', mt === 1 ? '§b경찰' : mt === 2 ? '§6도둑' : '', T0); }]);
        // 선택된 맵은... (원작 1.1은 1~5만 뽑지만 6번도 나오게: 사용자 요청)
        const names = D.maps.map(m => '§' + (m.c || 'e') + m.name), m = mapOf();
        L.push([6350, () => ti('선택된 맵은...', '', T1)]);
        if (!gs.pick) { for (let i = 0; i < D.maps.length; i++) L.push([5500 + i * 110, () => this.preview(D.maps[i].n), 1]); for (let i = 0; i < 12; i++) L.push([7550 + i * 200, () => { S('note.hat'); ti('선택된 맵은...', names[i % names.length], T1); }]); }
        L.push([R, () => { S('note.pling', 1.5); ti('선택된 맵은...', '§' + (m.c || 'e') + m.name, T1); }]);
        RMODE.seq(el, L, 'i');
        // 맵 로딩 중: the original always waits 10 s here; now only while somebody is still loading, then Done! right away (gs.ld, hostTick) (사용자 요청)
        if (gs.ld) RG.once('ld', () => { ti('맵 로딩 중', '§aDone!', T0); S('note.pling', 1.5); });
        else for (let i = 0; i < 9; i++) if (el >= R + 1900 + i * 1000) RG.once('lw' + i, () => ti('맵 로딩 중', LOAD[(gs.rnd * 7 + i * 3) % LOAD.length], T0));
        return;
      }
      if (gs.ph === 'game') {
        // thieves drop first (portal sound), "경찰이온다" for everyone, then the cops drop and everyone gets the items
        const TY = [[4400, '경', '', 1], [4900, '경찰', '', 1], [5150, '경찰이', '', 1], [5400, '경찰이 온', '', 1], [5900, '경찰이 온다', '', .9], [6400, '경찰이 온다', '§c2 §75 10', 1], [6900, '경찰이 온다', '§c2 §65 §710', .7], [7400, '경찰이 온다', '§c2 §65 §a10', .85]];
        RMODE.seq(el, [
          [0, () => { for (const p of RMODE.mine()) if (T(p) === 2) { RG.tp(p, D.pts.drop); p.mode = 'adventure'; p.clearEff(); p.hp = 20; } }, 1],
          [0, () => { if (mt === 2) S('portal.trigger'); if (mt === 1) ti('당신은 경찰입니다!', '§a행운을 빕니다!', T1); }],
          ...TY.map(([t, a, b, pi]) => [t, () => { ti(a, b, T1); S('note.hat', pi); }]),
          [COPT, () => {
            for (const p of RMODE.mine()) { const t = T(p); if (!t) continue; if (t === 1) RG.tp(p, D.pts.drop); p.clearInv(); p.mode = 'adventure';
              const ab = OPT().abil; if (t === 1) { p.give({ id: OPT().sword || SWORD(gs.online), n: 1 }); if (ab) { p.give({ id: 'cnr_band', n: 1 }); p.give({ id: 'cnr_lev', n: 16 }); } } else { if (ab) { p.give({ id: 'cnr_run', n: 1 }); p.give({ id: 'cnr_jam', n: 1 }); } p.give({ id: 'stone_pickaxe', n: 1 }); } }
          }, 1],
          [COPT, () => { const n = RG.players().filter(p => T(p) === 1).map(p => p.name).join(', '); RUI.chat('§b👮 ' + n + ' 님이 경찰입니다!'); RMODE.note('👮 <b style="color:#7fd4ff">' + esc(n) + '</b> 님이 경찰이에요', mt === 1); }],
        ], 'g');
        // HUD: time left; the vault subtitle (+ camera shutter, a Bedrock-only sound) when gold goes, the blaze shot when it comes back
        const left = gs.end - RG.hostNow(); RUI.actionbar('§a남은 시간 §r' + RMODE.mmss(Math.min(left, TM())));
        if (this._gold === undefined || this._rnd !== gs.rnd) { this._gold = gs.gold; this._gr = gs.gr; this._rnd = gs.rnd; }
        if (gs.gold < this._gold) { ti('§r', gs.gold ? '금고가 털렸습니다! §c남은 금고 ' + gs.gold + '개' : '§c금고가 모두 털렸습니다!', T1); S('random.screenshot'); }
        if (gs.gr !== this._gr) S('mob.blaze.shoot'); this._gold = gs.gold; this._gr = gs.gr;
        return;
      }
      if (gs.ph === 'end') {
        const TE = [20, 100, 20];
        RMODE.seq(el, [
          [50, () => { ti(gs.why === 'time' ? '§cTime Over!' : '§cGame Over!', '', TE); S('block.bell.hit'); }],
          [3050, () => { for (const p of RMODE.mine()) { if (p.spectator) continue; RG.toSpawn(p); p.clearInv(); p.clearEff(); p.mode = 'adventure'; } }, 1],
          [3050, () => ti(gs.win === 'thief' ? '§6도둑이 승리했습니다!' : '§b경찰이 승리했습니다!', '', TE)],
        ], 'e');
      }
    },
    hostTick(el) {
      const gs = RG.gs, now = Date.now();
      switch (gs.ph) {
        case 'intro': if (!gs.ld && el >= REV() + TOUR * 2000 - 300 && (RMODE.allReady() || el >= REV() + 10000)) gs.ld = el; /* everybody has the map (or 10 s like the original) */ if (gs.ld && el >= gs.ld + 700) RG.setPh('game', { end: now + COPT + TM() }); break; // TM from the cops' drop
        case 'game': {
          // vault: the gold block is gone -> one less, back after 55 ticks (only while gold is left)
          const g = goldAt(), has = RB_KEYS[RW.getM(...g)] === 'gold_block';
          if (!has && !this.regen && gs.gold > 0) { gs.gold--; this.regen = now + 2750; }
          if (this.regen && now >= this.regen) { this.regen = 0; if (gs.gold > 0) { RG.setBlock(g[0], g[1], g[2], RBLK.K('gold_block')); gs.gr++; } }
          if (gs.gold <= 0) { this.end('thief', 'gold'); break; }
          if (el < COPT + 1000) break;
          const L = RG.players().filter(p => !p.spectator && T(p)), th = L.filter(p => T(p) === 2), cp = L.filter(p => T(p) === 1);
          if (!th.length || th.every(jailed)) { this.end('cop', 'jail'); break; }
          if (!cp.length) { this.end('thief', 'left'); break; }
          if (now >= gs.end) this.end('cop', 'time'); // Time Over -> the chain says the cops win
          break;
        }
        case 'end': if (el >= 7050) RG.setPh('lobby', { team: {}, win: null }); break; // the start button comes back 7 s later
      }
    },
    end(win, why) { this.regen = 0; RG.setPh('end', { win, why }); },
    areaRules(p, a) {
      const gs = RG.gs, t = T(p); p.addEff('saturation', 0, 2);
      if (a === 'lobby') { p.fire = 0; p.addEff('weakness', 100, 2); if (p.mode === 'survival') p.mode = 'adventure'; }
      if (gs.ph === 'game' && a === 'arena' && RG.tick % 20 === 0) {
        if (t === 1) { p.addEff('regeneration', 9, 2); p.addEff('speed', gs.online <= 5 ? 1 : 0, 2); }
        if (t === 2) { p.addEff('haste', 1, 2); p.addEff('weakness', 1, 2); p.addEff('regeneration', 0, 2); }
      }
      // cops can't go into the jail
      if (gs.ph === 'game' && t === 1 && a === 'arena' && onBrick(p) && !(p.jailT > RG.tick)) { p.jailT = RG.tick + 5; RG.tp(p, D.pts.drop); if (p === RG.me) RUI.chat('§c경찰은 감옥 안에 들어갈 수 없습니다.'); }
      // 전파마비: frozen in place (tp ~~~ every tick)
      if (p.jam > 0) { p.jam--; if (!p.jamAt) p.jamAt = [p.x, p.z]; p.x = p.jamAt[0]; p.z = p.jamAt[1]; p.vx = p.vz = 0; if (p.vy > 0) p.vy = 0; if (p === RG.me && p.jam >= 20) RMODE.ti('§r', '§c마비되었습니다!', [0, 2, 0]); if (!p.jam) p.jamAt = null; }
      if (gs.ph === 'lobby' && a === 'arena') RG.toSpawn(p); // left in the map after a round
    },
    respawn(p) { if ((RG.gs.ph === 'game' || RG.gs.ph === 'end') && T(p)) RG.tp(p, jailPt()); else RG.toSpawn(p); },
    // abilities: right click uses one (0.8 s shared cooldown)
    useItem(p, s, I) {
      if (RG.gs.ph !== 'game' || RG.area(p) !== 'arena') return; if (p.abT > RG.tick) return; p.abT = RG.tick + 16;
      s.n--; if (!s.n) { const i = p.inv.indexOf(s); if (i >= 0) p.inv[i] = null; } p.swingAnim();
      if (I.mode === 'lev') { p.addEff('levitation', 7, 1); RAU.at('flap', p, 1.4); }
      if (I.mode === 'run') { p.addEff('speed', 1, 2); RAU.at('pling', p, 2); }
      if (I.mode === 'band' || I.mode === 'jam') RMODE.emit({ t: I.mode, by: p.id });
    },
    onEvent(ev) {
      if (ev.t === 'band') { this._bandT = RG.tick; for (const p of RMODE.mine()) { if (T(p) === 2) p.addEff('slowness', 3, 3); if (T(p) === 1) p.addEff('speed', 3, 5); } RAU.play('chain', .8); if (T(RG.me) === 2) RG.title('§r', '§c전자발찌가 채워졌습니다!', { stay: 30 }); }
      if (ev.t === 'jam') { this._jamT = RG.tick; for (const p of RMODE.mine()) if (T(p) === 1) { p.jam = 30; p.jamAt = null; } RAU.play('portal', 2, false, .5); }
    },
    // the jail's iron door only opens from its button (stone button: 1 s)
    interact(x, y, z, B) { const k = RB_KEYS[RW.getM(x, y, z)] || ''; if (k.startsWith('door|iron')) return true; if (k.startsWith('chest') && RG.area(RG.me) === 'lobby') { RMODE.books(); RAU.play('chest_open', 1, false, .6); return true; } /* 로비 상자 = 원작에서 책을 꺼내던 상자 -> 책 목록 */ if (k.startsWith('lectern')) { RMODE.books(); return true; } if (x === -13 && y === 6 && z === 20 && k.startsWith('button')) { RG.useBlock(x, y, z, RG.me); RMODE.askStart(); return true; } return false; },
    afterUse(x, y, z) {
      const k = RB_KEYS[RW.getM(x, y, z)] || ''; if (!k.startsWith('button')) return;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 1; dy++) for (let dz = -2; dz <= 2; dz++) { const id = RW.getM(x + dx, y + dy, z + dz), q = (RB_KEYS[id] || '').split('|'); if (q[0] !== 'door' || q[1] !== 'iron' || q[3] === '1') continue;
        const n = RG.flipKey(id, 3); RG.setBlock(x + dx, y + dy, z + dz, n); setTimeout(() => { if (RW.getM(x + dx, y + dy, z + dz) === n) RG.setBlock(x + dx, y + dy, z + dz, id); }, 1000); RAU.at('door_open', RW.P(x + dx, y + dy, z + dz)); }
    },
    // ---------- who is a cop: police cap + blue vest on the player, blue name tag / player list, names on the scoreboard (사용자 요청) ----------
    shown() { const ph = RG.gs.ph; return ph === 'game' || ph === 'end'; },
    tag(p) { const t = T(p); return !t || !this.shown() ? null : t === 1 ? { c: '#8fd8ff', pre: '👮 ', badge: '👮 경찰', cls: 'cop' } : { c: '#ffbf6b', pre: '' }; },
    // an opponent's name tag only close by and in sight: from afar it gave the cops away through the walls (사용자 요청)
    tagOk(p, d) {
      const m = RG.me; if (RG.gs.ph !== 'game' || m.spectator || !T(m) || T(m) === T(p)) return true; if (d > 14) return false;
      const C = this._los || (this._los = {}), c = C[p.id]; if (c && RG.tick - c.t < 3 && RG.tick >= c.t) return c.v; return (C[p.id] = { t: RG.tick, v: RBOT.los(m, p) }).v;
    },
    wear(e, box, hm, bm) {
      if (e.cop === undefined ? !(T(e) === 1 && this.shown()) : !e.cop) return; const N = [.07, .13, .36], K = [.03, .04, .09], G = [1, .82, .25], W = [.85, .9, .95];
      box(hm, -4.7, 6.3, -4.7, 4.7, 8.8, 4.7, N); box(hm, -5.3, 8.6, -5.3, 5.3, 10.2, 5.3, N); box(hm, -4.8, 6.2, -4.8, 4.8, 7, 4.8, K); box(hm, -4.2, 6.1, 4.7, 4.2, 6.7, 7.3, K); box(hm, -1.1, 7.3, 4.7, 1.1, 9.5, 5.6, G); // cap: band, crown, visor, badge
      box(bm, -4.7, .8, -2.75, 4.7, 12.3, 2.75, N); box(bm, -4.8, 4.6, -2.85, 4.8, 5.8, 2.85, W); box(bm, 1.2, 8, 2.7, 3.2, 10.2, 3.1, G); box(bm, -4.75, .6, -2.8, 4.75, 1.9, 2.8, K); // vest: reflective stripe, badge, belt
    },
    // ---------- intro cutscene: everybody in a police lineup (머그샷 벽) -> the cops step forward -> map pictures -> a flight over the picked map ----------
    tour() { // [vault, jail, middle of the map]: y = the ground above the spot (both are often underground), a = from the spot towards the middle
      const key = RG.gs.rnd + ':' + RG.gs.map; if (this._tr && this._tr.key === key) return this._tr; const [ox, oy, oz, sx, sy, sz] = mapOf().box, C = RW.P(ox + sx / 2, oy + 9, oz + sz / 2), T0 = RW.P(0, oy + sy - 2, 0).y;
      const P = [[goldAt(), '💰 금고', '#ffd84a', [1, .82, .2]], [jailPt(), '🔒 감옥', '#8fd3ff', [.45, .78, 1]]].map(([p, n, c, k]) => { const q = RW.P(p[0] + .5, p[1], p[2] + .5); let y = T0; while (y > q.y && !RW.w.solidAt(q.x, y, q.z)) y--; const a0 = Math.atan2(C.x - q.x, C.z - q.z), clear = a => { let k = 0; for (const w of [-.2, .05]) for (const h of [1.5, 5]) for (let i = 1; i < 40; i++) { const u = i / 40; if (RW.w.solidAt(q.x + Math.sin(a + w) * 12 * u, y + 1 + h + (15 - h) * u, q.z + Math.cos(a + w) * 12 * u)) { k++; break; } } return k; };
        let a = a0, best = 9; for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const k = clear(a0 + d); if (k < best) { best = k; a = a0 + d; } } // a side nothing (hill, trees, wall) is in the way
        return { x: q.x, y: y + 1, y0: q.y, z: q.z, n, c, k, a }; });
      P.push(C); P.key = key; if (this._st === key) this._tr = P; return P;
    },
    sceneOn: el => el >= 350,
    // lobby -> lineup -> map -> game, the cops' drop, the end -> lobby
    fades(ph, el) { const gs = RG.gs; return ph === 'intro' ? [[350, 350], [REV() - 150, 350], ...(gs.ld ? [[gs.ld + 700, 450, 1]] : [])] : ph === 'game' ? [[0, 700], ...(T(RG.me) === 1 ? [[COPT, 450]] : [])] : ph === 'end' ? [[3050, 450]] : []; },
    scene(el, asp) {
      const gs = RG.gs, Y = RMODE.STAGE, R = REV();
      if (el >= R - 150) { // over the picked map: the camera flies to the vault, then to the jail, one at a time, and keeps going between them while somebody is still loading (사용자 요청)
        RMODE.card(''); const t = Math.max(0, (el - R) / 1000), P = this.tour(), n = Math.floor(t / TOUR), k = RMODE.ease((t - n * TOUR) / (n ? .9 : 1.1));
        const cam = q => { const a = q.a - .35 + t * .12; return { x: q.x + Math.sin(a) * 12, y: q.y + 15, z: q.z + Math.cos(a) * 12 }; }, to = P[n % 2], fr = n ? P[(n + 1) % 2] : P[2], E1 = cam(to), E0 = n ? cam(fr) : { x: fr.x + Math.sin(to.a) * 24, y: fr.y + 40, z: fr.z + Math.cos(to.a) * 24 };
        const mix = (p, q, up) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) + Math.sin(k * Math.PI) * up, z: lerp(p.z, q.z, k) }), g = RMODE.ease((k - .45) / .55) * 7; // g = the light pillar growing out of the spot
        return RMODE.aim(mix(E0, E1, n ? 6 : 0), mix(fr, to, 0), { fov: asp < 1 ? 85 : 70, tags: g > .5 ? [{ x: to.x, y: to.y + g, z: to.z, t: to.n, c: to.c, cls: 'loc' }] : [], draw: b => { if (g > .1) { const s = .3 + Math.sin(el / 180) * .06; b.box(null, to.x - s, to.y0, to.z - s, to.x + s, to.y + g, to.z + s, to.k, 0, -1, 1, false); } } });
      }
      const A = RMODE.actors(asp), w = A.length ? A[0].slot.w : 0, rows = A.length ? A[A.length - 1].slot.r : 0, open = RMODE.ease((el - 5250) / 500), spin = clamp(Math.floor((el - 2850) / 200), -1, 12), hot = spin < 0 || spin > 11 || !A.length ? null : A[(spin * 5 + gs.rnd) % A.length];
      const CL = A.filter(e => e.team === 1), per = asp < 1 ? 3 : 8; // the cops line up in front of everybody (from the back row too)
      for (const e of A) { const cop = e.team === 1 && el >= 5250, k = e.team === 1 ? open : 0, ci = CL.indexOf(e), cr = Math.floor(ci / per), cn = Math.min(per, CL.length - cr * per); e.cop = cop; e.x = lerp(e.slot.x, rows ? (ci % per - (cn - 1) / 2) * 1.7 : e.slot.x, k); e.z = lerp(-e.slot.r * 1.2, rows ? 1.5 + cr * 1.1 : 1.1, k); e.y = Y + e.slot.r * .5 * (1 - k); e.yaw = e === hot ? Math.sin(el / 60) * .25 : 0; e.heldId = el < 5250 ? '' : cop ? OPT().sword || SWORD(gs.online) : 'stone_pickaxe'; e.pitch = !cop && el >= 5250 ? .35 * open : 0; }
      if (!gs.pick && el >= 7400) RMODE.card(this.preview(D.maps[clamp(Math.floor((el - 7550) / 200), 0, 11) % D.maps.length].n)); else RMODE.card('');
      const full = RMODE.fit(w + 1.4, asp) + 1 + rows * .4 + (rows ? 1 : 0), k = RMODE.ease((el - 4700) / 700), pan = RMODE.ease((el - 300) / 4300), eye = { x: lerp(lerp(-w / 2 - 1.2, w / 2, pan), 0, k), y: Y + lerp(1.5, 1.75, k), z: lerp(4.4, full, k) };
      return RMODE.aim(eye, { x: lerp(eye.x + .5 * (1 - pan), 0, k), y: Y + 1.75, z: 0 }, { sky: [.02, .02, .04], tags: A.map(e => ({ x: e.x, y: e.y + (e.cop ? 2.35 : 2.1), z: e.z, t: (e.cop ? '👮 경찰 ' : '') + e.name, c: e.cop ? '#8fd8ff' : el >= 5250 ? '#ffbf6b' : '' })), draw: (b, al, actor) => {
        const wall = RBLK.tiles6('quartz_block_side'), floor = RBLK.tiles6('smooth_stone'), hw = Math.ceil(w / 2 + 9), zb = -1.2 - rows * 1.2, zf = Math.ceil(full + 2), up = Math.ceil(asp < 1 ? 14 : 10), s = el / 1000 * 5, cops = A.filter(e => e.cop);
        const light = (x, y, z) => { let v = .16; const sp = (X, p) => Math.exp(-((x - X) ** 2) / p) * .75; if (hot) v += sp(hot.x, 1.1); else if (cops.length && el >= 5250) v += Math.max(...cops.map(e => sp(e.x, 1.6))) + .12; else v += Math.exp(-(x * x) / (w * w / 3 + 8)) * .5; const rd = Math.max(0, Math.sin(s)) * .5 * Math.exp(-((x + hw * .6) ** 2) / 22), bl = Math.max(0, -Math.sin(s)) * .6 * Math.exp(-((x - hw * .6) ** 2) / 22); return [v + rd, v + (rd + bl) * .12, v * 1.03 + bl]; }; // spotlight on one at a time (the roulette), then on the cops + siren lights
        const uw = tUV(wall[0]), uf = tUV(floor[0]), top = (x, z0, z1, y, c) => b.quad([x, y, z1], [x + 1, y, z1], [x + 1, y, z0], [x, y, z0], uf, c), front = (x, z, y0, y1, u, c) => b.quad([x, y0, z], [x + 1, y0, z], [x + 1, y1, z], [x, y1, z], u, c);
        for (let x = -hw; x < hw; x++) { for (let y = 0; y < up; y++) front(x, zb, Y + y, Y + y + 1, uw, light(x + .5, y).map(v => v * .8)); for (let z = Math.floor(zb); z < zf; z++) top(x, z, z + 1, Y, light(x + .5, 0).map(v => v * .8));
          for (let r = 1; r <= rows; r++) { const zs = -r * 1.2 + .6, c = light(x + .5, r * .5); top(x, r === rows ? zb : zs - 1.2, zs, Y + r * .5, c.map(v => v * .95)); front(x, zs, Y + (r - 1) * .5, Y + r * .5, uf, c.map(v => v * .55)); } // steps for the back rows: the same stone, all the way to the side walls and the back (사용자 제보: 뒤가 비쳐 보임)
        }
        for (const e of A) actor(e);
      } });
    },
    side() {
      const gs = RG.gs, L = RG.players();
      if (gs.ph !== 'game') return RMODE.side('§b경찰§r과 §6도둑', [['서버 인원', L.length], ['최소 인원', '2명']]);
      const th = L.filter(p => T(p) === 2), j = th.filter(jailed).length;
      return RMODE.side('§b경찰§r과 §6도둑', [['내 직업', T(RG.me) === 1 ? '§b👮 경찰' : T(RG.me) === 2 ? '§6도둑' : '§7관전'], ['남은 금고', gs.gold], ['남은 시간', RMODE.mmss(Math.min(gs.end - RG.hostNow(), TM()))], ['§b경찰', L.filter(p => T(p) === 1).length], ['§6도둑 §7(감옥)', (th.length - j) + ' §7(' + j + ')']]);
    },
    menu: {
      main({ B }) {
        const me = RG.me, inGame = RG.area(me) === 'arena' && !me.spectator && RG.gs.ph === 'game'; let h = '';
        h += B('게임으로 돌아가기', () => this.pause(false), 'full');
        h += B('게임 시작', () => { this.pause(false); RMODE.askStart(); }, RG.gs.ph === 'lobby' ? '' : 'dis', '최소 인원 2명 · 혼자면 봇 수를 골라요');
        h += B(me.spectator ? '관전 끝내기' : '관전하기', () => { this.pause(false); this.spec(!me.spectator); }, me.spectator ? 'on' : '', '날아다니며 경기를 봐요');
        h += B('게임 규칙 & 정보', () => this.menuTo(() => RMODE.books()));
        h += B('시점: ' + ['1인칭', '3인칭 (뒤)', '3인칭 (앞)'][RR.third | 0], () => { RR.third = (RR.third + 1) % 3; this.menuDraw(); });
        h += B('설정...', () => this.menuGo('set'));
        h += RMODE.hostBtn(this, B, '맵 선택 · 경찰 무기 · 경찰 수 · 시간 · 금고 · 능력 · 봇 난이도');
        if (SITE.inFrame) h += B('§c게임 끄고 바탕화면으로', () => { RAU.stopBgm(); SITE.toParent({ t: 'close' }); }, 'full');
        return h;
      },
      host(m) {
        const { B, O, host } = m, mp = D.maps.find(q => q.n === O.map), row = (k, l, v, t) => RMODE.optRow(this, m, k, l, v, t);
        return RMODE.hostPage(this, m, B('맵: ' + (mp ? '§' + (mp.c || 'e') + mp.name : '§e🎲 랜덤') + '§r ...', () => this.menuGo('maps'), 'full', '미리보기를 보고 고를 수 있어요')
          + row('sword', '경찰 무기', [['', '자동 (인원별)'], ['wooden_sword', '나무 검 (5)'], ['stone_sword', '돌 검 (6)'], ['iron_sword', '철 검 (7)'], ['diamond_sword', '다이아몬드 검 (8)']], '괄호 안은 피해량 · 자동: 2~5명 다이아몬드, 6~15명 철, 16명부터 돌')
          + row('cops', '경찰 수', [[0, '자동 (인원별)'], ...[1, 2, 3, 4, 5].map(n => [n, n + '명'])], '자동: 2~5명이면 1명, 6~9명이면 2명 … · 도둑은 최소 1명 남아요')
          + row('time', '제한 시간', [1, 2, 3, 4, 5, 7, 10].map(n => [n, n + '분']), '원작은 3분')
          + row('gold', '금고 금 블록', [4, 6, 8, 10, 12, 16, 20, 30].map(n => [n, n + '개']), '도둑이 이만큼 캐면 승리 (원작은 12개)')
          + row('abil', '특수 능력', [[1, '§a켜짐'], [0, '§c꺼짐']], '전자발찌 · 공중부양 · 도망쳐라! · 전파마비'));
      },
      maps({ B, O, reg, host }) {
        const ok = host && RG.gs.ph === 'lobby', c = (n, name, pic) => '<button class="rmb rmmap' + (O.map === n ? ' on' : '') + (ok ? '' : ' dis') + '" data-m="' + reg({ act: () => { O.map = n; RMODE.saveOpts(); this.menuDraw(); } }) + '">' + pic + '<span>' + this.fmt(name) + '</span></button>';
        return (ok ? '' : '<div class="rmnote">' + (host ? '게임 중에는 바꿀 수 없어요' : '호스트(가장 먼저 들어온 사람)만 바꿀 수 있어요 · 보기만 가능') + '</div>') + '<div class="rmmaps">' + c(0, '§e랜덤', '<i>🎲</i>') + D.maps.map(m => c(m.n, '§' + (m.c === '5' ? 'd' : m.c || 'e') + m.name, '<img alt="" src="' + M.preview(m.n) + '">')).join('') + '</div>';
      },
    },
    // ---------- bots (길찾기 = RNAV, 26b_rbs_nav.js) ----------
    // per map: the jail's cells (inside, doors shut), its iron door, the button that opens it, the places to wait for the door
    jinfo() {
      const m = mapOf(), key = RG.gs.rnd + ':' + m.n; if (this._ji && this._ji.key === key) return this._ji;
      const E = a => RW.ix(Math.floor(a[0]), Math.floor(a[1]), Math.floor(a[2])), s = E(jailPt()), R = RNAV.region([s[0] + .5, s[1], s[2] + .5]) || new Set();
      const [ox, oy, oz, sx, sy, sz] = m.box, door = [], btn = [];
      for (let x = ox; x < ox + sx; x++) for (let y = oy; y < oy + sy; y++) for (let z = oz; z < oz + sz; z++) { const q = (RB_KEYS[RW.getM(x, y, z)] || '').split('|'); if (q[0] === 'door' && q[1] === 'iron' && q[5] === 'l') door.push([x, y, z]); else if (q[0] === 'button') btn.push([x, y, z]); }
      const j = this._ji = { key, R, door: door[0] || null, btn: door[0] ? btn.find(b => Math.abs(b[0] - door[0][0]) <= 2 && Math.abs(b[1] - door[0][1]) <= 2 && Math.abs(b[2] - door[0][2]) <= 2) || null : null, wait: [] };
      if (j.door) { const d = RW.ix(...j.door); j.d = d; j.wait = [...R].map(k => k.split(',').map(Number)).filter(c => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) >= 1).sort((a, b) => Math.hypot(a[0] - d[0], a[1] - d[1], a[2] - d[2]) - Math.hypot(b[0] - d[0], b[1] - d[1], b[2] - d[2])).slice(0, 5); }
      return j;
    },
    inJail(p) { const R = this.jinfo().R; return R.size ? R.has(RNAV.cell(p).join(',')) : jailed(p); }, // really inside (jumping doesn't change it)
    doorOpen() { const j = this.jinfo(); return !!j.door && (RB_KEYS[RW.getM(...j.door)] || '').split('|')[3] === '1'; },
    noJail(x, y, z) { return JAILB.has(RB_KEYS[RW.w.get(x, y - 1, z)]) || JAILB.has(RB_KEYS[RW.w.get(x, y, z)]); }, // cops never step on the jail's bricks
    // can a body standing in this cell reach / see block t (minecraft coords)?
    reachCell(t, r) { const c = RW.P(t[0] + .5, t[1] + .5, t[2] + .5), bx = RW.ix(...t); return (x, y, z) => { const e = { x: x + .5, y: RNAV.fh(x, y, z) + 1.62, z: z + .5 }, dx = c.x - e.x, dy = c.y - e.y, dz = c.z - e.z, L = Math.hypot(dx, dy, dz); if (L > r) return false; const h = RW.w.ray(e, { x: dx / L, y: dy / L, z: dz / L }, L, B => (B.solid || B.use === 'button') && !B.invisible); return !h || (h.x === bx[0] && h.y === bx[1] && h.z === bx[2]); }; },
    dist(c) { return (x, y, z) => Math.hypot(x - c[0], (y - c[1]) * 1.5, z - c[2]); },
    bot(b, I, A, L) {
      const t = T(b); if (!t || RG.gs.ph !== 'game' || b.jam > 0) return; const el = RG.hostNow() - RG.gs.t; if (t === 1 && el < COPT + 300) return;
      if (t === 1) this.cop(b, I, A, L, el); else this.thief(b, I, A, L, el);
    },
    // who does what (host, every second): the vault needs two at most, one or two free the jailed ones, the rest spread out and stay hidden
    roles() {
      if (this._rl && this._rl.t > RG.tick - 20 && this._rl.rnd === RG.gs.rnd) return this._rl; const old = this._rl && this._rl.rnd === RG.gs.rnd ? this._rl.m : {};
      const th = RG.players().filter(p => T(p) === 2 && !p.spectator && p.alive !== false), inn = th.filter(p => this.inJail(p)), free = th.filter(p => !inn.includes(p)), F = free.filter(p => p.isBot && RG.bots.includes(p)), j = this.jinfo(), m = {};
      const by = (pt, k) => { const P = RW.P(...pt); return (a, b) => Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z) - (old[a.id] === k ? 12 : 0) - Math.hypot(b.x - P.x, b.y - P.y, b.z - P.z) + (old[b.id] === k ? 12 : 0); };
      // 탈옥 (사용자 요청): many more in jail than out -> freeing them comes first (most of the free bots); few in jail -> only somebody who is close to the button anyway
      let n = 0, d = 2, L = F.slice(); const I = inn.length, out = free.length, many = I >= 2 && I >= out * 1.5;
      if (I && j.btn) {
        if (many) n = I >= out * 3 ? F.length : Math.max(1, Math.ceil(F.length * .6));
        else { const P = RW.P(...j.btn); L = L.filter(p => Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z) < (old[p.id] === 'free' ? 22 : 13)); n = Math.min(L.length, I >= 3 ? 2 : 1); }
      }
      if (n) { L.sort(by(j.btn, 'free')); for (const p of L.splice(0, n)) m[p.id] = 'free'; } L = F.filter(p => !m[p.id]);
      L.sort(by(goldAt(), 'gold')); for (const p of L) m[p.id] = d-- > 0 ? 'gold' : 'hide';
      return this._rl = { t: RG.tick, rnd: RG.gs.rnd, m, inn, free };
    },
    use1(b, id) { const i = b.inv.findIndex(s => s && s.id === id); if (i < 0 || b.abT > RG.tick) return false; this.useItem(b, b.inv[i], RIT[id]); return true; },
    has(b, id) { return b.inv.some(s => s && s.id === id); },
    look4(b, A) { if (!(A.lookT > RG.tick)) { A.lookT = RG.tick + randi(14, 40); A.lookY = rand(-Math.PI, Math.PI); } b.yaw = lerpA(b.yaw, A.lookY, .15); b.pitch = lerp(b.pitch, 0, .2); }, // standing: glance around
    // a random faraway spot to walk to
    spot(b, avoid) { const c = RNAV.cell(b), n = randi(300, 2200); let i = 0, g = null; RNAV.find(c, (x, y, z) => { if (RNAV.k(x, y, z) !== 5) g = [x, y, z]; return ++i > n; }, { max: 2400, avoid }); return g; },
    cop(b, I, A, L, el) {
      const gs = RG.gs, si = b.inv.findIndex(s => s && /_sword$/.test(s.id)); if (si >= 0) RBOT.hold(b, si);
      const th = RG.players().filter(p => T(p) === 2 && !p.spectator && p.alive !== false && RG.area(p) === 'arena' && !this.inJail(p)), now = RG.tick; // the ones in jail are done: ignored
      let tg = null, bs = 1e9, see = false;
      for (const p of th) {
        const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z), v = d < 44 && RBOT.los(b, p); if (v || d < 4) A.mem[p.id] = { x: p.x, y: p.y, z: p.z, t: now }; const m = A.mem[p.id]; if (!m || now - m.t > 160 || (A.skip && A.skip[p.id] > now)) continue;
        const mates = RG.bots.filter(q => q !== b && q.ai && T(q) === 1 && q.ai.tg === p.id).length, s = d + mates * 9 - (A.tg === p.id ? 6 : 0) + (v ? 0 : 8); if (s < bs) { bs = s; tg = p; see = v; }
      }
      for (const id in A.mem) if (!th.some(p => p.id === id)) delete A.mem[id];
      if (tg) {
        if (A.tg !== tg.id) { A.tg = tg.id; A.ch0 = now; } const m = A.mem[tg.id], hunt = now - m.t < 30 ? tg : m, d = Math.hypot(tg.x - b.x, tg.y - b.y, tg.z - b.z), hd = Math.hypot(hunt.x - b.x, hunt.z - b.z), dy = hunt.y - b.y;
        if (d < 3.1 && see) { A.nav = null; RMODE.look(b, tg.x, tg.y + 1.1, tg.z, L.turn * 1.3); I.f = d > 1.5 ? 1 : 0; I.s = Math.sin((now + A.off * 7) / 14) * .5; I.sprint = d > 2; if (b.hx) I.jump = true; if (b.atkCd <= 0) { b.tryAttack(tg); b.atkCd = Math.round(randi(7, 12) * L.atk); } return; }
        if (b.eff('levitation') || (A.levT > now && !b.onGround)) { A.nav = null; RNAV.walk(b, I, A, hunt.x - b.x, hunt.z - b.z, hd > .4 ? 1 : 0); A.nt = -1; return; }
        const c = RNAV.cell(hunt), r = RNAV.to(b, I, A, 'c' + tg.id, (x, y, z) => Math.abs(x - c[0]) <= 1 && Math.abs(z - c[2]) <= 1 && Math.abs(y - c[1]) <= 1, { h: this.dist(c), every: 14, avoid: this.noJail });
        if (r === 'there' && !see) { delete A.mem[tg.id]; return; } if (r === 'there') RNAV.walk(b, I, A, hunt.x - b.x, hunt.z - b.z, 1);
        const part = A.nav && A.nav.part, long = A.nav && A.nav.path.length > 18;
        // 공중부양: only when the thief is right above and walking there isn't possible (or a long way round), with open sky over the head
        if (see && (part || long) && dy > 2 && dy < 8 && hd < 5 && b.onGround && !(A.levT > now) && this.has(b, 'cnr_lev')) { const q = RNAV.cell(b); let ok = true; for (let i = 2; i <= Math.ceil(dy) + 2; i++) if (!RNAV.open(q[0], q[1] + i, q[2])) ok = false; if (ok && this.use1(b, 'cnr_lev')) { A.levT = now + 70; A.nav = null; return; } }
        // 전자발찌 (한 번뿐): a long chase that isn't closing in, with another thief still around or little gold left — never two cops at once
        if (see && d > 4 && d < 13 && now - A.ch0 > 90 && el > COPT + 20000 && this.has(b, 'cnr_band') && !(this._bandT > now - 120) && (th.length >= 2 || gs.gold <= 4 || gs.end - RG.hostNow() < 60000) && Math.random() < .12 * L.every) this.use1(b, 'cnr_band');
        if (part && now - A.ch0 > 200 && A.nav.path.length < 3) { (A.skip = A.skip || {})[tg.id] = now + 160; A.tg = null; }
        return;
      }
      A.tg = null;
      // nobody in sight: patrol between the vault, the jail button and random places (gold was just stolen -> everyone knows, look at the vault)
      const j = this.jinfo(); if (A.gold !== gs.gold) { if (A.gold !== undefined && gs.gold < A.gold && Math.random() < .7) A.pat = null; A.gold = gs.gold; A.hot = true; }
      if (!A.pat || (A.pat.until && now > A.pat.until)) { const r = Math.random(), k = !A.p0 ? (A.off % 2 ? 'jail' : 'gold') : A.hot && r < .6 ? 'gold' : r < .4 ? 'gold' : r < .68 && j.btn ? 'jail' : 'any'; A.p0 = true; A.hot = false; const p = k === 'gold' ? RW.ix(...goldAt()) : k === 'jail' && j.btn ? RW.ix(...j.btn) : this.spot(b, this.noJail); A.pat = p ? { p, k: k + now, r: k === 'any' ? 1.5 : 4 + (A.off % 3), t: now } : null; return; }
      const P = A.pat; if (P.until) { A.nav = null; this.look4(b, A); return; }
      const r = RNAV.to(b, I, A, P.k, (x, y, z) => Math.hypot(x - P.p[0], y - P.p[1], z - P.p[2]) <= P.r, { h: this.dist(P.p), every: 90, avoid: this.noJail }); if (r !== 'go' || now - P.t > 700) P.until = now + randi(25, 80);
      if (A.nav && A.nav.part && A.nav.i >= A.nav.path.length - 1) P.until = now + randi(20, 50);
    },
    thief(b, I, A, L, el) {
      const now = RG.tick, j = this.jinfo();
      if (this.inJail(b)) { // wait quietly by the door; the moment somebody opens it, run
        if (this.doorOpen()) { RNAV.bn = 0; const d = j.d; RNAV.to(b, I, A, 'out', (x, y, z) => !j.R.has(x + ',' + y + ',' + z) && Math.hypot(x - d[0], z - d[2]) > 2.5, { h: (x, y, z) => -Math.hypot(x - j.wait[4 % j.wait.length][0], z - j.wait[4 % j.wait.length][2]), every: 10 }); if (A.nav) A.nav.sprint = true; A.outT = now + 40; return; }
        if (!j.wait.length) { this.look4(b, A); return; } const w = j.wait[A.off % Math.min(4, j.wait.length)];
        if (RNAV.to(b, I, A, 'w', (x, y, z) => x === w[0] && y === w[1] && z === w[2], { h: this.dist(w), every: 100, sprint: false }) !== 'go') { A.nav = null; if (Math.random() < .7) { const D = RW.P(j.door[0] + .5, j.door[1], j.door[2] + .5); b.yaw = lerpA(b.yaw, Math.atan2(-(D.x - b.x), D.z - b.z), .15); } else this.look4(b, A); }
        return;
      }
      if (A.outT > now && A.nav && A.nav.key === 'out' && !A.nav.lost && A.nav.i < A.nav.path.length - 1) { RNAV.steer(b, I, A); return; } // just got out: keep running through the door
      const cops = RG.players().filter(p => T(p) === 1 && !p.spectator && p.alive !== false && RG.area(p) === 'arena'); let near = null, nd = 1e9; const seen = [];
      for (const p of cops) { const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z), v = d < 16 && RBOT.los(b, p); if (v || d < 5) { seen.push(p); if (d < nd) { nd = d; near = p; } } }
      if (near && (nd < 9 || (A.fleeT > now && nd < 14))) { // run: to a far place out of their sight
        if (nd < 9) A.fleeT = now + 30; const see = RBOT.los(b, near), calm = near.jam > 0 || this._jamT > now - 34 || near.eff && near.eff('slowness') > 0;
        // 도망쳐라! when the cop is really catching up; 전파마비 only as the last resort (low on hearts or about to be hit with nothing else left)
        if (see && !calm && nd < 4.2 && !b.eff('speed') && this.has(b, 'cnr_run') && (b.hurtTime > 0 || A.fl0 && now - A.fl0 > 25)) this.use1(b, 'cnr_run');
        else if (see && !calm && nd < 3.6 && !b.eff('speed') && this.has(b, 'cnr_jam') && !this.has(b, 'cnr_run') && (b.hp <= 10 || cops.length > 1 && nd < 2.5)) this.use1(b, 'cnr_jam');
        if (!A.fl0) A.fl0 = now; if (!A.fl || now - A.fl.t > 30 || A.nav === null) { const p = RNAV.budget() ? RNAV.flee(b, seen) : null; if (p) A.fl = { p, t: now, k: 'f' + now }; }
        if (A.fl) { const p = A.fl.p; RNAV.to(b, I, A, A.fl.k, (x, y, z) => x === p[0] && y === p[1] && z === p[2], { h: this.dist(p), every: 60 }); } return;
      }
      A.fl0 = 0; A.fl = null; const rl = this.roles(), role = rl.m[b.id] || 'hide'; if (A.role !== role) { A.role = role; A.sp = null; }
      if (role === 'free' && j.btn) { // 탈옥 돕기: press the button next to the jail door until everybody is out
        const r = RNAV.to(b, I, A, 'btn', (x, y, z) => !j.R.has(x + ',' + y + ',' + z) && this._rb(x, y, z), { h: this.dist(RW.ix(...j.btn)), every: 90 });
        if (r === 'there') { const c = RW.P(j.btn[0] + .5, j.btn[1] + .5, j.btn[2] + .5); RMODE.look(b, c.x, c.y, c.z, 1.4); if (!(A.btT > now) && !this.doorOpen()) { A.btT = now + 26; b.swingAnim(); RG.useBlock(...j.btn, b); } } return;
      }
      const g = goldAt();
      if (role === 'gold' && RG.gs.gold > 0) {
        const r = RNAV.to(b, I, A, 'gold', this._rg, { h: this.dist(RW.ix(...g)), every: 90 }); if (r !== 'there') return;
        const c = RW.P(g[0] + .5, g[1] + .5, g[2] + .5); RMODE.look(b, c.x, c.y, c.z, 1.2); const pk = b.inv.findIndex(x => x && x.id === 'stone_pickaxe'); if (pk >= 0) { RBOT.hold(b, pk); if (RB_KEYS[RW.getM(...g)] === 'gold_block') { RBOT.dig(b, g); A.digG = g; A.digging = true; } } return;
      }
      // hide: move between random places, stay a while
      if (!A.sp || (A.sp.until && now > A.sp.until)) { const p = RNAV.budget() ? this.spot(b, (x, y, z) => cops.some(c => Math.hypot(x + .5 - c.x, y - c.y, z + .5 - c.z) < 12)) : null; A.sp = p ? { p, k: 's' + now, t: now } : null; return; }
      const S = A.sp; if (S.until) { A.nav = null; this.look4(b, A); return; }
      if (RNAV.to(b, I, A, S.k, (x, y, z) => x === S.p[0] && y === S.p[1] && z === S.p[2], { h: this.dist(S.p), every: 100 }) !== 'go' || now - S.t > 500) S.until = now + randi(60, 160);
    },
  };
  return D ? M : null;
})());
