/* Keeps Mitra working without a connection, apart from the corrections. */
const CACHE = "mitra-v1";
const SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./a_angry.webp",
  "./a_blink.webp",
  "./a_happy.webp",
  "./a_laughing.webp",
  "./a_listening.webp",
  "./a_neutral.webp",
  "./a_question.webp",
  "./a_sad.webp",
  "./a_surprised.webp",
  "./a_thinking.webp",
  "./blink.webp",
  "./mid.webp",
  "./pucker.webp",
  "./rest.webp",
  "./round.webp",
  "./small.webp",
  "./smile.webp",
  "./teeth.webp",
  "./wide.webp"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;  /* never cache the AI calls */
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
