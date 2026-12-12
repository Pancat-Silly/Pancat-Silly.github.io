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
// · 3분이 지나면 Time Over -> 원작 체인대로 경찰 승리 (규칙 책에는 도둑 승리라고 쓰여 있지만 원작 버그로 둠)
// 맵 아이콘·커스텀 텍스처(mef:team*)는 쓰지 않음 (사용자 요청): 능력 아이템은 바닐라 아이템 그림
RMODE.add('cnr', (() => {
  const D = typeof MAP_CNR !== 'undefined' ? MAP_CNR : null;
  const JAILB = new Set(['stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks']); // detect stonebrick -1 (any data)
  const LOAD = ['§6도둑들이 탈옥을 하는중...', '§6경찰들이 출동하는중...', '§6경찰들이 직무태만을 하는중...', '§6금고를 닦는중...', '§6LemonyMEF가 커맨드질을 하는중...', '§6도둑이 곡괭이를 챙기는중...', '§6경찰들이 장비를 챙기는중...', '§6경찰들이 수갑을 챙기는중...', '§6도둑들이 계획을 펼치는중...', '§6맵을 불러오는중...'];
  const ABTXT = '특수능력 설명\n\n§b경찰§r\n[1] 공중부양 : 자신을 위로 올려보낸다 (1초)\n[2] 전자발찌 : 도둑들을 모두 느리게(3초) 만들고 경찰 모두 신속(5초) 을 얻는다\n\n§6도둑§r\n[1] 전파마비 : 경찰들을 모두 마비시킨다 (1초)\n[2] 도망쳐라! : 신속(2초)를 얻는다';
  const COPS = n => n <= 5 ? 1 : n <= 9 ? 2 : n <= 15 ? 3 : n <= 20 ? 4 : 5;
  const SWORD = n => n <= 5 ? 'diamond_sword' : n <= 15 ? 'iron_sword' : 'stone_sword';
  const T = p => RMODE.team(p); // 1 경찰 · 2 도둑
  const COPT = 7400; // the cops drop 7.4 s after the thieves (경찰이온다)
  const mapOf = () => D.maps.find(m => m.n === RG.gs.map) || D.maps[0];
  const fl = a => a.map(Math.floor);
  const goldAt = () => { const v = fl(mapOf().vault); return [v[0], v[1] + 3, v[2]]; };
  const jailPt = () => { const j = mapOf().jail; return [j[0], j[1] + 3, j[2]]; };
  const jailed = p => JAILB.has(RMODE.standOn(p));
  const M = {
    id: 'cnr', D, name: '경찰과 도둑', lobby: D ? D.pts.lobby : [0, 5, 0], lobbyYaw: 0,
    areas: { lobby: [-26, 0, -18, 0, 20, 30], arena: [50, 0, -6, 118, 66, 70] },
    kit: [null, null, null, 'menu_multi', 'menu_start', 'menu_rbook', null, null, null],
    keys: ['gold_block'],
    botNames: ['도둑봇', '경찰봇', '금고봇', '수갑봇', '탈옥봇', '순찰봇', '레모니봇', '곡괭이봇'],
    botTip: '경찰과 도둑으로 나뉘어요 (5명 이하면 경찰 1명). 최소인원 2명.',
    setup() {
      // ability items (vanilla item art; the map's own icons are not used)
      rItem('cnr_lev', { name: '§b공중부양', tex: 'item/feather', mode: 'lev' }); rItem('cnr_band', { name: '§b전자발찌', tex: 'item/chain', mode: 'band' });
      rItem('cnr_jam', { name: '§6전파마비', tex: 'item/redstone', mode: 'jam' }); rItem('cnr_run', { name: '§6도망쳐라!', tex: 'item/sugar', mode: 'run' });
      rItem('menu_start', { name: '§a§l게임 시작', stack: 1, tex: 'item/emerald', menu: 'start' }); rItem('menu_rbook', { name: '§e게임 규칙 & 정보', stack: 1, tex: 'item/written_book', glint: true, menu: 'rbook' });
      RG.gs.opts = { bots: 0, botLv: 1, tags: 1 }; try { const o = JSON.parse(localStorage.getItem('cnr_host') || 'null'); if (o && o.botLv !== undefined) RG.gs.opts.botLv = o.botLv; } catch (e) { }
    },
    pvp: p => true,
    canEdit(x, y, z, me) { const g = goldAt(); return RG.gs.ph === 'game' && T(me) === 2 && x === g[0] && y === g[1] && z === g[2] && RB_KEYS[RW.getM(x, y, z)] === 'gold_block' && !!me.held() && me.held().id === 'stone_pickaxe'; }, // can_destroy: gold_block
    bookList() { const B = D.books; const f = b => b.pages.filter(s => s.trim()); const rule = B.find(b => b.pages.join('').includes('게임 규칙')), cred = B.find(b => b.pages.join('').includes('Urbanattic')), pat = B.find(b => b.pages.join('').includes('2021')) || B.find(b => b.title === '패치 노트');
      return [['게임 규칙', f(rule)], ['Credits', f(cred)], ['패치 노트', f(pat)]].filter(b => b[1] && b[1].length); },
    teams(L) {
      const n = L.length, k = COPS(n), team = {}; L.forEach((p, i) => team[p.id] = i < k ? 1 : 2);
      const pool = D.pool && D.pool.length ? D.pool : [1, 2, 3, 4, 5]; return { team, map: pool[randi(0, pool.length - 1)], online: n, gold: 12, gr: 0, end: 0, why: '' };
    },
    // the map is loaded into the empty play area (structure load) when the round starts; late joiners load it on their first tick
    stamp() {
      const m = mapOf(), key = RG.gs.rnd + ':' + m.n; if (this._st === key) return; this._st = key;
      const [ox, oy, oz, sx, sy, sz] = m.box, bin = atob(m.rle); let p = 0, i = 0; const n = sx * sy * sz;
      const vi = () => { let v = 0, s = 0, c; do { c = bin.charCodeAt(p++); v += (c & 127) * 2 ** s; s += 7; } while (c & 128); return v; };
      while (p < bin.length && i < n) { const v = vi(), r = vi(); for (let k = 0; k < r && i < n; k++, i++) { const x = i % sx, z = Math.floor(i / sx) % sz, y = Math.floor(i / (sx * sz)); RW.setM(ox + x, oy + y, oz + z, v); } }
      RB_SIGNS.length = 0; for (const s of D.signs.concat(m.signs || [])) RB_SIGNS.push(s); RR.signs = RR.signFix(); if (RR.signTex) RR.signTex.length = 0;
      RG.be.clear();
    },
    onPhase(ph, prev, fresh) {
      if (ph === 'intro') { this.stamp(); for (const p of RMODE.mine()) { if (!T(p)) continue; p.clearInv(); p.clearEff(); p.hp = 20; p.mode = 'adventure'; } }
      if (ph === 'game') this.stamp();
      if (ph === 'end') RUI.actionbar(RG.gs.why === 'time' ? '§a남은시간 §c§lTIME OVER!' : '§a남은시간 §c§lGAME OVER!');
      if (ph === 'lobby' && prev && prev !== 'lobby') RG.title('', '');
    },
    // timelines = the original command chains (repeater delays traced block by block; ms from the start button / from the thieves' drop)
    phaseTick(el) {
      const gs = RG.gs, me = RG.me, mt = T(me), S = RMODE.snd.bind(RMODE), ti = RMODE.ti.bind(RMODE), T1 = [20, 40, 0], T0 = [0, 40, 0];
      if (gs.ph === 'intro') {
        const L = [[150, () => RUI.chat(ABTXT)], [1350, () => ti('당신의 직업은...', '', T1)]];
        // 당신의 직업은... : 12 hat ticks 0.2 s apart (도둑 / 경찰), then your job with a pling
        for (let i = 0; i < 12; i++) L.push([2850 + i * 200, () => { S('note.hat'); ti('당신의 직업은...', i % 2 ? '§b경찰' : '§6도둑', T0); }]);
        L.push([5250, () => { S('note.pling', 1.5); ti('당신의 직업은...', mt === 1 ? '§b경찰' : mt === 2 ? '§6도둑' : '', T0); }]);
        // 선택된 맵은... (원작 1.1은 1~5만 뽑지만 6번도 나오게: 사용자 요청)
        const names = D.maps.map(m => '§' + (m.c || 'e') + m.name), m = mapOf();
        L.push([6350, () => ti('선택된 맵은...', '', T1)]);
        for (let i = 0; i < 12; i++) L.push([7550 + i * 200, () => { S('note.hat'); ti('선택된 맵은...', names[i % names.length], T1); }]);
        L.push([9950, () => { S('note.pling', 1.5); ti('선택된 맵은...', '§' + (m.c || 'e') + m.name, T1); }]);
        // 맵 로딩중: a random line every second while the map loads, then Done!
        for (let i = 0; i < 9; i++) L.push([11800 + i * 1000, () => ti('맵 로딩중', LOAD[(gs.rnd * 7 + i * 3) % LOAD.length], T1)]);
        L.push([21750, () => { ti('맵 로딩중', '§aDone!', T1); S('note.pling', 1.5); }]);
        RMODE.seq(el, L, 'i');
        return;
      }
      if (gs.ph === 'game') {
        // thieves drop first (portal sound), "경찰이온다" for everyone, then the cops drop and everyone gets the items
        const TY = [[4400, '경', '', 1], [4900, '경찰', '', 1], [5150, '경찰이', '', 1], [5400, '경찰이온', '', 1], [5900, '경찰이온다', '', .9], [6400, '경찰이온다', '§c2 §75 10', 1], [6900, '경찰이온다', '§c2 §65 §710', .7], [7400, '경찰이온다', '§c2 §65 §a10', .85]];
        RMODE.seq(el, [
          [0, () => { for (const p of RMODE.mine()) if (T(p) === 2) { RG.tp(p, D.pts.drop); p.mode = 'adventure'; p.clearEff(); p.hp = 20; } }, 1],
          [0, () => { if (mt === 2) S('portal.trigger'); if (mt === 1) ti('당신은 경찰 입니다.', '§a행운을 빌죠', T1); }],
          ...TY.map(([t, a, b, pi]) => [t, () => { ti(a, b, T1); S('note.hat', pi); }]),
          [COPT, () => {
            for (const p of RMODE.mine()) { const t = T(p); if (!t) continue; if (t === 1) RG.tp(p, D.pts.drop); p.clearInv(); p.mode = 'adventure';
              if (t === 1) { p.give({ id: SWORD(gs.online), n: 1 }); p.give({ id: 'cnr_band', n: 1 }); p.give({ id: 'cnr_lev', n: 16 }); } else { p.give({ id: 'cnr_run', n: 1 }); p.give({ id: 'cnr_jam', n: 1 }); p.give({ id: 'stone_pickaxe', n: 1 }); } }
          }, 1],
          [COPT, () => RUI.chat('[@] ' + RG.players().filter(p => T(p) === 1).map(p => p.name).join(', ') + '님이 경찰입니다!')],
        ], 'g');
        // HUD: time left; the vault subtitle (+ camera shutter, a Bedrock-only sound) when gold goes, the blaze shot when it comes back
        const left = gs.end - RG.hostNow(); RUI.actionbar('§a남은시간 §r' + RMODE.mmss(Math.min(left, 180000)));
        if (this._gold === undefined || this._rnd !== gs.rnd) { this._gold = gs.gold; this._gr = gs.gr; this._rnd = gs.rnd; }
        if (gs.gold < this._gold) { ti('§r', '금고가 털렸습니다. §c금고가 ' + gs.gold + '개 남았습니다.', T1); S('random.screenshot'); }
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
        case 'intro': if (el >= 22850) RG.setPh('game', { end: now + COPT + 180000 }); break; // 3 minutes from the cops' drop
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
      if (gs.ph === 'game' && t === 1 && a === 'arena' && jailed(p) && !(p.jailT > RG.tick)) { p.jailT = RG.tick + 5; RG.tp(p, D.pts.drop); if (p === RG.me) RUI.chat('§c경찰은 감옥안에 들어갈 수 없습니다.'); }
      // 전파마비: frozen in place (tp ~~~ every tick)
      if (p.jam > 0) { p.jam--; if (!p.jamAt) p.jamAt = [p.x, p.z]; p.x = p.jamAt[0]; p.z = p.jamAt[1]; p.vx = p.vz = 0; if (p.vy > 0) p.vy = 0; if (p === RG.me && p.jam >= 20) RMODE.ti('§r', '§c마비되셧습니다.', [0, 2, 0]); if (!p.jam) p.jamAt = null; }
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
      if (ev.t === 'band') { for (const p of RMODE.mine()) { if (T(p) === 2) p.addEff('slowness', 3, 3); if (T(p) === 1) p.addEff('speed', 3, 5); } RAU.play('chain', .8); if (T(RG.me) === 2) RG.title('§r', '§c전자발찌가 채워졌습니다!', { stay: 30 }); }
      if (ev.t === 'jam') { for (const p of RMODE.mine()) if (T(p) === 1) { p.jam = 30; p.jamAt = null; } RAU.play('portal', 2, false, .5); }
    },
    // the jail's iron door only opens from its button (stone button: 1 s)
    interact(x, y, z, B) { const k = RB_KEYS[RW.getM(x, y, z)] || ''; if (k.startsWith('door|iron')) return true; if (k.startsWith('lectern')) { RMODE.books(); return true; } if (x === -13 && y === 6 && z === 20 && k.startsWith('button')) { RG.useBlock(x, y, z, RG.me); RMODE.askStart(); return true; } return false; },
    afterUse(x, y, z) {
      const k = RB_KEYS[RW.getM(x, y, z)] || ''; if (!k.startsWith('button')) return;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 1; dy++) for (let dz = -2; dz <= 2; dz++) { const id = RW.getM(x + dx, y + dy, z + dz), q = (RB_KEYS[id] || '').split('|'); if (q[0] !== 'door' || q[1] !== 'iron' || q[3] === '1') continue;
        const n = RG.flipKey(id, 3); RG.setBlock(x + dx, y + dy, z + dz, n); setTimeout(() => { if (RW.getM(x + dx, y + dy, z + dz) === n) RG.setBlock(x + dx, y + dy, z + dz, id); }, 1000); RAU.at('door_open', RW.P(x + dx, y + dy, z + dz)); }
    },
    side() {
      const gs = RG.gs, L = RG.players();
      if (gs.ph !== 'game') return RMODE.side('§b경찰§r과 §6도둑', [['서버 인원', L.length], ['최소인원', '2명']]);
      const th = L.filter(p => T(p) === 2), j = th.filter(jailed).length;
      return RMODE.side('§b경찰§r과 §6도둑', [['남은 금고', gs.gold], ['남은 시간', RMODE.mmss(Math.min(gs.end - RG.hostNow(), 180000))], ['§b경찰', L.filter(p => T(p) === 1).length], ['§6도둑 §7(감옥)', (th.length - j) + ' §7(' + j + ')']]);
    },
    menu: {
      main({ B }) {
        const me = RG.me, inGame = RG.area(me) === 'arena' && !me.spectator && RG.gs.ph === 'game'; let h = '';
        h += B('게임으로 돌아가기', () => this.pause(false), 'full');
        h += B('게임 시작', () => { this.pause(false); RMODE.askStart(); }, RG.gs.ph === 'lobby' ? '' : 'dis', '최소인원 2명 · 혼자면 봇 수를 골라요');
        h += B(me.spectator ? '관전 끝내기' : '관전하기', () => { this.pause(false); this.spec(!me.spectator); }, me.spectator ? 'on' : '', '날아다니며 경기를 봐요');
        h += B('게임 규칙 & 정보', () => this.menuTo(() => RMODE.books()));
        h += B('시점: ' + ['1인칭', '3인칭 (뒤)', '3인칭 (앞)'][RR.third | 0], () => { RR.third = (RR.third + 1) % 3; this.menuDraw(); });
        h += B('설정...', () => this.menuGo('set'));
        h += B('봇 난이도: ' + ['§a쉬움', '§e보통', '§c어려움'][RG.gs.opts.botLv | 0], () => { if (!RG.isHost()) { this.chat('§c호스트 외 설정 불가능'); return; } RG.gs.opts.botLv = ((RG.gs.opts.botLv | 0) + 1) % 3; RMODE.saveOpts(); this.menuDraw(); }, '', '혼자 할 때 함께하는 봇');
        if (SITE.inFrame) h += B('§c게임 끄고 바탕화면으로', () => { RAU.stopBgm(); SITE.toParent({ t: 'close' }); }, 'full');
        return h;
      },
    },
    // ---------- bots ----------
    bot(b, I, A, L) {
      const t = T(b); if (!t) return;
      if (RG.gs.ph !== 'game') return;
      const tgts = RG.players().filter(p => p !== b && !p.spectator && p.alive !== false && RG.area(p) === 'arena');
      if (t === 1) { // cop: chase the nearest free thief (seen, or remembered for a while), cuffs ready
        const th = tgts.filter(p => T(p) === 2 && !jailed(p)); let tg = null, bd = 1e9;
        for (const p of th) { const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z); const seen = d < 48 && RBOT.los(b, p); if (seen) A.mem[p.id] = RG.tick; if ((seen || RG.tick - (A.mem[p.id] || -1e9) < 200 || d < 10) && d < bd) { bd = d; tg = p; } }
        if (!tg) for (const p of th) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; tg = p; } } // nobody in sight: walk toward the nearest one anyway (it's a small map)
        if (!tg || this.stuck(b, A, I)) return;
        RBOT.fight(b, A, I, tg, bd); this.unstick(b, A, I);
        const s = b.inv.findIndex(x => x && x.id === 'cnr_band'); if (s >= 0 && bd < 14 && Math.random() < .004 * L.turn) this.useItem(b, b.inv[s], RIT.cnr_band);
        const lv = b.inv.findIndex(x => x && x.id === 'cnr_lev'); if (lv >= 0 && tg.y - b.y > 2.5 && Math.hypot(tg.x - b.x, tg.z - b.z) < 4 && b.onGround) this.useItem(b, b.inv[lv], RIT.cnr_lev);
        return;
      }
      // thief
      if (jailed(b)) { if (RG.tick % 50 === 0) b.wander = rand(-Math.PI, Math.PI); b.yaw = lerpA(b.yaw, b.wander || 0, .2); I.f = .4; if (b.hx) I.jump = true; return; }
      const cops = tgts.filter(p => T(p) === 1); let near = null, nd = 1e9; for (const p of cops) { const d = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z); if (d < nd && (d < 6 || (d < 14 && RBOT.los(b, p)))) { nd = d; near = p; } }
      if (this.stuck(b, A, I)) return;
      if (near && nd < 9) { // run
        if (nd < 4.5) { const j = b.inv.findIndex(x => x && x.id === 'cnr_jam'); if (j >= 0) this.useItem(b, b.inv[j], RIT.cnr_jam); else { const r = b.inv.findIndex(x => x && x.id === 'cnr_run'); if (r >= 0) this.useItem(b, b.inv[r], RIT.cnr_run); } }
        const dx = b.x - near.x, dz = b.z - near.z, l = Math.hypot(dx, dz) || 1; RBOT.navTo(b, b.x + dx / l * 6 + rand(-1, 1), b.y, b.z + dz / l * 6 + rand(-1, 1), I); I.sprint = true; this.unstick(b, A, I); return;
      }
      // free a jailed friend: press the button next to the jail door
      const mates = tgts.filter(p => T(p) === 2 && jailed(p));
      if (mates.length && !A.btn) { const j = mapOf().jail; for (let dx = -8; dx <= 8 && !A.btn; dx++) for (let dy = -2; dy <= 6 && !A.btn; dy++) for (let dz = -8; dz <= 8; dz++) { const x = Math.floor(j[0]) + dx, y = Math.floor(j[1]) + dy, z = Math.floor(j[2]) + dz; if ((RB_KEYS[RW.getM(x, y, z)] || '').startsWith('button|stone')) { A.btn = [x, y, z]; break; } } }
      if (mates.length && A.btn && (A.goBtn || Math.random() < .002)) { A.goBtn = true; const c = RW.P(A.btn[0] + .5, A.btn[1], A.btn[2] + .5); const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < 2.6) { RMODE.look(b, c.x, c.y + .5, c.z); RG.useBlock(...A.btn, b); A.goBtn = false; return; } RBOT.navTo(b, c.x, c.y - 1, c.z, I); this.unstick(b, A, I); return; }
      // the vault
      const g = goldAt(), c = RW.P(g[0] + .5, g[1] + .5, g[2] + .5), d = Math.hypot(c.x - b.x, c.y - (b.y + b.eye), c.z - b.z);
      if (d < 4.3) { RMODE.look(b, c.x, c.y, c.z); if (RB_KEYS[RW.getM(...g)] === 'gold_block') { const pk = b.inv.findIndex(x => x && x.id === 'stone_pickaxe'); if (pk >= 0) { RBOT.hold(b, pk); RBOT.dig(b, g); A.digging = true; } } return; }
      RBOT.navTo(b, c.x, c.y - 1.5, c.z, I); this.unstick(b, A, I);
    },
    // walked into a wall for 2 s: wander off in a random direction for a moment
    unstick(b, A, I) { const k = Math.round(b.x * 2) + ',' + Math.round(b.z * 2); if (k !== A.pk) { A.pk = k; A.pkT = RG.tick; } else if (I.f && RG.tick - A.pkT > 40) { A.stuckT = RG.tick + 25; b.yaw += rand(1.5, 3); A.pkT = RG.tick; } },
    stuck(b, A, I) { if (A.stuckT > RG.tick) { I.f = 1; I.jump = b.hx; return true; } return false; },
  };
  return D ? M : null;
})());
