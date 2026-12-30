// ===================== audio =====================
const AU = {
  ctx: null, buf: {}, master: null, vol: 0.8, vSfx: 1, vAb: 1, sfxBus: null, abBus: null, // sfxBus = game sounds (synth / vanilla pack), abBus = ability sounds (added files, mod synth)
  setVol(k, v) { this[k] = v; const b = { vol: this.master, vSfx: this.sfxBus, vAb: this.abBus }[k]; if (b) b.gain.value = v; }, loops: {}, last: {},
  stop(name) { const s = this.last[name]; if (s) { try { s.stop(); } catch (e) { } this.last[name] = null; } },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = this.vSfx; this.sfxBus.connect(this.master);
    this.abBus = this.ctx.createGain(); this.abBus.gain.value = this.vAb; this.abBus.connect(this.master);
    const nb = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    setTimeout(() => { PACK.decode(); MOD.decodeAll(); }, 0);
    for (const k in SOUNDS) sndBytes(SOUNDS[k]).then(a => this.ctx.decodeAudioData(a)).then(b => { this.buf[k] = b; }).catch(() => { }); // sounds/apvp/*.mp3
  },
  gainFor(pos, vol = 1, range = 16) {
    if (!pos || !G.me) return vol; const e = G.camPos || G.me; const d = dist3(pos, e); return vol * clamp(1 - d / (range * Math.max(1, vol)), 0, 1);
  },
  // custom voice line
  play(name, opt = {}) {
    if (!this.ctx) return null; const b = this.buf[name]; if (!b) return null;
    const g = this.gainFor(opt.pos, opt.vol || 1, opt.range || 24); if (g <= 0.01) return null;
    const s = this.ctx.createBufferSource(); s.buffer = b; if (opt.rate) s.playbackRate.value = opt.rate;
    const gn = this.ctx.createGain(); gn.gain.value = g * (opt.gain || 1); s.connect(gn); gn.connect(this.abBus); s.loop = !!opt.loop; s.start(); this.last[name] = s; return s;
  },
  loop(name, on) { if (on) { if (!this.loops[name]) { this.loops[name] = this.play(name, { loop: true }); if (this.loops[name]) this.loops[name]._t0 = this.ctx.currentTime; } } else if (this.loops[name]) { try { this.loops[name].stop(); } catch (e) { } this.loops[name] = null; } },
  stopAll(name) { this.loop(name, false); },
  loopTime(name) { const s = this.loops[name]; if (!s || !this.ctx || s._t0 == null) return null; const d = s.buffer.duration; return ((this.ctx.currentTime - s._t0) % d + d) % d; }, // seconds into an AU.loop (360 노래 가사)
  // positional seamless loops, refreshed every frame (distance gain + stereo pan); anything not refreshed fades out
  pl: {}, plF: 0,
  posLoop(key, name, pos, range = 20, vol = 1, at = 0, seg = null) { // at = 처음 틀 때 시작할 자리(초) · seg = [되풀이 시작, 끝](초): 앞부분은 한 번만 (숨바꼭질 테마곡 인트로)
    if (!this.ctx) return; const c = this.ctx; let L = this.pl[key];
    if (!L) {
      const b = this.buf[name]; if (!b) return;
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; if (seg) { s.loopStart = seg[0]; s.loopEnd = seg[1]; } const g = c.createGain(); g.gain.value = 0; s.connect(g);
      let pn = null; if (c.createStereoPanner) { pn = c.createStereoPanner(); g.connect(pn); pn.connect(this.abBus); } else g.connect(this.abBus);
      s.start(0, at); L = this.pl[key] = { s, g, pn, t0: c.currentTime - at, seg };
    }
    L.f = this.plF + 1; const t = c.currentTime;
    L.g.gain.setTargetAtTime(this.gainFor(pos, vol, range), t, .05);
    if (L.pn && R.cam) { const e = R.cam.eye, f = lookVec(R.cam.yaw, 0); const dx = pos.x - e.x, dz = pos.z - e.z, l = Math.hypot(dx, dz); L.pn.pan.setTargetAtTime(l > .5 ? clamp((dx * -f.z + dz * f.x) / l * .6, -1, 1) : 0, t, .05); }
  },
  loopPos(key) { const L = this.pl[key]; if (!L || !this.ctx) return null; if (L.seg) { const e = this.ctx.currentTime - L.t0, [a, b] = L.seg; return e < b ? Math.max(0, e) : a + (e - a) % (b - a); } const d = L.s.buffer.duration; return ((this.ctx.currentTime - L.t0) % d + d) % d; }, // seconds into a posLoop (dude 댄스 가사)
  endLoops() {
    this.plF++; if (!this.ctx) return;
    for (const k in this.pl) { const L = this.pl[k]; if (L.f === this.plF) continue; try { L.g.gain.setTargetAtTime(0, this.ctx.currentTime, .03); L.s.stop(this.ctx.currentTime + .2); } catch (e) { } delete this.pl[k]; }
  },
  // synth effects
  sfx(kind, pos, vol = 1, pitch = 1) {
    if (!this.ctx) return;
    if (PACK.play(kind, pos, vol, pitch)) return; // vanilla resource pack sound when the player loaded one
    if (kind === 'wolfhurt' || kind === 'bigfall' || kind === 'smallfall') kind = 'hurt'; else if (kind === 'chainplace') kind = 'chain'; else if (kind.startsWith('st_') || kind.startsWith('atk_')) return; // vanilla-only
    const g0 = this.gainFor(pos, vol, 16); if (g0 <= 0.01) return;
    const c = this.ctx, t = c.currentTime; const out = c.createGain(); out.connect(this.sfxBus);
    const env = (g, a, d, peak = 1) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * g0, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const noise = (f, q, type = 'bandpass', a = .005, d = .15, peak = 1, rate = 1) => { const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rate; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); env(g, a, d, peak); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); };
    const tone = (f, type, a, d, peak = .4, f2) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f * pitch, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2 * pitch, t + a + d); const g = c.createGain(); env(g, a, d, peak); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .05); };
    switch (kind) {
      case 'hit': noise(900 * pitch, 1.2, 'bandpass', .003, .12, 1.2); tone(140, 'square', .003, .08, .15, 70); break;
      case 'crit': noise(2500, 2, 'bandpass', .003, .2, 1); noise(800, 1, 'bandpass', .003, .1, .8); break;
      case 'hurt': tone(320, 'square', .005, .12, .25, 160); noise(700, 1, 'bandpass', .003, .1, .6); break;
      case 'swing': noise(1800, .7, 'bandpass', .02, .12, .35, .8); break;
      case 'hat': noise(9000 * pitch, 2, 'highpass', .001, .05, .9); break;
      case 'bass': tone(90 * pitch, 'triangle', .005, .25, .6); break;
      case 'anvil': tone(880, 'square', .002, .4, .2); tone(1320, 'square', .002, .3, .15); noise(3000, 3, 'bandpass', .002, .2, .7); break;
      case 'glass': for (let i = 0; i < 3; i++) noise(4000 + i * 1500, 6, 'bandpass', .002 + i * .02, .12, .8); break;
      case 'explode': noise(300, .5, 'lowpass', .005, 1.0, 1.6, .5); tone(60, 'sine', .005, .6, .6, 30); break;
      case 'chain': noise(3800 * pitch, 3, 'bandpass', .002, .05, .5); noise(7000 * pitch, 6, 'bandpass', .001, .03, .35); tone(1900 * pitch + Math.random() * 600, 'triangle', .001, .04, .07); break;
      case 'bow': noise(1200, .8, 'bandpass', .01, .25, .5, .6); break;
      case 'arrowhit': noise(600, 2, 'bandpass', .002, .08, .8); break;
      case 'pop': tone(700, 'sine', .003, .08, .3, 1200); break;
      case 'drink': for (let i = 0; i < 3; i++) tone(300 + i * 40, 'sine', .01 + i * .08, .07, .2); break;
      case 'eat': noise(1500, 1, 'bandpass', .01, .1, .6); break;
      case 'shield': noise(500, 1.5, 'bandpass', .002, .15, 1); tone(220, 'triangle', .002, .1, .3); break;
      case 'shieldbreak': noise(1500, 2, 'bandpass', .002, .4, 1); break;
      case 'click': tone(1200, 'square', .001, .03, .15); break;
      case 'levelup': tone(523, 'square', .01, .15, .2); setTimeout(() => this.sfx('ding2', pos, vol), 150); break;
      case 'ding2': tone(784, 'square', .01, .3, .2); break;
      case 'firework': noise(2500, 1, 'highpass', .002, .4, .9); break;
      case 'fizz': noise(4000, 1, 'highpass', .01, .4, .5); break;
      case 'splat': noise(400, 1, 'lowpass', .005, .2, .9); tone(120, 'sine', .005, .15, .3, 60); break;
      case 'pling': tone(370, 'triangle', .003, .28, .45); tone(740, 'sine', .003, .18, .2); break; // 소리 블록 (리소스팩 없을 때)
      case 'thunder': noise(1200, .6, 'lowpass', .002, .25, 1.2, .5); noise(180, .5, 'lowpass', .02, .6, 1.6, .5); tone(48, 'sine', .01, .5, .5, 28); break;
      case 'nbell': tone(1480, 'sine', .002, .5, .35); tone(2960, 'sine', .002, .2, .1); break;
      case 'nchime': tone(1480, 'triangle', .002, .6, .25); tone(4440, 'sine', .002, .25, .06); break;
      case 'nflute': tone(740, 'sine', .03, .25, .35); break;
      case 'nxylo': tone(1480, 'triangle', .001, .12, .4); noise(3000, 4, 'bandpass', .001, .03, .2); break;
      case 'nbit': tone(370, 'square', .002, .2, .15); break;
      case 'teleport': tone(500, 'sine', .01, .3, .35, 1000); tone(760, 'triangle', .01, .25, .15, 380); break;
      case 'evoke': tone(330, 'triangle', .03, .4, .3, 220); noise(1600, 2, 'bandpass', .03, .3, .3); break;
      case 'evokeprep': tone(150, 'triangle', .1, .9, .35, 300); noise(700, 1, 'bandpass', .1, .8, .3, .6); break;
      case 'beacon': tone(220, 'sine', .15, 1, .35, 440); tone(330, 'sine', .15, 1, .2, 660); break;
      case 'amethyst': for (const f of [1200, 1800, 2700]) tone(f, 'sine', .004, .5, .15); break;
      case 'soul': noise(900, 3, 'bandpass', .05, .5, .5, .7); tone(420, 'sine', .05, .5, .12, 260); break;
      case 'leap': noise(1100, .8, 'bandpass', .03, .25, .6, .7); tone(220, 'triangle', .01, .2, .2, 420); break; // 염소 멀리뛰기 (리소스팩 없을 때)
      case 'macehit': noise(260, .8, 'lowpass', .003, .35, 1.4); tone(95, 'sine', .003, .3, .6, 45); noise(2600, 3, 'bandpass', .002, .12, .4); break; // 철퇴 내리찍기
      case 'totem': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 'triangle', .01 + i * .07, .7, .28, f * 1.5)); noise(5200, 1.5, 'highpass', .02, 1.1, .35); noise(900, 1, 'bandpass', .005, .5, .5); break; // 불사의 토템 (리소스팩 없을 때)
      case 'gravel': noise(1100 * pitch, .9, 'bandpass', .004, .16, .9, .7); noise(420 * pitch, 1.2, 'bandpass', .004, .2, .7, .5); break; // 자갈 (리소스팩 없을 때)
      case 'smash': noise(200, .7, 'lowpass', .003, .5, 1.6); tone(80, 'sine', .003, .4, .7, 40); break;
      case 'spider': tone(180, 'sawtooth', .01, .2, .15, 120); noise(2000, 3, 'bandpass', .01, .15, .4); break;
      case 'death': tone(200, 'square', .005, .4, .25, 60); break;
      case 'reel': noise(3000, 2, 'bandpass', .01, .3, .4, 1.5); break;
      case 'siren': tone(700, 'sawtooth', .05, .6, .15, 1100); break;
    }
  },
};
// simple synth (jobs ported from the dev tool, mod API api.synth): APVP.api.synth({ wave:'square', freq:440, to:220, dur:.2, vol:.4, noise:false }, at)
AU.synth = function (d, pos) {
  if (!this.ctx) return; const c = this.ctx, t = c.currentTime, g0 = this.gainFor(pos, d.vol === undefined ? .5 : d.vol, d.range || 16); if (g0 <= .01) return;
  const g = c.createGain(); g.connect(this.abBus); const dur = clamp(d.dur || .2, .02, 3), at = clamp(d.attack || .005, .001, 1);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
  let src; if (d.noise) { src = c.createBufferSource(); src.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = d.freq || 1000; f.Q.value = d.q || 1; src.connect(f); f.connect(g); }
  else { src = c.createOscillator(); src.type = ['sine', 'square', 'sawtooth', 'triangle'].includes(d.wave) ? d.wave : 'square'; src.frequency.setValueAtTime(d.freq || 440, t); if (d.to) src.frequency.exponentialRampToValueAtTime(Math.max(20, d.to), t + at + dur); src.connect(g); }
  src.start(t); src.stop(t + at + dur + .05);
};
