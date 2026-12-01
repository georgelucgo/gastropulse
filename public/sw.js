const CACHE_NAME = "gastropulse-v2";

const FILES_TO_CACHE = [
  "/",
  "/offline.html",
  "/manifest.json",
  "/pwa-192.png",
  "/pwa-512.png",
];

// Instalação do Service Worker
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    }),
  );

  self.skipWaiting();
});

// Remove versões antigas do cache
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => {
        return Promise.all(
          names
            .filter(
              (name) => name.startsWith("gastropulse-") && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// Network First: internet primeiro, cache depois
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);

    if (response.ok) {
      await cache.put(request, response.clone());
    }

    return response;
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match("/offline.html")) ||
      Response.error()
    );
  }
}

// Cache First: cache primeiro, internet depois
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);

    if (response.ok) {
      await cache.put(request, response.clone());
    }

    return response;
  } catch {
    return Response.error();
  }
}

// Stale While Revalidate: usa o cache e atualiza em segundo plano
function staleWhileRevalidate(event) {
  const request = event.request;
  const cachePromise = caches.open(CACHE_NAME);

  const networkPromise = cachePromise.then(async (cache) => {
    try {
      const response = await fetch(request);

      if (response.ok) {
        await cache.put(request, response.clone());
      }

      return response;
    } catch {
      return Response.error();
    }
  });

  event.waitUntil(networkPromise);

  return cachePromise.then(async (cache) => {
    const cached = await cache.match(request);

    return cached || networkPromise;
  });
}

// Define a estratégia de cada requisição
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  // Páginas
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  // Imagens e cardápio
  if (
    request.destination === "image" ||
    url.pathname.startsWith("/api/cardapio")
  ) {
    event.respondWith(staleWhileRevalidate(event));
    return;
  }

  // Arquivos estáticos
  if (
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "font" ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(cacheFirst(request));
  }
});
