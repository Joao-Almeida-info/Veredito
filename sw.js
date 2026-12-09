/* Service worker do Veredito: só recebe os avisos (push) e abre o site quando você toca neles.
   Não guarda páginas nem dados do site. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (e) { d = { title: "Veredito", body: event.data ? event.data.text() : "" }; }
  const titulo = String(d.title || "Veredito").slice(0, 120);
  const opcoes = {
    body: String(d.body || "").slice(0, 300),
    icon: "icon-192.png",
    badge: "badge-96.png",
    tag: String(d.tag || "veredito").slice(0, 60),
    lang: "pt-BR",
    data: { url: typeof d.url === "string" ? d.url : "/" },
  };
  event.waitUntil(self.registration.showNotification(titulo, opcoes));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raiz = new URL(self.registration.scope);
  let alvo = raiz;
  try {
    const u = new URL((event.notification.data && event.notification.data.url) || "/", raiz);
    if (u.origin === raiz.origin) alvo = u; // só endereços do próprio site
  } catch (e) { /* usa a raiz */ }
  event.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abertas) {
      if (new URL(c.url).origin === raiz.origin && "focus" in c) {
        try { c.postMessage({ tipo: "abrir", hash: alvo.hash || "#" }); } catch (e) { /* ok */ }
        return c.focus();
      }
    }
    return self.clients.openWindow(alvo.href);
  })());
});
