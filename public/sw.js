const CACHE_NAME = "gastropulse-v12";

const FILES_TO_CACHE = [
  "/",
  "/pedidos",
  "/gestao",
  "/offline.html",
  "/manifest.json",
  "/pwa-192.png",
  "/pwa-512.png",
];

// Faz o pré-cache sem impedir a instalação caso uma rota ou arquivo falhe.
async function cachearPagina(cache, pagina) {
  try {
    const resposta = await fetch(pagina);
    if (!resposta.ok) return;
    await cache.put(pagina, resposta.clone());
    if (!resposta.headers.get("content-type")?.includes("text/html")) return;

    const html = await resposta.text();
    const arquivos = [
      ...html.matchAll(/<script[^>]*src=["']([^"']+)["']/gi),
      ...html.matchAll(/<link[^>]*href=["']([^"']+)["']/gi),
    ]
      .map((item) => item[1])
      .filter((url) => url.startsWith("/_expo/"));

    await Promise.all(arquivos.map(async (arquivo) => {
      try {
        const recurso = await fetch(arquivo);
        if (recurso.ok) await cache.put(arquivo, recurso);
      } catch (erro) {
        console.warn("Falha no pré-cache:", arquivo, erro);
      }
    }));
  } catch (erro) {
    console.warn("Não foi possível pré-cachear:", pagina, erro);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(FILES_TO_CACHE.map((pagina) => cachearPagina(cache, pagina)));
    await self.skipWaiting();
  })());
});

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

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }
  if (url.pathname === "/api/pedidos") return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (
    request.destination === "image" ||
    url.pathname.startsWith("/api/cardapio")
  ) {
    event.respondWith(staleWhileRevalidate(event));
    return;
  }

  if (
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "font" ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(cacheFirst(request));
  }
});

function abrirBancoPedidos() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("gastropulse", 2);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("pedidos")) {
        db.createObjectStore("pedidos");
      }
      if (!db.objectStoreNames.contains("cardapio")) {
        db.createObjectStore("cardapio");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function buscarPedidos() {
  const db = await abrirBancoPedidos();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction("pedidos", "readonly");
    const store = transaction.objectStore("pedidos");
    const request = store.get("gp_pedidos");

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);

    transaction.oncomplete = () => db.close();
    transaction.onabort = () => db.close();
  });
}

async function marcarSincronizados(ids) {
  const db = await abrirBancoPedidos();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction("pedidos", "readwrite");
    const store = transaction.objectStore("pedidos");
    const request = store.get("gp_pedidos");

    request.onsuccess = () => {
      const pedidos = request.result || [];

      const atualizados = pedidos.map((pedido) =>
        ids.includes(pedido.id) ? { ...pedido, isSynced: true } : pedido,
      );

      store.put(atualizados, "gp_pedidos");
    };

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

async function sincronizarPedidos() {
  const pedidos = await buscarPedidos();
  const pendentes = pedidos.filter((pedido) => !pedido.isSynced);

  for (const pedido of pendentes) {
    const response = await fetch("/api/pedidos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(pedido),
    });

    if (!response.ok) {
      throw new Error("Não foi possível sincronizar o pedido");
    }

    await marcarSincronizados([pedido.id]);

    console.log("Pedido sincronizado:", pedido.id);
  }

  const clientes = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });

  clientes.forEach((cliente) => {
    cliente.postMessage({
      type: "PEDIDOS_SINCRONIZADOS",
    });
  });
}

self.addEventListener("sync", (event) => {
  if (event.tag === "sincronizar-pedidos") {
    event.waitUntil(sincronizarPedidos());
  }
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SINCRONIZAR_PEDIDOS") {
    event.waitUntil(
      sincronizarPedidos().catch((erro) => {
        console.error("Sincronização pendente:", erro);
      }),
    );
  }
});
