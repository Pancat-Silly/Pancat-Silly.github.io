// ===================== 윤톰맨 (yuntomman) =====================
// 직업 정의 → JOBS · 아이템 → ITEMS · 능력 → SK · 이벤트 → JOB_HOOK · 봇 행동 → BOT_JOB
// 개발 도구 결과물(tools/modjobs_done/yuntomman/)을 게임 코드로 옮긴 것. 동작은 결과물 코드와 같다
JOBS.yuntomman = { name: '윤톰맨', icon: '💣', desc: '미완성 직업 · 자폭형 · 30초 뒤 자폭해요 · 때리면 시간이 늘어요', kit: [['yt_blast'], ['yt_surprise'], ['yt_bomb'], ['yt_ult']], maxHp: 15, speedMul: 1.1, wip: true };
SOUNDS['윤톰맨'] = 'sounds/jobs/yuntomman/윤톰맨.mp3'; // 사용자가 보낸 효과음 (모든 능력에 씀)

Object.assign(ITEMS, {
  yt_blast: { name: '폭발', icon: '💥', dmg: 1, spd: .6, sword: true, col: [.75, .75, .8], lore: '내가 다칠수록 세지지만, 나도 2 피해를 받아요', tags: ['⚔ 6~12'], more: '6 + 잃은 체력 × 0.45 피해' },
  yt_surprise: { name: '서프라이즈', icon: '🎁', use: 'skill', cd: 12, group: 'yt_surprise', cast: 'ytSurprise', lore: '모든 적을 때리고 위치를 알아내요', tags: ['⚔ 4', '📏 40칸'], more: '방어를 무시해요 · 위치는 2초 동안 보여요' },
  yt_bomb: { name: '폭탄 설치', icon: '🧨', use: 'skill', cd: 20, group: 'yt_bomb', cast: 'ytBomb', lore: '3 피해를 받는 대신 내 모든 피해가 30% 올라요', more: '3번까지 쌓이고, 죽으면 사라져요' },
  yt_ult: { name: '윤톰맨!', aim: true, icon: '🦞', use: 'skill', cd: 45, group: 'yt_ult', cast: 'ytUlt', lore: '적에게 돌격해 큰 피해를 주고 나도 죽어요', tags: ['📏 30칸'], more: '자폭까지 남은 시간이 10초로 줄어요 · 적에게 가까울수록 빨라져요 · 닿으면 최대 체력의 절반 피해, 체력이 절반 미만인 적은 바로 처치해요' },
});
Object.assign(ITEM_ART, {
  yt_blast: { cube: ['block/tnt_side', 'block/tnt_top'] }, yt_surprise: { l: [['item/firework_rocket']] }, yt_bomb: { l: [['item/gunpowder']] }, yt_ult: { l: [['item/fire_charge']] },
});

