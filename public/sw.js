/* Cafely — хөнгөн service worker: сүлжээгүй үед ч цэс нээгдэнэ */
const VERSION = "xcafely-v4";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll([OFFLINE_URL, "/icon.svg"])).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cafely-") && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStatic(url) {
  return url.pathname.startsWith("/_next/static") || url.pathname === "/icon.svg";
}

/** Нэвтэрсэн хэрэглэгчийн хуудсыг кэшлэхгүй — хувийн мэдээлэл, хуучирсан төлөв */
function isPrivate(url) {
  return !/^\/s\/[a-z0-9-]+(?:\/menu)?$/.test(url.pathname);
}

/** Cloudflare /offline.html-г /offline руу чиглүүлдэг, redirect хариуг хөтөч хуудас болгож нээдэггүй тул агуулгыг нь хуулна */
async function offlinePage() {
  const saved = await caches.match(OFFLINE_URL);
  return saved ? new Response(saved.body, { headers: { "Content-Type": "text/html; charset=utf-8" } }) : Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Хувиршгүй нөөц — кэшээс шууд
  if (isStatic(url)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (!res.ok || res.redirected) return res;
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
    return;
  }

  // Хуудас — эхлээд сүлжээ, тасарвал кэш, эцэст нь offline хуудас
  if (req.mode === "navigate") {
    const priv = isPrivate(url);
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (!priv && res.ok && !res.redirected && !/private|no-store|no-cache/i.test(res.headers.get("cache-control")||"")) {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          priv
            ? offlinePage()
            : caches.match(req).then((hit) => hit || offlinePage()),
        ),
    );
  }
});

/** Push ирэхэд мэдээлэл агуулахгүй тул хүлээгдэж буй захиалгыг серверээс асууна. */
self.addEventListener("push", (event) => {
  event.waitUntil(
    fetch("/api/push/pending", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .catch(() => ({ body: "Шинэ захиалга ирлээ", url: "/dashboard" }))
      .then((data) =>
        self.registration.showNotification("Cafely", {
          body: data.body, icon: "/icon.svg", tag: "cafely-order", renotify: true, requireInteraction: true, data: { url: data.url },
        }),
      ),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/dashboard", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.split("?")[0] === url);
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});
