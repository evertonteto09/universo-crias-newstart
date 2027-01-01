import { setupTheme } from "../core/theme.js?v=20261107-tab-icons-1";
import { supabase } from "../core/supabase.js";
import { NOTIFICATION_PRESENTATION, deleteNotification, getNotificationPreferences, getUserNotifications, markAllNotificationsRead, markNotificationRead, subscribeToUserNotifications } from "../services/notifications.service.js?v=20261223-notifications-1";

setupTheme();

const list = document.querySelector("#notifications-list");
const message = document.querySelector("#notifications-message");
const empty = document.querySelector("#notifications-empty");
const signInPanel = document.querySelector("#notifications-sign-in");
const disabledPanel = document.querySelector("#notifications-disabled");
const markAllButton = document.querySelector("#notifications-mark-all");
const filterButtons = [...document.querySelectorAll("[data-notification-filter]")];
const loadMoreButton = document.querySelector("#notifications-load-more");
const unreadCount = document.querySelector("#notifications-unread-count");
const PAGE_SIZE = 30;
let user = null;
let preferences = null;
let currentFilter = "all";
let currentOffset = 0;
let totalCount = 0;
let isLoading = false;
let unsubscribe = null;

function setMessage(text, kind = "") {
    message.textContent = text;
    message.classList.toggle("error", kind === "error");
    message.classList.toggle("success", kind === "success");
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
}

function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "Data indisponível";
    return new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
    }).format(date);
}

function getBasePath() {
    const pathname = location.pathname || "/";
    const suffixes = ["/notificacoes.html", "/notificacoes/", "/index.html", "/"];
    const suffix = suffixes.find((item) => pathname.endsWith(item));
    const prefix = suffix ? pathname.slice(0, -suffix.length) : pathname.slice(0, pathname.lastIndexOf("/"));
    return `${prefix || ""}/`.replace(/\/{2,}/g, "/");
}