Object.assign(SK, {
  YT_BOOM_T: 600, YT_INV_T: 60, YT_CHASE_T: 200, // 자폭까지 30초 · 자폭 3초 전부터 무적 · 윤톰맨! 사용 시 자폭 시간 10초
  ytMult(p) { return 1 + .3 * ((p.st && p.st.bombs) || 0); }, // 폭탄 설치 중첩: 피해 +30% × 중첩
  // what everyone sees (vis · badge): ticks to the blast, bomb stacks, charging (윤톰맨!) and invincibility. Sent again whenever one of them changes
  ytSync(p) {
    const st = p.st, now = G.tick; if (st.dying || st.boomAt === undefined) { SK.jv(p, null); return; } const c = st.chase;
    SK.jv(p, { L: st.boomAt - now, b: st.bombs || 0, ch: c ? 1 : 0, cL: c ? c.until - now : 0, ct: c && c.t ? c.t.id : null, inv: st.inv ? 1 : 0 });
  },
  ytBlastDmg(e, b) { const mx = SK.maxHpOf(e), lost = Math.max(0, mx - e.hp); return Math.min(12, 6 + lost * .45) * (1 + .3 * (b || 0)); }, // 폭발(기본 무기) 피해 지금 값
  ytSnd(p) { G.sound('윤톰맨', p, 30, 1); },
  ytSelfHurt(p, n) { const a = Math.min(n, p.hp - 1); if (a > 0) SK.deal(p, a, p, 'magic'); }, // 체력 1 아래로는 안 내려감
  // 스스로 죽기 전에 무적(저항)을 풀고 죽는다
  ytDie(p) { const st = p.st; st.dying = true; st.inv = false; st.chase = null; SK.jv(p, null); p.clearEff('resistance'); p.clearEff('speed'); SK.deal(p, 999, p, 'magic'); },
  ytBoom(p) {
    const st = p.st; st.dying = true; st.boomAt = G.tick + 99999; // 중복 폭발 방지
    SK.ytSnd(p); SK.vfx(['r', p.x, p.y + .1, p.z, 12, [1, .4, .1], 48], ['r', p.x, p.y + 1.5, p.z, 12, [1, .2, .1], 48]); G.fx('explosion', p.x, p.y + 1, p.z);
    SK.blast(p, p.x, p.y + .5, p.z, 12, 12 * SK.ytMult(p), 1.5, false);
    SK.title(p, '§c자폭!', '§7윤톰맨은 오늘도 일했다'); SK.ytDie(p);
  },
  // 윤톰맨! 돌격이 적에게 닿았을 때: 체력 50% 미만이면 즉시 처치, 아니면 최대 체력 50% 피해, 0.3초 뒤 나도 사망
  ytChaseHit(p, t) {
    const st = p.st; st.dying = true; st.inv = false; st.chase = null; SK.jv(p, null); p.clearEff('speed'); p.clearEff('resistance');
    const maxH = SK.maxHpOf(t); if (t.hp / maxH < .5) SK.deal(t, t.hp + 100, p, 'magic'); else SK.deal(t, maxH * .5 * SK.ytMult(p), p, 'melee', 1);
    G.fx('explosion', t.x, t.y + 1, t.z); G.fx('flame', t.x, t.y + 1, t.z); SK.ytSnd(p);
    G.after(6, () => { if (p.alive) { p.clearEff('resistance'); SK.deal(p, 999, p, 'magic'); } });
  },
  ytSurprise(p) {
    const list = otherTargets(p, 40); if (!list.length) { p.actionbar && p.actionbar('§c40칸 안에 적이 없어요'); return false; }
    SK.ytSnd(p); const dmg = 4 * SK.ytMult(p); let hitPlayer = false;
    for (const t of list) { SK.deal(t, dmg, p, 'magic'); if (t.kind !== 'mob') { SK.effOn(t, 'glowing', 0, 2); hitPlayer = true; } G.fx('explosion', t.x, t.y + 1, t.z); G.fx('crit', t.x, t.y + 1.5, t.z); }
    if (hitPlayer && p.st.boomAt !== undefined) { p.st.boomAt += 20; SK.ytSync(p); } // 공격 시 자폭 +1초
    SK.title(p, '§e서프라이즈!', ''); return true;
  },
  ytBomb(p) {
    const n = p.st.bombs || 0;
    if (n >= 3) { p.actionbar && p.actionbar('§c폭탄은 3개까지만 설치할 수 있어요'); return false; }
    if (p.hp <= 3) { p.actionbar && p.actionbar('§c체력이 3보다 많아야 설치할 수 있어요'); return false; }
    SK.ytSnd(p); SK.deal(p, 3, p, 'magic'); p.st.bombs = n + 1; SK.ytSync(p); G.fx('flame', p.x, p.y + 1, p.z); G.fx('poof', p.x, p.y + .5, p.z);
    p.actionbar && p.actionbar('§c폭탄 설치! §f피해량 +' + (p.st.bombs * 30) + '% §7(' + p.st.bombs + '/3)'); return true;
  },
  ytUlt(p) {
    const t = SK.aimTarget(p, 30) || nearestOf(p, otherTargets(p, 30)); if (!t) { p.actionbar && p.actionbar('§c30칸 안에 적이 없어요'); return false; }
    const now = G.tick; SK.ytSnd(p);
    p.st.boomAt = Math.min(p.st.boomAt === undefined ? now + SK.YT_CHASE_T : p.st.boomAt, now + SK.YT_CHASE_T); // 자폭 시간을 10초로 (이미 더 짧으면 그대로)
    p.st.chase = { t, until: now + SK.YT_CHASE_T }; SK.ytSync(p);
    SK.nl({ x: p.x, y: p.y + 1, z: p.z }, { x: t.x, y: t.y + 1, z: t.z }, [1, .4, .1], .4);
    const d = lookVec(p.yaw, 0); p.vx += d.x; p.vy += .2; p.vz += d.z; p.onGround = false; p.fallDist = 0; // 앞으로 돌진
    SK.title(p, '§c윤톰맨!', '§710초 안에 닿아라'); return true;
  },
});

