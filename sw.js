// Cache only the public shell. Never persist shift data, authentication or map tiles.
const prefix = "che-shell-" + self.registration.scope + "-";
const version = prefix + "5f8dd6341a58cf0c";
const shell = [
  "./",
  "./app.js?v=5f8dd6341a58cf0c",
  "./icons.js?v=5f8dd6341a58cf0c",
  "./shift.js?v=5f8dd6341a58cf0c",
  "./orders.js?v=5f8dd6341a58cf0c",
  "./city.js?v=5f8dd6341a58cf0c",
  "./style.css?v=5f8dd6341a58cf0c",
  "./shift.css?v=5f8dd6341a58cf0c",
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