function resolveTargetPath(targetPath) {
    const raw = String(targetPath ?? "").trim();
    if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "";
    const [pathAndQuery, hash = ""] = raw.split("#", 2);
    const queryIndex = pathAndQuery.indexOf("?");
    let pathname = queryIndex >= 0 ? pathAndQuery.slice(0, queryIndex) : pathAndQuery;
    const query = queryIndex >= 0 ? pathAndQuery.slice(queryIndex) : "";

    if (window.CriasPermalinkCompat?.isLocalPreview) {
        const routeMap = new Map([
            ["/historia/", "historia.html"], ["/episodio/", "episodio.html"],
            ["/conta/", "conta.html"], ["/notificacoes/", "notificacoes.html"],
            ["/novidades/", "novidades.html"], ["/", "index.html"],
        ]);
        pathname = routeMap.get(pathname) || pathname.replace(/^\//, "");
        return `${location.origin}${getBasePath()}${pathname.replace(/^\//, "")}${query}${hash ? `#${hash}` : ""}`;
    }
    return `${location.origin}${getBasePath()}${pathname.replace(/^\//, "")}${query}${hash ? `#${hash}` : ""}`;
}

function buildNotificationCard(item) {
    const presentation = NOTIFICATION_PRESENTATION[item.type] || { icon: "🔔", label: "Notificação" };
    const article = document.createElement("article");
    article.className = `notification-card${item.read_at ? " is-read" : " is-unread"}`;
    article.dataset.notificationId = item.id;
    article.innerHTML = `
        <div class="notification-card-icon" aria-hidden="true">${presentation.icon}</div>
        <div class="notification-card-content">
            <div class="notification-card-heading">
                <span class="notification-category">${escapeHtml(presentation.label)}</span>
                <span class="notification-card-meta">
                    <time datetime="${escapeHtml(item.created_at)}">${escapeHtml(formatDate(item.created_at))}</time>
                    ${!item.read_at ? '<span class="notification-unread-dot" aria-label="Não lida" title="Não lida"></span>' : ""}
                </span>
            </div>
            <h2>${escapeHtml(item.title)}</h2>
            <p>${escapeHtml(item.body)}</p>
            <div class="notification-card-actions">
                ${item.target_path ? '<button class="text-link notification-open-button" type="button">Abrir conteúdo</button>' : ""}
                ${!item.read_at ? '<button class="text-link notification-read-button" type="button">Marcar como lida</button>' : ""}
                <button class="text-link notification-delete-button" type="button">Excluir</button>
            </div>
        </div>
    `;

    article.querySelector(".notification-open-button")?.addEventListener("click", async () => {
        try {
            if (!item.read_at) await markNotificationRead(item.id);
            const destination = resolveTargetPath(item.target_path);
            if (destination) location.assign(destination);
            else setMessage("O destino desta notificação não está disponível.", "error");
        } catch (error) {
            console.error("[Notifications] Falha ao abrir notificação:", error);
            setMessage("Não foi possível abrir esta notificação. Tente novamente.", "error");
        }
    });

    article.querySelector(".notification-read-button")?.addEventListener("click", async () => {
        const button = article.querySelector(".notification-read-button");
        button.disabled = true;
        try {
            await markNotificationRead(item.id);
            await loadNotifications({ reset: true });
        } catch (error) {
            button.disabled = false;
            setMessage("Não foi possível marcar a notificação como lida.", "error");
        }
    });

    article.querySelector(".notification-delete-button")?.addEventListener("click", async () => {
        const button = article.querySelector(".notification-delete-button");
        button.disabled = true;
        try {
            await deleteNotification(item.id);
            article.remove();
            if (!list.querySelector(".notification-card")) await loadNotifications({ reset: true });
            updateHeaderCount();
        } catch (error) {
            button.disabled = false;
            setMessage("Não foi possível excluir esta notificação.", "error");
        }
    });
    return article;
}

async function updateHeaderCount() {
    try {
        const result = await getUserNotifications({ limit: 100, unreadOnly: true });
        unreadCount.textContent = `${result.count} não lida(s)`;
        markAllButton.disabled = result.count === 0;
    } catch (error) {
        unreadCount.textContent = "";
    }
}

async function loadNotifications({ reset = false } = {}) {
    if (isLoading) return;
    isLoading = true;
    if (reset) {
        currentOffset = 0;
        totalCount = 0;
        list.replaceChildren();
    }
    loadMoreButton.disabled = true;
    loadMoreButton.hidden = true;
    empty.hidden = true;
    setMessage(reset ? "Carregando notificações…" : "Carregando mais notificações…");

    try {
        const result = await getUserNotifications({
            limit: PAGE_SIZE,
            offset: currentOffset,
            unreadOnly: currentFilter === "unread",
        });
        totalCount = result.count;
        for (const item of result.items) list.append(buildNotificationCard(item));
        currentOffset += result.items.length;
        empty.hidden = list.children.length > 0;
        empty.textContent = currentFilter === "unread"
            ? "Você não tem notificações não lidas."
            : "Ainda não há notificações por aqui.";
        loadMoreButton.hidden = currentOffset >= totalCount;
        loadMoreButton.disabled = false;
        setMessage("");
        await updateHeaderCount();
    } catch (error) {
        console.error("[Notifications] Falha ao carregar central:", error);
        setMessage("Não foi possível carregar suas notificações. Confira se a migração SQL foi aplicada no Supabase e tente novamente.", "error");
        loadMoreButton.disabled = false;
    } finally {
        isLoading = false;
    }
}

for (const button of filterButtons) {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.notificationFilter === "unread" ? "unread" : "all";
        filterButtons.forEach((item) => {
            const active = item === button;
            item.classList.toggle("active", active);
            item.setAttribute("aria-pressed", String(active));
        });
        void loadNotifications({ reset: true });
    });
}

markAllButton.addEventListener("click", async () => {
    markAllButton.disabled = true;
    try {
        await markAllNotificationsRead();
        await loadNotifications({ reset: true });
        setMessage("Todas as notificações foram marcadas como lidas.", "success");
    } catch (error) {
        console.error("[Notifications] Falha ao marcar todas como lidas:", error);
        setMessage("Não foi possível atualizar as notificações.", "error");
        markAllButton.disabled = false;
    }
});

loadMoreButton.addEventListener("click", () => void loadNotifications());

async function initialize() {
    try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        user = data?.user || null;
    } catch (error) {
        console.warn("[Notifications] Não foi possível consultar a sessão:", error);
    }

    if (!user) {
        signInPanel.hidden = false;
        document.querySelector("#notifications-content").hidden = true;
        return;
    }

    try {
        preferences = await getNotificationPreferences();
    } catch (error) {
        console.error("[Notifications] Preferências indisponíveis:", error);
        setMessage("Não foi possível carregar suas preferências. Confira a migração SQL do sistema de notificações.", "error");
        return;
    }

    if (!preferences.notifications_enabled || !preferences.site_enabled) {
        disabledPanel.hidden = false;
        document.querySelector("#notifications-content").hidden = true;
        return;
    }

    document.querySelector("#notifications-content").hidden = false;
    await loadNotifications({ reset: true });
    unsubscribe = subscribeToUserNotifications(user.id, () => void loadNotifications({ reset: true }));
}

window.addEventListener("pagehide", () => unsubscribe?.());
void initialize();
