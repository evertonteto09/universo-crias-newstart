import { supabase } from "../core/supabase.js";

function normalizeIds(values) {
    return [...new Set((values ?? [])
        .filter((value) => value !== null && value !== undefined)
        .map((value) => String(value).trim())
        .filter(Boolean))];
}

async function requireAuthenticatedUser() {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data?.user) {
        throw new Error("Entre na sua conta para reagir.");
    }
    return data.user;
}

export async function getReviewReactionSummaries(reviewIds) {
    const ids = normalizeIds(reviewIds);
    if (!ids.length) return {};

    const { data, error } = await supabase.rpc(
        "get_review_reaction_summaries",
        { p_review_ids: ids },
    );
    if (error) throw error;

    return Object.fromEntries((data ?? []).map((row) => [String(row.review_id), {
        likeCount: Number(row.like_count ?? 0),
        heartCount: Number(row.heart_count ?? 0),
        likedByMe: Boolean(row.liked_by_me),
        heartedByMe: Boolean(row.hearted_by_me),
        canHeart: Boolean(row.can_heart),
    }]));
}

export async function getStoryNewsReactionSummaries(newsIds) {
    const ids = normalizeIds(newsIds);
    if (!ids.length) return {};

    const { data, error } = await supabase.rpc(
        "get_story_news_reaction_summaries",
        { p_news_ids: ids },
    );
    if (error) throw error;

    return Object.fromEntries((data ?? []).map((row) => [String(row.news_id), {
        likeCount: Number(row.like_count ?? 0),
        likedByMe: Boolean(row.liked_by_me),
    }]));
}

async function setReaction({ table, idColumn, id, active }) {
    const user = await requireAuthenticatedUser();
    const payload = {
        [idColumn]: id,
        user_id: user.id,
    };

    if (active) {
        const { error } = await supabase.from(table).insert(payload);
        // A duplicate can happen when two rapid requests race; the desired
        // state is already present, so treat the unique constraint as success.
        if (error && error.code !== "23505") throw error;
        return;
    }

    const { error } = await supabase
        .from(table)
        .delete()
        .eq(idColumn, id)
        .eq("user_id", user.id);

    if (error) throw error;
}

export async function setReviewLike(reviewId, active) {
    return setReaction({
        table: "review_likes",
        idColumn: "review_id",
        id: reviewId,
        active: Boolean(active),
    });
}

export async function setReviewHeart(reviewId, active) {
    return setReaction({
        table: "review_hearts",
        idColumn: "review_id",
        id: reviewId,
        active: Boolean(active),
    });
}

export async function setStoryNewsLike(newsId, active) {
    return setReaction({
        table: "story_news_likes",
        idColumn: "news_id",
        id: newsId,
        active: Boolean(active),
    });
}


export async function getUniverseReviewReactionSummaries(reviewIds) {
    const ids = normalizeIds(reviewIds);
    if (!ids.length) return {};

    const { data, error } = await supabase.rpc(
        "get_universe_review_reaction_summaries",
        { p_review_ids: ids },
    );
    if (error) throw error;

    return Object.fromEntries((data ?? []).map((row) => [String(row.review_id), {
        likeCount: Number(row.like_count ?? 0),
        heartCount: Number(row.heart_count ?? 0),
        likedByMe: Boolean(row.liked_by_me),
        heartedByMe: Boolean(row.hearted_by_me),
        canHeart: Boolean(row.can_heart),
    }]));
}

export async function setUniverseReviewLike(reviewId, active) {
    return setReaction({
        table: "universe_review_likes",
        idColumn: "review_id",
        id: reviewId,
        active: Boolean(active),
    });
}

export async function setUniverseReviewHeart(reviewId, active) {
    return setReaction({
        table: "universe_review_hearts",
        idColumn: "review_id",
        id: reviewId,
        active: Boolean(active),
    });
}
