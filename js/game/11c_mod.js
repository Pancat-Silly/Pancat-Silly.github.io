// ===================== mod API (custom jobs made with the player's own AI, tested in the dev tool) =====================
// The dev tool (DEV, 11i_devtool.js) is this same game with window.APVP_DEV = 1 (offline practice only).
// Everything a custom job may touch goes through APVP.api so generated code stays small and stable.
// Assets (MOD.assets): every file a job uses. 소리 -> api.sound · 그림/GIF/영상 -> item.img, api.image, api.screen, projectile img · the rest (3D models …) only travels
// with the result (ZIP) for the developer.
const MOD = {
  // src: job id -> the code that registered it (✏️ 수정) · assets: name -> { name, file, ext, kind, data (data URL), size, note, user } (user = added in the dev tool: goes into the result) · used: item id -> times used (테스트 확인)
  defs: {}, sounds: {}, assets: {}, src: {}, alias: {}, curCode: '', builtinSnd: new Set(), proj: [], sprites: [], missing: {}, errCount: {}, used: {}, codeLines: [],
  // map a stack trace back to the pasted code (new Function adds 2 header lines)
  where(e) { const m = String(e && e.stack || '').match(/mod_job\.js:(\d+):(\d+)/); if (!m) return ''; const ln = +m[1] - 2, col = +m[2]; const src = (this.codeLines[ln - 1] || '').trim(); return ' (코드 ' + ln + '번째 줄 ' + col + '번째 칸' + (src ? ': ' + src.slice(0, 120) : '') + ')'; },
  err(where, e) {
    const msg = (e && e.message || String(e)); const key = where + '|' + msg; const n = this.errCount[key] = (this.errCount[key] || 0) + 1;
    if (n <= 3 || n % 100 === 0) { const hint = /is not a function/.test(msg) && /api\./.test(msg) ? ' → API 목록에 없는 함수예요' : /Cannot read properties of (undefined|null)/.test(msg) ? ' → 대상이 없는데(null) 속성을 읽었어요. if (!t) return; 같은 확인이 필요해요' : '';
      const w = this.where(e); DEV.log('error', '[' + where + '] ' + msg + w + hint + (n > 1 ? '  (' + n + '번째)' : '')); if (n === 1 && UI.chat) UI.chat('§c모드 오류 [' + where + '] ' + msg.slice(0, 100)); }
    console.error(where, e);
  },
  fire(p, ev, ...a) {
    const D = this.defs[p.job]; const f = D && D[ev]; if (!f) return;
    if (ev === 'death' || ev === 'respawn') DEV.log('event', p.name + ' (' + JOBS[p.job].name + ') ' + (ev === 'death' ? '사망' : '부활') + ' → ' + ev + '() 실행');
    else if (ev === 'hit') DEV.log('event', p.name + ' 근접 적중 → ' + (a[0] && (a[0].name || a[0].type)) + ' ' + (+a[1]).toFixed(1) + ' → hit() 실행', 'hit' + p.id);
    else if (ev === 'hurt') DEV.log('event', p.name + ' 피격 ' + (+a[0]).toFixed(1) + ' (' + (a[1] && a[1].type) + ') → hurt() 실행', 'hurt' + p.id);
    try { f(p, ...a, APVP.api); } catch (e) { this.err(p.job + '.' + ev, e); }
  },
  // which vanilla texture a mod item shows when the resource pack is on: item.mc ('diamond_sword', 'block/tnt', ['block/tnt_side','block/tnt_top'])
  // or a guess from its type / emoji, so every uploaded or dev-tool job also gets real Minecraft items
  EMOJI_MC: { '🗡️': 'iron_sword', '⚔️': 'iron_sword', '🔪': 'iron_sword', '🪓': 'iron_axe', '🏹': 'bow', '🔥': 'fire_charge', '☄️': 'fire_charge', '💣': 'block/tnt', '💥': 'block/tnt', '🧨': 'block/tnt', '❄️': 'snowball', '🧊': 'block/blue_ice', '⚡': 'blaze_rod', '🌩️': 'blaze_rod', '🪄': 'blaze_rod', '🌀': 'ender_eye', '👁️': 'ender_eye', '💨': 'feather', '🪶': 'feather', '🐷': 'porkchop', '🐖': 'porkchop', '🐕': 'bone', '🦴': 'bone', '🧪': 'potion', '⚗️': 'potion', '❤️': 'golden_apple', '💖': 'golden_apple', '🍎': 'apple', '💀': 'skeleton_skull', '☠️': 'skeleton_skull', '🛡️': 'shield', '⭐': 'nether_star', '✨': 'glowstone_dust', '💎': 'diamond', '🔔': 'bell', '📢': 'goat_horn', '🎵': 'music_disc_cat', '🎶': 'music_disc_cat', '💧': 'water_bucket', '🌊': 'heart_of_the_sea', '🕸️': 'cobweb', '🪨': 'block/cobblestone', '🧱': 'block/bricks', '⛓️': 'chain', '🪝': 'tripwire_hook', '🔱': 'trident', '🎣': 'fishing_rod', '🍖': 'cooked_beef', '🥩': 'beef', '🟢': 'slime_ball', '👻': 'phantom_membrane', '🌙': 'phantom_membrane', '☀️': 'sunflower_front', '🌪️': 'wind_charge', '🌬️': 'wind_charge', '📜': 'paper', '📖': 'book', '🔮': 'ender_pearl', '⏳': 'clock_00', '⏱️': 'clock_00', '🧲': 'iron_ingot', '🪤': 'tripwire_hook', '🦷': 'echo_shard', '👊': 'leather', '🥊': 'leather', '🎯': 'target_side', '🧿': 'ender_eye', '🔴': 'redstone', '🔵': 'lapis_lazuli', '🟡': 'gold_nugget', '🟣': 'amethyst_shard', '⚪': 'snowball', '⚫': 'coal', '💜': 'amethyst_shard', '🩸': 'redstone', '🪓': 'iron_axe' },
  artFor(I, type, iid) {
    const BLOCKISH = { shield: 0, skeleton_skull: 0, cobweb: 'block/cobweb', chain: 'item/chain', target_side: 'block/target_side', sunflower_front: 'block/sunflower_front', bell: 'item/bell' };
    let mc = I.mc; if (mc === false || mc === 'none') return null;
    if (!mc) { const e = String(I.icon || '').trim(); mc = this.EMOJI_MC[e] || this.EMOJI_MC[e.replace(/\uFE0F/g, '')] || this.EMOJI_MC[e + '\uFE0F'] || (type === 'weapon' ? 'iron_sword' : type === 'bow' ? 'bow' : 'nether_star'); }
    if (Array.isArray(mc)) { const [a, b] = mc.map(x => String(x).replace(/^minecraft:/, '').replace(/^(?!block\/)/, 'block/')); return { cube: [a, b || a] }; }
    mc = String(mc).replace(/^minecraft:/, '').replace(/^textures\//, '').replace(/\.png$/, '').trim().toLowerCase(); if (!/^[a-z0-9_\/]+$/.test(mc)) throw new Error(mc);
    if (mc in BLOCKISH) { const v = BLOCKISH[mc]; if (!v) mc = type === 'weapon' ? 'iron_sword' : 'nether_star'; else if (v.startsWith('block/')) return { l: [[v]] }; else mc = v.slice(5); }
    if (mc === 'potion' || mc === 'splash_potion') { const c = Array.isArray(I.color) ? (I.color[0] * 255 << 16 | I.color[1] * 255 << 8 | I.color[2] * 255) : 0x8932B8; return POT(c, 'item/' + mc); }
    if (mc.startsWith('block/')) return { cube: [mc, mc] };
    const path = mc.startsWith('item/') ? mc : 'item/' + mc;
    const hand = type === 'weapon' || type === 'bow' || /sword|_axe|pickaxe|shovel|_hoe|rod|mace|trident|bow|stick|bone/.test(path);
    return { l: [[path]], h: hand ? 1 : 0 };
  },
  addJob(def) {
    if (!def || typeof def !== 'object') throw new Error('APVP.addJob({ ... })에 직업 정보를 객체로 넣어 주세요');
    let id = String(def.id || '').toLowerCase(); const origId = id; if (!/^[a-z][a-z0-9_]{1,24}$/.test(id)) throw new Error('직업 id는 영어 소문자로 시작하는 소문자/숫자/_ 2~25자여야 해요: "' + def.id + '"');
    if (JOBS[id] && !JOBS[id].custom) { const nid = id + '_mod'; DEV.log('info', '"' + id + '" 는 이미 게임에 정식으로 들어간 직업이라 "' + nid + '" (모드 버전)으로 따로 불러와요'); id = nid; }
    const JOBKEYS = ['id', 'name', 'icon', 'desc', 'maxHp', 'speed', 'kit', 'items', 'offhand', 'armor', 'boots', 'sounds', 'tick', 'hit', 'hurt', 'kill', 'death', 'respawn', 'bot'];
    for (const k in def) if (!JOBKEYS.includes(k)) DEV.log('warn', '직업 "' + id + '": 알 수 없는 항목 "' + k + '" 은 무시돼요 (쓸 수 있는 항목: ' + JOBKEYS.join(', ') + ')');
    const items = def.items || {}; const kit = []; const ITEMKEYS = ['type', 'name', 'icon', 'lore', 'tags', 'more', 'damage', 'dmg', 'speed', 'spd', 'knockback', 'reach', 'color', 'cooldown', 'cd', 'use', 'consume', 'count', 'mc', 'img'];
    // ✏️ edited official job (id -> <id>_mod): its items keep the official ids in the code, so they load as <item>_mod too (api.useItem / cooldown … translate)
    const al = MOD.alias[id] = {};
    for (const iid0 in items) {
      if (!/^[a-z][a-z0-9_]{1,30}$/.test(iid0)) throw new Error('아이템 id는 영어 소문자/숫자/_ 로 해 주세요: "' + iid0 + '"');
      const iid = id !== origId && ITEMS[iid0] && !ITEMS[iid0].custom ? iid0 + '_mod' : iid0; if (iid !== iid0) al[iid0] = iid;
      if (ITEMS[iid] && !ITEMS[iid].custom) throw new Error('이미 있는 기본 아이템 id예요: ' + iid + ' (다른 이름을 써 주세요)');
      const I = items[iid0], D = { custom: true, name: I.name || iid, icon: I.icon || '❔', lore: I.lore || '' }; if (Array.isArray(I.tags)) D.tags = I.tags.map(String).slice(0, 4); if (I.more) D.more = String(I.more); if (I.img) D.img = this.an(I.img);
      for (const k in I) if (!ITEMKEYS.includes(k)) DEV.log('warn', '아이템 "' + iid + '": 알 수 없는 항목 "' + k + '" 은 무시돼요');
      const type = I.type || (I.use ? 'skill' : 'weapon');
      if (type === 'weapon') { D.dmg = +I.damage || +I.dmg || 1; D.spd = +I.speed || +I.spd || 1.6; if (I.knockback) D.kb = +I.knockback; if (I.reach) D.reach = clamp(+I.reach, 2, 6) / 3 - 1; /* player reach = 3 * (1 + reach) */ D.sword = true; D.col = I.color || [.75, .75, .8]; }
      else if (type === 'skill') {
        const fn = I.use; if (typeof fn !== 'function') throw new Error(iid + ': type "skill" 아이템에는 use(p, api) 함수가 필요해요');
        const cast = 'mod_' + id + '_' + iid;
        SK[cast] = (p, slot) => { let r; try { r = fn(p, APVP.api, slot); if (r === undefined) r = true; } catch (e) { MOD.err(iid + '.use', e); r = false; } if (r !== false && p === G.me) MOD.used[iid] = (MOD.used[iid] || 0) + 1;
          DEV.log('skill', p.name + ' → ' + D.name + ' 사용: ' + (r === false ? '실패/취소 (false를 돌려줘서 쿨타임 없음)' : r === 'nocd' ? '사용 (쿨타임 없음)' : '사용, 쿨타임 ' + D.cd + '초')); return r; };
        Object.assign(D, { use: 'skill', cd: +I.cooldown || +I.cd || 0, group: cast, cast, consume: !!I.consume, stack: !!I.consume });
      }
      else if (type === 'bow') { Object.assign(D, { use: 'bow' }); }
      else if (type === 'shield') { Object.assign(D, { use: 'shield' }); }
      else if (type === 'item') { if (I.count) D.stack = true; }
      else throw new Error(iid + ': type은 weapon / skill / bow / shield / item 중 하나예요 (지금: "' + type + '")');
      ITEMS[iid] = D; try { const A = MOD.artFor(I, type, iid); if (A) ITEM_ART[iid] = A; else delete ITEM_ART[iid]; } catch (e) { DEV.log('warn', '아이템 "' + iid + '": mc 텍스처 이름이 이상해요 (' + e.message + ')'); }
    }
    for (const k of def.kit || Object.keys(items)) { const ks = [].concat(k).filter(Boolean).map(x => al[x] || x); for (const x of ks) if (!ITEMS[x]) throw new Error('kit에 없는 아이템: "' + x + '" (items에 만들었거나 기본 아이템 id여야 해요)'); kit.push(ks.length ? ks : null); }
    if (!kit.length) throw new Error('kit(핫바에 줄 아이템)이 비어 있어요');
    if (kit.length > 9) throw new Error('kit은 최대 9칸이에요');
    JOBS[id] = { custom: true, wip: true, name: (def.name || id) + (id !== origId ? ' (모드)' : ''), icon: def.icon || '✨', desc: '커스텀 · ' + (def.desc || ''), kit, maxHp: def.maxHp ? clamp(+def.maxHp, 2, 100) : undefined, speedMul: def.speed ? clamp(+def.speed, .3, 3) : undefined, off: def.offhand ? al[def.offhand] || def.offhand : undefined };
    if (def.armor) JOBS[id].armor = def.armor; if (def.boots) JOBS[id].boots = def.boots;
    this.defs[id] = def; this.src[id] = this.curCode || ''; if (!JOB_ORDER.includes(id)) JOB_ORDER.push(id); if (this.upIds) this.upIds.push(id);
    for (const s of def.sounds || []) if (s && s.name && s.data) this.addSound(s.name, s.data);
    const hooks = ['tick', 'hit', 'hurt', 'kill', 'death', 'respawn', 'bot'].filter(h => typeof def[h] === 'function');
    DEV.log('ok', '직업 등록: ' + JOBS[id].icon + ' ' + JOBS[id].name + ' (id ' + id + ') · 체력 ' + (JOBS[id].maxHp || 20) + ' · 이동속도 ×' + (JOBS[id].speedMul || 1) + ' · 이벤트 [' + (hooks.join(', ') || '없음') + ']');
    kit.forEach((k, i) => { if (!k) return; const D = ITEMS[k[0]]; DEV.log('ok', '  ' + (i + 1) + '번 칸: ' + D.icon + ' ' + D.name + ' (' + k[0] + ') · ' + (D.use === 'skill' ? '능력, 쿨타임 ' + D.cd + '초' + (D.consume ? ', 쓰면 1개 소모' : '') : D.use === 'bow' ? '활' : D.use === 'shield' ? '방패' : D.dmg ? '무기, 공격력 ' + D.dmg + ' · 공속 ' + D.spd : '아이템') + (D.custom ? '' : ' [기본 아이템]')); });
    UI.addJobButton && UI.addJobButton(id); UI.menuDirty = true; clearTimeout(this._pe); this._pe = setTimeout(() => PACK.ensure(), 300); // vanilla textures for the new items
    return id;
  },
  // ---------- assets ----------
  an: n => String(n).normalize('NFC').replace(/[^a-zA-Z0-9_가-힣]/g, '_').slice(0, 40) || 'asset', // asset name used in code
  KINDS: { sound: ['mp3', 'ogg', 'oga', 'wav', 'm4a', 'aac', 'flac', 'opus'], image: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif'], video: ['mp4', 'webm', 'mov', 'm4v'], model: ['glb', 'gltf', 'obj', 'mtl', 'fbx', 'bbmodel', 'stl', 'dae', 'blend'] },
  KIND_KO: { sound: '소리', image: '그림', video: '영상', model: '3D 모델', etc: '기타 파일' },
  MIME: { mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', bmp: 'image/bmp', avif: 'image/avif', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' },
  kindOf(ext) { for (const k in this.KINDS) if (this.KINDS[k].includes(ext)) return k; return 'etc'; },
  async addAsset(o) { // o = { name, file, data (data URL), note, user }
    if (!/^data:/.test(o.data || '')) throw new Error('파일 내용이 없어요');
    const name = this.an(o.name), ext = (String(o.file || '').match(/\.([a-z0-9]+)$/i) || [, (/^data:[a-z]+\/([a-z0-9]+)/.exec(o.data) || [])[1] || 'bin'])[1].toLowerCase().replace(/^mpeg$/, 'mp3');
    this.dropAsset(name); const i = o.data.indexOf(','), A = this.assets[name] = { name, file: o.file || name + '.' + ext, ext, kind: this.kindOf(ext), data: o.data, size: Math.round((o.data.length - i - 1) * .75), note: o.note || '', user: !!o.user };
    if (A.kind === 'sound') { await this.addSound(name, A.data); if (AU.buf[name]) A.dur = AU.buf[name].duration; }
    else if (A.kind === 'image' || A.kind === 'video') { try { await this.loadPic(A); } catch (e) { A.bad = true; DEV.log('error', '에셋 "' + name + '"(' + A.file + ')을(를) 열지 못했어요. 파일이 깨졌거나 브라우저가 못 읽는 형식이에요'); } }
    UI.menuDirty = true; return A;
  },
  dropAsset(name) {
    const A = this.assets[name]; if (!A) return; if (A.vid) { A.vid.pause(); A.vid.removeAttribute('src'); } if (A.url) URL.revokeObjectURL(A.url);
    const gl = R.gfx && R.gfx.gl; if (gl) { if (A.tex) gl.deleteTexture(A.tex); if (A.art && A.art.tex) gl.deleteTexture(A.art.tex); }
    if (A.kind === 'sound') { delete this.sounds[name]; delete AU.buf[name]; } this.sprites = this.sprites.filter(s => s.A !== A); delete this.assets[name];
  },
  // picture / GIF / video -> A.im (what drawImage takes), A.w, A.h; GIF frames through ImageDecoder (else only the first frame moves nothing)
  async loadPic(A) {
    if (A.kind === 'video') {
      const v = A.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; A.url = URL.createObjectURL(await (await fetch(A.data)).blob()); v.src = A.url;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); }); A.im = v; A.w = v.videoWidth; A.h = v.videoHeight; A.dur = v.duration; return;
    }
    const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = A.data; }); A.im = im; A.w = im.naturalWidth || 64; A.h = im.naturalHeight || 64;
    if (A.ext === 'gif' && typeof ImageDecoder !== 'undefined') try {
      const d = new ImageDecoder({ type: 'image/gif', data: await (await fetch(A.data)).arrayBuffer() }); await d.tracks.ready; const n = Math.min(d.tracks.selectedTrack.frameCount, 200); if (n < 2) return;
      const k = Math.min(1, 256 / Math.max(A.w, A.h)), F = []; let t = 0; for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }); const c = document.createElement('canvas'); c.width = Math.max(1, A.w * k | 0); c.height = Math.max(1, A.h * k | 0); c.getContext('2d').drawImage(image, 0, 0, c.width, c.height); t += Math.max(.02, (image.duration || 1e5) / 1e6); image.close(); F.push([t, c]); }
      A.frames = F; A.dur = t;
    } catch (e) { }
  },
  // WebGL texture of a picture; GIF / video textures are redrawn while something shows them (age = seconds since it appeared)
  texOf(A, age = 0) {
    if (!A.im || A.bad || !R.gfx) return null; const gl = R.gfx.gl, live = A.frames || A.vid;
    if (!A.tex) {
      const small = !live && Math.max(A.w, A.h) <= 64, pw = v => Math.min(1024, 2 ** Math.round(Math.log2(Math.max(1, v)))); const c = A.cv = document.createElement('canvas'); c.width = small ? A.w : live ? Math.min(512, pw(A.w)) : pw(A.w); c.height = small ? A.h : live ? Math.min(512, pw(A.h)) : pw(A.h);
      c.getContext('2d').drawImage(A.im, 0, 0, c.width, c.height); A.tex = R.gfx.makeTex(c, !small && !live); if (live) { gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); R.gfx.bind(); }
    }
    if (live && A.fN !== R.frameN) { // once per drawn frame
      A.fN = R.frameN; let s = A.vid, key = s && s.currentTime; if (A.frames) { const t = age % A.dur; s = (A.frames.find(f => f[0] > t) || A.frames[0])[1]; key = s; }
      if (key !== A.key) { A.key = key; const g = A.cv.getContext('2d'); g.clearRect(0, 0, A.cv.width, A.cv.height); g.drawImage(s, 0, 0, A.cv.width, A.cv.height); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A.cv); R.gfx.bind(); }
    }
    return A.tex;
  },
  pic(name, who) { const A = this.assets[this.an(name)]; if (A && A.im && !A.bad) return A; DEV.log('warn', who + ': ' + (A ? '"' + name + '"은(는) ' + this.KIND_KO[A.kind] + ' 파일이라 그릴 수 없어요 (그림 · GIF · 영상만)' : '그림 에셋 "' + name + '"이(가) 없어요 → 2. 에셋에 같은 이름으로 넣어 주세요'), 'pic' + name); return null; },
  // item.img: the picture as the item's icon and what the hand holds (ART.get)
  itemArt(name) {
    const A = this.assets[name]; if (!A || !A.im || A.bad) return null; if (A.art) return A.art;
    const m = Math.max(A.w, A.h), small = m <= 64, S = small ? Math.max(16, 2 ** Math.ceil(Math.log2(m))) : 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = !small; const k = small ? Math.max(1, Math.floor(S / m)) : S / m, w = A.w * k, h = A.h * k; g.drawImage(A.im, (S - w) / 2, (S - h) / 2, w, h);
    return A.art = { icon: c.toDataURL(), cv: c, smooth: !small, pic: 1 };
  },
  spriteTick() { for (const s of this.sprites) if (s.end <= G.tick || (s.on && (s.on.alive === false || s.on.dead))) s.dead = true; this.sprites = this.sprites.filter(s => !s.dead); },
  async addSound(name, dataURL) {
    name = this.an(name); this.sounds[name] = dataURL; if (!AU.ctx) return name;
    try { const b = await (/^data:/.test(dataURL) ? (await fetch(dataURL)).arrayBuffer() : sndBytes(dataURL)); AU.buf[name] = await AU.ctx.decodeAudioData(b); const A = this.assets[name]; if (A) A.dur = AU.buf[name].duration; if (!this.builtinSnd.has(name)) DEV.log('ok', '소리 준비됨: ' + name + ' (' + AU.buf[name].duration.toFixed(2) + '초)'); } catch (e) { const A = this.assets[name]; if (A) A.bad = true; this.err('소리 ' + name, e); }
    return name;
  },
  // take jobs out again (dev tool: the code was applied again, or 새로 시작)
  dropJobs(ids) {
    for (const id of ids) { const J = JOBS[id], D = this.defs[id]; if (!J || !J.custom || J.builtin) continue; const al = this.alias[id] || {}; for (const i0 in (D && D.items) || {}) { const i = al[i0] || i0; if (ITEMS[i] && ITEMS[i].custom) { delete ITEMS[i]; delete ITEM_ART[i]; } }
      delete JOBS[id]; delete this.defs[id]; delete this.src[id]; delete this.alias[id]; const k = JOB_ORDER.indexOf(id); if (k >= 0) JOB_ORDER.splice(k, 1); UI.jobIds = UI.jobIds.filter(x => x !== id); if (UI.job === id) UI.job = null; if (UI.jobSel === id) UI.jobSel = null; if (UI.botJobs) UI.botJobs = UI.botJobs.filter(x => x !== id); }
    UI.menuDirty = true;
  },
  async decodeAll() { for (const n in this.sounds) if (!AU.buf[n]) await this.addSound(n, this.sounds[n]); },
  // custom projectiles (api.projectile): simulated by whoever fired them, drawn as particle trails
  projTick() {
    const W = G.world;
    for (const q of this.proj) {
      if (q.dead) continue; q.age++; q.px = q.x; q.py = q.y; q.pz = q.z; const sub = 4;
      for (let s = 0; s < sub && !q.dead; s++) {
        q.vy -= q.gravity / sub; q.x += q.vx / sub; q.y += q.vy / sub; q.z += q.vz / sub;
        if (W.solidAt(q.x, q.y, q.z)) { q.dead = true; if (q.onBlock) try { q.onBlock({ x: q.x, y: q.y, z: q.z }, APVP.api); } catch (e) { MOD.err('projectile.onBlock', e); } break; }
        for (const t of otherTargets(q.owner, 60)) { if (q.hitIds.has(t.id)) continue; const hw = t.w / 2 + q.size; if (Math.abs(t.x - q.x) < hw && Math.abs(t.z - q.z) < hw && q.y > t.y - q.size && q.y < t.y + t.h + q.size) {
          q.hitIds.add(t.id); if (q.damage) APVP.api.damage(t, q.damage, { by: q.owner, type: q.type, from: { x: q.x - q.vx, z: q.z - q.vz }, knockback: q.knockback });
          if (q.onHit) try { q.onHit(t, { x: q.x, y: q.y, z: q.z }, APVP.api); } catch (e) { MOD.err('projectile.onHit', e); }
          if (!q.pierce) { q.dead = true; break; } } }
      }
      if (!q.dead && q.age >= q.life) { q.dead = true; if (q.onExpire) try { q.onExpire({ x: q.x, y: q.y, z: q.z }, APVP.api); } catch (e) { MOD.err('projectile.onExpire', e); } }
      if ((!q.dead || q.age < 2) && q.trail) G.particles('dust', q.x, q.y, q.z, q.trail, q.color);
    }
    this.proj = this.proj.filter(q => !q.dead);
  },
  missingApi(name) { if (this.missing[name]) { this.missing[name]++; return; } this.missing[name] = 1; DEV.log('error', '없는 API 호출: api.' + name + '(...) — 무시하고 계속 실행해요. 결과물의 "필요했던 API"에 자동으로 적혀요'); },
};
const MOD_PARTICLES = ['hit', 'crit', 'sweep', 'explosion', 'poof', 'flame', 'ice', 'slime', 'red', 'heart', 'spit', 'block', 'glow', 'totem', 'suck', 'potion', 'dust'];
const MOD_SOUNDS = 'hit_ crit_ hurt_ swing_ hat_ bass_ anvil_ glass_ explode_ chain_ bow_ arrowhit_ pop_ drink_ eat_ shield_ shieldbreak_ click_ levelup_ firework_ fizz_ splat_ smash_ spider_ reel_ death_ siren_'.split(' ');
const AID = (p, id) => { const a = p && MOD.alias[p.job]; return a && a[id] || id; }; // item id inside an edited official job (<id>_mod)
const vec = o => o && typeof o === 'object' && isFinite(o.x) && isFinite(o.z);
const API = {
  // ---------- info ----------
  tick: () => G.tick, me: () => G.me, state: p => p.st,
  players: () => G.players().filter(t => t.alive && !t.spectator),
  isEnemy: (p, t) => !!t && t.id !== p.id && !(t.kind === 'mob' && t.owner === p.id) && !G.sameTeam(t.id, p.id),
  enemies: (p, r = 8) => otherTargets(p, r),
  enemiesAt(p, x, y, z, r = 4) { return otherTargets(p).filter(t => Math.hypot(t.x - x, t.y + t.h / 2 - y, t.z - z) <= r + t.w / 2); },
  allies: (p, r = 16) => G.players().filter(t => t !== p && t.alive && !t.spectator && G.sameTeam(t.id, p.id) && dist3(t, p) <= r),
  nearestEnemy: (p, r = 16) => nearestOf(p, otherTargets(p, r)),
  myMobs: p => [...G.mobs].filter(m => m.alive && m.owner === p.id),
  look: p => lookVec(p.yaw, p.pitch), forward: p => { const v = lookVec(p.yaw, 0); return { x: v.x, y: 0, z: v.z }; },
  eye: p => ({ x: p.x, y: p.y + p.eye, z: p.z }), dist: (a, b) => dist3(a, b), velocity: p => ({ x: p.vx || 0, y: p.vy || 0, z: p.vz || 0 }),
  hp: t => t ? t.hp : 0, maxHp: t => t ? (t.maxHp ? (typeof t.maxHp === 'function' ? t.maxHp() : t.maxHp) : 0) : 0,
  effectLevel: (t, name) => t && t.eff ? t.eff(name) : 0,
  blockAt(x, y, z) { const id = G.world.get(Math.floor(x), Math.floor(y), Math.floor(z)); const B = BL[id] || {}; return { id, solid: !!B.solid, lava: id === 39, air: id === 0 }; },
  groundY(x, z, fromY = 40) { for (let y = Math.floor(fromY); y > 0; y--) if (BL[G.world.get(Math.floor(x), y, Math.floor(z))].solid) return y + 1; return null; },
  raycast(p, maxDist = 20) {
    const o = API.eye(p), d = API.look(p); const wall = G.world.ray(o, d, maxDist, B => B.solid); const lim = wall ? wall.t : maxDist; let best = null, bt = lim;
    for (const t of otherTargets(p, maxDist + 2)) { const hw = t.w / 2 + .1; const h = rayAABB(o, d, { x0: t.x - hw, y0: t.y, z0: t.z - hw, x1: t.x + hw, y1: t.y + t.h, z1: t.z + hw }); if (h !== null && h < bt) { bt = h; best = t; } }
    return best;
  },
  rayBlock(p, maxDist = 30) { const o = API.eye(p), d = API.look(p); const h = G.world.ray(o, d, maxDist, B => B.solid); if (!h) return null; return { x: o.x + d.x * h.t, y: o.y + d.y * h.t, z: o.z + d.z * h.t, dist: h.t, block: { x: h.x, y: h.y, z: h.z } }; },
  // ---------- actions ----------
  damage(t, amount, o = {}) {
    if (!t || !t.alive) { DEV.log('warn', 'api.damage: 대상이 없거나 이미 죽었어요 (무시)', 'dmgnull'); return; }
    const byE = o.by && typeof o.by === 'object' ? o.by : null, by = byE ? byE.id : o.by; const from = vec(o.from) ? o.from : byE;
    let dx, dz; if (from) { dx = t.x - from.x; dz = t.z - from.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    const type = ['melee', 'magic', 'explosion', 'fire', 'mob'].includes(o.type) ? o.type : 'magic';
    G.damage(t, Math.max(0, +amount || 0), { type, by, dx, dz, kbx: +o.knockback || 0, nokb: !from, fx: from ? from.x : undefined, fz: from ? from.z : undefined });
    DEV.log('dmg', (byE ? byE.name : '?') + ' → ' + (t.name || t.type) + ' 피해 ' + (+amount).toFixed(1) + ' (' + type + ')', 'dmg' + by + t.id);
  },
  explode(p, x, y, z, radius = 3, damage = 6, o = {}) {
    const hit = API.enemiesAt(p, x, y, z, radius); for (const t of hit) { const d = Math.hypot(t.x - x, t.z - z), f = o.falloff === false ? 1 : clamp(1 - d / (radius + .5), .35, 1); API.damage(t, damage * f, { by: p, type: 'explosion', from: { x, z }, knockback: o.knockback === undefined ? 1.2 : o.knockback }); }
    if (o.self) { const d = Math.hypot(p.x - x, p.z - z); if (d <= radius) API.damage(p, damage * .5, { type: 'explosion', from: { x, z } }); }
    G.fx('explosion', x, y, z); if (o.sound !== false) G.sound('explode_', { x, y, z }, 24, 1); return hit;
  },
  knockback(t, from, strength = 1, up = 0) { if (!t || !t.alive || !vec(from)) return; const dx = t.x - from.x, dz = t.z - from.z, l = Math.hypot(dx, dz) || 1; const o = { k: 'kb', t: t.id, dx: r1(dx / l), dz: r1(dz / l), s: clamp(+strength || 0, 0, 4), up: clamp(+up || 0, 0, 1.5) }; if (t.local) G.applyKb(t, o); else NET.emit(o); },
  stun(t, seconds = 2) { if (!t || t.kind === 'mob') return; const s = clamp(+seconds || 0, .1, 6); API.effect(t, 'slowness', 10, s); API.effect(t, 'weakness', 5, s); API.effect(t, 'glowing', 1, s); },
  addMaxHp(p, n) { if (!p || !p.local) return; p.st.modHp = clamp((p.st.modHp || 0) + (+n || 0), -18, 80); p.hp = Math.min(p.hp, p.maxHp()); },
  bonusDamage(p, n) { if (!p || !p.local) return; p.st.modDmg = clamp((p.st.modDmg || 0) + (+n || 0), -10, 20); },
  heal(p, n) { if (p && p.local && p.alive) p.hp = Math.min(p.maxHp(), p.hp + (+n || 0)); },
  effect(t, name, level = 1, seconds = 5) { if (!t) return; if (!EFF[name]) { DEV.log('warn', 'api.effect: 없는 효과 이름 "' + name + '" (쓸 수 있는 것: ' + Object.keys(EFF).join(', ') + ')', 'eff' + name); return; } if (t.kind === 'mob') return; if (t.local) t.addEff(name, Math.max(0, level - 1), seconds); else G.applyFx(t, [[name, Math.max(0, level - 1), seconds]]); },
  clearEffect(p, name) { if (p && p.local) p.clearEff(name); }, clearAllEffects(p) { if (p && p.local) p.effects = {}; },
  setFire(t, seconds = 4) { if (t && t.local && t.kind !== 'mob') t.fire = Math.max(t.fire || 0, Math.round(seconds * 20)); },
  push(p, vx, vy, vz) { if (!p || !p.local) return; p.vx += vx || 0; p.vy += vy || 0; p.vz += vz || 0; if (vy > 0) p.onGround = false; p.fallDist = 0; },
  setVelocity(p, vx, vy, vz) { if (!p || !p.local) return; p.vx = vx || 0; p.vy = vy || 0; p.vz = vz || 0; if (vy > 0) p.onGround = false; p.fallDist = 0; },
  dash(p, power = 1.2, up = .25) { const d = lookVec(p.yaw, 0); API.push(p, d.x * power, up, d.z * power); },
  teleport(p, x, y, z) { if (!p || !p.local) return; p.x = p.px = x; p.y = p.py = y; p.z = p.pz = z; p.vx = p.vy = p.vz = 0; p.fallDist = 0; },
  blink(p, dist = 6) { const d = lookVec(p.yaw, 0), k = SK.blinkDist(p, dist); API.teleport(p, p.x + d.x * k, p.y, p.z + d.z * k); return k; },
  shootArrow(p, power = 3, o = {}) { const d = API.look(p); G.spawnArrow(p, API.eye(p), d, clamp(power, .2, 6), { crit: !!o.crit, potion: !!o.potion, noPick: true }); AU.sfx('bow', p, .7); },
  projectile(p, o = {}) {
    const d = o.dir || API.look(p), sp = clamp(o.speed === undefined ? 1.2 : +o.speed, .05, 4), e = API.eye(p);
    const q = { owner: p, x: e.x + d.x * .6, y: e.y + d.y * .6 - .1, z: e.z + d.z * .6, vx: d.x * sp, vy: d.y * sp, vz: d.z * sp, gravity: o.gravity === undefined ? .01 : +o.gravity, size: clamp(o.size || .3, .05, 2),
      damage: +o.damage || 0, type: o.type || 'magic', knockback: +o.knockback || 0, life: Math.round(clamp(o.life || 3, .1, 10) * 20), color: o.color || [1, .6, .2], trail: o.trail === undefined ? 2 : +o.trail || 0, pierce: !!o.pierce,
      onHit: o.onHit, onBlock: o.onBlock, onExpire: o.onExpire, hitIds: new Set(), age: 0 };
    q.px = q.x; q.py = q.y; q.pz = q.z; MOD.proj.push(q); if (o.img) q.sprite = API.image(o.img, { on: q, size: o.imgSize || q.size * 2.5, life: q.life / 20 + .05, fade: 0, spin: o.spin }); return q;
  },
  spawnMob(type, p, x, y, z, seconds = 15) { if (!MOBT[type]) { DEV.log('warn', 'api.spawnMob: 몹 종류는 spider / cave / big / dog 만 돼요 ("' + type + '")'); return null; } const m = G.spawnMob(type, p, x, y, z); m.life = Math.round(seconds * 20); return m; },
  particles(type, x, y, z, n = 6, color) { if (!MOD_PARTICLES.includes(type)) { DEV.log('warn', 'api.particles: 없는 종류 "' + type + '" → dust로 대신해요 (' + MOD_PARTICLES.join(' ') + ')', 'pt' + type); type = 'dust'; } if (color || type === 'dust') G.particles(type, x, y, z, n, color); else G.fx(type, x, y, z); },
  line(a, b, color = [1, 1, .6], step = .4) { const L = dist3(a, b); for (let s = 0; s <= L; s += step) { const k = L ? s / L : 0; G.particles('dust', a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, 1, color); } },
  ring(x, y, z, r = 2, color = [1, 1, 1], n = 24) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; G.particles('dust', x + Math.cos(a) * r, y, z + Math.sin(a) * r, 1, color); } },
  sound(name, at, range = 20, vol = 1) {
    const an = MOD.an(name); if (MOD.sounds[an]) { AU.play(an, { pos: at || null, range, gain: vol }); return; }
    const base = String(name).replace(/_$/, ''); if (!SOUNDS[name] && !MOD_SOUNDS.includes(name) && !MOD_SOUNDS.includes(base + '_')) { DEV.log('warn', 'api.sound: 없는 소리 "' + name + '" (기본 효과음은 끝에 _ 가 붙어요: ' + MOD_SOUNDS.slice(0, 8).join(' ') + ' …)', 'snd' + name); return; }
    G.sound(MOD_SOUNDS.includes(base + '_') ? base + '_' : name, at || null, range, vol);
  },
  stopSound(name) { AU.stop(MOD.an(name)); },
  // picture asset in the world. at = { x, y, z } or on: 대상 (follows it). face: cam (always to the camera) · stand (upright, feet at y) · floor (flat on the ground) · fixed (yaw)
  image(name, o = {}) {
    const A = MOD.pic(name, 'api.image'); if (!A) return { dead: true, stop() { } }; const at = o.on || o.at || o; if (!vec(at)) { DEV.log('warn', 'api.image: 위치가 없어요 ({ x, y, z } 또는 on: 대상)', 'imgpos'); return { dead: true, stop() { } }; }
    const life = clamp(o.life === undefined ? 1 : +o.life || 1, .05, 60), s = { A, on: o.on || null, x: +at.x, y: +at.y || 0, z: +at.z, dy: +o.dy || 0, size: clamp(+o.size || 1, .05, 40), grow: +o.grow || 0, face: ['cam', 'stand', 'floor', 'fixed'].includes(o.face) ? o.face : 'cam', yaw: +o.yaw || 0, spin: +o.spin || 0, alpha: clamp(o.alpha === undefined ? 1 : +o.alpha, 0, 1), fade: clamp(o.fade === undefined ? .2 : +o.fade || 0, 0, 30) * 20, t0: G.tick, end: G.tick + Math.round(life * 20), dead: false, stop() { this.dead = true; } };
    if (A.vid) { A.vid.loop = A.dur < life - .1; A.vid.currentTime = 0; const q = A.vid.play(); if (q && q.catch) q.catch(() => { }); } MOD.sprites.push(s); if (MOD.sprites.length > 200) MOD.sprites.shift(); return s;
  },
  // picture asset over my own screen (컷인 · 화면 효과). fit: cover (fills) · contain (whole picture) · or w = width % with x, y = centre %
  screen(p, name, o = {}) {
    if (!p || p !== G.me) return; const A = MOD.pic(name, 'api.screen'); if (!A) return; const demo = DEMO._in, box = demo ? $('jiDemo') : $('hud'), sec = clamp(+o.sec || 1, .05, 30), fade = clamp(o.fade === undefined ? .2 : +o.fade || 0, 0, sec / 2), al = clamp(o.alpha === undefined ? 1 : +o.alpha, 0, 1);
    const el = document.createElement(A.vid ? 'video' : 'img'); if (A.vid) { el.muted = true; el.playsInline = true; el.autoplay = true; el.loop = A.dur < sec; } el.src = A.url || A.data; el.className = 'modscr';
    const W = +o.w || 0; el.style.cssText = W ? 'width:' + clamp(W, 1, 300) + '%;left:' + (o.x === undefined ? 50 : +o.x) + '%;top:' + (o.y === undefined ? 50 : +o.y) + '%;transform:translate(-50%,-50%)' : 'inset:0;width:100%;height:100%;object-fit:' + (o.fit === 'contain' ? 'contain' : 'cover');
    box.insertBefore(el, demo ? $('jiMsg') : box.firstChild); if (el.animate) el.animate([{ opacity: fade ? 0 : al }, { opacity: al, offset: fade / sec }, { opacity: al, offset: 1 - fade / sec }, { opacity: fade ? 0 : al }], { duration: sec * 1000, fill: 'both' }); setTimeout(() => el.remove(), sec * 1000);
  },
  synth(d, at) { AU.synth(d || {}, at || null); },
  title(p, text, sub = '') { if (p === G.me) UI.title(text, sub, { fi: 5, st: 40, fo: 15 }); },
  actionbar(p, text) { p && p.actionbar && p.actionbar(text); },
  chat(text) { UI.chat(text); DEV.log('chat', String(text).replace(/§./g, '')); },
  log(text) { DEV.log('user', String(text)); },
  after(ticks, fn) { G.after(Math.max(1, ticks | 0), () => { try { fn(); } catch (e) { MOD.err('after', e); } }); },
  addItem(p, id, n = 1) { id = AID(p, id); if (!ITEMS[id]) { DEV.log('warn', 'api.addItem: 없는 아이템 "' + id + '"'); return false; } return p.addItem(id, n); },
  removeItem(p, id, n = 1) { id = AID(p, id); let k = 0; while (k < n && p.take(id, 1)) k++; return k; }, count(p, id) { return p.count(AID(p, id)); },
  cooldown(p, itemId) { const D = ITEMS[AID(p, itemId)]; return D && D.group ? p.cdLeft(D.group) / 20 : 0; },
  setCooldown(p, itemId, sec) { const D = ITEMS[AID(p, itemId)]; if (D && D.group) p.setCd(D.group, sec); else DEV.log('warn', 'api.setCooldown: 쿨타임이 있는 능력 아이템이 아니에요 "' + itemId + '"'); },
  useItem(p, itemId) { itemId = AID(p, itemId); if (!p.inv) return false; const i = p.inv.findIndex(s => s && s.id === itemId); if (i < 0) return false; const s0 = p.sel; p.sel = i; const r = p.usePress(); p.sel = s0; return r === 'used'; },
  random: (a = 0, b = 1) => a + Math.random() * (b - a), chance: pct => Math.random() * 100 < pct,
};
// in the dev tool, unknown api.xxx calls are logged (and recorded for the 구현 메모) instead of crashing
const APVP = window.APVP = {
  version: DEV_VER, addJob: d => MOD.addJob(d), addSound: (n, d) => MOD.addSound(n, d),
  api: typeof Proxy === 'function' ? new Proxy(API, { get(o, k) { if (k in o || typeof k === 'symbol' || k === 'then' || k === 'toJSON') return o[k]; MOD.missingApi(String(k)); return () => undefined; } }) : API,
};