JOB_HOOK.yuntomman = {
  // 특성: 자폭 타이머 + 3초 전 무적 + 윤톰맨! 돌격
  tick(p) {
    const st = p.st, now = G.tick; if (st.dying) return;
    if (st.boomAt === undefined) { st.boomAt = now + SK.YT_BOOM_T; SK.ytSync(p); }
    const c = st.chase; // 윤톰맨! 돌격: 가까워질수록 이동 속도 증가
    if (c) {
      const t = c.t, d = t ? dist3(p, t) : 999;
      if (!t || t.hp <= 0 || t.alive === false || now > c.until || d > 45) { st.chase = null; SK.ytSync(p); p.clearEff('speed'); }
      else { const lv = d > 20 ? 1 : d > 14 ? 2 : d > 9 ? 3 : d > 5 ? 4 : 5; if (now % 4 === 0) p.addEff('speed', lv - 1, 1); if (d <= 2.5) { SK.ytChaseHit(p, t); return; } }
    }
    const left = st.boomAt - now; if (left <= 0) { SK.ytBoom(p); return; }
    if (left <= SK.YT_INV_T) { // 자폭 3초 전부터 무적
      if (!st.inv) { st.inv = true; SK.ytSync(p); p.addEff('resistance', 4, 1); SK.title(p, '§6무적!', '§c곧 폭발합니다'); } else if (now % 4 === 0) p.addEff('resistance', 4, 1);
    } else if (st.inv) { st.inv = false; SK.ytSync(p); p.clearEff('resistance'); } // 공격으로 시간이 늘어 3초 밖으로 나가면 무적 해제
    // 남은 시간 · 능력 상태는 badge 가 본인 화면(#jobHud)과 다른 사람 머리 위에 늘 보여 줌
    if (left <= 100 && left % 20 === 0) { SK.mcs('count', p, [12, 7, 5, 4, 2, 0][Math.round(left / 20)]); SK.nr(p.x, p.y + .1, p.z, 2, [1, .2, .1], 16); }
  },
  // 기본 무기: 잃은 체력이 많을수록 강해짐 (6 + 잃은 체력 × 0.45, 최대 12) + 자해 2 + 자폭 시간 +1초
  hit(p, t) {
    const now = G.tick; if (p.st.lastBlast !== undefined && now - p.st.lastBlast < 30) return; p.st.lastBlast = now; // 공속 0.6 근사
    const lost = Math.max(0, p.maxHp() - p.hp), dmg = Math.min(12, 6 + lost * .45) * SK.ytMult(p);
    SK.ytSnd(p); SK.deal(t, dmg, p, 'melee', .5); G.fx('explosion', t.x, t.y + 1, t.z); if (lost >= 6) G.fx('flame', p.x, p.y + 1, p.z);
    if (t.kind !== 'mob' && p.st.boomAt !== undefined) { p.st.boomAt += 20; SK.ytSync(p); }
    SK.ytSelfHurt(p, 2);
  },
  // 패시브: 마학 2008 — 남은 체력 비율 × 50% 확률로 회피 / 무적 중에는 피해를 되돌림
  hurt(p, amount, src) {
    if (!p.alive || p.hp <= 0) return; if (src && src.by === p.id) return;
    if (p.st.inv && !p.st.dying) { p.heal(amount); return; }
    if (!src || src.by == null) return;
    const chance = clamp((p.hp + amount) / p.maxHp(), 0, 1) * 50;
    if (Math.random() * 100 < chance) { p.heal(amount); G.fx('poof', p.x, p.y + 1, p.z); G.fx('totem', p.x, p.y + 1.5, p.z); p.actionbar && p.actionbar('§b마학 2008 §f회피!'); SK.mcs('dodge', p); }
  },
  kill(p) { if (p.st.dying) return; p.st.boomAt = (p.st.boomAt || G.tick) + 200; SK.ytSync(p); p.actionbar && p.actionbar('§a처치! §f자폭 타이머 +10초'); }, // 적을 처치하면 자폭 타이머 +10초
  // every client: flames while charging (윤톰맨!), totem sparks while invincible (3 s before the blast)
  vis(e, s, age, now) { if (s.ch && now % 2 === 0) G.particles('flame', e.x, e.y + .4, e.z); if (s.inv && now % 4 === 0) G.particles('totem', e.x, e.y + 1, e.z); },
  // 자폭 3초 전부터 몸이 크리퍼 · TNT처럼 하얗게 번쩍 (모든 클라이언트, 10_render flashOf). 마지막 1초는 더 빠르게
  flash(e) { const v = G.jvis.get(e.id); if (!v || v.j !== 'yuntomman') return 0; const l = v.s.L - (G.tick - v.t0); return l > 60 || l < 0 ? 0 : Math.floor(l / (l > 20 ? 5 : 2)) % 2 ? .75 : 0; },
  // 자폭 시간 · 지금 능력: 본인은 핫바 위 큰 칸, 다른 사람은 머리 위 한 줄 (모든 클라이언트 · jv 상태로)
  badge(e, s, age, tg, self) {
    if (tg !== e) return ''; const left = Math.max(0, s.L - age), sec = Math.ceil(left / 20), dmg = Math.round(SK.ytBlastDmg(e, s.b) * 10) / 10, cls = 'jb yt' + (s.inv ? ' inv' : sec <= 5 ? ' low' : '');
    const st = s.inv ? '🛡 무적' : s.ch ? '🦞 돌격!' : '';
    if (!self) return '<span class="' + cls + '">💣 ' + sec + '초' + (st ? ' · ' + st : '') + ' · 💥' + dmg + (s.b ? ' · 🧨' + s.b : '') + '</span>';
    // 내 화면: 마크 액션바처럼 글자만 (색 코드) + 얇은 막대
    const mx = SK.maxHpOf(e), dodge = Math.round(clamp(e.hp / mx, 0, 1) * 50), ct = s.ch && s.ct != null ? G.entity(s.ct) : null, cs = Math.max(0, Math.ceil((s.cL - age) / 20));
    const top = (sec <= 5 ? '§c' : '§e') + '자폭까지 §f' + sec + '초' + (s.inv ? ' §6[무적]' : '') + (s.ch ? ' §c[돌격' + (ct ? ' → ' + (ct.name || '적') : '') + ' ' + cs + '초]' : '');
    const sub = '§7폭발 피해 §f' + dmg + ' §8| §7폭탄 §f' + (s.b || 0) + '/3' + (s.b ? ' §c+' + s.b * 30 + '%' : '') + ' §8| §7마학 2008 회피 §b' + dodge + '%';
    return '<span class="' + cls + '">' + mcfmt(top) + '<span class="bar"><i style="width:' + clamp(left / SK.YT_BOOM_T, 0, 1) * 100 + '%"></i></span><small>' + mcfmt(sub) + '</small></span>';
  },
  respawn(p) { p.st.boomAt = G.tick + SK.YT_BOOM_T; p.st.bombs = 0; SK.ytSync(p); p.actionbar && p.actionbar('§c윤톰맨 §7- 30초 뒤 자폭합니다'); },
};

