/* Blue-only launch, fresh navigation and existing push subscription support. */
const LAUNCH_REVISION = "blue-orbit-v4";
const OFFLINE_DOCUMENT = "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#ffffff\"><title>Semms</title><style>html,body{margin:0;min-height:100%;background:#ffffff;color:#172b4d;font-family:system-ui}main{min-height:100dvh;display:grid;place-content:center;text-align:center;padding:24px;box-sizing:border-box}svg{width:236px;max-width:76vw;height:auto}a{color:#0866e8}p{font-size:14px}.spark{font-size:26px;animation:orbit 2s ease-in-out infinite}@keyframes orbit{0%,100%{transform:translateX(-90px)}50%{transform:translateX(90px)}}@media(prefers-reduced-motion:reduce){.spark{animation:none}}</style><main data-semms-splash=\"blue-orbit\"><span class=\"spark\" aria-hidden=\"true\">\u2726</span><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"910\" height=\"240\" viewBox=\"0 0 910 240\" role=\"img\" aria-labelledby=\"title desc\"><title id=\"title\">Semms</title><desc id=\"desc\">Graduation cap and ribbon S with Semms wordmark. Vector redraw based on supplied references.</desc><defs><linearGradient id=\"blue\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#006FFF\"/><stop offset=\"1\" stop-color=\"#20B5EF\"/></linearGradient><linearGradient id=\"ribbon\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#168CFF\"/><stop offset=\"1\" stop-color=\"#0062E8\"/></linearGradient><linearGradient id=\"lower\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop stop-color=\"#31B8EF\"/><stop offset=\"1\" stop-color=\"#0876F5\"/></linearGradient></defs><g transform=\"translate(0 8) scale(.46)\"><path d=\"M248 32 Q256 28 264 32 L464 120 Q478 126 464 133 L264 222 Q256 226 248 222 L48 133 Q34 126 48 120 Z\" fill=\"#0866e8\"/><path d=\"M452 130 L452 223\" stroke=\"#FFFFFF\" stroke-width=\"17\" stroke-linecap=\"round\"/><rect x=\"438\" y=\"215\" width=\"28\" height=\"66\" rx=\"9\" fill=\"#0866e8\"/><path d=\"M284 239 L379 196 Q384 194 384 200 L384 280 Z\" fill=\"#0866e8\"/><path d=\"M110 197 C78 187 76 219 76 239 C75 266 83 282 112 296 L309 379 C365 403 359 447 321 466 L367 447 C400 433 417 409 414 380 C412 348 396 325 359 308 L136 214 C121 208 115 202 110 197 Z\" fill=\"#0866e8\"/><path d=\"M82 310 L279 396 C314 411 337 435 319 461 C308 477 294 481 274 475 L116 410 C90 399 82 385 82 359 Z\" fill=\"#0866e8\"/></g><g><path d=\"M267.55 171.47 L267.55 145.36 C272.91 149.33 278.73 152.31 285.01 154.3 C291.29 156.28 297.63 157.28 304.03 157.28 C307.79 157.28 311.06 156.98 313.87 156.38 C316.67 155.78 319.01 154.95 320.88 153.89 C322.76 152.83 324.16 151.58 325.09 150.14 C326.01 148.7 326.47 147.13 326.47 145.45 C326.47 143.16 325.73 141.12 324.25 139.33 C322.78 137.53 320.76 135.87 318.21 134.35 C315.65 132.83 312.62 131.36 309.11 129.94 C305.6 128.53 301.81 127.09 297.75 125.62 C287.41 121.81 279.7 117.16 274.62 111.67 C269.54 106.17 267 99.54 267 91.76 C267 85.67 268.39 80.43 271.16 76.05 C273.93 71.67 277.7 68.07 282.47 65.24 C287.24 62.41 292.76 60.33 299.04 59 C305.32 57.67 311.97 57 318.99 57 C325.89 57 332 57.37 337.32 58.1 C342.65 58.84 347.56 59.96 352.05 61.49 L352.05 85.88 C349.83 84.52 347.42 83.33 344.8 82.29 C342.19 81.26 339.49 80.4 336.72 79.72 C333.95 79.04 331.2 78.54 328.46 78.21 C325.72 77.89 323.12 77.72 320.65 77.72 C317.27 77.72 314.19 78.01 311.42 78.58 C308.65 79.15 306.31 79.95 304.4 80.99 C302.49 82.02 301.01 83.26 299.97 84.7 C298.92 86.14 298.4 87.76 298.4 89.55 C298.4 91.51 298.98 93.27 300.15 94.82 C301.32 96.37 302.98 97.84 305.14 99.22 C307.29 100.61 309.91 101.97 312.99 103.3 C316.07 104.64 319.55 106.01 323.42 107.42 C328.72 109.38 333.47 111.46 337.69 113.67 C341.91 115.87 345.53 118.36 348.54 121.13 C351.56 123.9 353.87 127.07 355.47 130.64 C357.07 134.2 357.87 138.35 357.87 143.08 C357.87 149.61 356.47 155.09 353.67 159.52 C350.87 163.95 347.06 167.54 342.26 170.29 C337.46 173.04 331.87 175.01 325.5 176.2 C319.13 177.4 312.4 178 305.32 178 C298.06 178 291.15 177.46 284.59 176.37 C278.04 175.28 272.36 173.65 267.55 171.47 ZM461.76 141.53 L400.07 141.53 C401.06 153.66 409.71 159.72 426.02 159.72 C436.42 159.72 445.57 157.55 453.45 153.2 L453.45 171.8 C444.71 175.93 433.35 178 419.37 178 C404.1 178 392.25 174.26 383.82 166.78 C375.38 159.3 371.17 148.87 371.17 135.49 C371.17 121.62 375.72 110.63 384.83 102.53 C393.95 94.42 405.15 90.37 418.45 90.37 C432.24 90.37 442.9 93.99 450.45 101.22 C457.99 108.46 461.76 118.28 461.76 130.68 ZM434.7 125.7 C434.7 113.73 429.22 107.75 418.26 107.75 C413.58 107.75 409.54 109.46 406.12 112.89 C402.7 116.32 400.63 120.59 399.89 125.7 ZM629.27 175.96 L600.19 175.96 L600.19 128.31 C600.19 116.18 595.14 110.12 585.04 110.12 C580.24 110.12 576.33 111.94 573.31 115.58 C570.3 119.23 568.79 123.77 568.79 129.21 L568.79 175.96 L539.61 175.96 L539.61 127.82 C539.61 116.02 534.65 110.12 524.74 110.12 C519.75 110.12 515.77 111.86 512.78 115.34 C509.79 118.82 508.3 123.55 508.3 129.53 L508.3 175.96 L479.12 175.96 L479.12 92.41 L508.3 92.41 L508.3 105.47 L508.67 105.47 C511.69 101 515.92 97.37 521.37 94.57 C526.82 91.77 532.77 90.37 539.24 90.37 C552.6 90.37 561.74 95.57 566.66 105.95 C573.87 95.57 584.46 90.37 598.43 90.37 C618.99 90.37 629.27 101.58 629.27 123.99 ZM802.52 175.96 L773.43 175.96 L773.43 128.31 C773.43 116.18 768.38 110.12 758.28 110.12 C753.48 110.12 749.57 111.94 746.55 115.58 C743.54 119.23 742.03 123.77 742.03 129.21 L742.03 175.96 L712.85 175.96 L712.85 127.82 C712.85 116.02 707.89 110.12 697.98 110.12 C692.99 110.12 689.01 111.86 686.02 115.34 C683.04 118.82 681.54 123.55 681.54 129.53 L681.54 175.96 L652.36 175.96 L652.36 92.41 L681.54 92.41 L681.54 105.47 L681.91 105.47 C684.93 101 689.16 97.37 694.61 94.57 C700.06 91.77 706.01 90.37 712.48 90.37 C725.84 90.37 734.98 95.57 739.91 105.95 C747.11 95.57 757.7 90.37 771.67 90.37 C792.24 90.37 802.52 101.58 802.52 123.99 ZM819.42 173.76 L819.42 152.87 C824.22 155.43 829 157.33 833.78 158.58 C838.55 159.83 843.06 160.46 847.3 160.46 C852.48 160.46 856.55 159.83 859.54 158.58 C862.53 157.33 864.02 155.43 864.02 152.87 C864.02 151.24 863.34 149.88 861.99 148.79 C860.63 147.7 858.89 146.75 856.77 145.93 C854.65 145.12 852.32 144.38 849.8 143.73 C847.27 143.08 844.84 142.34 842.5 141.53 C838.75 140.28 835.44 138.93 832.58 137.49 C829.71 136.05 827.31 134.38 825.37 132.47 C823.43 130.57 821.96 128.37 820.94 125.86 C819.92 123.36 819.42 120.4 819.42 116.97 C819.42 112.29 820.57 108.27 822.88 104.89 C825.19 101.52 828.27 98.76 832.11 96.61 C835.96 94.46 840.36 92.89 845.32 91.88 C850.27 90.87 855.43 90.37 860.79 90.37 C864.97 90.37 869.22 90.66 873.53 91.23 C877.84 91.8 882.09 92.63 886.27 93.72 L886.27 113.62 C882.58 111.72 878.63 110.29 874.41 109.34 C870.19 108.39 866.05 107.91 861.99 107.91 C860.08 107.91 858.28 108.06 856.59 108.36 C854.89 108.66 853.4 109.1 852.11 109.67 C850.81 110.24 849.8 110.97 849.06 111.87 C848.32 112.77 847.95 113.79 847.95 114.93 C847.95 116.45 848.5 117.76 849.61 118.85 C850.72 119.93 852.17 120.87 853.95 121.66 C855.74 122.45 857.72 123.16 859.91 123.78 C862.1 124.41 864.27 125.05 866.42 125.7 C870.3 126.9 873.81 128.2 876.95 129.62 C880.09 131.03 882.78 132.69 885.03 134.59 C887.27 136.5 889 138.73 890.2 141.28 C891.4 143.84 892 146.89 892 150.42 C892 155.37 890.78 159.6 888.35 163.11 C885.92 166.62 882.69 169.47 878.66 171.68 C874.62 173.88 869.98 175.48 864.71 176.49 C859.45 177.5 853.98 178 848.32 178 C837.92 178 828.28 176.59 819.42 173.76 Z\" fill=\"#0866e8\"/></g></svg><p>Unable to connect. Your saved progress is safe.</p><a href=\"/home\">Try again</a></main></html>";
const LEGACY_LAUNCH_PATHS = new Set(["/manifest.webmanifest", "/icon.svg", "/apple-icon.png", "/icons/pwa-icon-192.png", "/icons/pwa-icon-512.png", "/icons/pwa-maskable-512.png"]);
self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name === "scholau-push-device") continue;
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      const url = new URL(request.url);
      if (url.origin !== self.location.origin) continue;
      const response = await cache.match(request);
      if (request.mode === "navigate" || LEGACY_LAUNCH_PATHS.has(url.pathname) || response?.headers.get("content-type")?.includes("text/html")) await cache.delete(request);
    }
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;
  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request, { cache: "no-store" });
        if (response.status < 500) return response;
      } catch { /* Never fall back to cached legacy application HTML. */ }
      return new Response(OFFLINE_DOCUMENT, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Semms-Launch": LAUNCH_REVISION } });
    })());
  } else if (url.pathname === "/api/app-version" || LEGACY_LAUNCH_PATHS.has(url.pathname)) {
    event.respondWith(fetch(event.request, { cache: "no-store" }));
  }
});

