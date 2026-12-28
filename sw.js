const CACHE_NAME = "parts-market-pwa-theme-center-v25";
const APP_SHELL = [
  "./index.html",
  "./track.html",
  "./styles.css?v=impeccable-polish-v1&cleanup=2&fullimage=2",
  "./app.js?v=browser-push-v1",
  "./back-button-handler.js?v=global-back-v2",
  "./manifest.json",
  "./icon.svg",
  "./i18n.js?v=bilingual-stable-v5",
  "./language.css?v=strict-bilingual-v2",
  "./header-contact-layout.css?v=header-contact-v5",
  "./saved-products.css?v=saved-products-v1",
  "./theme-engine.js?v=individual-button-studio-v1&fullimage=2&headertoggle=1&header-controls-theme-v1",
  "./theme-customization.css?v=topline-background-fix-v1&fullimage=2&header-controls-theme-v1",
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


const PM_PUSH_CONFIG_CACHE = "pm-push-config-v1";
const PM_PUSH_CONFIG_KEY = new Request(self.location.origin + "/__pm_push_config__");

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "pm:push-config" || !data.apiUrl || !data.anonKey) return;
  event.waitUntil((async () => {
    const cache = await caches.open(PM_PUSH_CONFIG_CACHE);
    await cache.put(PM_PUSH_CONFIG_KEY, new Response(JSON.stringify({
      apiUrl: String(data.apiUrl),
      anonKey: String(data.anonKey),
    }), { headers: { "Content-Type": "application/json" } }));
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PM_PUSH_CONFIG_CACHE);
    const saved = await cache.match(PM_PUSH_CONFIG_KEY);
    if (!saved) return;
    const config = await saved.json();
    const oldEndpoint = event.oldSubscription && event.oldSubscription.endpoint;
    if (!oldEndpoint) return;

    let subscription = event.newSubscription;
    if (!subscription) {
      const keyResponse = await fetch(config.apiUrl + "?action=public-key", {
        headers: { apikey: config.anonKey },
        cache: "no-store",
      });
      if (!keyResponse.ok) throw new Error("Push public key refresh failed.");
      const keyData = await keyResponse.json();
      const normalized = String(keyData.publicKey || "").replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
      const applicationServerKey = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
      subscription = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: { apikey: config.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "renew",
        oldEndpoint,
        subscription: subscription.toJSON(),
      }),
    });
    if (!response.ok) throw new Error("Push subscription renewal failed.");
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
