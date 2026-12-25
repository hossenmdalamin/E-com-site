const CACHE_NAME = "parts-market-pwa-theme-center-v19";
const APP_SHELL = [
  "./index.html",
  "./track.html",
  "./styles.css?v=impeccable-polish-v1&cleanup=2&fullimage=2",
  "./app.js?v=storefront-product-sync-v1",
  "./back-button-handler.js?v=global-back-v2",
  "./manifest.json",
  "./icon.svg",
  "./i18n.js?v=bilingual-stable-v3",
  "./language.css?v=strict-bilingual-v2",
  "./theme-engine.js?v=advanced-theme-center-v3&fullimage=2",
  "./theme-customization.css?v=topline-background-fix-v1&fullimage=2",
  "./image-optimizer.js?v=image-opt-v2",
  "./product-media-cleanup.js?v=media-cleanup-v1",
  "./push-notifications.js?v=browser-push-v1"
];


self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Parts Market", body: event.data ? event.data.text() : "" };
  }
  const title = String(payload.title || "Parts Market").slice(0, 80);
  const options = {
    body: String(payload.body || "").slice(0, 180),
    icon: "./icon.svg",
    badge: "./icon.svg",
    tag: String(payload.tag || "parts-market-notification").slice(0, 100),
    renotify: false,
    data: { url: String(payload.url || "/") },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requested = String(event.notification.data && event.notification.data.url || "/");
  let target;
  try {
    target = new URL(requested, self.location.origin);
    if (target.origin !== self.location.origin) target = new URL("/", self.location.origin);
  } catch {
    target = new URL("/", self.location.origin);
  }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin && "navigate" in client) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("parts-market-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Draft previews are authenticated and must never be placed in the PWA cache.
  if (url.pathname === "/live-preview" || url.pathname === "/live-preview.html" || url.searchParams.get("pm_preview") === "1") return;
  // API responses may contain dynamic or order-related data; never cache them
  // in the offline app shell.
  if (url.pathname.startsWith("/api/")) return;

  // HTML pages: prefer the live version, fall back to the saved page offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME)
                .then((cache) => cache.put(request, copy))
                .catch(() => {})
            );
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match("./index.html");
        })
    );
    return;
  }

  // Static same-origin assets: return a cached copy immediately and refresh
  // it in the background. This speeds up repeat visits while keeping versioned
  // asset URLs and the network-first HTML strategy available for deployments.
  const refresh = fetch(request).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      return caches.open(CACHE_NAME)
        .then((cache) => cache.put(request, copy))
        .then(() => response);
    }
    return response;
  });
  // Extend the service-worker event synchronously; waitUntil must not be
  // registered later from inside an asynchronous callback.
  event.waitUntil(refresh.then(() => undefined).catch(() => {}));
  event.respondWith(
    caches.match(request)
      .then((cached) => cached || refresh)
      .catch(() => caches.match(request).then((cached) => cached || new Response("", { status: 504, statusText: "Offline" })))
  );
});
