import { supabase } from "../core/supabase.js";
import { WEB_PUSH_VAPID_PUBLIC_KEY } from "../config.js?v=20261224-webpush-stage2-1";

// Resolve o diretório público do projeto a partir deste módulo. Isso mantém
// o funcionamento tanto em domínio raiz quanto no GitHub Pages com subpasta.
const PROJECT_BASE_URL = new URL("../../../", import.meta.url);
const SERVICE_WORKER_URL = new URL("service-worker.js", PROJECT_BASE_URL);

function decodeVapidPublicKey(value) {
    const normalized = String(value || "").trim();
    if (!normalized) throw new Error("A chave pública VAPID ainda não foi configurada.");

    const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
    const base64 = (normalized + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(base64);
    return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function getWebPushAvailability() {
    if (!window.isSecureContext) {
        return {
            available: false,
            message: "As notificações do navegador precisam de uma conexão segura (HTTPS).",
        };
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return {
            available: false,
            message: "Este navegador não oferece suporte completo a notificações Push.",
        };
    }

    if (!String(WEB_PUSH_VAPID_PUBLIC_KEY || "").trim()) {
        return {
            available: false,
            message: "O navegador é compatível. Falta configurar a chave pública VAPID para liberar a ativação.",
        };
    }

    if (Notification.permission === "denied") {
        return {
            available: true,
            permissionDenied: true,
            message: "A permissão foi bloqueada neste navegador. Altere a permissão de notificações do site nas configurações do navegador.",
        };
    }

    return {
        available: true,
        permissionDenied: false,
        message: "Ative para autorizar este navegador a receber notificações do Universo dos Crias.",
    };
}

async function requireAuthenticatedUser() {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data?.user) {
        throw new Error("Entre na sua conta para ativar as notificações do navegador.");
    }
    return data.user;
}

async function getProjectServiceWorkerRegistration() {
    const registration = await navigator.serviceWorker.getRegistration(PROJECT_BASE_URL.href);
    if (registration) return registration;

    return navigator.serviceWorker.register(SERVICE_WORKER_URL.href, {
        scope: PROJECT_BASE_URL.pathname,
        updateViaCache: "none",
    });
}

async function persistSubscription(subscription) {
    const serialized = subscription.toJSON();
    const endpoint = serialized?.endpoint || subscription.endpoint;
    const p256dh = serialized?.keys?.p256dh;
    const auth = serialized?.keys?.auth;

    if (!endpoint || !p256dh || !auth) {
        throw new Error("O navegador retornou uma inscrição Push incompleta.");
    }

    const expirationTime = subscription.expirationTime
        ? new Date(subscription.expirationTime).toISOString()
        : null;

    const { error } = await supabase.rpc("register_web_push_subscription", {
        p_endpoint: endpoint,
        p_p256dh: p256dh,
        p_auth: auth,
        p_expiration_time: expirationTime,
        p_user_agent: String(navigator.userAgent || "").slice(0, 500) || null,
    });
    if (error) throw error;

    return endpoint;
}

/**
 * Registra (ou atualiza) a inscrição deste navegador no Supabase.
 * requestPermission deve ser true somente durante uma ação explícita do usuário.
 */
export async function ensureWebPushSubscription({ requestPermission = false } = {}) {
    await requireAuthenticatedUser();

    const availability = getWebPushAvailability();
    if (!availability.available) throw new Error(availability.message);

    if (Notification.permission !== "granted") {
        if (Notification.permission === "default" && requestPermission) {
            const permission = await Notification.requestPermission();
            if (permission !== "granted") {
                throw new Error(permission === "denied"
                    ? "A permissão de notificações foi recusada. Você pode alterá-la nas configurações do navegador."
                    : "A autorização de notificações não foi concluída.");
            }
        } else {
            throw new Error("Este navegador ainda não autorizou notificações. Ative a opção novamente para solicitar a permissão.");
        }
    }

    const registration = await getProjectServiceWorkerRegistration();
    const readyRegistration = await navigator.serviceWorker.ready;
    const activeRegistration = readyRegistration.scope === registration.scope
        ? readyRegistration
        : registration;

    let subscription = await activeRegistration.pushManager.getSubscription();
    let createdHere = false;

    if (!subscription) {
        subscription = await activeRegistration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: decodeVapidPublicKey(WEB_PUSH_VAPID_PUBLIC_KEY),
        });
        createdHere = true;
    }

    try {
        const endpoint = await persistSubscription(subscription);
        return { registration: activeRegistration, subscription, endpoint };
    } catch (error) {
        // Não deixa uma inscrição recém-criada órfã caso o banco rejeite o registro.
        if (createdHere) {
            try {
                await subscription.unsubscribe();
            } catch (unsubscribeError) {
                console.warn("[Web Push] Não foi possível remover a inscrição após falha no Supabase:", unsubscribeError);
            }
        }
        throw error;
    }
}

/** Remove a inscrição deste navegador, mantendo a preferência da conta intacta. */
export async function removeCurrentWebPushSubscription() {
    let subscription = null;
    let endpoint = null;
    let databaseError = null;
    let browserError = null;

    try {
        const registration = await navigator.serviceWorker.getRegistration(PROJECT_BASE_URL.href);
        subscription = await registration?.pushManager?.getSubscription();
        endpoint = subscription?.endpoint || null;
    } catch (error) {
        browserError = error;
    }

    if (endpoint) {
        try {
            const { error } = await supabase.rpc("unregister_web_push_subscription", {
                p_endpoint: endpoint,
            });
            if (error) databaseError = error;
        } catch (error) {
            databaseError = error;
        }
    }

    if (subscription) {
        try {
            await subscription.unsubscribe();
        } catch (error) {
            browserError = error;
        }
    }

    if (databaseError) throw databaseError;
    if (browserError) throw browserError;
    return true;
}
