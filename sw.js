/* Service Worker: App startet auch bei schlechtem Netz. Seiten und Code: erst Netz, sonst Cache.
   Datenbank-Anfragen (Supabase) werden nie zwischengespeichert. */
const V = "elpatron-v7";
const SHELL = ["./", "index.html", "config.js", "manifest.webmanifest", "shared/app.css", "shared/core.js", "shared/supabase.js", "shared/install.js", "shared/push.js", "shared/qrcode.min.js",
  "studio/", "studio/index.html", "studio/manifest.webmanifest", "icons/kunde-192.png", "icons/studio-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const own = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !font) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: own && u.pathname.endsWith("/index.html") }).then(r => r || caches.match(own && u.pathname.includes("/studio") ? "studio/index.html" : "index.html"))));
});

/* Push-Benachrichtigungen */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "El Patron Ink", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "El Patron Ink", {
    body: d.body || "", icon: "icons/kunde-192.png", badge: "icons/kunde-192.png", tag: d.tag || "tt", renotify: true,
    data: { url: new URL(d.url || "./", self.registration.scope).href }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const path = new URL(url).pathname;
    for (const w of ws) if (new URL(w.url).pathname === path && "focus" in w) { w.navigate(url).catch(() => { }); return w.focus(); }
    return clients.openWindow(url);
  }));
});