const DEVICE_CACHE = "scholau-push-device";
const DEVICE_URL = () => new URL("/__scholau/push-device", self.location.origin).href;

async function openSettingsDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("scholau-push", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("settings");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readCachedDevice() {
  try {
    const cached = await (await caches.open(DEVICE_CACHE)).match(DEVICE_URL());
    const value = cached ? await cached.json() : null;
    return value && typeof value === "object" ? value : null;
  } catch { return null; }
}

async function readIndexedDevice() {
  try {
    const db = await openSettingsDb();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction("settings").objectStore("settings").get("device");
        request.onsuccess = () => resolve(request.result && typeof request.result === "object" ? request.result : null);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  } catch { return null; }
}

async function readDeviceRecord() {
  const [cached, indexed] = await Promise.all([readCachedDevice(), readIndexedDevice()]);
  if (cached?.enabled === false) return cached;
  if (indexed?.enabled === false) return indexed;
  return cached || indexed;
}

async function writeDeviceRecord(value) {
  try {
    await (await caches.open(DEVICE_CACHE)).put(DEVICE_URL(), new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } }));
  } catch { /* Cache Storage can be unavailable when a closed app is woken by push. */ }
  try {
    const db = await openSettingsDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("settings", "readwrite");
        transaction.objectStore("settings").put(value, "device");
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { db.close(); }
  } catch { /* IndexedDB is optional; Cache Storage is enough for later closed-app checks. */ }
}

