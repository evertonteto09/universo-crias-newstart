import { setupTheme } from "../core/theme.js?v=20261107-tab-icons-1";
import { setupProfanityFilter } from "../core/profanity-filter.js?v=20261107-tab-icons-1";
import { escapeHtml, storyCoverSource, ratingStars } from "../core/utils.js";
import { renderDynamicInlineBlock, bindDynamicText } from "../core/dynamic-text.js?v=20261229-masked-links-strike-1";
import { mountEmojiPicker } from "../core/emoji-picker.js?v=20261221-emojis-inline-4";
import { renderReviewReactionControls } from "../core/reaction-ui.js?v=20261228-reactions-1";
import { getStoryAuthors } from "../core/story-authors.js?v=20261027-coauthor-2";
import { normalizeStoryGenres } from "../core/story-genres.js?v=20261028-story-genres-2";
import { getStoryCoverUrl } from "../services/storage.service.js?v=20261028-spoiler-news-images-1";
import {
    getPublicStoryUniverseBySlug,
    isCurrentUserUniverseManager,
} from "../services/story-universe.service.js?v=20261230-universe-reviews-2";
import {
    getPublishedStoryRatingSummaries,
    getPublishedUniverseReviews,
    submitUniverseReview,
} from "../services/review.service.js?v=20261230-universe-reviews-1";
import {
    getUniverseReviewReactionSummaries,
    setUniverseReviewLike,
    setUniverseReviewHeart,
} from "../services/reactions.service.js?v=20261230-universe-reviews-1";
import { getCurrentUser } from "../services/auth.service.js";
import { initCriasPresence } from "../services/crias-presence.service.js?v=20261107-universe-presence-1";
import { CRIAS_PRESENCE_LOGO_URL, getPresenceUniverseCoverUrl } from "../services/crias-presence-images.service.js?v=20261107-universe-presence-1";

setupTheme();
setupProfanityFilter();

const page = document.querySelector("#universe-page");
const slug = new URLSearchParams(window.location.search).get("slug");
const criasPresence = initCriasPresence({
    details: "Explorando um universo",
    state: "Universo dos Crias",
    pageContext: "universe",
});

let currentUniverse = null;
let currentUniverseReviews = [];
let currentUniverseManager = false;
let universeManagerCheckFailed = false;
let currentUniverseReviewsError = "";
let universeReviewEventsBound = false;

function relationshipLabel(type) {
    if (type === "main") return "OBRA PRINCIPAL";
    if (type === "spin_off") return "SPIN-OFF";
    return "HISTÓRIA COMPLEMENTAR";
}

function getAuthorLabel(story) {
    const authors = getStoryAuthors(story);
    return authors.map((author) => author.name).filter(Boolean).join(", ") || "Autor não informado";
}

function renderGenres(story) {
    const genres = normalizeStoryGenres(story?.genres);
    if (!genres.length) return "";
    return `<p class="universe-story-genres"><strong>Gêneros:</strong> ${escapeHtml(genres.join(", "))}</p>`;
}

function formatReviewDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(date);
}

function calculateReviewAverage(reviews) {
    if (!reviews.length) return 0;
    return reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length;
}

function renderNotFound() {
    page.innerHTML = `
        <section class="empty-state universe-not-found">
            <span class="eyebrow">UNIVERSO NÃO ENCONTRADO</span>
            <h1>Este universo não está disponível.</h1>
            <p class="muted">Ele pode ter sido removido ou ainda não possuir histórias publicadas.</p>
            <a class="primary-button" href="../?view=universes#universes-library-section">Voltar para universos</a>
        </section>
    `;
}

async function renderStoryCard(entry, index, summaries) {
    const story = entry.stories;
    const cover = await storyCoverSource(story, getStoryCoverUrl);
    const summary = summaries[String(story.id)] || { average: 0, count: 0 };
    return `
        <a class="universe-story-card" href="../historia/?slug=${encodeURIComponent(story.slug)}">
            <div class="universe-story-card-cover-wrap">
                <img class="universe-story-card-cover" src="${escapeHtml(cover)}" alt="Capa de ${escapeHtml(story.title)}" loading="lazy">
                <span class="universe-story-order">${String(index + 1).padStart(2, "0")}</span>
            </div>
            <div class="universe-story-card-body">
                <span class="universe-relationship-badge ${entry.relationship_type === "main" ? "is-main" : ""}">${relationshipLabel(entry.relationship_type)}</span>
                <h3>${escapeHtml(story.title)}</h3>
                <p class="universe-story-author">${getStoryAuthors(story).length > 1 ? "Autores:" : "por"} ${escapeHtml(getAuthorLabel(story))}</p>
                <p class="universe-story-description">${escapeHtml(story.description || "Sem descrição disponível.")}</p>
                ${renderGenres(story)}
                <div class="universe-story-rating">
                    ${ratingStars(summary.average)}
                    <strong>${summary.count ? `${summary.average.toFixed(1)}/10` : "Sem notas"}</strong>
                </div>
                <strong class="universe-story-open">Ler história →</strong>
            </div>
        </a>
    `;
}

