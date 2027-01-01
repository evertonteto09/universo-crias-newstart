import { setupTheme } from "../core/theme.js?v=20261107-tab-icons-1";
import { setStoryFavicon } from "../core/favicon.js?v=20261107-tab-icons-1";
import {
    setupProfanityFilter,
    filterProfanity,
} from "../core/profanity-filter.js?v=20261107-tab-icons-1";

import {
    escapeHtml,
    showMessage,
    ratingStars,
} from "../core/utils.js";

import {
    renderDynamicContent,
    renderDynamicInlineBlock,
    bindDynamicText,
} from "../core/dynamic-text.js?v=20261229-masked-links-strike-1";
import { mountEmojiPicker } from "../core/emoji-picker.js?v=20261110-emojis-inline-3";

import {
    getPublishedChapter,
} from "../services/chapter.service.js?v=20261107-episode-story-favicon-1";

import {
    getPublishedStoryBySlug,
} from "../services/story.service.js?v=20261107-tab-icons-1";

import {
    getPublicChapterPremiereStatus,
    estimateServerNowMs,
    formatPremiereCountdown,
    formatBrasiliaDate,
} from "../services/premiere.service.js?v=20261106-premiere-visual-refine-1";

import {
    getPublishedChapterReviews,
    submitReview,
} from "../services/review.service.js?v=20261228-reactions-1";
import {
    getReviewReactionSummaries,
    setReviewLike,
    setReviewHeart,
} from "../services/reactions.service.js?v=20261228-reactions-1";
import {
    renderReviewReactionControls,
} from "../core/reaction-ui.js?v=20261228-reactions-1";

import {
    getCurrentUser,
} from "../services/auth.service.js";

import {
    getMyWriterAccount,
} from "../services/writer.service.js";

import {
    initCriasPresence,
} from "../services/crias-presence.service.js?v=20261107-universe-presence-1";

import {
    CRIAS_PRESENCE_LOGO_URL,
    getPresenceStoryCoverUrl,
    getPresenceChapterImageUrl,
} from "../services/crias-presence-images.service.js?v=20261028-crias-presence-images-3";

import {
    setupReadingBookmarkUI,
} from "../services/reading-bookmark.service.js?v=20261106-reading-bookmark-cloud-1";

setupTheme();
setupProfanityFilter();

const criasPresence = initCriasPresence({
    details: "Lendo um episódio",
    state: "Universo dos Crias",
});

const page =
    document.querySelector("#chapter-page");

const params =
    new URLSearchParams(location.search);

const slug =
    params.get("slug");

const seasonNumber =
    Number(params.get("season"));

const episodeNumber =
    Number(params.get("episode"));

let currentStory = null;
let currentSeason = null;
let currentChapter = null;
let publishedChapters = [];
let refreshReadingBookmarkUI = () => {};

async function renderContent(content) {
    const source = String(content ?? "");
    return renderDynamicContent(
        filterProfanity(source),
        source,
        { episodeCover: true },
    );
}

function notFound() {
    page.innerHTML = `
        <section class="empty-state">
            <span class="eyebrow">
                LEITURA
            </span>

            <h1>
                Episódio não encontrado
            </h1>

            <a
                class="primary-button"
                href="../"
            >
                Voltar
            </a>
        </section>
    `;
}

function chapterHref(item) {
    return `
        ../episodio/?slug=${encodeURIComponent(
            currentStory.slug
        )}&season=${item.season_number}&episode=${item.number}
    `;
}

