import { setupTheme } from "../core/theme.js?v=20261223-news-central-1";
import { escapeHtml } from "../core/utils.js";

setupTheme();

const NEWS_DATA_URL = new URL("../../data/novidades.json", import.meta.url);
const SITE_ROOT_URL = new URL("../../", import.meta.url);
const listElement = document.querySelector("#news-list");
const countElement = document.querySelector("#news-results-count");
const filtersElement = document.querySelector("#news-category-filters");
const searchInput = document.querySelector("#news-search-input");

let allNews = [];
let activeCategory = "all";
let searchTerm = "";

function normalizeText(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .trim();
}

function parseNewsDate(value) {
    const normalized = String(value ?? "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return null;
    const date = new Date(`${normalized}T12:00:00`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== normalized) return null;
    return date;
}

function formatNewsDate(value) {
    const date = parseNewsDate(value);
    if (!date) return "Data não informada";
    return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(date);
}

function getNewsContentParagraphs(content) {
    if (Array.isArray(content)) return content.map((part) => String(part ?? "").trim()).filter(Boolean);
    if (typeof content === "string") return content.split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter(Boolean);
    return [];
}

function getSafeHttpUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
        const url = new URL(value, SITE_ROOT_URL);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

function normalizeNewsEntry(entry) {
    if (!entry || typeof entry !== "object") return null;
    const title = String(entry.title ?? "").trim();
    const summary = String(entry.summary ?? "").trim();
    const category = String(entry.category ?? "Atualização").trim() || "Atualização";
    const date = String(entry.date ?? entry.publishedAt ?? "").slice(0, 10);
    if (!title || !summary || !parseNewsDate(date) || entry.published === false) return null;
    return {
        id: String(entry.id ?? `${date}-${title}`).trim(),
        title,
        summary,
        category,
        date,
        paragraphs: getNewsContentParagraphs(entry.content),
        image: getSafeHttpUrl(entry.image),
        imageAlt: String(entry.imageAlt ?? title).trim() || title,
        link: getSafeHttpUrl(entry.link),
        linkLabel: String(entry.linkLabel ?? "Saiba mais").trim() || "Saiba mais",
        featured: entry.featured === true,
    };
}

function renderEntry(entry) {
    const paragraphs = entry.paragraphs.length
        ? `<div class="news-entry-content">${entry.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("")}</div>`
        : "";
    const image = entry.image
        ? `<img class="news-entry-image" src="${escapeHtml(entry.image)}" alt="${escapeHtml(entry.imageAlt)}" loading="lazy" decoding="async">`
        : "";
    const action = entry.link
        ? `<a class="news-entry-action" href="${escapeHtml(entry.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(entry.linkLabel)} <span aria-hidden="true">↗</span></a>`
        : "";
    return `
        <article class="news-entry${entry.featured ? " is-featured" : ""}" data-news-id="${escapeHtml(entry.id)}">
            <header class="news-entry-header">
                <div class="news-entry-meta"><span class="news-category-tag">${escapeHtml(entry.category)}</span><time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatNewsDate(entry.date))}</time></div>
            </header>
            <h2>${escapeHtml(entry.title)}</h2>
            <p class="news-entry-summary">${escapeHtml(entry.summary)}</p>
            ${image}${paragraphs}${action}
        </article>`;
}

function renderEmptyState(isFiltered) {
    listElement.innerHTML = isFiltered
        ? `<div class="news-empty-state"><span class="news-empty-icon" aria-hidden="true">⌕</span><h3>Nenhuma novidade encontrada</h3><p>Tente outro termo de pesquisa ou escolha uma categoria diferente.</p></div>`
        : `<div class="news-empty-state"><span class="news-empty-icon" aria-hidden="true">✦</span><h3>Em breve, novidades por aqui!</h3><p>Esta é a central oficial de novidades do Universo dos Crias. Assim que uma atualização for publicada, ela aparecerá nesta página.</p></div>`;
}

function getVisibleNews() {
    return allNews.filter((entry) => {
        if (activeCategory !== "all" && entry.category !== activeCategory) return false;
        if (!searchTerm) return true;
        const haystack = normalizeText([entry.title, entry.summary, entry.category, ...entry.paragraphs].join(" "));
        return haystack.includes(searchTerm);
    });
}

function renderNews() {
    const visible = getVisibleNews();
    countElement.textContent = `${visible.length} ${visible.length === 1 ? "novidade" : "novidades"}`;
    if (!visible.length) {
        renderEmptyState(allNews.length > 0 && (activeCategory !== "all" || Boolean(searchTerm)));
        return;
    }
    listElement.innerHTML = visible.map(renderEntry).join("");
}

function renderCategoryFilters() {
    const categories = [...new Set(allNews.map((entry) => entry.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    filtersElement.innerHTML = ["all", ...categories].map((category) => {
        const label = category === "all" ? "Todas" : category;
        const active = category === activeCategory;
        return `<button class="news-filter-button${active ? " is-active" : ""}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${active}">${escapeHtml(label)}</button>`;
    }).join("");
}

async function loadNews() {
    listElement.setAttribute("aria-busy", "true");
    try {
        const response = await fetch(NEWS_DATA_URL.href, { cache: "no-cache" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data || typeof data !== "object" || !Array.isArray(data.siteNews)) {
            throw new Error("O catálogo de novidades não possui uma lista siteNews válida.");
        }
        allNews = data.siteNews.map(normalizeNewsEntry).filter(Boolean)
            .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, "pt-BR"));
        renderCategoryFilters();
        renderNews();
    } catch (error) {
        console.error("Não foi possível carregar as novidades:", error);
        countElement.textContent = "Indisponível";
        listElement.innerHTML = `<div class="news-empty-state news-error-state"><span class="news-empty-icon" aria-hidden="true">!</span><h3>Não foi possível carregar as novidades</h3><p>Verifique sua conexão e tente atualizar a página. As demais áreas do site continuam disponíveis.</p><button class="secondary-button" type="button" id="news-retry-button">Tentar novamente</button></div>`;
        document.querySelector("#news-retry-button")?.addEventListener("click", loadNews, { once: true });
    } finally {
        listElement.setAttribute("aria-busy", "false");
    }
}

filtersElement.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category || "all";
    renderCategoryFilters();
    renderNews();
});
searchInput.addEventListener("input", () => {
    searchTerm = normalizeText(searchInput.value);
    renderNews();
});

loadNews();