async function renderUniverseReviewCards(reviews) {
    if (!reviews.length) {
        return `<article class="empty-card">Este universo ainda não recebeu avaliações. Seja a primeira pessoa a compartilhar sua opinião!</article>`;
    }

    let summaries = {};
    let user = null;
    try {
        summaries = await getUniverseReviewReactionSummaries(reviews.map((review) => review.id));
    } catch (error) {
        console.warn("[Universe reviews] Não foi possível carregar as reações.", error);
    }
    try {
        user = await getCurrentUser();
    } catch (error) {
        console.debug("[Universe reviews] Não foi possível identificar a sessão atual.", error);
    }

    return reviews.map((review) => `
        <article class="review-card universe-review-card">
            <div class="review-meta">
                <strong>${escapeHtml(review.reader_name)}</strong>
                <span class="review-rating-display" title="${Number(review.rating)}/10">
                    ${ratingStars(review.rating)} <strong>${Number(review.rating)}/10</strong>
                </span>
            </div>
            ${review.created_at ? `<p class="universe-review-date">${escapeHtml(formatReviewDate(review.created_at))}</p>` : ""}
            <p class="review-text">${renderDynamicInlineBlock(review.content)}</p>
            ${renderReviewReactionControls(review, summaries[String(review.id)] ?? {}, Boolean(user))}
        </article>
    `).join("");
}

async function renderUniverseReviewSection(reviews, manager) {
    const average = calculateReviewAverage(reviews);
    const formArea = universeManagerCheckFailed
        ? `
            <div class="owner-review-notice">
                <strong>Não foi possível confirmar as permissões deste universo.</strong>
                <p>Por segurança, o formulário de avaliação ficará temporariamente indisponível. Atualize a página para tentar novamente.</p>
            </div>
          `
        : manager
        ? `
            <div class="owner-review-notice">
                <strong>Você administra este universo.</strong>
                <p>Para manter as avaliações independentes, responsáveis e colaboradores do universo não podem avaliar o próprio universo. Vocês podem reconhecer as avaliações dos leitores com ❤️.</p>
            </div>
          `
        : `
            <form id="universe-review-form" class="review-form universe-review-form">
                <div class="universe-review-form-heading">
                    <strong>Deixe sua avaliação</strong>
                    <span>Conte o que você achou deste universo como um todo.</span>
                </div>
                <div class="review-rating-picker">
                    <span class="eyebrow">SUA NOTA</span>
                    <div class="star-picker" role="radiogroup" aria-label="Escolha uma nota de 1 a 10">
                        ${Array.from({ length: 10 }, (_, index) => 10 - index).map((value) => `
                            <input type="radio" id="universe-rating-${value}" name="universe-rating" value="${value}" ${value === 10 ? "checked" : ""} required>
                            <label for="universe-rating-${value}" title="${value}/10">★</label>
                        `).join("")}
                    </div>
                </div>
                <label>Seu nome
                    <input id="universe-review-reader-name" maxlength="80" required placeholder="Como podemos chamar você?">
                </label>
                <label>Sua avaliação
                    <textarea id="universe-review-content" maxlength="3000" rows="6" required placeholder="Conte o que achou deste universo..."></textarea>
                </label>
                <small class="field-help dynamic-format-help">Formatação: <code>**negrito**</code>, <code>*itálico*</code>, <code>__sublinhado__</code>, <code>~~riscado~~</code>, <code>||spoiler||</code> e <code>&#96;código&#96;</code>. Links: <code>[texto](https://exemplo.com)</code>.</small>
                <div id="universe-review-emoji-picker" class="emoji-picker-host"></div>
                <small class="field-help">Os emojis personalizados ficam salvos em formato compatível com o site e o aplicativo.</small>
                <button class="primary-button" type="submit">Publicar avaliação</button>
                <p id="universe-review-message" class="form-message" role="status" aria-live="polite"></p>
            </form>
          `;

    const cards = await renderUniverseReviewCards(reviews);
    return `
        <section class="review-section universe-review-section" aria-labelledby="universe-review-title">
            <div class="section-heading">
                <div><span class="eyebrow">FEEDBACK DA COMUNIDADE</span><h2 id="universe-review-title">Avaliações do universo</h2></div>
                <span class="muted">${reviews.length} ${reviews.length === 1 ? "avaliação" : "avaliações"}</span>
            </div>
            <div class="review-summary-large" id="universe-review-summary">
                <div>
                    <strong>${reviews.length ? `${average.toFixed(1)}/10` : "—/10"}</strong>
                    <span>${reviews.length ? ratingStars(average) : "☆☆☆☆☆"}</span>
                </div>
                <p class="muted">${reviews.length ? `${reviews.length} ${reviews.length === 1 ? "avaliação publicada" : "avaliações publicadas"}` : "Este universo ainda não recebeu avaliações"}</p>
            </div>
            ${currentUniverseReviewsError
                ? `<article class="empty-card universe-review-load-error">Não foi possível carregar as avaliações deste universo. Atualize a página e tente novamente.</article>`
                : `${formArea}<div id="universe-review-list" class="review-list">${cards}</div>`}
            <p class="form-message reaction-status" data-universe-review-status role="status" aria-live="polite"></p>
        </section>
    `;
}

