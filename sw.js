const cacheName = "huellitas-v1";
const assets = [
  "index.html",
  "adopciones.html",
  "tienda.html",
  "voluntariado.html",
  "calendario.html",
  "contacto.html",
  "styles.css",
  "script.js",
  "manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).catch(() => caches.match("index.html")))
  );
});
