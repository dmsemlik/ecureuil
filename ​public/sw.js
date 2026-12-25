const CACHE_NAME = "ecureuil-v11";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./daily-article.json",
  "./assets/favicon-64.png",
  "./assets/avatar.webp",
  "./edu/",
  "./edu/index.html",
  "./edu/data.js",
  "./edu/favicon.svg"
];

const ARCADE_ASSETS = [
  "./oyun/",
  "./oyun/index.html",
  "./oyun/arcade-config.js",
  "./oyun/arcade-engine.js",
  "./oyun/yildiz-muhafizi.html",
  "./oyun/games/ates-ve-su.html",
  "./oyun/games/doom-3d.html",
  "./oyun/games/galaga-ex.html",
  "./oyun/games/golge-dovus.html",
  "./oyun/games/kule-savunma.html",
  "./oyun/games/metal-komando.html",
  "./oyun/games/super-retro-bros.html",
  "./oyun/games/turbo-yaris.html",
  "./oyun/games/zindan-rpg.html",
  "./oyun/assets/art/bg-alien-mothership.webp",
  "./oyun/assets/art/cover-ates-su.webp",
  "./oyun/assets/art/cover-demir-kale.webp",
  "./oyun/assets/art/cover-doom-3d.webp",
  "./oyun/assets/art/cover-galaga-ex.webp",
  "./oyun/assets/art/cover-golge-dovus.webp",
  "./oyun/assets/art/cover-metal-komando.webp",
  "./oyun/assets/art/cover-retro-platform.webp",
  "./oyun/assets/art/cover-turbo-gp.webp",
  "./oyun/assets/art/cover-yildiz.webp",
  "./oyun/assets/art/cover-zindan-rpg.webp",
  "./oyun/assets/art/px-arena.webp",
  "./oyun/assets/art/px-asteroids.webp",
  "./oyun/assets/art/px-bomberman.webp",
  "./oyun/assets/art/px-breakout.webp",
  "./oyun/assets/art/px-defender.webp",
  "./oyun/assets/art/px-dino.webp",
  "./oyun/assets/art/px-duel.webp",
  "./oyun/assets/art/px-flappy.webp",
  "./oyun/assets/art/px-frogger.webp",
  "./oyun/assets/art/px-g2048.webp",
  "./oyun/assets/art/px-heli.webp",
  "./oyun/assets/art/px-invaders.webp",
  "./oyun/assets/art/px-maze.webp",
  "./oyun/assets/art/px-mines.webp",
  "./oyun/assets/art/px-pong.webp",
  "./oyun/assets/art/px-snake.webp",
  "./oyun/assets/art/px-tank.webp",
  "./oyun/assets/art/px-tetris.webp",
  "./oyun/assets/audio/arcade-space.mp3",
  "./oyun/assets/audio/doom-metal.mp3",
  "./oyun/assets/audio/dungeon-8bit.mp3",
  "./oyun/assets/audio/platform-8bit.mp3",
  "./oyun/assets/audio/turbo-race.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CACHE_ARCADE_ALL") {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        Promise.allSettled(ARCADE_ASSETS.map((url) => cache.add(url)))
      ).then(() =>
        self.clients.matchAll().then((clients) => {
          clients.forEach((c) => c.postMessage({ type: "CACHE_ARCADE_DONE" }));
        })
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached || (req.mode === "navigate" ? caches.match("./index.html") : undefined));
      return cached || networkFetch;
    })
  );
});
