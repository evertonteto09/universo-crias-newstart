import { supabase } from "../core/supabase.js";
import { getCurrentUserIdentities } from "../services/auth.service.js?v=20261230-dual-discord-1";

const messageElement = document.querySelector("#discord-callback-message");
const returnLink = document.querySelector("#discord-callback-return");

const PENDING_KEY = "hdc-discord-link-pending";
const OAUTH_RESULT_KEY = "hdc-discord-link-oauth-result";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function safeReadJson(storage, key) {
    try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function normalizedFailure(snapshot) {
    const code = String(snapshot?.errorCode || snapshot?.error || "").toLowerCase();
    const description = String(snapshot?.errorDescription || "").toLowerCase();
    const combined = `${code} ${description}`;

    if (combined.includes("identity_already_exists") || combined.includes("identity already exists")) {
        return "identity_already_exists";
    }
    if (combined.includes("manual_linking_disabled") || combined.includes("manual linking is disabled")) {
        return "manual_linking_disabled";
    }
    if (combined.includes("access_denied") || combined.includes("user denied") || combined.includes("cancelled")) {
        return "authorization_denied";
    }
    if (
        combined.includes("pkce") ||
        combined.includes("code verifier") ||
        combined.includes("flow_state") ||
        combined.includes("flow state") ||
        combined.includes("invalid_grant") ||
        combined.includes("expired")
    ) {
        return "pkce_failed";
    }
    if (snapshot?.error || snapshot?.errorCode || snapshot?.errorDescription) {
        return "oauth_error";
    }
    return null;
}

function goToDashboard(result, reason = "") {
    localStorage.removeItem(PENDING_KEY);
    sessionStorage.removeItem(OAUTH_RESULT_KEY);

    const destination = new URL("./", window.location.href);
    destination.searchParams.set("discord-link-result", result);
    if (reason) destination.searchParams.set("reason", reason);
    window.location.replace(destination.href);
}

async function finishLinking() {
    messageElement.textContent = "Validando o retorno do Discord…";

    const oauthResult = safeReadJson(sessionStorage, OAUTH_RESULT_KEY);
    const oauthFailure = normalizedFailure(oauthResult);
    if (oauthFailure) {
        goToDashboard("error", oauthFailure);
        return;
    }

    const pending = safeReadJson(localStorage, PENDING_KEY);
    const maxAgeMs = 15 * 60 * 1000;
    if (!pending?.userId || !pending?.startedAt || Date.now() - pending.startedAt > maxAgeMs) {
        goToDashboard("error", "pending_missing");
        return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
        console.warn("[Discord callback] Supabase não concluiu a sessão OAuth:", sessionError);
        goToDashboard("error", "pkce_failed");
        return;
    }

    const user = sessionData?.session?.user;
    if (!user) {
        goToDashboard("error", "session_missing");
        return;
    }

    if (user.id !== pending.userId) {
        goToDashboard("error", "session_changed");
        return;
    }

    const originalDiscordIds = new Set(
        Array.isArray(pending.discordIdentityIds)
            ? pending.discordIdentityIds.map((id) => String(id))
            : [],
    );
    const originalDiscordCount = Number.isFinite(Number(pending.discordCount))
        ? Number(pending.discordCount)
        : null;

    let lastError = null;
    let latestDiscordIdentities = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
            const identities = await getCurrentUserIdentities();
            latestDiscordIdentities = identities.filter((identity) => identity?.provider === "discord");

            const addedIdentity = originalDiscordCount === null
                ? latestDiscordIdentities.length > 0
                : latestDiscordIdentities.some((identity) => !originalDiscordIds.has(String(identity.id)))
                    && latestDiscordIdentities.length > originalDiscordCount;

            if (addedIdentity && latestDiscordIdentities.length <= 2) {
                goToDashboard("success");
                return;
            }
        } catch (error) {
            lastError = error;
            console.warn("[Discord callback] A identidade ainda não pôde ser consultada:", error);
        }

        if (attempt < 4) await delay(700);
    }

    if (lastError) {
        console.warn("[Discord callback] Não foi possível confirmar a identidade após novas tentativas.");
    }
    if (originalDiscordCount !== null && latestDiscordIdentities.length <= originalDiscordCount) {
        goToDashboard("error", "identity_already_exists");
        return;
    }
    if (latestDiscordIdentities.length > 2) {
        goToDashboard("error", "discord_identity_limit_reached");
        return;
    }
    goToDashboard("error", "not_confirmed");
}

finishLinking().catch((error) => {
    console.error("[Discord callback] Falha ao concluir o vínculo:", error);
    messageElement.textContent = "Não foi possível confirmar o vínculo agora. Você pode voltar ao portal e tentar novamente.";
    returnLink.hidden = false;
    localStorage.removeItem(PENDING_KEY);
    sessionStorage.removeItem(OAUTH_RESULT_KEY);
});