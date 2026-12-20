// Cache only the public shell. Never persist shift data, authentication or map tiles.
const prefix = "che-shell-" + self.registration.scope + "-";
const version = prefix + "8488daff4a672294";
const shell = [
  "./",
  "./app.js?v=8488daff4a672294",
  "./install.js?v=8488daff4a672294",
  "./icons.js?v=8488daff4a672294",
  "./shift.js?v=8488daff4a672294",
  "./orders.js?v=8488daff4a672294",
  "./city.js?v=8488daff4a672294",
  "./style.css?v=8488daff4a672294",
  "./shift.css?v=8488daff4a672294",
  "./tour.js?v=8488daff4a672294",
  "./tour-map.js?v=8488daff4a672294",
  "./tour.css?v=8488daff4a672294",
  "./vendor/leaflet.js",
  "./vendor/leaflet.css",
  "./che.png",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
].map((path) => new URL(path, self.registration.scope).href);
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version)
    .then((cache) => cache.addAll(shell.map(url => new Request(url, { cache: "reload" }))))
    .then(() => self.skipWaiting())),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if ((key.startsWith(prefix) && key !== version) ||
            (new URL(self.registration.scope).pathname === "/" && /^che-shell-\d+$/.test(key)))
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  url.hash = "";
  if (
    e.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !shell.includes(url.href)
  )
    return;
  e.respondWith(fetch(e.request, {cache: "no-cache"}).catch(async () => (await caches.open(version)).match(url.href)));
});
