/* Keeps Mitra working without a connection, apart from the corrections. */
const CACHE = "mitra-v1";
const SHELL = [
  "./", "./index.html", "./app.js", "./manifest.webmanifest",
  "./icons/192.png", "./icons/512.png",
  "./img/a_neutral.webp", "./img/a_happy.webp", "./img/a_laughing.webp",
  "./img/a_listening.webp", "./img/a_question.webp", "./img/a_sad.webp",
  "./img/a_surprised.webp", "./img/a_thinking.webp", "./img/a_angry.webp",
  "./img/a_blink.webp",
  "./img/rest.webp", "./img/smile.webp", "./img/small.webp", "./img/teeth.webp",
  "./img/mid.webp", "./img/wide.webp", "./img/round.webp", "./img/pucker.webp",
  "./img/blink.webp"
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