function renderNavigation() {
    const index =
        publishedChapters.findIndex(
            (item) =>
                item.id ===
                currentChapter.id
        );

    const previous =
        index > 0
            ? publishedChapters[index - 1]
            : null;

    const next =
        index >= 0 &&
        index <
            publishedChapters.length - 1
            ? publishedChapters[index + 1]
            : null;

    return `
        <nav
            class="chapter-navigation"
            aria-label="Navegação entre episódios"
        >
            ${
                previous
                    ? `
                        <a
                            class="chapter-nav-button"
                            href="${chapterHref(previous)}"
                        >
                            <span>← Anterior</span>
                            <strong>
                                ${
                                    previous.number === 0
                                        ? "Piloto"
                                        : `Episódio ${previous.number}`
                                }
                            </strong>
                            <small>
                                ${escapeHtml(
                                    previous.title
                                )}
                            </small>
                        </a>
                      `
                    : `
                        <span
                            class="chapter-nav-button disabled"
                            aria-disabled="true"
                        >
                            <span>← Anterior</span>
                            <strong>Início</strong>
                            <small>Este é o primeiro episódio publicado.</small>
                        </span>
                      `
            }

            <a
                class="chapter-nav-center"
                href="../historia/?slug=${encodeURIComponent(
                    currentStory.slug
                )}"
            >
                Episódios
            </a>

            ${
                next
                    ? `
                        <a
                            class="chapter-nav-button align-right"
                            href="${chapterHref(next)}"
                        >
                            <span>Próximo →</span>
                            <strong>
                                ${
                                    next.number === 0
                                        ? "Piloto"
                                        : `Episódio ${next.number}`
                                }
                            </strong>
                            <small>
                                ${escapeHtml(
                                    next.title
                                )}
                            </small>
                        </a>
                      `
                    : `
                        <span
                            class="chapter-nav-button align-right disabled"
                            aria-disabled="true"
                        >
                            <span>Próximo →</span>
                            <strong>Fim</strong>
                            <small>Você chegou ao último episódio publicado.</small>
                        </span>
                      `
            }
        </nav>
    `;
}

async function loadReviews() {
    const reviewList =
        document.querySelector(
            "#review-list"
        );

    if (!reviewList) return;

    const reviews =
        await getPublishedChapterReviews(
            currentChapter.id,
        );

    const ratingSummary = document.querySelector("#chapter-rating-summary");
    if (ratingSummary) {
        const average = reviews.length
            ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
            : 0;
        ratingSummary.innerHTML = `
            <span>${ratingStars(average)}</span>
            <span class="muted">${reviews.length ? `${average.toFixed(1)}/10 · ${reviews.length} avaliações` : "Ainda sem avaliações"}</span>
        `;
    }

    let reactionSummaries = {};
    let currentUser = null;
    if (reviews.length) {
        try {
            reactionSummaries = await getReviewReactionSummaries(reviews.map((review) => review.id));
        } catch (error) {
            console.warn("[Chapter review reactions] Não foi possível carregar as reações.", error);
        }
        try {
            currentUser = await getCurrentUser();
        } catch (error) {
            console.debug("[Chapter review reactions] Não foi possível identificar a sessão atual.", error);
        }
    }

    reviewList.innerHTML =
        reviews.length
            ? reviews
                .map((review) => `
                    <article class="review-card">
                        <div class="review-meta">
                            <strong>${escapeHtml(review.reader_name)}</strong>
                            <span class="review-rating-display" title="${review.rating}/10">
                                ${ratingStars(review.rating)}
                                <strong>${Number(review.rating)}/10</strong>
                            </span>
                        </div>
                        <p class="review-text">${renderDynamicInlineBlock(review.content)}</p>
                        ${renderReviewReactionControls(
                            review,
                            reactionSummaries[String(review.id)] ?? {},
                            Boolean(currentUser),
                        )}
                    </article>
                `)
                .join("")
            : `
                <article class="empty-card">
                    Ainda não há avaliações neste episódio.
                </article>
              `;

    bindDynamicText(reviewList);

    if (reviewList.dataset.reactionHandlerBound !== "true") {
        reviewList.dataset.reactionHandlerBound = "true";
        reviewList.addEventListener("click", async (event) => {
            const button = event.target.closest("[data-review-reaction]");
            if (!button || button.disabled || button.dataset.pending === "true") return;

            button.dataset.pending = "true";
            button.disabled = true;
            const reviewId = button.dataset.reviewId;
            const kind = button.dataset.reviewReaction;
            const shouldActivate = button.getAttribute("aria-pressed") !== "true";
            const status = document.querySelector("[data-review-reaction-status]");

            try {
                if (kind === "heart") await setReviewHeart(reviewId, shouldActivate);
                else await setReviewLike(reviewId, shouldActivate);

                await loadReviews();
                const feedback = document.querySelector("[data-review-reaction-status]");
                if (feedback) feedback.textContent = kind === "heart"
                    ? (shouldActivate ? "Coração enviado ao leitor!" : "Coração removido.")
                    : (shouldActivate ? "Avaliação curtida!" : "Curtida removida.");
            } catch (error) {
                console.error("[Chapter review reaction]", error);
                if (status) status.textContent = error.message || "Não foi possível registrar sua reação.";
                button.disabled = false;
                delete button.dataset.pending;
            }
        });
    }
}

