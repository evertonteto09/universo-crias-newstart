import { supabase } from "../core/supabase.js";
import {
    getNotificationPreferences,
    getUnreadNotificationCount,
    subscribeToUserNotifications,
} from "../services/notifications.service.js?v=20261223-notifications-2";

const bell = document.querySelector("[data-notification-bell]");
const badge = bell?.querySelector("[data-notification-count]");
let unsubscribe = null;
let refreshTimer = null;
let activeUserId = null;

function getSiteBasePath() {
    const pathname = window.location.pathname || "/";
    const suffixes = [
        "/portal-escritor/chapter-editor.html", "/portal-escritor/chapter-editor/",
        "/portal-escritor/story-editor.html", "/portal-escritor/story-editor/",
        "/portal-escritor/index.html", "/portal-escritor/",
        "/universo/index.html", "/universo/",
        "/notificacoes.html", "/notificacoes/", "/novidades.html", "/novidades/",
        "/historia.html", "/historia/", "/episodio.html", "/episodio/",
        "/conta.html", "/conta/", "/aplicativo.html", "/aplicativo/",
        "/crias-presence.html", "/crias-presence/", "/index.html", "/",
    ].sort((a, b) => b.length - a.length);
    const suffix = suffixes.find((item) => pathname.endsWith(item));
    if (!suffix) return pathname.slice(0, pathname.lastIndexOf("/") + 1) || "/";
    const prefix = pathname.slice(0, -suffix.length);
    return `${prefix || ""}/`.replace(/\/{2,}/g, "/");
}

function updateBadge(count) {
    if (!badge || !bell) return;
    const value = Math.max(0, Number(count) || 0);
    badge.hidden = value === 0;
    badge.textContent = value > 99 ? "99+" : String(value);
    bell.setAttribute("aria-label", value ? `Notificações, ${value} não lidas` : "Notificações");
    bell.title = value ? `${value} notificação(ões) não lida(s)` : "Notificações";
}

async function refreshCount() {
    if (!activeUserId) return;
    try {
        updateBadge(await getUnreadNotificationCount());
    } catch (error) {
        console.warn("[Notifications] Não foi possível atualizar o contador:", error?.message || error);
    }
}

async function initializeBell() {
    if (!bell) return;
    try {
        // A maior parte das páginas é pública. Ausência de sessão é um estado
        // esperado e não deve gerar aviso de erro no console.
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData?.session?.user) {
            activeUserId = null;
            unsubscribe?.();
            unsubscribe = null;
            bell.hidden = true;
            return;
        }

        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        const user = data?.user;
        if (!user) {
            activeUserId = null;
            unsubscribe?.();
            unsubscribe = null;
            bell.hidden = true;
            return;
        }

        const preferences = await getNotificationPreferences();
        if (!preferences?.notifications_enabled || !preferences?.site_enabled) {
            activeUserId = null;
            unsubscribe?.();
            unsubscribe = null;
            bell.hidden = true;
            return;
        }

        activeUserId = user.id;
        const basePath = getSiteBasePath();
        const isLocalPreview = Boolean(window.CriasPermalinkCompat?.isLocalPreview);
        const notificationsPath = isLocalPreview ? "notificacoes.html" : "notificacoes/";
        bell.href = `${basePath}${notificationsPath}`;
        bell.hidden = false;
        await refreshCount();
        unsubscribe?.();
        unsubscribe = subscribeToUserNotifications(user.id, () => void refreshCount());
    } catch (error) {
        console.warn("[Notifications] Central indisponível nesta página:", error?.message || error);
        bell.hidden = true;
    }
}

window.addEventListener("crias-notification-preferences-updated", (event) => {
    const prefs = event.detail?.preferences;
    if (prefs && (!prefs.notifications_enabled || !prefs.site_enabled)) {
        bell.hidden = true;
    } else if (prefs && activeUserId) {
        bell.hidden = false;
        void refreshCount();
    }
});

window.addEventListener("focus", () => void initializeBell());
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void initializeBell();
});
supabase.auth.onAuthStateChange(() => {
    activeUserId = null;
    unsubscribe?.();
    unsubscribe = null;
    void initializeBell();
});

void initializeBell();
refreshTimer = window.setInterval(() => void refreshCount(), 60000);
window.addEventListener("pagehide", () => {
    if (refreshTimer) window.clearInterval(refreshTimer);
    unsubscribe?.();
});
