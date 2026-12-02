// =====================================================
// SERVICE WORKER: hace que la app funcione sin internet
// Cambia VERSION cada vez que modifiques archivos para que se actualice,
// y pon el mismo número en los ?v de index.html (style.css?v24, app.js?v24...)
// =====================================================
const VERSION = "v24";
const CACHE = `mi-calendario-${VERSION}`;

const ARCHIVOS = [
  "./",
  "./index.html",
  // El CSS y el JS llevan la versión en la dirección: si GitHub Pages aún sirve un
  // archivo viejo, el HTML nuevo no puede quedarse con él (pasó al subir la v1.1)
  `./style.css?${VERSION}`,
  `./app.js?${VERSION}`,
  `./nube.js?${VERSION}`,
  `./amigos.js?${VERSION}`,
  `./ranking.js?${VERSION}`,
  `./vendor/supabase.js?${VERSION}`,
  "./manifest.json",
  "./iconos/icono.svg",
  "./iconos/icono-192.png",
  "./iconos/icono-512.png",
  "./iconos/apple-touch-icon.png",
];

// Al instalarse: guarda los archivos de la app en la caché
// (cache: "reload" para bajarlos de verdad y no la copia vieja que guarda el navegador)
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    c.addAll(ARCHIVOS.map(url => new Request(url, { cache: "reload" })))
  ));
  self.skipWaiting();
});

// Al activarse: borra las cachés de versiones antiguas
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(claves =>
      Promise.all(claves.filter(c => c !== CACHE).map(c => caches.delete(c)))
    )
  );
  self.clients.claim();
});

// Cada petición: responde rápido con la caché y la actualiza por detrás
// (así funciona sin conexión y las fuentes de Google también se guardan)
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Lo de Supabase (la nube) siempre va a la red: una copia vieja daría datos antiguos
  if (new URL(e.request.url).hostname.endsWith(".supabase.co")) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const enCache = await cache.match(e.request);
      const deRed = fetch(e.request)
        .then(resp => {
          if (resp.ok || resp.type === "opaque") cache.put(e.request, resp.clone());
          return resp;
        })
        .catch(() => enCache);
      return enCache || deRed;
    })
  );
});
