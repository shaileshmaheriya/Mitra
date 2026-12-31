/* Mitra offline cache.
   Code and pages are fetched fresh when there is a connection, so an update
   always arrives; the cached copy is the fallback when offline. Pictures,
   which do not change, are served from the cache first. */
const CACHE = "mitra-v4";
const SHELL = [
  "./", "./index.html", "./app.js", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png",
  "./a_angry.webp", "./a_blink.webp", "./a_happy.webp", "./a_laughing.webp",
  "./a_listening.webp", "./a_neutral.webp", "./a_question.webp", "./a_sad.webp",
  "./a_surprised.webp", "./a_thinking.webp",
  "./blink.webp", "./mid.webp", "./pucker.webp", "./rest.webp", "./round.webp",
  "./small.webp", "./smile.webp", "./teeth.webp", "./wide.webp"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;  /* never touch the AI calls */

  const isCode = e.request.mode === "navigate" || /\.(js|html|webmanifest)$/.test(url.pathname);
  if (isCode) {
    /* "no-store" skips Safari's own file cache too, which kept serving an
       old app.js even after the site data was cleared. */
    e.respondWith(
      fetch(e.request.url, {cache: "no-store", credentials: "same-origin"}).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return r;
      }).catch(() => caches.match(e.request, {ignoreSearch: true})
                     .then(hit => hit || caches.match("./index.html")))
    );
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});