// 폭탄 설치: 설치한 수(최대 3)만큼 TNT가 몸 주위를 둥둥 떠다니며 돎 (마리오카트 바나나처럼, 모든 클라이언트). 블록은 저마다 제자리에서 자기 축으로 돎(주위를 도는 것과 따로). 몸이 번쩍일 때 같이 번쩍
DRAW_HOOKS.push((b, alpha) => {
  for (const [id, v] of G.jvis) {
    const n = v.j === 'yuntomman' && v.s.b; if (!n) continue; const e = G.entity(id); if (!e || e.alive === false || e.spectator) continue;
    const L = e.local, x = L ? lerp(e.px, e.x, alpha) : e.x, y = L ? lerp(e.py, e.y, alpha) : e.y, z = L ? lerp(e.pz, e.z, alpha) : e.z, t = G.tick + alpha, A = ART.get('yt_blast'), fl = R.flashOf(e);
    for (let i = 0; i < n; i++) {
      const a = t * .11 + i * Math.PI * 2 / n; let m = M4.T(M4.id(), x + Math.cos(a) * 1.1, y + .78 + Math.sin(t * .13 + i * 2.1) * .12, z + Math.sin(a) * 1.1); m = M4.RY(m, t * .16 + i * 2.1);
      if (fl) b.box(m, -.19, 0, -.19, .19, .38, .19, [1, 1, 1], 0, -1, 1, false);
      else if (A && A.cube) R.drawArt(b, M4.S(m, 1.35, 1.35, 1.35), A);
      else { b.box(m, -.19, 0, -.19, .19, .38, .19, [.86, .2, .14]); b.box(m, -.195, .13, -.195, .195, .25, .195, [.93, .93, .9]); for (const s of [-.09, .05]) b.box(m, s, .16, -.2, s + .04, .22, .2, [.12, .12, .12]); b.box(m, -.02, .38, -.02, .02, .44, .02, [.25, .22, .2]); }
    }
  }
});

BOT_JOB.yuntomman = (b, I, ai, t, dist) => {
  if (dist < 40) botUse(b, 'yt_surprise'); if ((b.st.bombs || 0) < 3 && b.hp > 9) botUse(b, 'yt_bomb'); if (dist < 15 && t.hp / SK.maxHpOf(t) < .5) botUse(b, 'yt_ult');
};
