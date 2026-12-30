// ===================== vanilla resource pack (user-supplied, never bundled) =====================
// One button: the player's own browser fetches only the ~100 textures / sounds this game uses, straight from public
// Minecraft 1.21.4 asset mirrors (nothing is bundled in this HTML), and keeps them in IndexedDB on that device.
// Sources, tried per file in order: GitHub raw (InventivetalentDev/minecraft-assets, branch 1.21.4) -> jsDelivr mirror of the
// same repo -> for sounds, Mojang's own asset server (version manifest -> asset index -> resources.download.minecraft.net).
const PACK_SRC = ['https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/', 'https://cdn.jsdelivr.net/gh/InventivetalentDev/minecraft-assets@1.21.4/assets/minecraft/'];
const PACK_MOJANG = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const PACK_BLOCKS = {
  1: 'light_gray_concrete', 2: 'gray_concrete', 3: 'white_concrete', 4: 'orange_concrete', 5: 'red_concrete', 6: 'lime_concrete', 7: 'purple_concrete', 8: 'blue_concrete',
  9: 'quartz_block_bottom', 10: 'quartz_block_bottom', 11: 'quartz_block_bottom', 12: 'quartz_block_bottom', 13: 'quartz_block_bottom', 14: 'quartz_block_bottom', 15: 'quartz_block_bottom',
  16: 'oak_planks', 17: 'oak_planks', 18: ['stripped_jungle_log', 'stripped_jungle_log_top'], 19: 'glass',
  20: 'stone_bricks', 21: 'stone_bricks', 22: 'stone_bricks', 23: 'stone_bricks', 24: 'stone_bricks', 25: 'stone_bricks', 26: 'stone_bricks',
  27: 'sandstone_top', 28: 'diorite', 29: 'diorite', 30: 'ladder', 31: 'ladder', 32: 'ladder', 33: 'ladder', 35: 'birch_trapdoor',
  37: 'smooth_stone', 38: 'powder_snow', 39: 'lava_still', 40: 'ice', ...MAP_PACK, // 추가 맵의 블록 (01c_maps): 면마다 다른 텍스처 = BL[id].pf
};
// our sound key -> [vanilla sound event, fallback file stems under sounds/]
const PACK_SFX = {
  anvil: ['block.anvil.land', ['random/anvil_land']], arrowhit: ['entity.arrow.hit', ['random/bowhit']], bass: ['block.note_block.bass', ['note/bass']],
  bow: ['entity.arrow.shoot', ['random/bow']], chain: ['block.chain.step', ['block/chain/step']], click: ['ui.button.click', ['random/click']],
  death: ['entity.player.death', ['damage/hit']], drink: ['entity.generic.drink', ['random/drink']], eat: ['entity.generic.eat', ['random/eat']],
  explode: ['entity.generic.explode', ['random/explode']], firework: ['item.firecharge.use', ['mob/ghast/fireball4']], fizz: ['block.fire.extinguish', ['random/fizz']],
  glass: ['block.glass.break', ['random/glass']], hat: ['block.note_block.hat', ['note/hat']], hurt: ['entity.player.hurt', ['damage/hit']],
  levelup: ['entity.player.levelup', ['random/levelup']], pop: ['entity.item.pickup', ['random/pop']], reel: ['entity.fishing_bobber.retrieve', ['entity/bobber/retrieve']],
  shield: ['item.shield.block', ['item/shield/block']], shieldbreak: ['item.shield.break', ['random/break']], smash: ['item.mace.smash_ground_heavy', ['item/mace/smash_ground_heavy']],
  pling: ['block.note_block.pling', ['note/pling']], // 구다윤 빔: 날아갈수록 올라가는 음
  nbell: ['block.note_block.bell', ['note/bell']], nchime: ['block.note_block.chime', ['note/icechime']], nflute: ['block.note_block.flute', ['note/flute']], nxylo: ['block.note_block.xylophone', ['note/xylobone']], nbit: ['block.note_block.bit', ['note/bit']], // 직업 능력 소리 (SK.MCS)
  teleport: ['entity.enderman.teleport', ['mob/endermen/portal']], evoke: ['entity.evoker.cast_spell', ['mob/evocation_illager/cast']], evokeprep: ['entity.evoker.prepare_summon', ['mob/evocation_illager/prepare_summon']],
  beacon: ['block.beacon.activate', ['block/beacon/activate']], amethyst: ['block.amethyst_block.chime', ['block/amethyst/shimmer']], soul: ['particle.soul_escape', ['enchant/soulspeed/soulspeed']],
  leap: ['entity.goat.long_jump', ['mob/goat/jump']], macehit: ['item.mace.smash_ground', ['item/mace/smash_ground']], // 정연도령 점프 공격 (뛰어오름 · 내리찍음)
  totem: ['item.totem.use', ['item/totem/use_totem']], // 치트 활성화 (11j_cheat.js)
  thunder: ['entity.lightning_bolt.thunder', ['ambient/weather/thunder']], // 숨바꼭질 낙뢰
  nharp: ['block.note_block.harp', ['note/harp']], nguitar: ['block.note_block.guitar', ['note/guitar']], nbd: ['block.note_block.basedrum', ['note/bd']], nsnare: ['block.note_block.snare', ['note/snare']], // 숨바꼭질 테마곡 악기 (HS_MUS)
  gravel: ['block.gravel.break', ['dig/gravel']], // 두더지본찬 땅 파기
  spider: ['entity.spider.hurt', ['mob/spider/say']], wolfhurt: ['entity.wolf.hurt', ['mob/wolf/hurt']], splat: ['entity.slime.squish', ['mob/slime/big']],
  hit: ['entity.player.attack.strong', ['entity/player/attack/strong']], bigfall: ['entity.player.big_fall', ['damage/fallbig']], smallfall: ['entity.player.small_fall', ['damage/fallsmall']],
  atk_strong: ['entity.player.attack.strong', ['entity/player/attack/strong']], atk_weak: ['entity.player.attack.weak', ['entity/player/attack/weak']],
  atk_crit: ['entity.player.attack.crit', ['entity/player/attack/crit']], atk_kb: ['entity.player.attack.knockback', ['entity/player/attack/knockback']],
  st_grass: ['block.grass.step', ['step/grass']], st_gravel: ['block.gravel.step', ['step/gravel']], st_sand: ['block.sand.step', ['step/sand']], // 추가 맵 (세 신전 잔디 …)
  st_stone: ['block.stone.step', ['step/stone']], st_wood: ['block.wood.step', ['step/wood']], st_snow: ['block.powder_snow.step', ['block/powder_snow/step']],
  chainplace: ['block.chain.place', ['block/chain/break']], st_ladder: ['block.ladder.step', ['step/ladder']], st_metal: ['block.chain.step', ['block/chain/step']],
};
// 원본 파일이 작게 녹음된 소리를 다른 효과음과 비슷한 크기로 (리소스팩 소리에만)
const PACK_GAIN = { nbell: 2.5, nbit: 3, nchime: 3, nflute: 2, nxylo: 1.8, beacon: 2.5, soul: 5, amethyst: 12 };
// footstep group per block id (MC SoundType)
const STEP_OF = id => { const B = BL[id]; if (!B || !B.solid && !B.snow) return null; if (B.snow) return 'st_snow'; if (B.ladder) return 'st_ladder'; if (B.step) return B.step; if (id >= 48) return 'st_metal'; if (id === 18 || (id >= 16 && id <= 17) || id === 35) return 'st_wood'; return 'st_stone'; };

