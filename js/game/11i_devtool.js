// ===================== ZIP (dev tool result): small reader / writer, no library =====================
const ZIP = {
  T: null,
  crc(b) { if (!this.T) this.T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }); let c = ~0; for (let i = 0; i < b.length; i++) c = this.T[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; },
  async pipe(b, S, max = 2e8) {
    const r = new Blob([b]).stream().pipeThrough(S).getReader(), L = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); throw new Error('압축을 풀면 너무 커요'); } L.push(value); }
    const o = new Uint8Array(n); let k = 0; for (const v of L) { o.set(v, k); k += v.length; } return o;
  },
  async make(files) { // [{ name, data: string | Uint8Array }] -> Blob
    const E = new TextEncoder(), out = [], dir = []; let off = 0; const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    for (const f of files) {
      const txt = typeof f.data === 'string', raw = txt ? E.encode(f.data) : f.data, name = E.encode(f.name); let z = raw, m = 0;
      if (txt && typeof CompressionStream !== 'undefined') try { const c = await this.pipe(raw, new CompressionStream('deflate-raw')); if (c.length < raw.length) { z = c; m = 8; } } catch (e) { } // media files are already compressed: stored as they are
      const H = new Uint8Array(26), h = new DataView(H.buffer), w2 = (o, v) => h.setUint16(o, v, true), w4 = (o, v) => h.setUint32(o, v, true);
      w2(0, 20); w2(2, 0x800); w2(4, m); w2(6, tm); w2(8, dt); w4(10, this.crc(raw)); w4(14, z.length); w4(18, raw.length); w2(22, name.length);
      out.push(new Uint8Array([80, 75, 3, 4]), H, name, z);
      const c = new Uint8Array(14); new DataView(c.buffer).setUint32(10, off, true); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), H, c, name); off += 30 + name.length + z.length; // c = comment length, disk, attributes, offset of the local header
    }
    const n = dir.reduce((s, a) => s + a.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, n, true); e.setUint32(16, off, true);
    return new Blob([...out, ...dir, e.buffer], { type: 'application/zip' });
  },
  is: b => b.length > 4 && b[0] === 80 && b[1] === 75 && (b[2] === 3 || b[2] === 5),
  async read(b) { // Uint8Array -> [{ name, data }]
    const v = new DataView(b.buffer, b.byteOffset, b.length), bad = () => new Error('ZIP 파일이 깨졌거나 읽을 수 없는 형식이에요'); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw bad();
    const n = v.getUint16(e + 10, true), L = []; let p = v.getUint32(e + 16, true), sum = 0; if (n > 1000) throw new Error('ZIP 안에 파일이 너무 많아요');
    for (let i = 0; i < n; i++) {
      if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw bad();
      const fl = v.getUint16(p + 8, true), m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), lo = v.getUint32(p + 42, true), nb = b.subarray(p + 46, p + 46 + nl);
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      let name; try { name = new TextDecoder('utf-8', { fatal: true }).decode(nb); } catch (x) { name = new TextDecoder('euc-kr').decode(nb); } // zipped again by Windows: Korean code page
      name = name.replace(/\\/g, '/'); if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
      if (fl & 1) throw new Error('암호가 걸린 ZIP은 열 수 없어요'); if (m !== 0 && m !== 8 || lo + 30 > b.length) throw bad();
      const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), z = b.subarray(s, s + cs), data = m ? await this.pipe(z, new DecompressionStream('deflate-raw'), 2e8 - sum) : z; sum += data.length; if (sum > 2e8) throw new Error('압축을 풀면 너무 커요');
      L.push({ name, data });
    }
    return L;
  },
};
// ===================== dev tool (only when window.APVP_DEV): #mgDev =====================
// 다섯 단계 화면 (요청 · 에셋 · 코드 · 테스트 · 내보내기) + 실행 로그 + 경기 중 테스트 막대 (#dvHud). 작업은 IndexedDB 'apvp_dev'(글 · 코드)와 'apvp_dev_as'(에셋)에 자동 저장.
// code = last code that really ran (what is tested and exported) · draft = what is in the editor. 결과물은 ZIP (result.txt · job.js · assets.json · assets/…), 예전 txt도 열 수 있음.
const DEV = {
  on: !!window.APVP_DEV, job: '', sys: '', fixes: [], code: '', draft: '', memo: '', editId: null, ids: [], cur: null, hist: [], tab: 'req', bots: { n: 2, job: '' }, errLine: 0, logs: [], last: {}, filter: 'all', mute: false,
  ICON: { ok: '✅', error: '❌', warn: '⚠️', skill: '✨', dmg: '💥', event: '📌', chat: '💬', user: '📝', info: 'ℹ️' },
  // ---------- log ----------
  log(level, msg, key) {
    if (!this.on || this.mute || (DEMO._in && level !== 'error' && level !== 'warn')) return; const t = new Date(), stamp = t.toTimeString().slice(0, 8) + (G.phase === 'game' ? ' t' + G.tick : '');
    if (key) { const L = this.last[key]; if (L && G.tick - L.tick < 20 && L.msg === msg) { L.n++; L.tick = G.tick; this.render(); return; } }
    const ln = /코드 (\d+)번째 줄/.exec(msg), e = { stamp, level, msg, n: 1, tick: G.tick, at: performance.now(), line: ln ? +ln[1] : 0 }; this.logs.push(e); if (key) this.last[key] = e; if (this.logs.length > 800) this.logs.splice(0, this.logs.length - 800); this.render();
  },
  bad: e => e.level === 'error' || e.level === 'warn',
  line(e) { return '[' + e.stamp + '] ' + (this.ICON[e.level] || '') + ' ' + e.msg + (e.n > 1 ? ' ×' + e.n : ''); },
  text(onlyErr) { return this.logs.filter(e => !onlyErr || this.bad(e)).map(e => this.line(e)).join('\n'); },
  render() {
    if (this._r || !$('devLog')) return; this._r = requestAnimationFrame(() => {
      this._r = 0; const f = this.filter, el = $('devLog'), end = el.scrollTop + el.clientHeight > el.scrollHeight - 40, L = this.logs.filter(e => f === 'all' || (f === 'err' ? this.bad(e) : f === 'play' ? ['skill', 'dmg', 'event', 'chat'].includes(e.level) : e.level === f)).slice(-300);
      el.innerHTML = L.map(e => '<div class="' + e.level + (e.line ? ' go" data-ln="' + e.line + '" title="눌러서 코드로 이동' : '') + '"><i>' + (this.ICON[e.level] || '') + '</i><span>' + esc(e.msg) + (e.n > 1 ? ' <b>×' + e.n + '</b>' : '') + '</span><time>' + e.stamp.slice(0, 8) + '</time></div>').join('') || '<p>' + (f === 'err' ? '오류와 경고가 없어요' : '적용하고 테스트하면 여기에 기록이 쌓여요') + '</p>'; if (end) el.scrollTop = el.scrollHeight;
      const n = this.logs.filter(e => e.level === 'error').length; $('dvErrN').textContent = n ? '오류 ' + n : ''; for (const b of $('dvLogF').children) b.classList.toggle('on', b.dataset.f === f); this.hud();
    });
  },
  // ---------- reading answers / results ----------
  verOf(txt) { const m = String(txt).slice(0, 400).match(/개발 도구 v(\d+)/); return m ? +m[1] : 0; },
  HEADS: { job: '새직업요청원문', edit: '수정한기존직업', code: 'JS코드', sys: '기존직업·시스템변경요청원문', memo: '구현메모', snd: '효과음', assets: '에셋', api: '필요했던API', log: '개발도구로그', end: '끝' },
  // txt -> sections. Headings may carry extra spaces / markdown (**=====JS 코드=====**); a whole chat copied with the prompt in front works too (the last answer wins)
  sections(txt) {
    const H = []; for (const m of txt.matchAll(/^[ \t>*#`]*={3,}[ \t]*([^=\n]{1,60}?)[ \t]*={3,}[ \t*`]*\r?$/gm)) { const n = m[1].replace(/\s/g, ''), k = Object.keys(this.HEADS).find(k => n.startsWith(this.HEADS[k])); if (k) H.push({ k, a: m.index, b: m.index + m[0].length }); }
    let s = 0; for (let i = H.length - 1; i >= 0; i--) if (H[i].k === 'job' && H.slice(i).some(h => h.k === 'code')) { s = i; break; }
    const S = {}; for (let i = s; i < H.length; i++) if (!(H[i].k in S)) S[H[i].k] = txt.slice(H[i].b, i + 1 < H.length ? H[i + 1].a : txt.length).trim(); return S;
  },
  parse(txt) {
    txt = String(txt || ''); const S = this.sections(txt), val = v => /^\(?없음\.?\)?$/.test((v || '').trim()) ? '' : (v || '').trim(), fence = t => [...t.matchAll(/```[a-z]*[ \t]*\r?\n([\s\S]*?)```/gi)].map(m => m[1]), bare = t => t.replace(/^\s*```[a-z]*\s*/i, '').replace(/```\s*$/, '');
    let code = S.code; if (code !== undefined) { const F = fence(code); code = F.find(c => /APVP/.test(c)) || F[0] || bare(code); }
    else { const F = fence(txt).filter(c => /APVP\.addJob/.test(c)).sort((a, b) => b.length - a.length); code = F[0] || (/APVP\.addJob/.test(txt) ? bare(txt) : ''); }
    const ed = (S.edit || '').match(/id\s*"?([a-z][a-z0-9_]*)/);
    return { job: val(S.job), edit: ed ? ed[1] : '', code: code.trim(), sys: val(S.sys), memo: val((S.memo || '').split(/\n?\[개발 도구 자동/)[0].replace(/^\[AI 메모\]\n/, '')), assets: this.inline(S) };
  },
  // assets written inside a txt: one JSON per line (=====에셋=====, what a room host sends) or the old '이름: data:audio/…' (=====효과음=====)
  inline(S) {
    const L = []; for (const l of (S.assets || '').split('\n')) if (/^\s*\{/.test(l)) try { const o = JSON.parse(l); if (o && o.name && /^data:/.test(o.data)) L.push({ name: String(o.name), file: String(o.file || ''), note: String(o.note || ''), data: o.data }); } catch (e) { }
    for (const l of (S.snd || '').split('\n')) { const m = l.match(/^([^\s:]+)\s*:\s*(data:audio\/[^\s]+)/); if (m) L.push({ name: m[1], file: '', note: '', data: m[2] }); } return L;
  },
  b64(b, mime) { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return 'data:' + (mime || 'application/octet-stream') + ';base64,' + btoa(s); },
  bytes(d) { const i = d.indexOf(','), s = /;base64/i.test(d.slice(0, i)) ? atob(d.slice(i + 1)) : unescape(encodeURIComponent(decodeURIComponent(d.slice(i + 1)))), b = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) b[k] = s.charCodeAt(k); return b; },
  ext: n => (/\.([a-z0-9]+)$/i.exec(n) || [, ''])[1].toLowerCase(),
  // result file (ZIP / txt) -> { txt, assets }
  async pkg(file) {
    const b = new Uint8Array(await file.arrayBuffer()), T = d => new TextDecoder().decode(d), wrap = js => '=====JS 코드=====\n```js\n' + js + '\n```\n=====끝=====\n'; if (!ZIP.is(b)) { const t = T(b); return { txt: this.ext(file.name) === 'js' ? wrap(t) : t, assets: [] }; }
    const F = await ZIP.read(b), by = re => F.find(f => re.test(f.name)), mf = by(/(^|\/)assets\.json$/), root = mf ? mf.name.replace(/assets\.json$/, '') : ''; let man = []; try { if (mf) man = JSON.parse(T(mf.data)); } catch (e) { } if (!Array.isArray(man)) man = [];
    const main = by(/(^|\/)result\.txt$/) || F.find(f => /\.txt$/i.test(f.name) && /APVP\.addJob/.test(T(f.data))), js = by(/\.js$/i), assets = [];
    for (const f of F) { if (f === main || f === mf || f === js) continue; const base = f.name.split('/').pop(), m = man.find(a => a && root + a.path === f.name) || {}; assets.push({ name: String(m.name || base.replace(/\.[^.]+$/, '')), file: String(m.file || base), note: String(m.note || ''), data: this.b64(f.data, MOD.MIME[this.ext(base)]) }); }
    return { txt: main ? T(main.data) : js ? wrap(T(js.data)) : '', assets };
  },
  // ZIP / txt -> one txt with every asset inside (직업 업로드: sent to the room)
  async flat(file) {
    const P = await this.pkg(file); if (!P.assets.length) return P.txt; const L = '=====에셋=====\n' + P.assets.map(a => JSON.stringify(a)).join('\n') + '\n';
    const t = P.txt.replace(/^=====에셋=====[\s\S]*?(?=^=====)/m, ''); return /^=====끝=====/m.test(t) ? t.replace(/^=====끝=====/m, () => L + '=====끝=====') : t + '\n' + L + '=====끝=====\n';
  },
  // ---------- running the code ----------
  exec(code) { const ids = this._ids = []; MOD.upIds = ids; MOD.codeLines = code.split('\n'); MOD.curCode = code; try { new Function('APVP', 'api', code + '\n//# sourceURL=mod_job.js')(APVP, APVP.api); } finally { MOD.upIds = null; MOD.curCode = ''; } return [...new Set(ids)]; },
  synLine(code) { // new Function doesn't tell where a syntax error is: let the browser parse it once as a script
    let ln = 0; const h = e => { ln = e.lineno; e.preventDefault(); e.stopImmediatePropagation(); }; addEventListener('error', h, true); const s = document.createElement('script'); s.textContent = 'function __devchk(APVP,api){\n' + code + '\n}'; document.head.appendChild(s); s.remove(); removeEventListener('error', h, true); return ln ? clamp(ln - 1, 1, code.split('\n').length) : 0;
  },
  runCode(code, quiet) {
    code = String(code || '').trim(); if (!code) { this.log('error', '적용할 코드가 없어요'); return false; } AU.init(); this.errLine = 0; const old = this.code, was = [UI.job, UI.jobSel, UI.botJobs], back = () => { const ok = j => j && JOBS[j] ? j : null; UI.job = ok(was[0]); UI.jobSel = ok(was[1]); if (was[2]) UI.botJobs = was[2].filter(ok); }; let ids;
    MOD.dropJobs(this.ids); // the old version goes away first: renamed / removed jobs and items don't stay behind
    try { ids = this.exec(code); if (!ids.length) throw new Error('코드는 실행됐지만 APVP.addJob(...)이 한 번도 불리지 않았어요'); }
    catch (e) {
      let w = MOD.where(e); if (e instanceof SyntaxError) { const n = this.synLine(code); if (n) w = ' (코드 ' + n + '번째 줄: ' + (code.split('\n')[n - 1] || '').trim().slice(0, 120) + ')'; }
      const m = /코드 (\d+)번째 줄/.exec(w); this.errLine = m ? +m[1] : 0; this.log('error', '코드 실행 오류: ' + e.message + w); MOD.dropJobs(this._ids); this.ids = [];
      if (old) { const mu = this.mute; this.mute = true; try { this.ids = this.exec(old); } catch (x) { } this.mute = mu; this.log('info', '테스트와 내보내기에는 마지막으로 잘 적용된 코드를 그대로 써요'); } back(); UI.refreshMenu(); this.sync(); return false;
    }
    this.ids = ids; back(); if (!ids.includes(this.cur)) this.cur = ids[ids.length - 1];
    if (code !== old) { MOD.missing = {}; MOD.errCount = {}; MOD.used = {}; if (!quiet) this.hist = [{ t: Date.now(), name: JOBS[this.cur].name, code }, ...this.hist.filter(h => h.code !== code)].slice(0, 12); }
    this.code = this.draft = code; for (const m of this.analyze(code)) this.log('warn', '코드 분석 ' + m.replace(/^- /, '')); for (const n of this.wanted()) this.log('warn', '코드가 "' + n + '" 에셋을 쓰는데 아직 없어요 → 2. 에셋에서 넣어 주세요');
    this.log('ok', '적용 완료: ' + ids.map(i => JOBS[i].icon + ' ' + JOBS[i].name).join(', ')); UI.refreshMenu(); this.sync(); this.save(); return true;
  },
  // AI answer / result txt (+ assets of a ZIP)
  async apply(txt, assets = []) {
    const P = this.parse(txt), v = this.verOf(txt); if (v && v < DEV_VER) this.log('info', '예전 개발 도구(v' + v + ')로 만든 결과물이에요. 그대로 쓸 수 있고, 새 기능(그림 · 영상 에셋)을 쓰려면 프롬프트를 다시 받아 AI에게 주세요');
    for (const a of [...assets, ...P.assets]) await this.addAsset(a, true);
    if (!P.code) { this.log('error', 'JS 코드를 찾지 못했어요. AI의 답 전체를 복사했는지 확인해 주세요 (APVP.addJob 으로 시작하는 코드가 들어 있어야 해요)'); this.sync(); return false; }
    this.memo = P.memo; if (P.memo) this.log('warn', 'AI 구현 메모: ' + P.memo.replace(/\n+/g, ' / ').slice(0, 400));
    if (P.edit && JOBS[P.edit] && !this.ids.includes(P.edit)) this.editId = P.edit; if (P.job && !this.job) this.job = P.job; if (P.sys && !this.sys) this.sys = P.sys; this.draft = P.code; const ok = this.runCode(P.code); this.save(); return ok;
  },
  // any files from the file button / drop: ZIP · txt · js = a result or an answer, the rest = assets. as = the asset name the code is asking for
  async open(files, as) {
    for (const f of [...files]) {
      const x = this.ext(f.name);
      if (!as && (x === 'zip' || x === 'txt' || x === 'js')) {
        try {
          const P = await this.pkg(f); if (!this.parse(P.txt).code) { if (!P.assets.length) throw new Error('직업 코드가 들어 있지 않아요'); for (const a of P.assets) await this.addAsset(a); this.go('asset'); continue; } // a ZIP with only pictures / sounds
          if ((this.code || this.draft.trim() || this.job.trim()) && !await askBox('지금 작업을 비우고 "' + f.name + '"을(를) 열까요?', { ok: '열기' })) continue;
          this.clear(); this.log('info', '파일 열기: ' + f.name + ' (' + this.kb(f.size) + ')'); this.go(await this.apply(P.txt, P.assets) ? 'test' : 'code');
        } catch (e) { this.log('error', f.name + ': ' + e.message); askBox(f.name + '을(를) 열지 못했어요\n' + e.message, { cancel: null }); }
        continue;
      }
      if (f.size > 3e7) { this.log('error', f.name + ': 30MB 이하 파일만 넣을 수 있어요'); askBox(f.name + '은(는) 너무 커요. 30MB 이하 파일만 넣을 수 있어요', { cancel: null }); continue; }
      await this.addAsset({ name: as || f.name.replace(/\.[^.]+$/, ''), file: f.name, data: this.b64(new Uint8Array(await f.arrayBuffer()), MOD.MIME[x] || f.type) }, !!as); if (this.tab !== 'asset') this.go('asset');
    }
  },
  kb: n => n < 1e6 ? Math.max(1, Math.round(n / 1024)) + 'KB' : (n / 1048576).toFixed(1) + 'MB',
  // ---------- assets ----------
  list() { return Object.values(MOD.assets).filter(a => a.user); },
  async addAsset(o, keep) {
    AU.init(); let name = MOD.an(o.name); const x = this.ext(o.file || ''), B = MOD.assets[name]; if (!keep && B && x && B.ext !== x) name = MOD.an(name.slice(0, 34) + '_' + x); // boom.mp3 + boom.png: two names
    const note = o.note || (MOD.assets[name] && MOD.assets[name].note) || '';
    try { const A = await MOD.addAsset({ name, file: o.file, data: o.data, note, user: true }); if (!A.bad) this.log('ok', '에셋 추가: ' + name + ' (' + MOD.KIND_KO[A.kind] + ' · ' + this.kb(A.size) + ')'); } catch (e) { this.log('error', '에셋 "' + name + '": ' + e.message); } this.sync(); this.saveAs();
  },
  async rename(old, to) {
    const A = MOD.assets[old], n = MOD.an(to || ''); if (!A || !to.trim() || n === old) { this.drawAssets(); return; } if (MOD.assets[n]) { askBox('"' + n + '"은(는) 이미 있는 이름이에요', { cancel: null }); this.drawAssets(); return; }
    const o = { name: n, file: A.file, data: A.data, note: A.note, user: true }; MOD.dropAsset(old); await MOD.addAsset(o); this.sync(); this.saveAs();
  },
  usedIn(n) { return new RegExp('[\'"`]' + n + '[\'"`]').test(this.code); },
  // asset names the code asks for that are not there yet
  wanted() {
    const S = new Set(), c = this.code, q = '\\s*[\'"`]([^\'"`$\\n]{1,60})[\'"`]'; for (const m of c.matchAll(new RegExp('api\\.image\\(' + q + '|api\\.screen\\(\\s*[\\w.]+\\s*,' + q + '|\\bimg\\s*:' + q, 'g'))) { const n = MOD.an(m[1] || m[2] || m[3]); if (!MOD.assets[n]) S.add(n); }
    for (const m of c.matchAll(new RegExp('api\\.sound\\(' + q, 'g'))) { const n = m[1], b = n.replace(/_$/, '') + '_'; if (!MOD.sounds[MOD.an(n)] && !SOUNDS[n] && !MOD_SOUNDS.includes(b)) S.add(MOD.an(n)); } return [...S];
  },
  info(A) { return MOD.KIND_KO[A.kind] + ' · ' + this.kb(A.size) + (A.w ? ' · ' + A.w + '×' + A.h : '') + (A.dur ? ' · ' + A.dur.toFixed(1) + '초' : ''); },
  // ---------- needed APIs / memo ----------
  // static look at the code for API workarounds (what the AI had to fake) -> listed as needed APIs in the result memo
  analyze(code) {
    const L = [], c = code || ''; const has = re => re.test(c);
    if (has(/api\.damage\([^;]*?,\s*0?\.[0-4]\d*\s*,/)) L.push('- 근사: 아주 작은 피해(0.x)로 밀치기 → 피해 없이 다른 플레이어를 미는 API 필요 (지금은 api.knockback 있음)');
    if (has(/respawn|\.hp\s*<=\s*0|alive\s*===\s*false/) && has(/tick\s*\(/) && has(/api\.players\(\)/) && !has(/\bkill\s*\(/)) L.push('- 근사: 매 틱 플레이어 체력·위치를 비교해서 처치 감지 → 처치 이벤트 필요 (지금은 kill(p, victim, pos) 이벤트 있음)');
    if (has(/'slowness'\s*,\s*([7-9]|\d\d)/)) L.push('- 근사: 높은 구속 효과로 스턴 흉내 → 스턴 API 필요 (지금은 api.stun 있음)');
    if (has(/'health_boost'/) && has(/\d{3,}\s*\)/)) L.push('- 근사: 체력 증가 효과를 긴 시간으로 걸어 최대 체력 증가 흉내 → 최대 체력 API 필요 (지금은 api.addMaxHp 있음)');
    if (has(/hit\s*\([^)]*\)\s*\{[\s\S]{0,400}api\.after\([\s\S]{0,300}api\.damage/)) L.push('- 근사: 근접 적중 뒤 지연 추가 피해로 날카로움 흉내 → 근접 공격력 보너스 API 필요 (지금은 api.bonusDamage 있음)');
    if (has(/particles\([^)]*\)[\s\S]{0,200}particles\([^)]*\)/) && has(/모습|모델|돼지|pig/i)) L.push('- 근사: 입자로 생물/물체 모양 흉내 → 커스텀 3D 모델(블록 모델) API 필요');
    if (has(/setTimeout|setInterval|document\.|window\./)) L.push('- 규칙 위반 의심: setTimeout/document/window 사용 → api.after 등으로 바꿔야 함');
    return L;
  },
  // one list for the developer: which game APIs this job needed (AI memo lines + calls to missing APIs during testing + workarounds found in the code)
  neededApi() {
    const out = [], seen = new Set(), add = t => { t = t.trim(); if (t && !seen.has(t)) { seen.add(t); out.push(t); } };
    for (const l of String(this.memo || '').split('\n')) if (/필요한 API|있으면 좋은 API/.test(l)) add('- [AI] ' + l.replace(/^\s*-\s*/, ''));
    for (const [k, n] of Object.entries(MOD.missing)) add('- [테스트 중 호출됨] api.' + k + '(...) ×' + n + ' — 게임에 없는 함수');
    for (const l of this.analyze(this.code)) add('- [코드 분석] ' + l.replace(/^- /, ''));
    return out.length ? out.join('\n') : '없음 (추가로 필요한 API가 기록되지 않았어요)';
  },
  memoText() {
    const auto = Object.entries(MOD.missing).map(([k, n]) => '- 테스트 중 없는 API 호출: api.' + k + '(...) ×' + n + ' (게임에 이 기능이 필요해요)');
    const ana = this.analyze(this.code);
    const parts = []; if (this.memo && this.memo !== '없음') parts.push('[AI 메모]\n' + this.memo); if (auto.length) parts.push('[개발 도구 자동 기록 · 실행 중]\n' + auto.join('\n')); if (ana.length) parts.push('[개발 도구 자동 분석 · 코드에서 찾은 우회 구현 = 필요했던 API]\n' + ana.join('\n'));
    return parts.join('\n\n') || '없음';
  },
  // ---------- what the AI gets ----------
  assetText() { const L = this.list(); return L.length ? L.map(a => '    - ' + a.name + ' : ' + this.info(a) + (a.kind === 'model' || a.kind === 'etc' ? ' (코드에서 못 씀 → 개발자가 넣음)' : '') + (a.note ? ' — ' + a.note : '')).join('\n') : '    (아직 없음)'; },
  prompt() {
    const ed = this.editId && JOBS[this.editId], V = { VER: DEV_VER, EDIT: ed ? this.editInfo(this.editId) : '', JOB: this.job.trim() || (ed ? '(여기에 ' + ed.name + ' 직업을 어떻게 바꿀지 적어 주세요)' : '(여기에 만들고 싶은 직업과 능력을 자유롭게 적어 주세요)'), SYS: this.sys.trim() || '없음', ASSETS: this.assetText(), BUILTIN: DEV_BUILTIN(), EFFECTS: Object.keys(EFF).join(', '), PARTICLES: MOD_PARTICLES.join(' '), BSOUNDS: MOD_SOUNDS.join(' '),
      ITEMS: ['iron_sword', 'dia_sword', 'bow', 'arrow', 'shield', 'slimeball', 'pot_heal', 'pot_swift', 'pot_res', 'pot_fire'].map(i => i + '(' + ITEMS[i].name + ')').join(', ') };
    return DEV_PROMPT.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => k in V ? V[k] : m);
  },
  // 다시 부탁하기: wish + errors + the code as it is now (same chat or a new one)
  fixText(wish) {
    const err = this.logs.filter(e => this.bad(e) && !/^AI 구현 메모/.test(e.msg)).slice(-25).map(e => this.line(e)).join('\n');
    return '개발 도구에서 테스트하고 있어. ' + (wish ? '아래 내용대로 고쳐 줘.' : '아래 오류를 고쳐 줘.') + ' 말하지 않은 부분은 그대로 두고, 같은 출력 형식(=====새 직업 요청 원문===== … =====끝=====)으로 고친 "전체" 답을 다시 줘.\n' + (wish ? '\n[고칠 점]\n' + wish + '\n' : '') + (err ? '\n[오류 · 경고 로그]\n' + err + '\n' : '') + (this.list().length ? '\n[넣어 둔 에셋]\n' + this.assetText() + '\n' : '') + '\n[지금 코드]\n```js\n' + (this.draft || this.code) + '\n```';
  },
  editInfo(id) {
    const J = JOBS[id], L = [], plain = o => JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v);
    L.push('[수정할 기존 직업 — 이번 요청은 새 직업이 아니라 이 직업을 고친 버전이다]');
    L.push('직업: ' + J.icon + ' ' + J.name + ' (id "' + id + '") · 체력 ' + (J.maxHp || 20) + (J.speedMul ? ' · 이동속도 ×' + J.speedMul : '') + ' · 설명: ' + String(J.desc || '').replace(/^(커스텀|미완성 직업)\s*·\s*/, ''));
    J.kit.forEach((k, i) => { if (!k) return; const D = ITEMS[k[0]]; if (!D) return; L.push('  ' + (i + 1) + '번 칸 ' + k[0] + ': ' + plain(D)); });
    if (J.off) L.push('  왼손: ' + plain(J.off));
    const code = MOD.src[id];
    if (code) L.push('지금 코드 (이 코드를 바탕으로 요청한 부분만 고쳐서 "전체"를 다시 줄 것):\n```js\n' + code + '\n```');
    else {
      L.push('직업 정의: ' + plain(J));
      // the game's own code for this job: the kit's skill functions + SK functions that mention the job (and the SK.xxx they call)
      const want = new Set(), fn = k => typeof SK[k] === 'function' ? SK[k] : null, BIG = new Set(['passive', 'envTick', 'onDeath']);
      for (const k of J.kit) if (k) for (const x of k) { const D = ITEMS[x]; if (!D) continue; if (D.cast && fn(D.cast)) want.add(D.cast); if (typeof D.use === 'string' && !['skill', 'bow', 'shield'].includes(D.use)) for (const c of [D.use, D.use + 'Fire']) if (fn(c)) want.add(c); }
      for (const k in SK) if (fn(k) && !BIG.has(k) && String(SK[k]).includes("'" + id + "'")) want.add(k);
      // follow SK.xxx( calls, and p.st.<flag> set by these skills -> per-tick functions that check that flag (rzone -> st.trailUntil -> trailTick)
      const stKeys = new Set(), stOf = k => { for (const m of String(SK[k]).matchAll(/\.st\.([a-zA-Z_$][\w$]*)\s*=[^=]/g)) stKeys.add(m[1]); };
      for (let pass = 0; pass < 3; pass++) { for (const k of want) stOf(k);
        for (const k in SK) if (fn(k) && !want.has(k) && !BIG.has(k)) { const t = String(SK[k]); if ([...stKeys].some(s => new RegExp('\\.st\\.' + s.replace(/\$/g, '\\$') + '\\b').test(t)) && /Tick$/.test(k)) want.add(k); }
        for (const b of BIG) if (fn(b)) for (const l of String(SK[b]).split('\n')) if ([...stKeys].some(s => l.includes('.st.' + s))) for (const m of l.matchAll(/SK\.([a-zA-Z_$][\w$]*)\s*\(/g)) if (fn(m[1]) && !BIG.has(m[1])) want.add(m[1]);
        for (const k of [...want]) for (const m of String(SK[k]).matchAll(/SK\.([a-zA-Z_$][\w$]*)\s*\(/g)) if (fn(m[1]) && !BIG.has(m[1])) want.add(m[1]); }
      let src = '', cut = false; for (const k of want) { const t = '  ' + String(SK[k]) + ',\n'; if (src.length + t.length > 16000) { cut = true; break; } src += t; }
      const cs = [...new Set([...(src + Object.values(JOB_HOOK[id] || {}).join('\n') + String(BOT_JOB[id] || '')).matchAll(/SK\.([A-Z][A-Z0-9_]*)\b/g)].map(m => m[1]))].filter(k => k in SK); // constants the code uses (SK.SS_CYAN …)
      if (cs.length) src = cs.map(k => '  ' + k + ': ' + JSON.stringify(SK[k] instanceof Set ? [...SK[k]] : SK[k]) + ',' + (SK[k] instanceof Set ? ' // Set' : '')).join('\n') + '\n' + src;
      const pl = []; for (const k of BIG) if (fn(k)) for (const l of String(SK[k]).split('\n')) if (l.includes("'" + id + "'") || [...want].some(w => l.includes('SK.' + w + '('))) pl.push(l.trim());
      // the job's event hooks and bot (js/jobs/<직업>.js): JOB_HOOK = mod API tick / hit / hurt / kill / death / respawn, BOT_JOB = bot
      const H = JOB_HOOK[id] || {}, hk = Object.keys(H).filter(k => typeof H[k] === 'function').map(k => '  ' + String(H[k]) + ',').join('\n');
      const extra = (hk ? '\nJOB_HOOK.' + id + ' = { // 이 직업의 이벤트 (모드 API의 tick / hit / hurt / kill / death / respawn과 같은 자리에서 불림)\n' + hk + '\n};' : '') + (BOT_JOB[id] ? '\nBOT_JOB.' + id + ' = ' + String(BOT_JOB[id]) + '; // 봇 행동 (모드 API의 bot)' : '');
      L.push('게임 원본 코드 (참고용. 게임 내부 변수 G · p.addEff · AU 등을 써서 그대로는 못 쓴다 → 같은 동작을 APVP API로 옮겨서 만들 것):\n```js\nconst SK = {\n' + src + (cut ? '  // … (길어서 생략)\n' : '') + '};' + extra + (pl.length ? '\n// 매 틱 / 사망 처리 중 이 직업 관련 줄:\n' + pl.join('\n') : '') + '\n```');
      L.push('이 밖의 패시브(맞을 때·이동 등)는 게임 다른 곳에 있어서 위에 없을 수 있다. 설명을 보고 최대한 같게 만들고, 못 옮긴 부분은 구현 메모에 적는다.');
    }
    L.push('규칙: 원래 id "' + id + '"를 그대로 써서 APVP.addJob으로 직업 전체를 다시 만든다. 사용자가 바꾸라고 한 것 말고는 이름 · 아이콘 · 아이템 · 수치 · 동작을 지금과 똑같이 둔다.');
    L.push('      출력 형식의 "=====새 직업 요청 원문=====" 칸에는 사용자가 쓴 수정 요청을 그대로 넣고, 그 바로 아래에 "=====수정한 기존 직업=====" 칸을 만들어 "' + J.name + ' (id ' + id + ')" 라고 적는다.');
    return L.join('\n') + '\n';
  },
  // ---------- ✏️ fix an existing job ----------
  async edit(id) {
    const J = JOBS[id]; if (!J) return; if (this.ids.includes(id)) { this.cur = id; this.go('code'); $('dvFix').focus(); return; } // the job being made here
    if (this.code && !await askBox('지금 만들던 작업을 비우고 "' + J.name + '" 고치기를 시작할까요?', { ok: '시작' })) return; if (this.code) this.clear();
    this.editId = id; this.log('info', J.name + ' 고치기: 바꿀 점을 적고 프롬프트를 받으세요' + (MOD.src[id] ? '' : ' (고친 버전은 "' + id + '_mod"로 따로 들어와서 원래 것과 비교할 수 있어요)')); this.go('req'); this.save(); $('devJob').focus();
  },
  editPick() { UI.jobPick({ title: '고칠 직업', random: false, cur: this.editId, done: id => { if (id) this.edit(id); } }); },
  // ---------- result ----------
  req() { const F = this.fixes.filter(f => f.trim()); return this.job.trim() + (F.length ? (this.job.trim() ? '\n\n' : '') + '[테스트하면서 더 부탁한 것]\n' + F.map(f => '- ' + f.trim().replace(/\n/g, '\n  ')).join('\n') : ''); },
  apath: a => 'assets/' + a.kind + '/' + a.name + '.' + a.ext,
  result() {
    const ed = this.editId && JOBS[this.editId], A = this.list();
    return '4중인격 PvP · 커스텀 직업 결과물 (개발 도구 v' + DEV_VER + ')\n만든 날짜: ' + new Date().toLocaleString() + '\n\n=====새 직업 요청 원문=====\n' + (this.req() || '(없음)') + (ed ? '\n\n=====수정한 기존 직업=====\n' + ed.name + ' (id ' + this.editId + ')' : '') + '\n\n=====JS 코드=====\n```js\n' + this.code + '\n```\n\n=====기존 직업·시스템 변경 요청 원문=====\n' + (this.sys.trim() || '없음') + '\n\n=====구현 메모=====\n' + this.memoText() + '\n\n=====필요했던 API (개발자용 메모)=====\n' + this.neededApi()
      + '\n\n=====에셋=====\n' + (A.map(a => '- ' + a.name + ' : ' + this.apath(a) + ' · ' + this.info(a) + (this.usedIn(a.name) ? '' : ' · 코드에서 안 씀') + (a.note ? ' — ' + a.note : '')).join('\n') || '(없음)') + '\n\n=====개발 도구 로그 (오류 · 경고)=====\n' + (this.text(true) || '(없음)') + '\n=====끝=====\n';
  },
  zipName() { return 'apvp4_' + (this.editId || this.cur || 'job') + '.zip'; },
  files() { const A = this.list(); return [{ name: 'result.txt', data: this.result() }, { name: 'job.js', data: this.code + '\n' }, { name: 'assets.json', data: JSON.stringify(A.map(a => ({ name: a.name, kind: a.kind, path: this.apath(a), file: a.file, note: a.note, used: this.usedIn(a.name) })), null, 2) + '\n' }, ...A.map(a => ({ name: this.apath(a), data: this.bytes(a.data) }))]; },
  async export() {
    if (this.draft.trim() && this.draft.trim() !== this.code && !this.runCode(this.draft)) { this.go('code'); askBox('고친 코드에 오류가 있어서 저장하지 않았어요', { cancel: null }); return; } if (!this.code) { this.go('code'); return; }
    if (!this.req() && !await askBox('원본 요청이 비어 있어요.\n무엇을 만들고 싶었는지 알 수 없으면 정식 직업으로 넣기 어려워요. 1. 요청에 적는 걸 추천해요.', { ok: '그래도 저장', cancel: '적으러 가기' })) { this.go('req'); $('devJob').focus(); return; }
    try { const F = this.files(), b = await ZIP.make(F); this.save1(this.zipName(), b); this.log('ok', '결과물 저장: ' + this.zipName() + ' (' + this.kb(b.size) + ' · 파일 ' + F.length + '개)'); UI.toast('💾 ' + esc(this.zipName()) + ' 저장했어요 (다운로드 폴더)'); } catch (e) { this.log('error', '저장하지 못했어요: ' + e.message); askBox('저장하지 못했어요\n' + e.message, { cancel: null }); }
  },
  save1(name, data) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
  async copy(text, what) {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { }
    if (!ok) { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); }
    this.log(ok ? 'info' : 'error', ok ? what + ' 복사했어요 (' + text.length.toLocaleString() + '자)' : '복사하지 못했어요. 파일로 받아 주세요'); UI.toast(ok ? '📋 ' + what + ' 복사했어요' : '⚠ 복사하지 못했어요. 파일로 받아 주세요'); return ok;
  },
  // ---------- saved work ----------
  save() { if (!this._up) return; clearTimeout(this._sv); this._sv = setTimeout(() => IDB.set('apvp_dev', { job: this.job, sys: this.sys, fixes: this.fixes, code: this.code, draft: this.draft, memo: this.memo, editId: this.editId, cur: this.cur, hist: this.hist, tab: this.tab, bots: this.bots }).then(() => { $('dvSaved').textContent = '자동 저장됨'; }, () => { $('dvSaved').textContent = '⚠ 자동 저장 안 됨'; }), 500); },
  saveAs() { if (!this._up) return; clearTimeout(this._sa); this._sa = setTimeout(() => IDB.set('apvp_dev_as', this.list().map(a => ({ name: a.name, file: a.file, note: a.note, data: a.data }))).catch(() => this.log('warn', '에셋이 너무 커서 이 브라우저에 자동 저장하지 못했어요. ZIP으로 저장해 두세요')), 500); },
  async restore() {
    let S = null, A = null, crash = false; try { S = await IDB.get('apvp_dev'); A = await IDB.get('apvp_dev_as'); } catch (e) { }
    if (S) { for (const k of ['job', 'sys', 'fixes', 'draft', 'memo', 'editId', 'cur', 'hist', 'bots']) if (S[k] !== undefined) this[k] = S[k]; if (this.editId && !JOBS[this.editId]) this.editId = null; }
    for (const a of A || []) try { await MOD.addAsset(Object.assign(a, { user: true })); } catch (e) { }
    try { crash = !!localStorage.getItem('apvp_dev_run'); } catch (e) { } // the page died while this code was starting last time: don't run it by itself again
    if (S && S.code) {
      if (crash) { this.draft = S.draft || S.code; this.cur = null; this.log('warn', '지난번에 이 코드를 켜다가 멈춰서 자동으로 적용하지 않았어요. 3. 코드에서 고친 뒤 적용해 주세요'); }
      else { const d = this.draft; try { localStorage.setItem('apvp_dev_run', '1'); } catch (e) { } this.mute = true; this.runCode(S.code, true); this.mute = false; this.draft = d || this.code; if (!this.ids.length) this.cur = null; else this.log('info', '지난 작업을 이어서 열었어요: ' + JOBS[this.cur].name); }
    } else this.cur = null;
    try { localStorage.removeItem('apvp_dev_run'); } catch (e) { } this._up = true; this.go(S && S.tab || 'req');
  },
  clear() { MOD.dropJobs(this.ids); for (const a of this.list()) MOD.dropAsset(a.name); Object.assign(this, { job: '', sys: '', fixes: [], code: '', draft: '', memo: '', editId: null, ids: [], cur: null, hist: [], errLine: 0, logs: [], last: {} }); MOD.missing = {}; MOD.errCount = {}; MOD.used = {}; $('devResp').value = $('dvFix').value = ''; UI.refreshMenu(); this.save(); this.saveAs(); this.sync(); this.render(); },
  // ---------- test ----------
  play() {
    if (this.draft.trim() && this.draft.trim() !== this.code && !this.runCode(this.draft)) { this.go('code'); return; } const id = this.cur; if (!id || !JOBS[id]) { this.go('code'); return; }
    const J = this.bots.job && JOBS[this.bots.job] ? this.bots.job : '', n = this.bots.n, L = J ? Array(n).fill(J) : UI.botRandJobs(n); UI.job = id; UI.jobT = Date.now(); this.log('info', '테스트 시작: ' + JOBS[id].name + ' · 봇 ' + n + '명'); this.save(); UI.enter(true, L);
  },
  heal() { const me = G.me; if (!me || G.phase !== 'game') return; me.cds = {}; me.cdLen = {}; if (me.alive) { me.hp = me.maxHp(); me.fire = 0; } for (const k of JOBS[me.job].kit) if (k && !me.count(k[0])) me.addItem(k[0], 1); UI.actionbar('§a체력과 쿨타임을 채웠어요'); AU.sfx('levelup', null, .3); },
  bring() {
    const me = G.me; if (!me || G.phase !== 'game') return; const d = lookVec(me.yaw, 0), k = Math.max(1, SK.blinkDist(me, 3.5));
    G.bots.forEach((b, i) => { if (!b.alive) return; const a = k > 2 ? (i - (G.bots.length - 1) / 2) * .9 : 0; API.teleport(b, me.x + d.x * k - d.z * a, me.y + .1, me.z + d.z * k + d.x * a); b.hp = b.maxHp(); b.prot = 0; });
  },
  hud() { // last messages over the game
    const el = $('dvHudL'); if (!el || G.phase !== 'game') return; const now = performance.now(), L = this.logs.filter(e => ['error', 'warn', 'skill', 'user'].includes(e.level) && now - e.at < (e.level === 'error' ? 20000 : 6000)).slice(-4), h = L.map(e => '<div class="' + e.level + '">' + this.ICON[e.level] + ' ' + esc(e.msg.slice(0, 140)) + (e.n > 1 ? ' ×' + e.n : '') + '</div>').join(''); if (el._h !== h) el.innerHTML = el._h = h;
  },
  // ---------- pages ----------
  TABS: [['req', '요청', '📝'], ['asset', '에셋', '📦'], ['code', '코드', '🧩'], ['test', '테스트', '🎮'], ['out', '내보내기', '💾']],
  go(k) { this.tab = k; for (const s of document.querySelectorAll('#dvBody .dvp')) s.classList.toggle('hide', s.dataset.p !== k); $('dvBody').scrollTop = 0; document.body.classList.remove('dvlog'); this.sync(); this.save(); },
  errs() { return Object.keys(MOD.errCount).length; },
  skills() { const J = this.cur && JOBS[this.cur]; return J ? J.kit.filter(Boolean).map(k => k[0]).filter(i => ITEMS[i] && ITEMS[i].use === 'skill' && ITEMS[i].custom) : []; },
  checks() { // 내보내기 전에 볼 것: [ok, 글, 탭]
    const sk = this.skills(), left = sk.filter(i => !MOD.used[i]), w = this.wanted(), ms = Object.keys(MOD.missing), dirty = this.draft.trim() !== this.code;
    return [[!!this.code && !dirty, !this.code ? '코드를 아직 적용하지 않았어요' : dirty ? '적용하지 않은 코드 수정이 있어요 (저장할 때 적용해요)' : '코드가 적용됐어요', 'code'], [!!this.req(), this.req() ? '원본 요청이 들어 있어요' : '원본 요청이 비어 있어요', 'req'], [!w.length, w.length ? '코드가 찾는 에셋이 없어요: ' + w.join(', ') : '필요한 에셋이 다 있어요', 'asset'],
      [!left.length && !!this.code, !this.code ? '테스트할 직업이 없어요' : left.length ? '아직 안 써 본 능력: ' + left.map(i => ITEMS[i].name).join(', ') : sk.length ? '능력을 모두 써 봤어요' : '써 볼 능력 아이템이 없어요', 'test'], [!this.errs() && !ms.length, this.errs() ? '테스트하다 오류가 ' + this.errs() + '종류 났어요' : ms.length ? '게임에 없는 기능을 불렀어요: ' + ms.map(k => 'api.' + k).join(', ') : '오류가 없어요', 'code']];
  },
  sync() {
    if (!$('dvNav')) return; const J = this.cur && JOBS[this.cur], E = this.editId && JOBS[this.editId], C = this.checks(), k = this.tab, w = this.wanted(), done = { req: !!this.req(), asset: this.list().length > 0, code: C[0][0], test: C[3][0] }, warn = { asset: w.length, code: this.errLine || (this.code && !C[4][0]) };
    $('dvNav').innerHTML = this.TABS.map(([id, n, ic], i) => '<button class="mcbtn jcat' + (id === k ? ' on' : '') + '" data-t="' + id + '"><i>' + ic + '</i><span>' + (i + 1) + '. ' + n + '</span>' + (warn[id] ? '<em class="w">!</em>' : done[id] ? '<em>✔</em>' : '') + '</button>').join(''); for (const b of $('dvNav').children) b.onclick = () => { AU.init(); AU.sfx('click'); this.go(b.dataset.t); };
    $('dvCur').innerHTML = J ? '<i>' + esc(J.icon) + '</i><span><b>' + esc(J.name) + '</b><small>' + (this.errLine ? '마지막 수정에 오류가 있어요 (' + this.errLine + '번째 줄)' : !C[0][0] ? '적용 안 한 수정이 있어요' : E ? esc(E.name) + ' 고치는 중' : '테스트할 수 있어요') + '</small></span>' : '<span><b>' + (E ? esc(E.icon + ' ' + E.name) + ' 고치기' : '새 직업') + '</b><small>AI의 답을 3. 코드에 붙여넣으면 테스트할 수 있어요</small></span>'; $('dvGo').disabled = !J && !this.draft.trim();
    const set = (id, v) => { const e = $(id); if (e.value !== v) e.value = v; };
    set('devJob', this.job); set('devSys', this.sys); $('dvM0').classList.toggle('sel', !E); $('dvM1').classList.toggle('sel', !!E); $('devEdit').classList.toggle('hide', !E); if (E) $('devEdit').innerHTML = '<b>' + esc(E.icon + ' ' + E.name) + '</b> 고치기 · 이 직업의 지금 정보와 코드가 프롬프트에 같이 들어가요.';
    $('devJob').placeholder = E ? '예: 돌진 쿨타임 10초 → 6초, 맞히면 2초 기절 추가' : '예: 번개를 쓰는 직업. 창으로 싸우고, 우클릭하면 보는 곳에 번개가 떨어져서 6 피해. 쿨타임 8초. 체력이 낮으면 빨라짐';
    if (k === 'asset') this.drawAssets(); if (k === 'code') this.drawCode(); if (k === 'test') this.drawTest(); if (k === 'out') this.drawOut();
  },
  drawAssets() {
    const L = this.list(), el = $('dvAs'), w = this.wanted(), dead = a => a.kind === 'model' || a.kind === 'etc';
    $('dvWant').classList.toggle('hide', !w.length); $('dvWant').innerHTML = '<b>코드가 찾는 에셋</b>' + w.map(n => '<button class="mcbtn" data-w="' + esc(n) + '">＋ ' + esc(n) + '</button>').join(''); for (const b of $('dvWant').querySelectorAll('[data-w]')) b.onclick = () => { this._as = b.dataset.w; $('dvFile1').click(); };
    el.innerHTML = L.map(a => '<div class="dvas" data-n="' + esc(a.name) + '"><button class="dvth"' + (a.kind === 'sound' ? ' title="들어 보기"' : ' tabindex="-1"') + '>' + (a.kind === 'sound' ? '▶' : a.kind === 'model' ? '🧊' : a.kind === 'etc' ? '📄' : '') + '</button><div class="dvat"><input type="text" class="nm" maxlength="40" aria-label="에셋 이름" spellcheck="false"><input type="text" class="nt" maxlength="200" placeholder="어디에 쓰나요? (예: 궁극기를 맞았을 때)" aria-label="쓰는 곳"><small>' + esc(this.info(a)) + (a.bad ? ' · <em class="bad">열 수 없는 파일</em>' : dead(a) ? ' · <em class="dev">테스트에선 안 보이고 개발자에게 전달돼요</em>' : !this.code ? '' : this.usedIn(a.name) ? ' · <em class="ok">코드에서 쓰는 중</em>' : ' · 코드에서 안 씀') + '</small></div><button class="mcbtn dvx" title="빼기" aria-label="빼기">✕</button></div>').join('');
    for (const d of el.children) {
      const n = d.dataset.n, A = MOD.assets[n], nm = d.querySelector('.nm'), nt = d.querySelector('.nt'), th = d.querySelector('.dvth'); nm.value = n; nt.value = A.note; nm.onchange = () => this.rename(n, nm.value); nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); }; nt.oninput = () => { A.note = nt.value; this.saveAs(); };
      if ((A.kind === 'image' || A.kind === 'video') && !A.bad) { const m = document.createElement(A.kind === 'video' ? 'video' : 'img'); if (A.kind === 'video') { m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true; } m.src = A.url || A.data; th.appendChild(m); }
      if (A.kind === 'sound') th.onclick = async () => { AU.init(); if (th.textContent === '■') { AU.stop(n); return; } if (!AU.buf[n]) await MOD.addSound(n, A.data); const s = AU.play(n, {}); if (s) { th.textContent = '■'; s.onended = () => { th.textContent = '▶'; }; } };
      d.querySelector('.dvx').onclick = async () => { if (this.usedIn(n) && !await askBox('"' + n + '"은(는) 코드에서 쓰고 있어요. 뺄까요?', { ok: '빼기', danger: 1 })) return; AU.stop(n); MOD.dropAsset(n); this.sync(); this.saveAs(); };
    }
  },
  gutter() { const ta = $('dvCode'), n = ta.value.split('\n').length, g = $('dvGut'), key = n + '|' + this.errLine; if (g._k !== key) { g._k = key; let h = ''; for (let i = 1; i <= n; i++) h += i === this.errLine ? '<b>' + i + '</b>\n' : i + '\n'; g.innerHTML = h + '\n\n'; } g.scrollTop = ta.scrollTop; },
  goLine(n) { if (!n) return; this.go('code'); const ta = $('dvCode'), L = ta.value.split('\n'); n = Math.min(n, L.length); const a = L.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(a, a + L[n - 1].length); ta.scrollTop = Math.max(0, (n - 5) * 18); $('dvEd').scrollIntoView({ block: 'nearest' }); this.gutter(); },
  drawCode() {
    const ta = $('dvCode'); if (ta.value !== this.draft) ta.value = this.draft; const has = !!(this.draft || this.code); $('dvEd').classList.toggle('hide', !has); $('dvFixBox').classList.toggle('hide', !has); this.dirty(); this.gutter();
    $('dvMemo').classList.toggle('hide', !this.memo); $('dvMemo').innerHTML = '<b>AI가 남긴 메모</b><br>' + esc(this.memo).replace(/\n/g, '<br>');
    const e = this.errLine; $('dvErr').classList.toggle('hide', !e && !this.errs()); $('dvErr').innerHTML = e ? e + '번째 줄에 오류가 있어요. <a data-ln="' + e + '">그 줄 보기</a> · 아래 "다시 부탁하기"로 AI에게 고쳐 달라고 할 수 있어요.' : '테스트하다 오류가 났어요. 아래 "다시 부탁하기"를 누르면 오류 내용도 같이 복사돼요.';
    const h = $('dvHist'); h.innerHTML = '<option value="">이전 버전으로 되돌리기</option>' + this.hist.map((x, i) => '<option value="' + i + '">' + new Date(x.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + esc(x.name) + (x.code === this.code ? ' (지금)' : '') + '</option>').join(''); h.classList.toggle('hide', this.hist.length < 2);
  },
  dirty() { const d = this.draft.trim() !== this.code; $('dvRun').disabled = !d; $('dvRun').textContent = d ? '고친 코드 적용' : '적용됨'; $('dvUndo').classList.toggle('hide', !d || !this.code); },
  drawTest() {
    const J = this.cur && JOBS[this.cur], el = $('dvJob');
    el.innerHTML = J ? (this.ids.length > 1 ? '<div class="row">' + this.ids.map(i => '<button class="mcbtn' + (i === this.cur ? ' sel' : '') + '" data-id="' + esc(i) + '">' + esc(JOBS[i].icon + ' ' + JOBS[i].name) + '</button>').join('') + '</div>' : '') + '<div class="dvjh"><i>' + esc(J.icon) + '</i><span><b>' + esc(J.name) + '</b><small>' + esc(UI.jobDesc(J)) + '</small><small>체력 ' + (J.maxHp || 20) + ' · 이동 속도 ' + Math.round((J.speedMul || 1) * 100) + '%</small></span><button class="mcbtn" id="dvDemo">시범 보기</button></div>'
      + J.kit.map((k, i) => { const D = k && ITEMS[k[0]]; if (!D) return ''; const u = MOD.used[k[0]], s = D.use === 'skill'; return '<div class="dvit"><em>' + (i + 1) + '</em><span class="ic">' + ART.iconHTML(k[0]) + '</span><span class="tx"><b>' + esc(D.name) + '</b><small>' + [s ? '능력 · 쿨타임 ' + (D.cd || 0) + '초' : D.dmg ? '무기 · 피해 ' + D.dmg + ' · 공격 속도 ' + D.spd : D.use === 'bow' ? '활' : D.use === 'shield' ? '방패' : '아이템', D.lore && esc(D.lore)].filter(Boolean).join(' · ') + '</small></span>' + (s && D.custom ? u ? '<small class="ok">✔ ' + u + '번 써 봄</small>' : '<small>아직 안 써 봄</small>' : '') + '</div>'; }).join('') : '<p class="dvempty">아직 적용한 코드가 없어요. 3. 코드에 AI의 답을 붙여넣어 주세요.</p>';
    if (J) $('dvDemo').onclick = () => { AU.init(); AU.sfx('click'); UI.jobInfo(this.cur); }; for (const b of el.querySelectorAll('[data-id]')) b.onclick = () => { AU.sfx('click'); this.cur = b.dataset.id; this.sync(); this.save(); };
    const B = this.bots.job && JOBS[this.bots.job]; $('devBots').value = String(this.bots.n); $('dvBotJob').textContent = B ? B.icon + ' ' + B.name : '🎲 랜덤'; $('dvBotLv').value = String(UI.botLv);
  },
  drawOut() {
    const C = this.checks(), A = this.list(); $('dvCheck').innerHTML = C.map(([ok, t, tab]) => '<button class="dvck' + (ok ? ' ok' : '') + '" data-t="' + tab + '"><i>' + (ok ? '✔' : '!') + '</i><span>' + esc(t) + '</span>' + (ok ? '' : '<small>보기 ▸</small>') + '</button>').join(''); for (const b of $('dvCheck').children) b.onclick = () => { AU.sfx('click'); this.go(b.dataset.t); };
    $('devResult').disabled = !this.code && !this.draft.trim(); $('dvFiles').innerHTML = '<b>📦 ' + esc(this.zipName()) + '</b>' + [['result.txt', '요청 · 코드 · 메모 · 로그'], ['job.js', '코드만'], ['assets.json', '에셋 이름과 쓰는 곳'], ...A.map(a => [this.apath(a), this.kb(a.size)])].map(([n, t]) => '<span>' + esc(n) + '<small>' + t + '</small></span>').join('');
    $('dvBig').classList.toggle('hide', A.reduce((n, a) => n + a.data.length, 0) < 3.8e6);
  },
  init() {
    document.body.classList.add('devmode'); $('btnDev').classList.remove('hide'); $('dvVer').textContent = 'v' + DEV_VER; UI.page('dev'); const on = (id, fn) => { $(id).onclick = e => { AU.init(); AU.sfx('click'); fn(e); }; }, pick = (id, fn) => { $(id).onchange = e => { const F = [...e.target.files]; e.target.value = ''; fn(F); }; };
    on('dvGo', () => this.play()); on('dvOpen', () => $('devFile').click()); on('dvAdd', () => $('devSnd').click()); pick('devFile', F => this.open(F)); pick('devSnd', F => this.open(F)); pick('dvFile1', F => this.open(F.slice(0, 1), this._as));
    on('dvNew', async () => { if ((this.code || this.job || this.draft || this.list().length) && !await askBox('지금 작업(요청 · 에셋 · 코드)을 모두 비우고 새로 시작할까요?\n남겨 두려면 먼저 5. 내보내기에서 ZIP으로 저장하세요.', { ok: '새로 시작', danger: 1 })) return; this.clear(); this.go('req'); });
    // files dropped anywhere on the page
    const pg = $('mgDev'); let dn = 0; const isF = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); pg.addEventListener('dragenter', e => { if (isF(e)) { dn++; pg.classList.add('drop'); } }); pg.addEventListener('dragleave', e => { if (isF(e) && --dn <= 0) { dn = 0; pg.classList.remove('drop'); } }); pg.addEventListener('dragover', e => { if (isF(e)) e.preventDefault(); }); pg.addEventListener('drop', e => { if (!isF(e)) return; e.preventDefault(); dn = 0; pg.classList.remove('drop'); this.open(e.dataTransfer.files); });
    // 1. 요청
    $('devJob').oninput = e => { this.job = e.target.value; this.save(); }; $('devSys').oninput = e => { this.sys = e.target.value; this.save(); }; on('dvM0', () => { if (this.editId) { this.editId = null; this.sync(); this.save(); } }); on('dvM1', () => this.editPick());
    on('devCopy', () => this.copy(this.prompt(), '프롬프트를')); on('devPrompt', () => { this.save1('apvp4_ai_prompt.txt', this.prompt()); this.log('ok', '프롬프트 저장 (apvp4_ai_prompt.txt)'); UI.toast('📄 apvp4_ai_prompt.txt 저장했어요. AI에게 첨부하세요'); });
    // 3. 코드
    const take = async t => { if (await this.apply(t)) { $('devResp').value = ''; this.go('test'); } else this.go('code'); }; on('devApply', () => { const t = $('devResp').value; if (t.trim()) take(t); else $('devResp').focus(); });
    on('dvPaste', async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { UI.toast('브라우저가 막았어요. 아래 칸에 직접 붙여넣어 주세요'); $('devResp').focus(); return; } if (t.trim()) { $('devResp').value = t; take(t); } else UI.toast('클립보드가 비어 있어요. AI의 답을 먼저 복사해 주세요'); });
    const ta = $('dvCode'); ta.oninput = () => { this.draft = ta.value; this.errLine = 0; this.dirty(); this.gutter(); this.save(); }; ta.onscroll = () => this.gutter();
    ta.onkeydown = e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!$('dvRun').disabled) $('dvRun').click(); } };
    on('dvRun', () => { if (!this.runCode(this.draft)) this.goLine(this.errLine); }); on('dvUndo', async () => { if (await askBox('고친 내용을 버리고 마지막으로 적용한 코드로 되돌릴까요?', { ok: '되돌리기' })) { this.draft = this.code; this.errLine = 0; this.sync(); this.save(); } });
    $('dvHist').onchange = e => { const h = e.target.value !== '' && this.hist[+e.target.value]; if (h) this.runCode(h.code, true); this.sync(); }; $('dvErr').onclick = e => { if (e.target.dataset.ln) this.goLine(+e.target.dataset.ln); };
    on('devErrCopy', async () => { const w = $('dvFix').value.trim(); if (await this.copy(this.fixText(w), '다시 부탁할 내용을') && w) { this.fixes.push(w); $('dvFix').value = ''; this.save(); } });
    // 4. 테스트 · 5. 내보내기
    for (const [ids, k] of [[['devGod'], 'god'], [['devNoAI'], 'noai'], [['devNoCd', 'pNoCd'], 'nocd']]) for (const id of ids) $(id).onchange = e => UI.setTest(k, e.target.checked);
    $('devBots').onchange = e => { this.bots.n = +e.target.value; this.save(); }; $('dvBotLv').onchange = e => { UI.botLv = +e.target.value; UI.save(); }; on('dvBotJob', () => UI.jobPick({ title: '상대 봇의 능력', cur: this.bots.job || null, done: id => { this.bots.job = id || ''; this.save(); this.sync(); } })); on('devResult', () => this.export());
    // log
    on('dvLogT', () => document.body.classList.toggle('dvlog')); for (const b of $('dvLogF').children) b.onclick = () => { this.filter = b.dataset.f; this.render(); }; on('devLogCopy', () => this.copy(this.text(false), '로그를')); on('devLogClear', () => { this.logs = []; this.last = {}; this.render(); }); $('devLog').onclick = e => { const d = e.target.closest('[data-ln]'); if (d) this.goLine(+d.dataset.ln); };
    // in game: buttons + keys (a key the player bound to something else keeps that meaning)
    const H = $('dvHud'), K = { KeyG: () => this.heal(), KeyB: () => this.bring(), KeyL: () => UI.toLobby() }; H.classList.remove('hide'); for (const b of H.querySelectorAll('[data-k]')) { b.onclick = () => { b.blur(); K[b.dataset.k](); }; for (const ev of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(ev, e => e.stopPropagation()); }
    addEventListener('keydown', e => { const f = K[e.code]; if (!f || G.phase !== 'game' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || UI.paused || UI.chatOpen || Object.values(UI.kb).includes(e.code) || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); f(); });
    setInterval(() => { if (G.phase === 'game' && G.me) { for (const p of [G.me, ...G.bots]) p.deaths = 0; this.hud(); } }, 400); // testing never runs out of lives
    this.sync(); this.render(); this.restore();
  },
};
// ---- in-game popup: download the dev tool (this same game + APVP_DEV flag) ----
function devToolHTML() { const src = SELF_HTML || ''; const flag = '<script>window.APVP_DEV=1<\/script>'; return src.replace(/<head([^>]*)>/i, m => m + flag); }
// split build: fetch index.html + every css/js file it links and inline them, so the downloaded dev tool is one self-contained file
async function devToolHTMLMulti() {
  const base = document.baseURI.replace(/[?#].*$/, '').replace(/[^/]*$/, ''); const get = async u => { const r = await fetch(new URL(u, base)); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
  let h = await get('index.html');
  for (const m of [...h.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]) h = h.split(m[0]).join('<style>\n' + await get(m[1]) + '<\/style>');
  const tags = [...h.matchAll(/<script src="([^"]+)"><\/script>\n?/g)]; let code = ''; for (const m of tags) code += await get(m[1]) + '\n';
  for (const q of new Set(code.match(/"sounds\/[^"]+\.(?:mp3|ogg|wav)"/g) || [])) { // sound files -> base64 again, so the saved file works from disk
    const r = await fetch(new URL(JSON.parse(q), base)); if (!r.ok) continue; const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); code = code.split(q).join('"' + btoa(s) + '"'); }
  h = h.split('<script>window.SITE_MULTI=1<\/script>').join(''); tags.forEach((m, i) => { h = h.split(m[0]).join(i === 0 ? '@@CODE@@' : ''); });
  h = h.split('@@CODE@@').join('<script>\n' + code + '<\/script>\n');
  return h.replace(/<head([^>]*)>/i, m => m + '<script>window.APVP_DEV=1<\/script>');
}
function devDownload() { if (window.SITE_MULTI) { devToolHTMLMulti().then(html => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })); a.download = 'apvp4_devtool.html'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }).catch(e => askBox('개발 도구를 만들지 못했어요: ' + e.message, { cancel: null })); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([devToolHTML()], { type: 'text/html;charset=utf-8' })); a.download = 'apvp4_devtool.html'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
function DEV_BUILTIN() {
  const L = [];
  for (const id of JOB_ORDER) { const J = JOBS[id]; if (!J || J.custom) continue; L.push('- ' + J.name + ' (' + id + ', 체력 ' + (J.maxHp || 20) + '): ' + J.kit.filter(Boolean).map(k => { const D = ITEMS[k[0]]; return D.name + (D.dmg ? ' 공격력 ' + D.dmg + '/공속 ' + D.spd : '') + (D.cd ? ' 쿨 ' + D.cd + '초' : '') + (D.lore ? ' — ' + D.lore : ''); }).join(' | ')); }
  return L.join('\n');
}