function bindReviewForm() {
    const reviewForm =
        document.querySelector(
            "#review-form"
        );

    if (!reviewForm) return;

    mountEmojiPicker({
        textarea: reviewForm.querySelector("#reader-content"),
        host: reviewForm.querySelector("#chapter-review-emoji-picker"),
    });

    const message =
        document.querySelector(
            "#review-message"
        );

    reviewForm.addEventListener(
        "submit",
        async (event) => {
            event.preventDefault();

            showMessage(
                message,
                "Enviando avaliação..."
            );

            try {
                await submitReview({
                    storyId:
                        currentStory.id,
                    chapterId:
                        currentChapter.id,
                    readerName:
                        document.querySelector(
                            "#reader-name"
                        ).value,
                    rating:
                        Number(
                            reviewForm.querySelector(
                                'input[name="chapter-rating"]:checked'
                            )?.value,
                        ),
                    content:
                        document.querySelector(
                            "#reader-content"
                        ).value,
                });

                reviewForm.reset();

                showMessage(
                    message,
                    "Avaliação publicada!",
                    "success",
                );

                await loadReviews();
            } catch (error) {
                console.error(error);

                showMessage(
                    message,
                    error.message ||
                        "Não foi possível enviar a avaliação.",
                    "error",
                );
            }
        },
    );
}

function syncEpisodeHeaderCover() {
    const header = document.querySelector(".reader-header");
    const contentRoot = document.querySelector("#chapter-content-rendered");

    if (!header || !contentRoot || !currentChapter) return;

    const rawContent = String(currentChapter.content ?? "").replaceAll("\r\n", "\n");
    const firstNonEmptyLine = rawContent
        .split("\n")
        .find((line) => line.trim().length > 0) ?? "";
    const startsWithImage = /^\s*\[\[image:[^\]\n|]+(?:\|[^\]\n]*)?\]\]\s*$/i.test(firstNonEmptyLine);

    const existingBackdrop = header.querySelector(".reader-header-cover");

    if (!startsWithImage) {
        existingBackdrop?.remove();
        header.classList.remove("has-episode-cover");
        return;
    }

    const firstBlock = contentRoot.firstElementChild;
    const imageFigure = firstBlock?.matches(".dynamic-scene-image")
        ? firstBlock
        : null;
    const originalImage = imageFigure?.querySelector("img") ?? null;
    const imageSource = originalImage?.currentSrc || originalImage?.src;

    if (!originalImage || !imageSource) {
        existingBackdrop?.remove();
        header.classList.remove("has-episode-cover");
        return;
    }

    let safeImageUrl;
    try {
        const parsedUrl = new URL(imageSource, location.href);
        if (!/^https?:$/i.test(parsedUrl.protocol)) {
            existingBackdrop?.remove();
            header.classList.remove("has-episode-cover");
            return;
        }
        safeImageUrl = parsedUrl.href;
    } catch {
        existingBackdrop?.remove();
        header.classList.remove("has-episode-cover");
        return;
    }

    if (existingBackdrop && existingBackdrop.src === safeImageUrl) {
        header.classList.add("has-episode-cover");
        return;
    }

    existingBackdrop?.remove();

    const backdropImage = originalImage.cloneNode(false);
    backdropImage.className = "reader-header-cover";
    backdropImage.src = safeImageUrl;
    backdropImage.removeAttribute("srcset");
    backdropImage.removeAttribute("sizes");
    backdropImage.alt = "";
    backdropImage.setAttribute("aria-hidden", "true");
    backdropImage.decoding = "async";
    backdropImage.loading = "eager";

    backdropImage.addEventListener("error", () => {
        backdropImage.remove();
        header.classList.remove("has-episode-cover");
    }, { once: true });

    header.prepend(backdropImage);
    header.classList.add("has-episode-cover");
}

