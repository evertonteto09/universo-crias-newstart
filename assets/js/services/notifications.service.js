import { supabase } from "../core/supabase.js";

export const NOTIFICATION_PREFERENCE_DEFAULTS = Object.freeze({
    notifications_enabled: true,
    site_enabled: true,
    mobile_enabled: true,
    web_push_enabled: false,
    new_chapters_enabled: true,
    new_story_news_enabled: true,
    new_stories_enabled: true,
    premiere_reminders_enabled: true,
    review_likes_enabled: true,
    review_hearts_enabled: true,
    new_reviews_enabled: true,
    premiere_finished_enabled: true,
    discord_link_reminder_enabled: true,
});

const PREFERENCE_KEYS = Object.keys(NOTIFICATION_PREFERENCE_DEFAULTS);

function normalizePreferences(value = {}) {
    return Object.fromEntries(PREFERENCE_KEYS.map((key) => [
        key,
        typeof value?.[key] === "boolean" ? value[key] : NOTIFICATION_PREFERENCE_DEFAULTS[key],
    ]));
}

export async function getNotificationPreferences() {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    const user = userData?.user;
    if (!user) return null;

    const { data, error } = await supabase
        .from("notification_preferences")
        .select(PREFERENCE_KEYS.join(", "))
        .eq("user_id", user.id)
        .maybeSingle();
    if (error) throw error;
    if (data) return normalizePreferences(data);

    const { data: inserted, error: insertError } = await supabase
        .from("notification_preferences")
        .insert({ user_id: user.id })
        .select(PREFERENCE_KEYS.join(", "))
        .single();
    if (insertError) {
        // Outra aba/dispositivo pode ter criado as preferências ao mesmo tempo.
        const { data: retryData, error: retryError } = await supabase
            .from("notification_preferences")
            .select(PREFERENCE_KEYS.join(", "))
            .eq("user_id", user.id)
            .maybeSingle();
        if (retryError) throw retryError;
        if (!retryData) throw insertError;
        return normalizePreferences(retryData);
    }
    return normalizePreferences(inserted);
}

export async function saveNotificationPreferencePatch(patch = {}) {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    const user = userData?.user;
    if (!user) throw new Error("Entre na sua conta para salvar as preferências de notificações.");

    const current = await getNotificationPreferences();
    if (!current) throw new Error("Não foi possível carregar suas preferências de notificações.");

    const allowed = {};
    for (const key of PREFERENCE_KEYS) {
        if (Object.hasOwn(patch, key) && typeof patch[key] === "boolean") {
            allowed[key] = patch[key];
        }
    }
    if (!Object.keys(allowed).length) return current;

    const next = { ...current, ...allowed };
    const { data, error } = await supabase
        .from("notification_preferences")
        .upsert({ user_id: user.id, ...next, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
        .select(PREFERENCE_KEYS.join(", "))
        .single();
    if (error) throw error;
    const normalized = normalizePreferences(data);
    window.dispatchEvent(new CustomEvent("crias-notification-preferences-updated", {
        detail: { preferences: normalized },
    }));
    return normalized;
}

export async function getUserNotifications({ limit = 50, offset = 0, unreadOnly = false } = {}) {
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const safeOffset = Math.max(0, Number(offset) || 0);
    let query = supabase
        .from("user_notifications")
        .select("id, type, title, body, target_path, metadata, created_at, read_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(safeOffset, safeOffset + safeLimit - 1);
    if (unreadOnly) query = query.is("read_at", null);

    const { data, error, count } = await query;
    if (error) throw error;
    return { items: data ?? [], count: Number(count ?? 0) };
}

export async function getUnreadNotificationCount() {
    const { count, error } = await supabase
        .from("user_notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);
    if (error) throw error;
    return Number(count ?? 0);
}

export async function markNotificationRead(notificationId) {
    const { error } = await supabase.rpc("mark_user_notification_read", {
        p_notification_id: notificationId,
    });
    if (error) throw error;
}

export async function markAllNotificationsRead() {
    const { error } = await supabase.rpc("mark_all_user_notifications_read");
    if (error) throw error;
}

export async function deleteNotification(notificationId) {
    const { error } = await supabase.rpc("delete_user_notification", {
        p_notification_id: notificationId,
    });
    if (error) throw error;
}

let realtimeSubscriptionSequence = 0;

function createUniqueNotificationChannelTopic(userId) {
    // A página de notificações e o sino global podem observar a mesma tabela
    // simultaneamente. Cada observador precisa de um tópico próprio: o Realtime
    // não permite registrar novos callbacks em um canal que já foi inscrito.
    const randomId = globalThis.crypto?.randomUUID?.().replaceAll("-", "");
    const fallbackId = `${Date.now().toString(36)}-${(++realtimeSubscriptionSequence).toString(36)}`;
    return `user-notifications-${userId}-${randomId || fallbackId}`;
}

export function subscribeToUserNotifications(userId, onChange) {
    if (!userId || typeof onChange !== "function") return () => {};

    const channel = supabase
        .channel(createUniqueNotificationChannelTopic(userId))
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "user_notifications",
            filter: `user_id=eq.${userId}`,
        }, onChange)
        .subscribe();

    let removed = false;
    return () => {
        if (removed) return;
        removed = true;
        void supabase.removeChannel(channel);
    };
}

export const NOTIFICATION_PRESENTATION = Object.freeze({
    new_story: { icon: "✨", label: "Nova história" },
    new_chapter: { icon: "📖", label: "Novo episódio" },
    new_story_news: { icon: "📰", label: "Nova notícia" },
    premiere_reminder: { icon: "⏰", label: "Lembrete de estreia" },
    review_like: { icon: "👍", label: "Curtida recebida" },
    review_heart: { icon: "❤️", label: "Coração do autor" },
    new_review: { icon: "⭐", label: "Nova avaliação" },
    premiere_ended: { icon: "🎉", label: "Estreia concluída" },
    discord_link_reminder: { icon: "🔗", label: "Vincule o Discord" },
});
