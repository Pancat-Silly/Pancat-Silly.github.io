// ===================== 프리로드한 에셋 보관 (PRECACHE) =====================
// 부팅할 때 미리 받은 파일(4중인격 · 랜덤블록 PRELOAD, 빡따빡 zPreload)을 Cache Storage 'site-pre-<사이트 버전>'에 두고, 같은 버전으로 다시 들어오면 받지 않고 꺼내 씀 (사용자 요청)
//   버전이 바뀌면 옛 버전 것은 지우고 새로 확인해서 받음 (no-cache: 안 바뀐 파일은 브라우저 캐시 그대로 304). 데스크톱 설정의 캐시 지우기(SITE.clearCache)가 Cache Storage를 통째로 지우니 따로 챙길 것 없음
//   내 컴퓨터 서버(localhost)에서는 안 씀: 커밋 전에는 버전이 그대로라 바꾼 효과음이 옛것으로 들림. http인 LAN 미리보기도 Cache Storage가 없어서 예전처럼 매번 받음
const PRECACHE = {
  PRE: 'site-pre-', c: null, hit: 0,
  async open(ver) {
    try {
      if (!ver || !window.caches || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return; const name = this.PRE + ver; this.c = await caches.open(name);
      for (const k of await caches.keys()) if (k.startsWith(this.PRE) && k !== name) await caches.delete(k);
    } catch (e) { this.c = null; }
  },
  key(u) { const x = new URL(u, document.baseURI); return /^https?:$/.test(x.protocol) ? x.origin + x.pathname : ''; }, // blob: · data: (직접 넣은 소리)는 보관하지 않음
  async get(u) { try { const k = this.key(u), r = this.c && k && await this.c.match(k); if (!r) return null; const b = await r.arrayBuffer(); this.hit++; return b; } catch (e) { return null; } }, // 없으면 null
  put(u, b) { try { const k = this.key(u); if (this.c && k) this.c.put(k, new Response(b)).catch(() => { }); } catch (e) { } }, // (용량이 모자라면 그냥 안 넣음)
  fetch(u) { return fetch(new URL(u, document.baseURI), this.c ? { cache: 'no-cache' } : {}); },
};