async function isCurrentUserStoryOwner() {
    try {
        const user = await getCurrentUser();
        if (!user || !currentStory) return false;

        const writer = await getMyWriterAccount();
        return Boolean(
            writer && writer.writer_id === currentStory.writer_id
        );
    } catch (error) {
        console.debug("[Own episode review check]", error);
        return false;
    }
}

async function renderPage() {
    const renderedContent =
        await renderContent(
            currentChapter.content,
        );

    const isOwnStory = await isCurrentUserStoryOwner();
    const reviewFormArea = isOwnStory
        ? `
            <div class="owner-review-notice">
                <strong>Você é o escritor desta obra.</strong>
                <p>
                    A avaliação dos episódios da própria obra não está
                    disponível no Portal do Escritor.
                </p>
            </div>
          `
        : `
            <form
                id="review-form"
                class="review-form"
            >
                <label>
                    Seu nome
                    <input
                        id="reader-name"
                        maxlength="80"
                        required
                    >
                </label>

                <div class="review-rating-picker">
                    <span class="eyebrow">SUA NOTA</span>
                    <div
                        class="star-picker"
                        role="radiogroup"
                        aria-label="Escolha uma nota de 1 a 10 estrelas"
                    >
                        ${Array.from({ length: 10 }, (_, index) => 10 - index).map((value) => `
                            <input
                                type="radio"
                                id="chapter-rating-${value}"
                                name="chapter-rating"
                                value="${value}"
                                required
                            >
                            <label for="chapter-rating-${value}" title="${value}/10">★</label>
                        `).join("")}
                    </div>
                </div>

                <label>
                    Sua avaliação
                    <textarea
                        id="reader-content"
                        maxlength="3000"
                        rows="6"
                        required
                    ></textarea>
                </label>
                <small class="field-help dynamic-format-help">
                    Formatação: <code>**negrito**</code>, <code>*itálico*</code>,
                    <code>__sublinhado__</code>, <code>~~riscado~~</code>, <code>||spoiler||</code> e <code>&#96;código&#96;</code>.
                    Links: <code>[texto](https://exemplo.com)</code>.
                </small>
                <div id="chapter-review-emoji-picker" class="emoji-picker-host"></div>

                <button
                    class="primary-button"
                    type="submit"
                >
                    Publicar avaliação
                </button>

                <p
                    id="review-message"
                    class="form-message"
                    role="alert"
                    aria-live="polite"
                ></p>
            </form>
          `;

    page.innerHTML = `
        <article class="reader-page">

            <div class="reader-header">
                <a
                    class="text-link"
                    href="../historia/?slug=${encodeURIComponent(
                        currentStory.slug
                    )}"
                >
                    ← ${escapeHtml(
                        currentStory.title
                    )}
                </a>

                <span class="eyebrow">
                    ${escapeHtml(
                        currentSeason.title
                    )}
                </span>

                <h1>
                    ${escapeHtml(
                        currentChapter.title
                    )}
                </h1>

                <p class="muted">
                    ${
                        currentChapter.number === 0
                            ? "Piloto"
                            : `Episódio ${currentChapter.number}`
                    }
                </p>

                <div id="chapter-rating-summary" class="rating-summary"></div>
            </div>

            <section class="reader-content">
                <div
                    id="reading-bookmark-toolbar"
                    class="reading-bookmark-toolbar"
                    aria-live="polite"
                ></div>
                <div id="chapter-content-rendered">
                    ${renderedContent}
                </div>
            </section>

            ${renderNavigation()}

            <section class="review-section">
                <div class="section-heading">
                    <div>
                        <span class="eyebrow">
                            FEEDBACK
                        </span>

                        <h2>
                            Avaliações deste episódio
                        </h2>
                    </div>
                </div>

                ${reviewFormArea}

                <div
                    id="review-list"
                    class="review-list"
                >
                    <article class="loading-card">
                        Carregando avaliações...
                    </article>
                </div>
                <p class="form-message reaction-status" data-review-reaction-status role="status" aria-live="polite"></p>
            </section>
        </article>
    `;
}