/** Show unless this browser explicitly disabled the device. Missing local state must not drop background alerts. */
async function deviceAllows(deviceKey) {
  const device = await readDeviceRecord();
  if (!device) return true;
  if (device.enabled === false) return false;
  return !device.key || device.key === deviceKey;
}

async function rememberEnabledDevice(deviceKey) {
  const current = await readDeviceRecord();
  if (current?.enabled === false) return;
  if (current?.key === deviceKey && current.enabled === true) return;
  await writeDeviceRecord({ ...(current || {}), key: deviceKey, enabled: true });
}

async function reserveAlert(deviceKey, id) {
  const db = await openSettingsDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("settings", "readwrite");
      const store = transaction.objectStore("settings");
      const request = store.get("alert:" + deviceKey);
      let allowed = false;
      request.onsuccess = () => {
        const prior = request.result;
        allowed = prior?.id !== id && (!prior || Date.now() - prior.at >= 30 * 60 * 1000);
        if (allowed) store.put({ id, at: Date.now() }, "alert:" + deviceKey);
      };
      transaction.oncomplete = () => resolve(allowed);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

function decodeApplicationServerKey(publicKey) {
  const normalized = String(publicKey || "").replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized), (character) => character.charCodeAt(0));
}

async function presentNotification(title, options) {
  await self.registration.showNotification(String(title || "Semms").slice(0, 100), options);
}