const IDB = {
  _db: null,
  db() { return this._db || (this._db = new Promise((res, rej) => { const r = indexedDB.open('apvp4', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async op(mode, f) { const d = await this.db(); return new Promise((res, rej) => { const tx = d.transaction('kv', mode); const st = tx.objectStore('kv'); const r = f(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }); },
  get(k) { return this.op('readonly', s => s.get(k)); }, set(k, v) { return this.op('readwrite', s => s.put(v, k)); }, del(k) { return this.op('readwrite', s => s.delete(k)); },
};

// ===== 마인크래프트 리소스팩 통합 관리 (MCPACK, 사용자 요청): 게임별로 따로 받지 않고 사이트 전체가 한 캐시를 같이 씀 =====
// · 파일 캐시: IndexedDB apvp4 'mcpack' = { files: {에셋 경로: Blob | ArrayBuffer}, miss: [서버에 없는 경로] }. 4중인격(PACK) · 랜덤블록 · 경찰과 도둑 · 눈싸움(RPACK)이
//   PACK.get 대신 MCPACK.get으로 받으니 한 게임에서 받은 텍스처 · 사운드는 다른 게임에서 다시 안 받음 (없는 것만 서버에서)
// · 켜기/끄기 localStorage mc_pack_on, 첫 실행에 묻기 mc_pack_asked: 모든 게임 + 데스크톱 설정 → 🧱 리소스팩이 같이 씀
// · 한 게임에서 받아 두면 다른 게임은 처음 열 때 캐시에서 알아서 만듦 (PACK.boot / RPACK.boot의 auto)
const MCPACK = {
  files: null, miss: null, _ld: null, _sv: 0,
  on() { try { const v = localStorage.getItem('mc_pack_on'); if (v !== null) return v !== '0'; return localStorage.getItem('apvp_pack_on') !== '0' && localStorage.getItem('rbs_pack_on') !== '0'; } catch (e) { return true; } },
  setOn(v) { try { localStorage.setItem('mc_pack_on', v ? '1' : '0'); } catch (e) { } },
  asked() { try { return !!localStorage.getItem('mc_pack_asked'); } catch (e) { return false; } },
  setAsked() { try { localStorage.setItem('mc_pack_asked', '1'); } catch (e) { } },
  load() { return this._ld || (this._ld = (async () => { let d = null; try { d = await IDB.get('mcpack'); } catch (e) { } this.files = (d && d.files) || {}; this.miss = new Set((d && d.miss) || []); return this.files; })()); },
  count() { return this.files ? Object.keys(this.files).length : 0; },
  bytes() { let n = 0; for (const k in this.files || {}) { const v = this.files[k]; n += v.byteLength || v.size || 0; } return n; },
  has() { return this.count() > 0; },
  save() { clearTimeout(this._sv); this._sv = setTimeout(() => IDB.set('mcpack', { files: this.files, miss: [...this.miss] }).catch(() => { }), 1500); },
  // one asset by path ('textures/block/stone.png', 'sounds/random/click.ogg', 'sounds.json'): the cache first, then the mirrors (PACK.get)
  async get(path) {
    await this.load(); const c = this.files[path]; if (c) return c instanceof ArrayBuffer ? c.slice(0) : await c.arrayBuffer(); // decodeAudioData detaches its buffer -> always a copy
    if (this.miss.has(path)) return null;
    const d = await PACK.get(path); if (d && d.byteLength) { this.files[path] = path.endsWith('.png') ? new Blob([d], { type: 'image/png' }) : d.slice(0); this.save(); PKUP.done(path, true); return d; }
    if (await this.up()) { this.miss.add(path); this.save(); } // only remember 'not on the server' when the server answers right now (offline: try again next time)
    PKUP.done(path, false); return null;
  },
  up() { if (!this._up || Date.now() - (this._upT || 0) > 15000) { this._upT = Date.now(); this._up = fetch(PACK_SRC[0] + 'sounds.json', { method: 'HEAD', mode: 'cors', cache: 'no-store' }).then(r => r.ok, () => false); } return this._up; },
  // files a game already saved before this cache existed (old 'pack' / 'rbs_pack'): copied in once so nothing is downloaded again
  async seed(list) { await this.load(); let n = 0; for (const [p, b] of list) if (b && !this.files[p]) { this.files[p] = b; n++; } if (n) this.save(); },
  async clear() { await this.load(); this.files = {}; this.miss = new Set(); clearTimeout(this._sv); try { await IDB.del('mcpack'); await IDB.del('pack'); await IDB.del('rbs_pack'); } catch (e) { } },
};

// ===== 게임에 들어갈 때 리소스팩에서 새로 받을 것이 있으면 뜨는 팝업 (PKUP, 사용자 요청) =====
// 자동으로 받는 곳(PACK/RPACK의 boot · apply · ensure, BESND)이 받기 전에 plan(경로들)을 부르면 캐시에 없는 것만 세어 진행도를 보여 주고, MCPACK.get이 done()으로 알린다.
// 다 받으면 알아서 닫힘 · 못 받은 게 있으면 '다시 받기' · '받으면서 시작하기'는 숨기기만 함(다운로드는 계속). 첫 실행 질문(APDL/RDL)이 있거나 아직 안 물었으면 안 뜸
const PKUP = {
  st: new Map(), el: null, hid: false, t: 0, retry: null, _sk: null, // st: 경로 -> 0 받는 중 / 1 끝 / 2 실패
  game() { return typeof RMODE !== 'undefined' && RMODE.cur ? RMODE.cur.name : APP === 'rbs' ? '랜덤블록 서바이벌' : '4중인격 PvP'; },
  async plan(paths) {
    await MCPACK.load(); if (!MCPACK.on() || !(MCPACK.asked() || MCPACK.has()) || $('apDl') || $('rbDl')) return;
    const add = [...new Set(paths)].filter(p => !MCPACK.files[p] && !MCPACK.miss.has(p) && this.st.get(p) !== 0); if (!add.length) return;
    if (!this.el) this.st.clear(); clearTimeout(this.t); for (const p of add) this.st.set(p, 0); this.draw();
  },
  done(p, ok) { if (this.st.get(p) !== 0) return; this.st.set(p, ok || MCPACK.miss.has(p) ? 1 : 2); this.draw(); }, // 서버에 아예 없는 이름은 실패로 안 침
  box(html) { if (!this.el) { if (document.pointerLockElement) document.exitPointerLock(); this.el = document.createElement('div'); this.el.className = 'apdl pkup'; this.el.id = 'pkUp'; document.body.appendChild(this.el); } this.el.innerHTML = '<div class="apw">' + html + '</div>'; },
  draw() {
    if (this.hid) return; const V = [...this.st.values()], N = V.length, d = V.filter(v => v).length, bad = V.filter(v => v === 2).length, end = d === N;
    const snd = [...this.st.keys()].filter(p => p.includes('sounds')).length, what = [N - snd ? '텍스처 ' + (N - snd) + '개' : '', snd ? '사운드 ' + snd + '개' : ''].filter(Boolean).join(' · ');
    if (!this.el || this.el.dataset.m !== 'run' + end + N) {
      this.box('<h3>🧱 ' + (!end ? '리소스팩 새로 받는 중…' : bad ? '리소스팩을 다 받지 못했어요' : '리소스팩 받기 완료') + '</h3><p>' + (end && bad ? bad + '개를 받지 못했어요. 인터넷 연결을 확인해 주세요.<br>받지 않아도 직접 만든 텍스처와 합성음으로 게임할 수 있어요.' : '<b>' + esc(this.game()) + '</b>에 필요한 마인크래프트 리소스팩 파일이 새로 생겼어요.<br>' + what + ' · 한 번 받으면 이 브라우저에 저장돼요.') + '</p>'
        + '<div class="apdp' + (end && bad ? ' bad' : '') + '"><i></i><em></em></div><div class="apdb">' + (end && bad ? '<button data-k="x">그냥 시작하기</button><button class="on" data-k="r">다시 받기</button>' : '<button data-k="' + (end ? 'x' : 'h') + '"' + (end ? ' class="on"' : '') + '>' + (end ? '확인' : '받으면서 시작하기') + '</button>') + '</div>');
      this.el.dataset.m = 'run' + end + N;
      for (const b of this.el.querySelectorAll('[data-k]')) b.onclick = () => { if (b.dataset.k === 'r') this.again(); else { if (b.dataset.k === 'h') this.hid = true; this.close(); } };
    }
    this.el.querySelector('.apdp i').style.width = Math.round((d - bad) / N * 100) + '%'; this.el.querySelector('.apdp em').textContent = (d - bad) + ' / ' + N;
    clearTimeout(this.t); if (end && !bad) this.t = setTimeout(() => this.close(), 2500);
  },
  close() { clearTimeout(this.t); if (this.el) this.el.remove(); this.el = null; if (this._sk) this._sk(); },
  skip() { return new Promise(r => { this._sk = r; }); }, // 팝업을 닫으면 풀림: 부팅이 다운로드를 기다리지 않게
  async again() {
    const F = [...this.st].filter(([, v]) => v === 2).map(([p]) => p); for (const p of F) this.st.set(p, 0); this.draw(); MCPACK._upT = 0;
    try { const be = F.filter(p => p.startsWith('be/')); if (be.length) BESND.again(be); const r = F.filter(p => !p.startsWith('be/')); if (r.length && this.retry) await this.retry(r.some(p => p.startsWith('sounds'))); } catch (e) { console.error(e); }
    for (const p of F) if (!p.startsWith('be/')) this.done(p, !!MCPACK.files[p]);
  },
  // 자동으로 받지 못하는 새 텍스처(리소스팩 업데이트 버튼과 같은 것)가 남았으면 지금 받을지 물음. '나중에'는 이 버전 동안 다시 안 물음
  offer(paths, go) {
    let lt = null; try { lt = localStorage.getItem('mc_pack_later'); } catch (e) { } const ver = typeof SITE_VER !== 'undefined' ? SITE_VER : '';
    if (!paths.length || this.el || this.hid || !MCPACK.on() || $('apDl') || $('rbDl') || lt === ver) return;
    this.box('<h3>🧱 리소스팩 업데이트</h3><p><b>' + esc(this.game()) + '</b>에 새 텍스처 ' + paths.length + '개가 추가됐어요. 지금 받을까요?<br>나중에 설정 → 리소스팩 업데이트에서도 받을 수 있어요.</p><div class="apdb"><button data-k="0">나중에</button><button class="on" data-k="1">지금 받기</button></div>');
    for (const b of this.el.querySelectorAll('[data-k]')) b.onclick = () => { this.close(); if (b.dataset.k === '1') this.plan(paths).then(go); else try { localStorage.setItem('mc_pack_later', ver); } catch (e) { } };
  },
};

// 첫 실행 '외부 다운로드' 화면 (랜덤블록 RDL과 같은 방식, 사용자 요청): 바닐라 리소스팩이 없으면 한 번만 묻고(apvp_dl_asked) 고르면 받음.
// 받는 동안에도 게임을 시작할 수 있고 나중에 설정 → 리소스팩에서 바꿀 수 있음
const APDL = {
  need() { if (typeof APVP_DEV !== 'undefined' && APVP_DEV) return false; try { if (localStorage.getItem('apvp_dl_asked')) return false; } catch (e) { } return !PACK.has && !MCPACK.asked(); }, // 리소스팩은 사이트 전체에서 한 번만 물음 (mc_pack_asked)
  show() {
    if (!this.need() || $('apDl')) return; if (document.pointerLockElement) document.exitPointerLock();
    const el = document.createElement('div'); el.className = 'apdl'; el.id = 'apDl';
    el.innerHTML = '<div class="apw"><h3>📦 외부 다운로드</h3><p>게임에 들어 있지 않은 파일을 이 기기의 브라우저가 외부에서 직접 받아 저장해요.<br>받을 것을 골라 주세요 · 나중에 설정에서도 바꿀 수 있어요.</p>'
      + '<label class="apdo"><input type="checkbox" id="apdlPack" checked><div><b>🧱 마인크래프트 리소스팩</b><small>1.21.4 바닐라 텍스처 · 사운드 (공식 미러) · 없으면 직접 만든 텍스처와 합성음을 써요</small></div></label>'
      + '<div class="apdb"><button data-dl="0">받지 않기</button><button class="on" data-dl="1">선택한 것 받기</button></div></div>';
    document.body.appendChild(el);
    for (const b of el.querySelectorAll('[data-dl]')) b.onclick = () => this.start(b.dataset.dl === '1' && $('apdlPack').checked);
  },
  start(pack) {
    try { localStorage.setItem('apvp_dl_asked', '1'); } catch (e) { } MCPACK.setAsked(); if (!pack) MCPACK.setOn(false); AU.init();
    if (!pack) { this.close(); return; }
    const w = $('apDl').querySelector('.apw');
    w.innerHTML = '<h3>📦 외부 다운로드 중…</h3><p>받는 동안에도 게임을 시작할 수 있어요 (다운로드는 계속돼요).</p><b class="apdh">🧱 마인크래프트 리소스팩</b><div class="apdp"><i style="width:0"></i><em>대기 중</em></div>'
      + '<div class="apdb"><button id="apdlGo">받으면서 시작하기</button></div>';
    $('apdlGo').onclick = () => this.close();
    const pk = w.querySelector('.apdp'), st0 = UI.packStatus;
    UI.packStatus = function (m) {
      st0.call(UI, m); const mm = /(\d+)\/(\d+)/.exec(m || '');
      if (mm) pk.firstChild.style.width = Math.round(mm[1] / mm[2] * 100) + '%';
      pk.lastChild.textContent = m || (PACK.has ? '✔ 완료' : '✖ 실패');
      if (m && /실패/.test(m)) pk.classList.add('bad');
      if (!m || /실패/.test(m)) { pk.classList.toggle('ok', PACK.has); pk.firstChild.style.width = PACK.has ? '100%' : '0'; UI.packStatus = st0; const g = $('apdlGo'); if (g) { g.textContent = PACK.has ? '✔ 다 받았어요 · 시작하기' : '닫기'; g.classList.add('on'); } const h = w.querySelector('h3'); if (h) h.textContent = PACK.has ? '📦 외부 다운로드 완료' : '📦 외부 다운로드 실패'; }
    };
    PACK.download();
  },
  close() { const el = $('apDl'); if (el) el.remove(); },
};

const PACK = {
  art: {}, on: false, has: false, data: null, bufs: {}, orig: null, busy: false,
  async boot() {
    PKUP.retry = async snd => { while (this.busy || this._ens) await new Promise(r => setTimeout(r, 200)); this.tried = new Set(); await (this.has && !snd ? this.update() : this.download(true)); };
    try { const d = await IDB.get('pack'); if (d && d.tex) { this.data = d; this.has = true; this.on = MCPACK.on(); MCPACK.seed(Object.entries(d.tex).map(([n, b]) => ['textures/block/' + n + '.png', b]).concat(Object.entries(d.itex || {}).map(([p, b]) => ['textures/' + p + '.png', b]))); if (this.on) await this.apply(); } } catch (e) { }
    if (!this.has && MCPACK.on()) { await MCPACK.load(); if (MCPACK.has()) this.download(true); } // 다른 게임에서 받아 둔 리소스팩 -> 캐시에서 만듦
    UI.packStatus();
    setTimeout(() => { if (this.on && !this.busy && !this._ens) PKUP.offer(this.missing().map(p => 'textures/' + p + '.png'), () => this.update()); }, 4000); // ensure()가 못 받은 것
  },
  async fetchBuf(url) { try { const r = await fetch(url, { mode: 'cors', cache: 'force-cache' }); if (!r.ok) return null; return await r.arrayBuffer(); } catch (e) { return null; } },
  async mojangIndex() { // path -> object URL on Mojang's asset server (sounds only live there)
    if (this._mj !== undefined) return this._mj; this._mj = null;
    try {
      const m = await (await fetch(PACK_MOJANG)).json(); const v = m.versions.find(v => v.id === '1.21.4'); const vj = await (await fetch(v.url)).json(); const ai = await (await fetch(vj.assetIndex.url)).json();
      const o = {}; for (const k in ai.objects) if (k.startsWith('minecraft/')) { const h = ai.objects[k].hash; o[k.slice(10)] = 'https://resources.download.minecraft.net/' + h.slice(0, 2) + '/' + h; } this._mj = o;
    } catch (e) { }
    return this._mj;
  },
  async get(path) {
    for (const b of PACK_SRC) { const d = await this.fetchBuf(b + path); if (d && d.byteLength) return d; }
    if (path.startsWith('sounds')) { const mj = await this.mojangIndex(); if (mj && mj[path]) { const d = await this.fetchBuf(mj[path]); if (d) return d; } }
    return null;
  },
  sndPaths(sj, k) { // 효과음 키 -> 받을 파일 경로들 (sounds.json, 없으면 어림한 파일 이름)
    const [ev, stems] = PACK_SFX[k], L = [];
    const e = sj && sj[ev]; if (e && e.sounds) for (const s of e.sounds) { const nm = typeof s === 'string' ? s : (s.type === 'event' ? null : s.name); if (nm) L.push('sounds/' + nm.replace(/^minecraft:/, '') + '.ogg'); }
    if (!L.length) for (const st of stems) { L.push('sounds/' + st + '.ogg'); for (let i = 1; i <= 4; i++) L.push('sounds/' + st + i + '.ogg'); }
    return L.slice(0, 6);
  },
  // 리소스팩을 받은 뒤에 새로 생긴 효과음(PACK_SFX): 한 번 받아서 저장 (접속마다 한 번만 시도)
  async ensureSnd() {
    if (this._sndT || !this.data) return; this._sndT = true; const D = this.data, S = D.snd || (D.snd = {}), ks = Object.keys(PACK_SFX).filter(k => !S[k]); if (!ks.length) return;
    let sj = null; const b = await MCPACK.get('sounds.json'); if (b) try { sj = JSON.parse(new TextDecoder().decode(b)); } catch (e) { }
    const L = ks.flatMap(k => this.sndPaths(sj, k).map(f => [k, f])); await PKUP.plan(L.map(x => x[1])); let n = 0;
    await Promise.all(L.map(async ([k, f]) => { const d = await MCPACK.get(f); if (d) { (S[k] || (S[k] = [])).push(d); n++; } }));
    if (n && this.data === D) { D.ns = (D.ns || 0) + n; try { await IDB.set('pack', D); } catch (e) { } await this.decode(); }
  },
  async download(auto) { // auto === true: 게임에 들어갈 때 알아서 받는 것 -> PKUP 팝업
    if (this.busy) return; this.busy = true; AU.init(); UI.packStatus('리소스팩 준비 중…'); const get = p => MCPACK.get(p);
    try {
      const tex = {}, snd = {}; let nt = 0, ns = 0;
      const names = [...new Set(Object.values(PACK_BLOCKS).flatMap(v => [].concat(v)))];
      let sj = null; const sjb = await get('sounds.json'); if (sjb) try { sj = JSON.parse(new TextDecoder().decode(sjb)); } catch (e) { }
      const jobs = [], paths = names.map(n => 'textures/block/' + n + '.png').concat(ITEM_TEX_PATHS().map(p => 'textures/' + p + '.png'));
      for (const n of names) jobs.push(async () => { const d = await get('textures/block/' + n + '.png'); if (d) { tex[n] = new Blob([d], { type: 'image/png' }); nt++; } });
      const itex = {}; for (const pth of ITEM_TEX_PATHS()) jobs.push(async () => { const d = await get('textures/' + pth + '.png'); if (d) { itex[pth] = new Blob([d], { type: 'image/png' }); nt++; } });
      for (const k in PACK_SFX) {
        for (const f of this.sndPaths(sj, k)) if (paths.push(f)) jobs.push(async () => { const d = await get(f); if (d) { (snd[k] || (snd[k] = [])).push(d); ns++; } });
      }
      if (auto === true) await PKUP.plan(paths);
      let done = 0; const total = jobs.length; let q = 0;
      await Promise.all(Array.from({ length: 6 }, async () => { while (q < jobs.length) { const j = jobs[q++]; await j(); UI.packStatus('받는 중… ' + (++done) + '/' + total); } }));
      if (!nt && !ns) throw new Error('에셋 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요');
      const miss = names.filter(n => !tex[n]).map(n => 'block/' + n).concat(ITEM_TEX_PATHS().filter(p => !itex[p])).filter(p => MCPACK.miss.has('textures/' + p + '.png')); // not on the asset server: don't offer them as an update
      this.data = { tex, itex, snd, name: '1.21.4 바닐라', nt, ns, miss: nt ? miss : [], ver: typeof SITE_VER !== 'undefined' ? SITE_VER : '', at: Date.now() }; this.has = true;
      try { await IDB.set('pack', this.data); } catch (e) { }
      this.on = true; MCPACK.setOn(true); MCPACK.setAsked();
      this.bufs = {}; this.slots = null; await this.apply(); UI.packStatus();
    } catch (e) { UI.packStatus('적용 실패: ' + (e.message || e)); }
    this.busy = false;
  },
  // textures this version of the game uses that the saved pack doesn't have yet (added after the player downloaded it):
  // shown as the '리소스팩 업데이트' button. data.miss = paths the asset server didn't have (not offered again)
  missing() {
    if (!this.has || !this.data) return []; const D = this.data, T = D.tex || {}, I = D.itex || {}, no = new Set(D.miss || []);
    const blk = [...new Set(Object.values(PACK_BLOCKS).flatMap(v => [].concat(v)))].filter(n => !T[n]).map(n => 'block/' + n);
    return [...new Set(blk.concat(ITEM_TEX_PATHS().filter(p => !I[p])))].filter(p => !no.has(p) && !(MCPACK.miss && MCPACK.miss.has('textures/' + p + '.png')));
  },
  async update() {
    const miss = this.missing(); if (this.busy || !miss.length) return; this.busy = true; UI.packStatus('새 텍스처 받는 중… 0/' + miss.length);
    const D = this.data, T = D.tex || (D.tex = {}), I = D.itex || (D.itex = {}), blk = new Set(Object.values(PACK_BLOCKS).flatMap(v => [].concat(v))), itm = new Set(ITEM_TEX_PATHS());
    let n = 0, done = 0; const got = new Set();
    await Promise.all(miss.map(async p => { const d = await MCPACK.get('textures/' + p + '.png'); if (d) { const b = new Blob([d], { type: 'image/png' }); const nm = p.slice(6); if (p.startsWith('block/') && blk.has(nm)) T[nm] = b; if (itm.has(p)) I[p] = b; got.add(p); n++; } UI.packStatus('새 텍스처 받는 중… ' + (++done) + '/' + miss.length); }));
    if (n) { D.miss = (D.miss || []).concat(miss.filter(p => MCPACK.miss.has('textures/' + p + '.png'))); D.nt = (D.nt || 0) + n; D.ver = typeof SITE_VER !== 'undefined' ? SITE_VER : D.ver; try { await IDB.set('pack', D); } catch (e) { } if (this.on) await this.apply(); }
    this.busy = false; UI.packStatus(n ? '리소스팩 업데이트 완료 · 새 텍스처 ' + n + '개' : '업데이트 실패: 에셋 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요');
  },
  // textures that items added later need (dev-tool / uploaded jobs, new native items) but the saved pack doesn't have yet:
  // fetched once on demand, saved with the pack, then the art is rebuilt (what this misses stays on the update button)
  async ensure() {
    if (!this.has || !this.on || !this.data || this._ens) return; this.tried = this.tried || new Set();
    const T = this.data.itex || (this.data.itex = {}); const miss = ITEM_TEX_PATHS().filter(p => !T[p] && !this.tried.has(p));
    const texOf = A => A.cube ? A.cube : A.l.map(l => l[0]); const stale = () => Object.keys(ITEM_ART).some(id => !this.art[id] && texOf(ITEM_ART[id]).every(p => T[p]));
    if (!miss.length) { if (stale()) await this.apply(); UI.packStatus(); return; }
    this._ens = true; let n = 0;
    try { if (!this._ens1) { this._ens1 = true; await PKUP.plan(miss.map(p => 'textures/' + p + '.png')); } // 들어갈 때 한 번만 팝업 (경기 중 업로드된 직업 때문에 뜨지 않게)
      await Promise.all(miss.map(async p => { this.tried.add(p); try { const d = await MCPACK.get('textures/' + p + '.png'); if (d) { T[p] = new Blob([d], { type: 'image/png' }); n++; } } catch (e) { } }));
      if (n) { try { await IDB.set('pack', this.data); } catch (e) { } } if (n || stale()) await this.apply();
      if (DEV.on) DEV.log(n === miss.length ? 'ok' : 'warn', '리소스팩: 새 아이템 텍스처 ' + n + '/' + miss.length + '개 받음' + (n < miss.length ? ' (없는 이름: ' + miss.filter(p => !T[p]).join(', ') + ')' : ''));
    } finally { this._ens = false; UI.packStatus(); }
  },
  async apply() {
    if (!this.data) return; const gfx = R.gfx; if (!gfx || !gfx.atlasCv) return;
    const g = gfx.atlasCv.getContext('2d'); const slot = {}; let next = 64;
    for (const n in this.data.tex) {
      try { const img = await createImageBitmap(this.data.tex[n]); const s = next++; slot[n] = s; const w = img.width, h = Math.min(img.height, img.width); g.clearRect((s % ATL) * TS, Math.floor(s / ATL) * TS, TS, TS); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, w, h, (s % ATL) * TS, Math.floor(s / ATL) * TS, TS, TS); } catch (e) { }
    }
    this.art = {}; try { next = await this.buildArt(g, next); } catch (e) { console.error(e); }
    gfx.refreshAtlas();
    if (!this.orig) { this.orig = {}; for (const id in PACK_BLOCKS) { const B = BL[id]; this.orig[id] = { tile: B.tile, tileTop: B.tileTop, col: B.col }; } }
    for (const id in PACK_BLOCKS) { const v = [].concat(PACK_BLOCKS[id]); const B = BL[id]; if (B.pf) { B.ft = B.pf.map((n, f) => slot[n] ?? B.ft0[f]); B.fc = B.pf.map((n, f) => slot[n] === undefined ? B.fc0[f] : MAP_TINT[n] || [1, 1, 1]); continue; } if (slot[v[0]] === undefined) continue; B.tile = slot[v[0]]; if (v[1] && slot[v[1]] !== undefined) B.tileTop = slot[v[1]]; B.col = [1, 1, 1]; }
    this.remesh(); await this.decode(); setTimeout(() => this.ensure().then(() => this.ensureSnd()).catch(() => { }), 500);
  },
  async buildArt(g, next) {
    const T = this.data.itex || {}; const img = {}; for (const k in T) try { img[k] = await createImageBitmap(T[k]); } catch (e) { }
    const px = (bm) => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(bm, 0, 0, bm.width, Math.min(bm.width, bm.height), 0, 0, 16, 16); return x.getImageData(0, 0, 16, 16).data; };
    const slotOf = {}; const put = (k) => { if (slotOf[k] !== undefined || !img[k]) return slotOf[k]; const s = next++; const bm = img[k]; g.clearRect((s % ATL) * TS, Math.floor(s / ATL) * TS, TS, TS); g.drawImage(bm, 0, 0, bm.width, Math.min(bm.width, bm.height), (s % ATL) * TS, Math.floor(s / ATL) * TS, TS, TS); return slotOf[k] = s; };
    for (const id in ITEM_ART) {
      const A = ITEM_ART[id];
      if (A.cube) { // isometric icon + atlas tiles for the held cube
        const [sd, tp, saw] = A.cube; if (!img[sd] || !img[tp]) continue; // saw: 절단기 (몸통이 9/16 높이라 윗면을 7px 내리고, 가운데에 톱날)
        const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
        const face = (bm, m, dark) => { x.setTransform(...m); x.drawImage(bm, 0, 0, bm.width, Math.min(bm.width, bm.height), 0, 0, 16, 16); if (dark) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,' + dark + ')'; x.fillRect(0, 0, 16, 16); x.globalCompositeOperation = 'source-over'; } };
        face(img[sd], [1, .5, 0, 1, 0, 8], .2); face(img[sd], [1, -.5, 0, 1, 16, 16], .4); face(img[tp], [1, .5, -1, .5, 16, saw ? 7 : 0], 0);
        if (saw && img[saw]) { const w = Math.min(img[saw].width, img[saw].height) / 16; x.setTransform(1, .5, 0, 1, 8, -5); x.drawImage(img[saw], w, 9 * w, 14 * w, 7 * w, 1, 9, 14, 7); } x.setTransform(1, 0, 0, 1, 0, 0);
        this.art[id] = { icon: c.toDataURL(), cube: [put(sd), put(tp)] }; if (saw) this.art[id].saw = put(saw) ?? -1; continue;
      }
      if (!A.l.every(l => img[l[0]])) continue;
      const out = new Uint8ClampedArray(16 * 16 * 4);
      for (const [k, tint] of A.l) { const d = px(img[k]); const tr = tint ? [(tint >> 16 & 255) / 255, (tint >> 8 & 255) / 255, (tint & 255) / 255] : [1, 1, 1];
        for (let i = 0; i < 256; i++) { const a = d[i * 4 + 3] / 255; if (a <= 0) continue; for (let c = 0; c < 3; c++) out[i * 4 + c] = d[i * 4 + c] * tr[c] * a + out[i * 4 + c] * (1 - a); out[i * 4 + 3] = Math.max(out[i * 4 + 3], d[i * 4 + 3]); } }
      const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').putImageData(new ImageData(out, 16, 16), 0, 0);
      this.art[id] = { icon: c.toDataURL(), h: !!A.h, runs: ART.runsOf((x, y) => { const i = (y * 16 + x) * 4; return out[i + 3] > 100 ? [out[i], out[i + 1], out[i + 2]] : null; }, 16, 16) };
    }
    return next;
  },
  unapply() {
    if (this.orig) for (const id in this.orig) { const B = BL[id], o = this.orig[id]; if (B.pf) { B.ft = B.ft0; B.fc = B.fc0; continue; } B.tile = o.tile; B.col = o.col; if (o.tileTop === undefined) delete B.tileTop; else B.tileTop = o.tileTop; }
    this.remesh();
  },
  remesh() { const W = G.world; if (W) for (let i = 0; i < W.cx * W.cy * W.cz; i++) W.dirty.add(i); },
  async decode() {
    if (!AU.ctx || !this.data || !this.on) return;
    for (const k in this.data.snd) { if (this.bufs[k]) continue; this.bufs[k] = []; for (const ab of this.data.snd[k]) { try { this.bufs[k].push(await AU.ctx.decodeAudioData(ab.slice(0))); } catch (e) { } } }
  },
  async setOn(v) { this.on = !!v && this.has; MCPACK.setOn(this.on); if (this.on) await this.apply(); else this.unapply(); UI.packStatus(); },
  async clear() { this.unapply(); this.on = false; this.has = false; this.data = null; this.bufs = {}; await MCPACK.clear(); UI.packStatus(); }, // 통합 캐시까지 지움 (모든 게임)
  // returns true when a vanilla sound played (then the synthesized one is skipped)
  play(kind, pos, vol, pitch) {
    if (!this.on || !AU.ctx) return false; const L = this.bufs[kind]; if (!L || !L.length) return false;
    const g0 = AU.gainFor(pos, vol, 16); if (g0 <= 0.01) return true;
    const c = AU.ctx, s = c.createBufferSource(); s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = pitch * (kind.startsWith('st_') || kind === 'hurt' || kind === 'spider' || kind === 'wolfhurt' ? .9 + Math.random() * .2 : 1);
    const g = c.createGain(); g.gain.value = g0 * (PACK_GAIN[kind] || 1); s.connect(g); g.connect(AU.sfxBus || AU.master); s.start(); return true;
  },
};

// ===================== item art: original item models (from the server's /give commands) =====================
// 마크 파티클 그림 (G.particles 'mc', R.drawMcParts): 종류 -> 프레임 수 (0 = 한 장짜리, 이름에 번호 없음). 리소스팩 particle/<이름>[_번호]. 리소스팩을 안 켠 사람에게는 MCP_ALT(예전 네모 조각)로 보임
const MCP = { generic: 8, effect: 8, spell: 8, glitter: 8, spark: 8, critical_hit: 0, enchanted_hit: 0, angry: 0, glint: 0, flame: 0, heart: 0, damage: 0, glow: 0, explosion: 16, c_ice: 4, c_slime: 4, c_block: 4, c_dirt: 4 };
const MCP_SRC = { c_ice: 'block/blue_ice', c_slime: 'item/slime_ball', c_block: 'block/stone', c_dirt: 'block/dirt' }; // 부스러기: 블록 · 아이템 그림에서 4×4 조각을 잘라 씀 (마크 블록 부서지는 파티클처럼)
// 직업들이 쓰는 예전 종류 → 리소스팩을 켰을 때 대신 나올 마크 파티클 (G.particles 가 바꿈 → 모든 직업 · 커스텀 직업에 한꺼번에 적용, 사용자 요청). 리소스팩이 없을 때의 네모 조각은 원래 모양 그대로 (사용자 요청). 'sq' = 늘 네모 조각 (구다윤 빔)
const MCP_UP = { dust: 'mcdust', crit: 'mccrit', poof: 'mccloud', totem: 'mctotem', explosion: 'mcboom', flame: 'mcfire', burn: 'mcburn', heart: 'mcheart', hit: 'mchurt', glow: 'mcglow', red: 'mcred', spit: 'mcspit', slime: 'mcslime', ice: 'mcice', block: 'mcblock', dirt: 'mcdirt', suck: 'mcsuck', potion: 'mcpotion' };
const MCP_ALT = { mccrit: 'crit', mcmagic: 'dust', mcrod: 'dust', mcspark: 'crit', mccloud: 'poof', mcspell: 'dust', mceffect: 'dust', mcangry: 'spit', mchappy: 'glow', mctotem: 'totem', mcportal: 'glow', mcdirt: 'dirt' };
const MCP_TEX = () => Object.entries(MCP).flatMap(([k, n]) => MCP_SRC[k] ? [MCP_SRC[k]] : n ? [...Array(n)].map((_, i) => 'particle/' + k + '_' + i) : ['particle/' + k]);
// l: texture layers [path, tint] (bottom first), h: handheld (held diagonally like tools), cube: [side, top] block item
const POT = (c, b = 'item/potion') => ({ l: [['item/potion_overlay', c], [b]] });
const ITEM_ART = {
  breeze_rod: { l: [['item/breeze_rod']], h: 1 }, rush: { l: [['item/light_blue_dye']] }, baton: { l: [['item/chain']] }, colony: { l: [['block/frogspawn']] }, egg: { l: [['item/turtle_egg']] },
  frost: { l: [['item/diamond_sword']], h: 1 }, stone_sword: { l: [['item/stone_sword']], h: 1 }, icejail: { cube: ['block/blue_ice', 'block/blue_ice'] }, iron_sword: { l: [['item/iron_sword']], h: 1 }, bow: { l: [['item/bow']], h: 1 }, arrow: { l: [['item/arrow']] },
  luckybox: { l: [['item/honeycomb']] }, baghak: { l: [['item/filled_map']] }, pot_res: POT(0x9146F0), pot_spd: POT(0x33EBFF), dia_sword: { l: [['item/diamond_sword']], h: 1 },
  create: { cube: ['block/jukebox_side', 'block/jukebox_top'] }, wait: { l: [['item/music_disc_wait']] }, study: { l: [['item/music_disc_chirp']] }, v4: { l: [['item/cooked_cod']] }, runsuno: { l: [['item/music_disc_pigstep']] },
  stick_mace: { l: [['item/mace']], h: 1 }, grab: { l: [['block/tripwire_hook']] }, grabex: { cube: ['block/tnt_side', 'block/tnt_top'] },
  slime_axe: { l: [['item/stone_axe']], h: 1 }, cutter: { cube: ['block/stonecutter_side', 'block/stonecutter_top', 'block/stonecutter_saw'] } /* 셋째 = 톱날: 마크 모델처럼 높이 9/16 몸통 + 위로 솟은 톱날 */, slimeball: { l: [['item/slime_ball']] },
  hammer: { l: [['item/mace']], h: 1 }, drone: { l: [['item/firework_rocket']] }, destroy: { cube: ['block/tnt_side', 'block/tnt_top'] }, spinpot: POT(0xA9656A, 'item/splash_potion'),
  mace: { l: [['item/mace']], h: 1 }, rodwood: { l: [['item/fishing_rod']], h: 1 }, dance: { l: [['item/music_disc_cat']] }, dude_bullet: { l: [['item/gold_nugget']] }, df_find: { l: [['item/spyglass']] }, df_fish: { l: [['item/fishing_rod']], h: 1 }, jinju_crate: { cube: ['block/stripped_pale_oak_log', 'block/stripped_pale_oak_log_top'] }, crate: { cube: ['block/stripped_birch_log', 'block/stripped_birch_log_top'] },
  pot_heal: POT(0xF82423), pot_turtle: POT(0x8B71A0), pot_fire: POT(0xFF9900), pot_swift: POT(0x33EBFF), aglet: { l: [['item/yellow_candle']] },
  boots: { l: [['item/leather_boots', 0xA06540], ['item/leather_boots_overlay']] }, fish: { l: [['item/tropical_fish']] },
  chang: { l: [['item/ghast_tear']] }, gather: { l: [['item/ender_eye']] }, bdash: { l: [['item/feather']] }, squid: { l: [['item/ink_sac']] }, harder: { l: [['item/blaze_powder']] },
  _bow0: { l: [['item/bow_pulling_0']], h: 1 }, _bow1: { l: [['item/bow_pulling_1']], h: 1 }, _bow2: { l: [['item/bow_pulling_2']], h: 1 },
  ai_prompt: { l: [['item/amethyst_shard']], h: 1 }, ai_glasses: { l: [['item/spyglass']] }, big_data: { l: [['item/recovery_compass_00']] },
  sr_sword: { l: [['item/iron_sword']], h: 1 }, sr_pig: { l: [['item/porkchop']] }, sr_laser: { l: [['item/amethyst_shard']] }, sr_domain: { l: [['item/nether_star']] },
  sstaff: { l: [['item/blaze_rod']], h: 1 }, dogs: { l: [['item/bone']] }, fangl: { l: [['item/totem_of_undying']] }, rzone: { l: [['item/glowstone_dust']] }, fangc: { l: [['item/echo_shard']] }, drug: POT(0x8932B8),
};
const TEX_EXTRA = [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'particle/sweep_' + i).concat(MCP_TEX(), ['item/spyglass_model', 'entity/shield_base_nopattern', 'entity/trident', 'entity/banner_base']); // MC 휘두르기 그림 (R.drawSweeps) + 손에 든 망원경 · 방패 · 삼지창 · 깃대 모델 (HELD, 20c_held.js) + // js/jobs/<직업>.js 가 push: 리소스팩과 같이 받는 텍스처 경로 ('block/iron_block' …) → PACK.data.itex[경로]
const ITEM_TEX_PATHS = () => [...new Set(Object.values(ITEM_ART).flatMap(a => a.cube ? a.cube : a.l.map(l => l[0])).concat(['block/fire_0', 'entity/allay/allay'], TEX_EXTRA))]; // TEX_EXTRA: textures a job draws by itself (정연도령 철집 …) // + the burning-screen fire strip (UI.fireOv), 젬웬티 allay model (R.allayTex)
// 360's 3 / 6 / 0 are white banners with blue banner patterns (applied in order) - drawn here, no texture needed
const BANNER_PAT = {
  rod0: ['stripe_right', 'stripe_left', 'stripe_bottom', 'stripe_top', '!border'],
  rod6: ['stripe_right', '!half_horizontal', 'stripe_left', 'stripe_bottom', 'stripe_middle', '!border'],
  xbow3: ['stripe_middle', 'stripe_top', 'stripe_bottom', 'stripe_right', '!border'],
};
function bannerPixels(id) { // 20 x 40, rows of [r,g,b]
  const W = [249, 255, 254], B = [60, 68, 170]; const P = Array.from({ length: 40 }, () => Array.from({ length: 20 }, () => W));
  const fill = (f, c) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 20; x++) if (f(x, y)) P[y][x] = c; };
  const S = { stripe_left: (x) => x < 6, stripe_right: (x) => x >= 14, stripe_top: (x, y) => y < 10, stripe_bottom: (x, y) => y >= 30, stripe_middle: (x, y) => y >= 16 && y < 24, half_horizontal: (x, y) => y < 20, border: (x, y) => x < 2 || x >= 18 || y < 2 || y >= 38 };
  for (const p of BANNER_PAT[id]) { const white = p[0] === '!'; fill(S[white ? p.slice(1) : p], white ? W : B); }
  return P;
}
const ART = {
  cache: {}, // id -> { icon: dataURL, runs: [[x0,x1,y,col]], h, cube: [tileSide, tileTop], w, hgt, banner }
  runsOf(get, w, h) { const R = []; for (let y = 0; y < h; y++) { let x = 0; while (x < w) { const c = get(x, y); if (!c) { x++; continue; } let x1 = x + 1; while (x1 < w) { const d = get(x1, y); if (!d || d[0] !== c[0] || d[1] !== c[1] || d[2] !== c[2]) break; x1++; } R.push([x, x1, y, [c[0] / 255, c[1] / 255, c[2] / 255]]); x = x1; } } return R; },
  banner(id) {
    if (this.cache[id]) return this.cache[id];
    const P = bannerPixels(id); const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const g = cv.getContext('2d');
    for (let y = 0; y < 40; y++) for (let x = 0; x < 20; x++) { const c = P[y][x]; g.fillStyle = 'rgb(' + c + ')'; g.fillRect(10 + x, y, 1, 1); }
    return this.cache[id] = { icon: cv.toDataURL(), runs: this.runsOf((x, y) => P[y][x], 20, 40), banner: 1 };
  },
  // hand-drawn 16x16 sprites for items vanilla MC has no texture for (권총) - used only while the pack is on, like other item art
  PIX: {
    pistol: { P: { K: [38, 38, 44], D: [66, 66, 74], M: [104, 104, 114], L: [150, 150, 162], B: [112, 74, 42], b: [72, 46, 26] }, S: [
      '................', '................', '................', '................',
      '..KKKKKKKKKKKKK.', '.KLLLLLLLLLLLLMK', '.KMMMMMMMMMMMMDK', '.KDDDDDDDDKKKKK.',
      '..KDDBBKDDK.....', '..KBBbKK.KK.....', '..KBBbK.........', '.KBBbK..........',
      '.KBBbK..........', '.KbbbK..........', '..KKK...........', '................'] },
  },
  pix(id) {
    if (this.cache[id]) return this.cache[id]; const { P, S, cube } = this.PIX[id], at = (x, y) => P[S[y][x]] || null; if (cube) return this.cache[id] = this.cubePix(at, S.length);
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = at(x, y); if (c) { g.fillStyle = 'rgb(' + c + ')'; g.fillRect(x, y, 1, 1); } }
    return this.cache[id] = { icon: cv.toDataURL(), runs: this.runsOf(at, 16, 16) };
  },
  cubePix(at, n) { // PIX의 cube: 1 = 여섯 면이 모두 이 그림(n×n)인 정육면체 (백학 공격 머리): 블록 아이템 같은 아이콘, 손에는 HELD.faceCube
    const f = document.createElement('canvas'); f.width = f.height = n; const q = f.getContext('2d'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = at(x, y); if (c) { q.fillStyle = 'rgb(' + c + ')'; q.fillRect(x, y, 1, 1); } }
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    for (const [m, dark] of [[[1, .5, 0, 1, 0, 8], .2], [[1, -.5, 0, 1, 16, 16], .4], [[1, .5, -1, .5, 16, 0], 0]]) { g.setTransform(...m); g.drawImage(f, 0, 0, 16, 16); if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,' + dark + ')'; g.fillRect(0, 0, 16, 16); g.globalCompositeOperation = 'source-over'; } }
    return { icon: cv.toDataURL(), face: at, n };
  },
  get(id) { if (BANNER_PAT[id]) return this.banner(id); const I = ITEMS[id]; if (I && I.img) { const a = MOD.itemArt(I.img); if (a) return a; } /* custom job: own picture */ if (this.PIX[id] && this.PIX[id].always) return this.pix(id); /* 늘 이 그림 (정연집합 꼬깔콘 …) */ if (!PACK.on) return null; return PACK.art[id] || (this.PIX[id] ? this.pix(id) : null); },
  iconHTML(id) { const D = ITEMS[id]; if (!D) return ''; const a = this.get(id); return a ? '<img src="' + a.icon + '" style="width:1.6em;height:1.6em;image-rendering:pixelated;vertical-align:middle" alt="">' : esc(D.icon); },
};
