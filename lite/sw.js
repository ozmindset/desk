// Desk Lite: offline + updates. The page loads network-first (newest version on every open), the stored copy only when offline.
// Own cache names ("lite-…") so the old Desk's service worker never deletes them (it removes every "shell-…" cache that isn't its own).
const VERSION = "lite-2026-12-23.5";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const OCR = ["ocr/tesseract.min.js", "ocr/worker.min.js", "ocr/core/tesseract-core-simd-lstm.wasm.js", "ocr/core/tesseract-core-lstm.wasm.js", "ocr/lang/eng.txt", "ocr/lang/pol.txt"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => { e.waitUntil((async () => {
  const ks = (await caches.keys()).filter(k => k.startsWith("lite-") && k !== VERSION);
  await Promise.all(ks.map(k => caches.delete(k)));
  await self.clients.claim();
})()); });
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // sync calls go straight to the network
  if (/\/(map|free)\//.test(u.pathname)) return;
  if (e.request.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname)) { e.respondWith(fetch(e.request, { cache: "no-store" }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match("index.html")))); return; }
  const isOcr = OCR.some(p => u.pathname.endsWith(p));
  const name = isOcr ? "ocr-1" : VERSION;
  e.respondWith(caches.open(name).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
});
