/* Service Worker do Universo dos Crias — Web Push. */

self.addEventListener("install", (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

function parsePushPayload(event) {
    if (!event.data) return {};

    try {
        return event.data.json();
    } catch {
        return { body: event.data.text() };
    }
}

self.addEventListener("push", (event) => {
    const payload = parsePushPayload(event);
    const title = String(payload.title || "Universo dos Crias").slice(0, 120);
    const body = String(payload.body || "Você recebeu uma nova notificação.").slice(0, 500);
    const scopeUrl = new URL(self.registration.scope);
    const iconUrl = new URL("assets/img/icon.png", scopeUrl).href;
    const badgeUrl = new URL("assets/img/icon-white.png", scopeUrl).href;
    const notificationId = String(payload.id || payload.notification_id || payload.tag || "").slice(0, 100);

    event.waitUntil(self.registration.showNotification(title, {
        body,
        icon: iconUrl,
        badge: badgeUrl,
        tag: notificationId ? `crias-${notificationId}` : "crias-notification",
        renotify: false,
        data: {
            target_path: String(payload.target_path || ""),
            notification_id: notificationId,
            type: String(payload.type || ""),
        },
    }));
});

function resolveNotificationTarget(targetPath) {
    const scopeUrl = new URL(self.registration.scope);
    const fallback = new URL(scopeUrl.href);
    const rawPath = String(targetPath || "").trim();

    if (!rawPath) return fallback;

    try {
        // target_path do banco é relativo à raiz do site. Removemos a barra
        // inicial para preservar a subpasta usada pelo GitHub Pages.
        const candidate = /^https?:\/\//i.test(rawPath)
            ? new URL(rawPath)
            : new URL(rawPath.replace(/^\/+/, ""), scopeUrl);

        // Só permitimos abrir páginas dentro da origem e do escopo deste site.
        if (candidate.origin !== self.location.origin || !candidate.pathname.startsWith(scopeUrl.pathname)) {
            return fallback;
        }
        return candidate;
    } catch {
        return fallback;
    }
}

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    event.waitUntil((async () => {
        const target = resolveNotificationTarget(event.notification.data?.target_path);
        const windowClients = await self.clients.matchAll({
            type: "window",
            includeUncontrolled: true,
        });

        for (const client of windowClients) {
            if (!client.url.startsWith(self.registration.scope)) continue;
            try {
                const navigatedClient = await client.navigate(target.href);
                return (navigatedClient || client).focus();
            } catch (error) {
                console.warn("[Web Push] Não foi possível navegar na aba existente:", error);
            }
        }

        return self.clients.openWindow(target.href);
    })());
});