let premiereCountdownInterval = null;
let premiereStatusInterval = null;
let premiereStatusInFlight = false;

function clearPremiereTimers() {
    if (premiereCountdownInterval) {
        clearInterval(premiereCountdownInterval);
        premiereCountdownInterval = null;
    }
    if (premiereStatusInterval) {
        clearInterval(premiereStatusInterval);
        premiereStatusInterval = null;
    }
}

function renderPublicPremierePage(story, premiere, initialServerClock) {
    clearPremiereTimers();
    currentStory = story;
    setStoryFavicon(story.favicon_emoji);

    const episodeLabel = premiere.chapter_number === 0
        ? "Piloto"
        : `Episódio ${premiere.chapter_number}`;
    const seasonTitle = premiere.season_title || `Temporada ${premiere.season_number}`;
    const targetTime = Date.parse(premiere.scheduled_publish_at || "");
    let serverClock = initialServerClock;
    let premierePollingStarted = false;

    page.innerHTML = `
        <article class="reader-page public-premiere-page">
            <section class="public-premiere-card">
                <a
                    class="text-link public-premiere-back"
                    href="../historia/?slug=${encodeURIComponent(story.slug)}"
                >
                    ← ${escapeHtml(story.title || "Voltar para a história")}
                </a>

                <span class="eyebrow">PRÉ-ESTREIA</span>
                <span class="chapter-premiere-badge">ESTREIA PROGRAMADA</span>

                <p class="public-premiere-season">${escapeHtml(seasonTitle)} · ${escapeHtml(episodeLabel)}</p>
                <h1>${escapeHtml(premiere.chapter_title || "Episódio")}</h1>

                <div class="public-premiere-clock" aria-live="off">
                    <span class="eyebrow">CONTAGEM REGRESSIVA</span>
                    <strong id="public-premiere-countdown">Sincronizando horário do servidor...</strong>
                </div>

                <p class="public-premiere-date">
                    Estreia prevista para ${escapeHtml(formatBrasiliaDate(premiere.scheduled_publish_at))}
                    · Horário de Brasília (UTC−3)
                </p>

                <p
                    id="public-premiere-status"
                    class="public-premiere-status"
                    role="status"
                    aria-live="polite"
                >
                    O conteúdo permanece protegido até a publicação pelo servidor.
                </p>

                <button
                    id="public-premiere-refresh"
                    class="primary-button public-premiere-refresh"
                    type="button"
                    hidden
                >
                    Atualizar página
                </button>
            </section>
        </article>
    `;

    criasPresence.update({
        details: "Aguardando estreia",
        state: `${episodeLabel}: ${premiere.chapter_title || "Episódio"}`,
    });

    const countdownNode = document.querySelector("#public-premiere-countdown");
    const statusNode = document.querySelector("#public-premiere-status");
    const refreshButton = document.querySelector("#public-premiere-refresh");
    if (!countdownNode || !statusNode || !refreshButton) return;

    const showRefreshButton = () => {
        countdownNode.textContent = "CONTEÚDO DISPONÍVEL";
        statusNode.textContent = "A estreia foi publicada pelo servidor. Atualize a página para começar a leitura.";
        refreshButton.hidden = false;
        if (premiereStatusInterval) {
            clearInterval(premiereStatusInterval);
            premiereStatusInterval = null;
        }
        if (premiereCountdownInterval) {
            clearInterval(premiereCountdownInterval);
            premiereCountdownInterval = null;
        }
        premierePollingStarted = false;
    };

    refreshButton.addEventListener("click", () => {
        refreshButton.disabled = true;
        refreshButton.textContent = "Atualizando episódio...";
        window.location.reload();
    });

    const syncAndCheckPublication = async () => {
        if (premiereStatusInFlight || refreshButton.hidden === false) return;
        premiereStatusInFlight = true;

        try {
            const latest = await getPublicChapterPremiereStatus(
                story.id,
                premiere.season_number,
                premiere.chapter_number,
            );

            if (!latest) {
                statusNode.textContent = "Esta pré-estreia não está mais disponível. Volte à página da história para conferir os episódios.";
                if (premiereStatusInterval) {
                    clearInterval(premiereStatusInterval);
                    premiereStatusInterval = null;
                }
                if (premiereCountdownInterval) {
                    clearInterval(premiereCountdownInterval);
                    premiereCountdownInterval = null;
                }
                premierePollingStarted = false;
                return;
            }

            premiere = latest.premiere;
            if (latest.serverClock) serverClock = latest.serverClock;

            if (premiere.is_published === true) {
                showRefreshButton();
                return;
            }

            const serverNow = estimateServerNowMs(serverClock);
            const latestTargetTime = Date.parse(premiere.scheduled_publish_at || "");
            if (!Number.isFinite(serverNow)) {
                countdownNode.textContent = "Sincronizando relógio do banco...";
                statusNode.textContent = "A confirmação será feita pelo servidor. O relógio do computador não libera o conteúdo.";
                premierePollingStarted = true;
                if (!premiereStatusInterval) {
                    premiereStatusInterval = setInterval(syncAndCheckPublication, 10000);
                }
            } else if (Number.isFinite(latestTargetTime) && latestTargetTime > serverNow) {
                statusNode.textContent = "A contagem foi sincronizada com o relógio do banco. O conteúdo continua protegido.";
                premierePollingStarted = false;
                if (premiereStatusInterval) {
                    clearInterval(premiereStatusInterval);
                    premiereStatusInterval = null;
                }
                updateCountdown();
            } else {
                statusNode.textContent = "O horário chegou. Aguardando o servidor concluir a publicação automática...";
                countdownNode.textContent = "00s";
                premierePollingStarted = true;
                if (!premiereStatusInterval) {
                    premiereStatusInterval = setInterval(syncAndCheckPublication, 10000);
                }
            }
        } catch (error) {
            console.warn("Não foi possível confirmar a publicação da pré-estreia:", error);
            statusNode.textContent = "Não foi possível consultar o servidor agora. Vamos tentar novamente.";
            premierePollingStarted = true;
            if (!premiereStatusInterval) {
                premiereStatusInterval = setInterval(syncAndCheckPublication, 10000);
            }
        } finally {
            premiereStatusInFlight = false;
        }
    };

    const updateCountdown = () => {
        if (refreshButton.hidden === false) return;

        const serverNow = estimateServerNowMs(serverClock);
        const currentTargetTime = Date.parse(premiere.scheduled_publish_at || "") || targetTime;
        if (!Number.isFinite(serverNow) || !Number.isFinite(currentTargetTime)) {
            countdownNode.textContent = "Não foi possível sincronizar o relógio do servidor";
            statusNode.textContent = "Atualize a página ou tente novamente mais tarde. O relógio do computador não é usado para liberar o episódio.";
            return;
        }

        const remaining = currentTargetTime - serverNow;
        if (remaining > 0) {
            countdownNode.textContent = formatPremiereCountdown(remaining);
            statusNode.textContent = "O conteúdo permanece protegido até a publicação pelo servidor.";
        } else {
            countdownNode.textContent = "00s";
            statusNode.textContent = "O horário chegou. Aguardando o servidor concluir a publicação automática...";
            if (!premierePollingStarted) {
                premierePollingStarted = true;
                syncAndCheckPublication();
                if (!premiereStatusInterval) {
                    premiereStatusInterval = setInterval(syncAndCheckPublication, 10000);
                }
            }
        }
    };

    updateCountdown();
    if (!premiere.is_published && Number.isFinite(targetTime)) {
        premiereCountdownInterval = setInterval(updateCountdown, 1000);
    }
    if (!premiere.is_published && !serverClock) {
        premierePollingStarted = true;
        premiereStatusInterval = setInterval(syncAndCheckPublication, 10000);
    }
    if (premiere.is_published === true) {
        showRefreshButton();
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            syncAndCheckPublication();
        }
    });
}

