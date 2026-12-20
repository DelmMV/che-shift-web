// Cache only the public shell. Never persist shift data, authentication or map tiles.
const prefix = "che-shell-" + self.registration.scope + "-";
const version = prefix + "ef9144a304f351c7";
const shell = [
  "./",
  "./app.js?v=ef9144a304f351c7",
  "./install.js?v=ef9144a304f351c7",
  "./icons.js?v=ef9144a304f351c7",
  "./shift.js?v=ef9144a304f351c7",
  "./orders.js?v=ef9144a304f351c7",
  "./city.js?v=ef9144a304f351c7",
  "./style.css?v=ef9144a304f351c7",
  "./shift.css?v=ef9144a304f351c7",
  "./tour.js?v=ef9144a304f351c7",
  "./tour-map.js?v=ef9144a304f351c7",
  "./tour.css?v=ef9144a304f351c7",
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
