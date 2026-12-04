// PITCH Sing Along: ページをスマホに保存して、圏外でも開けるようにする。
// 音源ファイル(mp3)はここでは扱わない(端末のファイルを直接読むだけ)。動画もキャッシュしない。
const CACHE = "pitch-sing-9efef188fe";
const PRECACHE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "img/extra-time_s.jpg", "img/those-days_s.jpg", "img/monsters_s.jpg", "img/last-two-standing_s.jpg", "img/fight_s.jpg", "img/beat-the-clock_s.jpg", "img/head-to-head_s.jpg"];
const RUNTIME = "pitch-sing-runtime";   // YouTubeのサムネとフォント(見られたものだけ)

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k.startsWith("pitch-sing-") && k !== CACHE && k !== RUNTIME).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    // 自分のページ: つながれば最新(3秒まで待つ)、だめなら保存したもの
    e.respondWith(
      Promise.race([fetch(req), timeout(3000)]).then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./")))
    );
    return;
  }
  if (u.hostname === "i.ytimg.com" || u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    // サムネ・フォント: 保存したものを先に使う
    e.respondWith(caches.open(RUNTIME).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
      return res;
    }))));
  }
  // それ以外(YouTubeの動画など)は触らない
});