async function renderPublishedChapter(result) {
    currentStory = result.story;
    setStoryFavicon(currentStory.favicon_emoji);
    currentSeason = result.season;
    currentChapter = result.chapter;

    const episodeLabel = currentChapter.number === 0
        ? "Piloto"
        : `Episódio ${currentChapter.number}`;

    const [storyCoverUrl, episodeImageUrl] = await Promise.all([
        getPresenceStoryCoverUrl(currentStory),
        getPresenceChapterImageUrl(currentChapter.content, currentChapter),
    ]);
    const primaryImageUrl = episodeImageUrl || storyCoverUrl || CRIAS_PRESENCE_LOGO_URL;
    const primaryImageText = episodeImageUrl
        ? (currentChapter.title || episodeLabel)
        : (currentStory.title || "Universo dos Crias");

    const storyPageUrl = new URL(window.CriasPermalinkCompat.resolve("../historia/"));
    storyPageUrl.searchParams.set("slug", currentStory.slug);

    criasPresence.update({
        details: `Lendo: ${currentStory.title || "uma história"}`,
        state: `${episodeLabel}: ${currentChapter.title || "Sem título"}`,
        pageContext: "episode",
        currentPageUrl: storyPageUrl.href,
        currentPageButtonLabel: "Ver episódios",
        largeImageUrl: primaryImageUrl,
        largeImageText: primaryImageText,
        smallImageUrl: episodeImageUrl ? (storyCoverUrl || CRIAS_PRESENCE_LOGO_URL) : CRIAS_PRESENCE_LOGO_URL,
        smallImageText: episodeImageUrl ? (currentStory.title || "Universo dos Crias") : "Universo dos Crias",
    });

    publishedChapters =
        (currentStory.seasons ?? [])
            .flatMap((season) =>
                (season.chapters ?? [])
                    .filter((chapter) => chapter.status === "published")
                    .map((chapter) => ({
                        ...chapter,
                        season_number: season.number,
                        season_title: season.title,
                    }))
            )
            .sort((a, b) => {
                if (a.season_number !== b.season_number) {
                    return a.season_number - b.season_number;
                }
                return a.number - b.number;
            });

    await renderPage();
    syncEpisodeHeaderCover();

    bindReviewForm();
    await loadReviews();

    const contentRoot = document.querySelector("#chapter-content-rendered");
    refreshReadingBookmarkUI = await setupReadingBookmarkUI({
        root: contentRoot,
        toolbar: document.querySelector("#reading-bookmark-toolbar"),
        story: currentStory,
        season: currentSeason,
        chapter: currentChapter,
    });

    const initialBookmarkState = await refreshReadingBookmarkUI();
    if (location.hash === "#ponto-de-leitura" && initialBookmarkState?.match?.element) {
        window.requestAnimationFrame(() => {
            initialBookmarkState.match.element.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
        });
    }

    bindDynamicText(contentRoot);

    window.addEventListener("hdc-profanity-filter-changed", async () => {
        const refreshedContentRoot = document.querySelector("#chapter-content-rendered");
        if (refreshedContentRoot) {
            refreshedContentRoot.innerHTML = await renderContent(currentChapter.content);
            syncEpisodeHeaderCover();
            await refreshReadingBookmarkUI();
            bindDynamicText(refreshedContentRoot);
        }
    });
}

async function load() {
    if (!slug || Number.isNaN(seasonNumber) || Number.isNaN(episodeNumber)) {
        notFound();
        return;
    }

    let publishedResult = null;
    let publishedQueryError = null;

    try {
        publishedResult = await getPublishedChapter(slug, seasonNumber, episodeNumber);
    } catch (error) {
        publishedQueryError = error;
    }

    if (publishedResult) {
        try {
            await renderPublishedChapter(publishedResult);
        } catch (error) {
            console.error(error);
            notFound();
        }
        return;
    }

    try {
        const story = await getPublishedStoryBySlug(slug);
        const premiereStatus = await getPublicChapterPremiereStatus(
            story.id,
            seasonNumber,
            episodeNumber,
        );

        if (!premiereStatus) {
            if (publishedQueryError) console.warn("Consulta do episódio publicado:", publishedQueryError);
            notFound();
            return;
        }

        renderPublicPremierePage(
            story,
            premiereStatus.premiere,
            premiereStatus.serverClock,
        );
    } catch (error) {
        console.error(error);
        notFound();
    }
}

load();