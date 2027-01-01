import { escapeHtml } from "./utils.js";

export function renderReviewReactionControls(review, summary = {}, isAuthenticated = false) {
    const reviewId = escapeHtml(String(review?.id ?? ""));
    const likeCount = Math.max(0, Number(summary.likeCount ?? 0));
    const heartCount = Math.max(0, Number(summary.heartCount ?? 0));
    const liked = Boolean(summary.likedByMe);
    const hearted = Boolean(summary.heartedByMe);

    const likeButton = `
        <button
            type="button"
            class="reaction-button${liked ? " is-active" : ""}"
            data-review-reaction="like"
            data-review-id="${reviewId}"
            aria-pressed="${liked ? "true" : "false"}"
            aria-label="${liked ? "Remover curtida" : "Curtir avaliação"}"
            title="${isAuthenticated ? (liked ? "Remover curtida" : "Curtir avaliação") : "Entre na sua conta para curtir"}"
            ${isAuthenticated ? "" : "disabled"}
        >
            <span class="reaction-icon" aria-hidden="true">👍</span>
            <span>Curtir</span>
            <strong>${likeCount}</strong>
        </button>
    `;

    let heartControl = "";
    if (summary.canHeart) {
        heartControl = `
            <button
                type="button"
                class="reaction-button reaction-button-heart${hearted ? " is-active" : ""}"
                data-review-reaction="heart"
                data-review-id="${reviewId}"
                aria-pressed="${hearted ? "true" : "false"}"
                aria-label="${hearted ? "Retirar coração" : "Dar coração"}"
                title="${hearted ? "Retirar seu coração" : "Demonstrar reconhecimento ao leitor"}"
            >
                <span class="reaction-icon" aria-hidden="true">❤️</span>
                <span>Coração</span>
                <strong>${heartCount}</strong>
            </button>
        `;
    } else if (heartCount > 0) {
        heartControl = `
            <span class="reaction-count reaction-count-heart" title="Corações dos autores">
                <span aria-hidden="true">❤️</span>
                <strong>${heartCount}</strong>
            </span>
        `;
    }

    return `<div class="reaction-toolbar review-reaction-toolbar">${likeButton}${heartControl}</div>`;
}

export function renderStoryNewsLikeControl(news, summary = {}, isAuthenticated = false) {
    const newsId = escapeHtml(String(news?.id ?? ""));
    const likeCount = Math.max(0, Number(summary.likeCount ?? 0));
    const liked = Boolean(summary.likedByMe);

    return `
        <div class="reaction-toolbar story-news-reaction-toolbar">
            <button
                type="button"
                class="reaction-button${liked ? " is-active" : ""}"
                data-story-news-like="true"
                data-news-id="${newsId}"
                aria-pressed="${liked ? "true" : "false"}"
                aria-label="${liked ? "Remover curtida" : "Curtir notícia"}"
                title="${isAuthenticated ? (liked ? "Remover curtida" : "Curtir notícia") : "Entre na sua conta para curtir"}"
                ${isAuthenticated ? "" : "disabled"}
            >
                <span class="reaction-icon" aria-hidden="true">👍</span>
                <span>Curtir</span>
                <strong>${likeCount}</strong>
            </button>
        </div>
    `;
}