async function handlePush(event) {
  let message;
  try { message = event.data?.json(); } catch { message = null; }
  if (!message || typeof message.id !== "string" || !message.device_key || !Number.isFinite(Date.parse(message.expires_at))) {
    await presentNotification("Semms", {
      body: "You have an update in Semms.",
      icon: "/icons/notification-blue-192.png", badge: "/icons/notification-badge.png",
      tag: "scholau:update",
    });
    return;
  }
  if (Date.parse(message.expires_at) <= Date.now()) return;
  if (!(await deviceAllows(message.device_key))) return;
  await rememberEnabledDevice(message.device_key);
  let audible = true;
  try { audible = await reserveAlert(message.device_key, message.id); } catch { audible = true; }
  let foreground;
  try {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    foreground = windows.find((client) => client.visibilityState === "visible");
  } catch { foreground = undefined; }
  if (audible && foreground) foreground.postMessage({ type: "semms-notification", deviceKey: message.device_key });
  await presentNotification(message.title || "Semms", {
    body: String(message.body || "You have an update in Semms.").slice(0, 500),
    icon: "/icons/notification-blue-192.png", badge: "/icons/notification-badge.png",
    tag: "scholau:" + (message.kind === "course_content" ? "course-updates" : message.id), renotify: false,
    silent: !audible || Boolean(foreground),
    data: { id: message.id, target: message.target },
  });
}

self.addEventListener("push", (event) => {
  event.waitUntil(handlePush(event).catch(async () => {
    await presentNotification("Semms", {
      body: "You have an update in Semms.",
      icon: "/icons/notification-blue-192.png", badge: "/icons/notification-badge.png",
      tag: "scholau:update",
    });
  }));
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    const device = await readDeviceRecord();
    if (!device || device.enabled === false || !device.vapidPublicKey) return;
    await self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeApplicationServerKey(device.vapidPublicKey),
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const data = event.notification.data || {};
    // Route through an authenticated server page that verifies ownership and current access.
    const target = new URL("/notification-open/" + encodeURIComponent(data.id || "unknown"), self.location.origin);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.navigate(target.href); await existing.focus(); }
    else await self.clients.openWindow(target.href);
  })());
});