function mountUniverseReviewEmojiPicker() {
    const textarea = page.querySelector("#universe-review-content");
    const host = page.querySelector("#universe-review-emoji-picker");
    if (textarea && host) {
        mountEmojiPicker({ textarea, host });
    }
}

function bindUniverseReviewInteractions() {
    if (universeReviewEventsBound) return;
    universeReviewEventsBound = true;

    page.addEventListener("submit", async (event) => {
        const form = event.target.closest("#universe-review-form");
        if (!form || !currentUniverse) return;
        event.preventDefault();

        const message = form.querySelector("#universe-review-message");
        const submitButton = form.querySelector('button[type="submit"]');
        const rating = Number(form.querySelector('input[name="universe-rating"]:checked')?.value);
        submitButton.disabled = true;
        message.className = "form-message";
        message.textContent = "Publicando avaliação...";

        try {
            await submitUniverseReview({
                universeId: currentUniverse.id,
                readerName: form.querySelector("#universe-review-reader-name").value,
                rating,
                content: form.querySelector("#universe-review-content").value,
            });
            currentUniverseReviews = await getPublishedUniverseReviews(currentUniverse.id);
            currentUniverseReviewsError = "";
            const section = page.querySelector(".universe-review-section");
            if (section) {
                section.outerHTML = await renderUniverseReviewSection(currentUniverseReviews, currentUniverseManager);
                bindDynamicText(page.querySelector(".universe-review-section"));
                mountUniverseReviewEmojiPicker();
            }
        } catch (error) {
            console.error("[Universe reviews] Não foi possível publicar a avaliação.", error);
            message.className = "form-message error";
            message.textContent = error?.message || "Não foi possível publicar sua avaliação.";
            submitButton.disabled = false;
        }
    });

    page.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-review-reaction]");
        if (!button || !button.closest(".universe-review-section") || button.disabled || button.dataset.pending === "true") return;
        button.dataset.pending = "true";
        button.disabled = true;

        const reviewId = button.dataset.reviewId;
        const kind = button.dataset.reviewReaction;
        const active = button.getAttribute("aria-pressed") !== "true";
        const status = page.querySelector("[data-universe-review-status]");

        try {
            if (kind === "heart") await setUniverseReviewHeart(reviewId, active);
            else await setUniverseReviewLike(reviewId, active);
            currentUniverseReviews = await getPublishedUniverseReviews(currentUniverse.id);
            const list = page.querySelector("#universe-review-list");
            if (list) {
                list.innerHTML = await renderUniverseReviewCards(currentUniverseReviews);
                bindDynamicText(list);
            }
            if (status) status.textContent = kind === "heart"
                ? (active ? "Coração enviado ao leitor!" : "Coração removido.")
                : (active ? "Avaliação curtida!" : "Curtida removida.");
        } catch (error) {
            console.error("[Universe reviews] Não foi possível registrar a reação.", error);
            if (status) status.textContent = error?.message || "Não foi possível registrar sua reação.";
            button.disabled = false;
            delete button.dataset.pending;
        }
    });
}

async function load() {
    if (!slug) {
        renderNotFound();
        return;
    }

    try {
        const universe = await getPublicStoryUniverseBySlug(slug);
        if (!universe) {
            renderNotFound();
            return;
        }
        currentUniverse = universe;
        document.title = `${universe.name} | Histórias dos Crias`;

        let presenceCoverUrl = null;
        try {
            presenceCoverUrl = await getPresenceUniverseCoverUrl(universe);
        } catch (presenceImageError) {
            console.warn("Não foi possível preparar a capa do universo para o Crias Presence.", presenceImageError);
        }

        const publicUniverseUrl = new URL(`./?slug=${encodeURIComponent(universe.slug)}`, window.location.href);
        criasPresence.update({
            details: "Explorando um universo",
            state: universe.name || "Universo dos Crias",
            universeTitle: universe.name || "",
            pageContext: "universe",
            largeImageUrl: presenceCoverUrl || undefined,
            largeImageText: presenceCoverUrl ? `Capa do universo: ${universe.name}` : "Universo dos Crias",
            smallImageUrl: CRIAS_PRESENCE_LOGO_URL,
            smallImageText: "Universo dos Crias",
            currentPageUrl: publicUniverseUrl.href,
            currentPageButtonLabel: "Ver universo",
        });

        const mainStory = universe.main_story;
        let cover = universe.cover_display_url;
        if (!cover && mainStory) cover = await storyCoverSource(mainStory, getStoryCoverUrl);
        cover ||= "../assets/img/default-story-cover.svg";

        let summaries = {};
        try {
            summaries = await getPublishedStoryRatingSummaries(universe.stories.map((entry) => entry.story_id));
        } catch (error) {
            console.warn("Não foi possível carregar as médias das histórias do universo.", error);
        }

        const [reviewsResult, managerResult] = await Promise.allSettled([
            getPublishedUniverseReviews(universe.id),
            isCurrentUserUniverseManager(universe),
        ]);
        currentUniverseReviews = reviewsResult.status === "fulfilled" ? reviewsResult.value : [];
        currentUniverseReviewsError = reviewsResult.status === "rejected" ? (reviewsResult.reason?.message || "Falha ao carregar avaliações") : "";
        currentUniverseManager = managerResult.status === "fulfilled" ? managerResult.value : false;
        universeManagerCheckFailed = managerResult.status === "rejected";
        if (reviewsResult.status === "rejected") console.warn("Não foi possível carregar as avaliações deste universo.", reviewsResult.reason);
        if (managerResult.status === "rejected") console.warn("Não foi possível verificar as permissões do universo; o formulário foi ocultado por segurança.", managerResult.reason);

        const cards = await Promise.all(universe.stories.map((entry, index) => renderStoryCard(entry, index, summaries)));
        page.innerHTML = `
            <nav class="universe-breadcrumb" aria-label="Você está em">
                <a href="../?view=universes#universes-library-section">Universos</a>
                <span aria-hidden="true">/</span>
                <span>${escapeHtml(universe.name)}</span>
            </nav>

            <section class="universe-public-hero">
                <div class="universe-public-cover-wrap">
                    <img class="universe-public-cover" src="${escapeHtml(cover)}" alt="Capa do universo ${escapeHtml(universe.name)}">
                </div>
                <div class="universe-public-copy">
                    <span class="eyebrow">UNIVERSO COMPARTILHADO</span>
                    <h1>${escapeHtml(universe.name)}</h1>
                    <p>${escapeHtml(universe.description || "Histórias que compartilham o mesmo mundo.")}</p>
                    <div class="universe-public-meta">
                        <span>${universe.stories.length} ${universe.stories.length === 1 ? "história publicada" : "histórias publicadas"}</span>
                        ${mainStory ? `<span>Obra principal: <strong>${escapeHtml(mainStory.title)}</strong></span>` : ""}
                    </div>
                </div>
            </section>

            ${await renderUniverseReviewSection(currentUniverseReviews, currentUniverseManager)}

            <section class="universe-public-stories" aria-labelledby="universe-stories-title">
                <div class="section-heading">
                    <div><span class="eyebrow">ORDEM DE LEITURA</span><h2 id="universe-stories-title">Histórias deste universo</h2></div>
                    <span class="muted">${universe.stories.length} ${universe.stories.length === 1 ? "obra" : "obras"}</span>
                </div>
                <p class="universe-reading-hint">As histórias estão organizadas na ordem recomendada pelo escritor.</p>
                <div class="universe-public-story-grid">${cards.join("")}</div>
            </section>
        `;

        bindDynamicText(page);
        mountUniverseReviewEmojiPicker();
        bindUniverseReviewInteractions();
    } catch (error) {
        console.error("Não foi possível carregar este universo.", error);
        page.innerHTML = `
            <article class="error-card">
                <h1>Não foi possível carregar o universo.</h1>
                <p class="muted">Verifique sua conexão e tente novamente.</p>
                <a href="../?view=universes#universes-library-section">Voltar para universos</a>
            </article>
        `;
    }
}

load();
