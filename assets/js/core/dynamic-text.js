import { escapeHtml } from "./utils.js";
import { renderEmojiTokens } from "./emoji-picker.js?v=20261221-emojis-inline-4";
import {
    getChapterImageUrl,
    getStoryNewsImageUrl,
    getChapterAttachmentUrl,
    getChapterVideoUrl,
} from "../services/storage.service.js?v=20261229-safe-storage-keys-2";

const TOKEN_PREFIX = "@@@HDC_DYN_";

function protectMatches(text, regex, render) {
    const tokens = [];

    const replaced = text.replace(regex, (...args) => {
        const match = args[0];
        const inner = args[1] ?? "";
        const index = tokens.length;

        tokens.push(render(inner));

        return `${TOKEN_PREFIX}${index}@@@`;
    });

    return { replaced, tokens };
}

function restoreTokens(text, tokens) {
    return text.replace(
        /@@@HDC_DYN_(\d+)@@@/g,
        (_, index) => tokens[Number(index)] ?? "",
    );
}

function renderInlineFormatting(text) {
    text = text.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^_\n]+?)__/g, "<u>$1</u>");
    text = text.replace(/~~([^~\n]+?)~~/g, '<del class="dynamic-strikethrough">$1</del>');
    text = text.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
    return renderEmojiTokens(text);
}

function protectMaskedLinks(text, tokens) {
    return text.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/gi, (match, label, rawHref) => {
        let parsed;
        try {
            parsed = new URL(String(rawHref).replace(/&amp;/g, "&"));
        } catch {
            return match;
        }

        if (!parsed.hostname || !["http:", "https:"].includes(parsed.protocol)) {
            return match;
        }

        const linkLabel = renderInlineFormatting(restoreTokens(label, tokens));
        const linkHtml = `<a class="dynamic-link" href="${escapeHtml(parsed.href)}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>`;
        const index = tokens.length;
        tokens.push(linkHtml);
        return `${TOKEN_PREFIX}${index}@@@`;
    });
}

export function renderDynamicInlineText(value) {
    let text = escapeHtml(value);

    const protectedParts = [];

    let protectedResult = protectMatches(
        text,
        /`([^`\n]+?)`/g,
        (inner) =>
            `<code class="dynamic-inline-box">${inner}</code>`,
    );

    text = protectedResult.replaced;
    protectedParts.push(...protectedResult.tokens);

    protectedResult = protectMatches(
        text,
        /\|\|([^|\n]+?)\|\|/g,
        (inner) => {
            const renderedInner = renderDynamicInlineText(inner);

            return `
                <button
                    type="button"
                    class="dynamic-spoiler"
                    aria-expanded="false"
                    title="Clique para revelar"
                >
                    <span class="dynamic-spoiler-text">${renderedInner}</span>
                </button>
            `;
        },
    );

    text = protectedResult.replaced;
    protectedParts.push(...protectedResult.tokens);

    text = protectMaskedLinks(text, protectedParts);
    text = renderInlineFormatting(text);

    return restoreTokens(text, protectedParts);
}

export function renderDynamicInlineBlock(value) {
    return String(value ?? "")
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map((line) => renderDynamicInlineText(line))
        .join("<br>");
}

function readingAnchorText(value) {
    return String(value ?? "")
        .replace(/^\s*#{1,3}\s+/gm, "")
        .replace(/^\s*</gm, "")
        .replace(/>\s*$/gm, "")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]\n]+)\]\(https?:\/\/[^)\s]+\)/gi, "$1")
        .replace(/\|\|/g, "")
        .replace(/~~/g, "")
        .replace(/\*\*|__/g, "")
        .replace(/\*/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function renderNormalParagraph(lines, anchorLines = lines) {
    if (!lines.length) return "";

    const content = lines
        .map((line) => renderDynamicInlineText(line))
        .join("<br>");
    const anchor = readingAnchorText(anchorLines.join(" "));

    return `<p data-reading-text="${escapeHtml(anchor)}">${content}</p>`;
}

function renderHeading(line, anchorLine = line) {
    const match = line.match(/^[\s]*(#{1,3})\s+(.+?)\s*$/);

    if (!match) return null;

    const level = match[1].length;
    const content = renderDynamicInlineText(match[2]);
    const anchorMatch = String(anchorLine ?? "").match(/^[\s]*#{1,3}\s+(.+?)\s*$/);
    const anchor = readingAnchorText(anchorMatch?.[1] ?? match[2]);

    return `
        <div
            class="dynamic-heading dynamic-heading-${level}"
            role="heading"
            aria-level="${level + 1}"
            data-reading-text="${escapeHtml(anchor)}"
        >
            ${content}
        </div>
    `;
}

async function renderImage(line, { ignoreSpoiler = false } = {}) {
    const match = String(line ?? "").match(
        /^\s*\[\[image:([^\]\n|]+)(?:\|([^\]\n]*))?\]\]\s*$/i,
    );
    if (!match) return null;

    const source = String(match[1] ?? "").trim();
    const metadata = String(match[2] ?? "").split("|");
    const alt = String(metadata[0] ?? "Imagem da cena").trim() || "Imagem da cena";
    const isSpoiler = !ignoreSpoiler && metadata
        .slice(1)
        .some((item) => item.trim().toLowerCase() === "spoiler");

    if (!source) return null;

    let url = source;
    if (!/^https?:\/\//i.test(source)) {
        try {
            if (source.startsWith("chapters/")) {
                url = await getChapterImageUrl(source);
            } else if (/^stories\/\d+\/news\/[a-f0-9-]{36}\.(?:jpg|jpeg|png|webp|gif|avif)$/i.test(source)) {
                url = await getStoryNewsImageUrl(source);
            } else {
                return `
                    <p class="dynamic-image-error" role="status">
                        Imagem indisponível.
                    </p>
                `;
            }
        } catch (error) {
            console.warn("Não foi possível gerar a URL da imagem.", error);
            return `
                <p class="dynamic-image-error" role="status">
                    Imagem indisponível.
                </p>
            `;
        }
    }

    if (!url) {
        return `
            <p class="dynamic-image-error" role="status">
                Imagem indisponível.
            </p>
        `;
    }

    let safeUrl = "";
    try {
        const parsed = new URL(url, location.href);
        if (!/^https?:$/i.test(parsed.protocol)) return null;
        safeUrl = parsed.href;
    } catch {
        return null;
    }

    const image = `
        <img
            src="${escapeHtml(safeUrl)}"
            alt="${escapeHtml(alt)}"
            loading="lazy"
            decoding="async"
        >
    `;

    if (isSpoiler) {
        return `
            <figure class="dynamic-scene-image dynamic-scene-image-spoiler">
                <button
                    type="button"
                    class="dynamic-image-spoiler"
                    aria-expanded="false"
                    aria-label="Imagem marcada como spoiler. Clique para revelar."
                    title="Clique para revelar a imagem"
                >
                    ${image}
                    <span class="dynamic-image-spoiler-label" aria-hidden="true">SPOILER · clique para revelar</span>
                </button>
            </figure>
        `;
    }

    return `
        <figure class="dynamic-scene-image">
            ${image}
        </figure>
    `;
}

function parseChapterAttachmentLine(line) {
    const match = String(line ?? "").match(/^\s*\[\[attachment:(audio|document|text|video):([^\]\n|]+)\|([^\]\n|]+)(?:\|(spoiler))?\]\]\s*$/i);
    if (!match) return null;
    const type = String(match[1] ?? "").toLowerCase();
    const path = String(match[2] ?? "").trim();
    const filename = String(match[3] ?? "").trim();
    if (!path.startsWith("chapters/") || !filename) return null;
    return { type, path, filename, spoiler: String(match[4] ?? "").toLowerCase() === "spoiler" };
}

function attachmentMime(filename) {
    const ext = String(filename ?? "").split(".").pop().toLowerCase();
    return ({
        mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg",
        pdf: "application/pdf",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        txt: "text/plain", md: "text/markdown",
    })[ext] ?? "application/octet-stream";
}

function renderAttachmentCardContent(item, url) {
    const name = escapeHtml(item.filename);
    const safeUrl = escapeHtml(url);
    const typeLabel = item.type === "audio" ? "Áudio" : item.type === "document" ? "Documento" : item.type === "video" ? "Vídeo" : "Arquivo de texto";

    if (item.type === "video") {
        return `
            <article class="dynamic-attachment-card dynamic-attachment-video">
                <div class="dynamic-attachment-heading"><span aria-hidden="true">🎬</span><strong>${name}</strong></div>
                <video controls preload="none" playsinline aria-label="Reproduzir ${name}">
                    <source src="${safeUrl}" type="video/mp4">
                    Seu navegador não consegue reproduzir este vídeo MP4.
                </video>
            </article>
        `;
    }

    if (item.type === "audio") {
        return `
            <article class="dynamic-attachment-card dynamic-attachment-audio">
                <div class="dynamic-attachment-heading"><span aria-hidden="true">🎵</span><strong>${name}</strong></div>
                <audio controls preload="none" aria-label="Reproduzir ${name}">
                    <source src="${safeUrl}" type="${attachmentMime(item.filename)}">
                    Seu navegador não consegue reproduzir este áudio.
                </audio>
            </article>
        `;
    }

    if (item.type === "document") {
        const isPdf = /\.pdf$/i.test(item.filename);
        return `
            <article class="dynamic-attachment-card dynamic-attachment-document">
                <div class="dynamic-attachment-heading"><span aria-hidden="true">📄</span><strong>${name}</strong></div>
                <a class="dynamic-attachment-action" href="${safeUrl}" ${isPdf ? 'target="_blank" rel="noopener noreferrer"' : `download="${name}"`}>
                    ${isPdf ? "Abrir documento" : "Baixar documento"}
                </a>
            </article>
        `;
    }

    return `
        <article class="dynamic-attachment-card dynamic-attachment-text" data-text-attachment-url="${safeUrl}">
            <div class="dynamic-attachment-heading"><span aria-hidden="true">📝</span><strong>${name}</strong></div>
            <button type="button" class="dynamic-attachment-action" data-attachment-open-text>Visualizar arquivo</button>
            <div class="dynamic-attachment-text-viewer" data-attachment-text-viewer hidden></div>
        </article>
    `;
}

async function renderAttachment(line) {
    const item = parseChapterAttachmentLine(line);
    if (!item) return null;

    if (item.spoiler) {
        return `
            <section class="dynamic-attachment dynamic-attachment-spoiler"
                data-attachment-type="${escapeHtml(item.type)}"
                data-attachment-path="${escapeHtml(item.path)}"
                data-attachment-name="${escapeHtml(item.filename)}">
                <button type="button" class="dynamic-attachment-spoiler-reveal" data-attachment-reveal aria-expanded="false">
                    <span aria-hidden="true">🔒</span>
                    <span><strong>Conteúdo oculto</strong><small>Clique para revelar o anexo</small></span>
                </button>
            </section>
        `;
    }

    try {
        const url = item.type === "video"
            ? await getChapterVideoUrl(item.path)
            : await getChapterAttachmentUrl(item.path);
        if (!url) throw new Error("URL indisponível");
        return `<section class="dynamic-attachment">${renderAttachmentCardContent(item, url)}</section>`;
    } catch (error) {
        console.warn("Não foi possível carregar o anexo narrativo.", error);
        return '<p class="dynamic-attachment-error" role="status">Este anexo está temporariamente indisponível.</p>';
    }
}

function renderMarkdownAttachment(source) {
    const lines = String(source ?? "").replace(/\r\n?/gu, "\n").split("\n");
    const output = [];
    let paragraph = [];
    let list = [];
    let code = [];
    let inCode = false;

    const inline = (value) => {
        let html = escapeHtml(value);
        html = html.replace(/`([^`]+)`/gu, '<code>$1</code>');
        html = html.replace(/\*\*(.+?)\*\*/gu, '<strong>$1</strong>');
        html = html.replace(/\*(.+?)\*/gu, '<em>$1</em>');
        html = html.replace(/~~(.+?)~~/gu, '<del>$1</del>');
        return html;
    };
    const flushParagraph = () => {
        if (paragraph.length) output.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
        paragraph = [];
    };
    const flushList = () => {
        if (list.length) output.push(`<ul>${list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
        list = [];
    };

    for (const line of lines) {
        if (/^\s*```/u.test(line)) {
            flushParagraph(); flushList();
            if (inCode) {
                output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
                code = []; inCode = false;
            } else inCode = true;
            continue;
        }
        if (inCode) { code.push(line); continue; }
        if (!line.trim()) { flushParagraph(); flushList(); continue; }
        const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/u);
        if (heading) {
            flushParagraph(); flushList();
            const level = heading[1].length;
            output.push(`<h${level}>${inline(heading[2])}</h${level}>`);
            continue;
        }
        const bullet = line.match(/^\s*[-*+]\s+(.+)$/u);
        if (bullet) { flushParagraph(); list.push(bullet[1]); continue; }
        const quote = line.match(/^\s*>\s?(.*)$/u);
        if (quote) { flushParagraph(); flushList(); output.push(`<blockquote>${inline(quote[1])}</blockquote>`); continue; }
        flushList(); paragraph.push(line);
    }
    flushParagraph(); flushList();
    if (inCode) output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
    return output.join("");
}

async function openTextAttachment(card, button) {
    const viewer = card.querySelector("[data-attachment-text-viewer]");
    if (!viewer) return;
    if (!viewer.hidden) {
        viewer.hidden = true;
        button.textContent = "Visualizar arquivo";
        return;
    }
    button.disabled = true;
    button.textContent = "Carregando arquivo...";
    try {
        const url = card.dataset.textAttachmentUrl;
        if (!url) throw new Error("Link do arquivo indisponível.");
        const response = await fetch(url);
        if (!response.ok) throw new Error("Não foi possível baixar o arquivo.");
        const text = await response.text();
        const maxChars = 2 * 1024 * 1024;
        if (text.length > maxChars) throw new Error("O arquivo é grande demais para visualização.");
        const filename = card.querySelector(".dynamic-attachment-heading strong")?.textContent ?? "";
        viewer.innerHTML = /\.md$/i.test(filename)
            ? `<div class="dynamic-attachment-markdown">${renderMarkdownAttachment(text)}</div>`
            : `<pre class="dynamic-attachment-plain-text">${escapeHtml(text)}</pre>`;
        viewer.hidden = false;
        button.textContent = "Ocultar conteúdo";
    } catch (error) {
        viewer.innerHTML = `<p class="dynamic-attachment-error">${escapeHtml(error.message || "Não foi possível abrir o arquivo.")}</p>`;
        viewer.hidden = false;
        button.textContent = "Tentar novamente";
    } finally {
        button.disabled = false;
    }
}

function renderQuote(lines, anchorLines = lines) {
    if (!lines.length) return "";

    const first = lines[0].replace(/^\s*</, "");
    const lastIndex = lines.length - 1;
    const last = lines[lastIndex].replace(/>\s*$/, "");

    const normalized = lines.slice();
    normalized[0] = first;
    normalized[lastIndex] = last;

    const content = normalized
        .map((line) =>
            line === ""
                ? ""
                : renderDynamicInlineText(line),
        )
        .join("<br>");
    const anchor = readingAnchorText(anchorLines.join(" "));

    return `
        <blockquote class="dynamic-quote" data-reading-text="${escapeHtml(anchor)}">
            ${content}
        </blockquote>
    `;
}

export async function renderDynamicContent(value, anchorValue = value, options = {}) {
    const normalized = String(value ?? "").replaceAll("\r\n", "\n");
    const anchorNormalized = String(anchorValue ?? value ?? "").replaceAll("\r\n", "\n");
    const lines = normalized.split("\n");
    const anchorLines = anchorNormalized.split("\n");
    const firstNonEmptyLineIndex = lines.findIndex((line) => line.trim().length > 0);
    const firstNonEmptyLineIsImage = firstNonEmptyLineIndex >= 0 &&
        /^\s*\[\[image:[^\]\n|]+(?:\|[^\]\n]*)?\]\]\s*$/i.test(lines[firstNonEmptyLineIndex]);
    const episodeCoverLineIndex = options.episodeCover && firstNonEmptyLineIsImage
        ? firstNonEmptyLineIndex
        : -1;

    const output = [];
    let paragraph = [];
    let paragraphAnchor = [];
    let quote = null;
    let quoteAnchor = null;

    const flushParagraph = () => {
        if (paragraph.length) {
            output.push(renderNormalParagraph(paragraph, paragraphAnchor));
            paragraph = [];
            paragraphAnchor = [];
        }
    };

    const flushQuote = () => {
        if (quote && quote.length) {
            output.push(renderQuote(quote, quoteAnchor ?? quote));
        }
        quote = null;
        quoteAnchor = null;
    };

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        const line = lines[lineIndex];
        const anchorLine = anchorLines[lineIndex] ?? line;
        const trimmed = line.trim();

        const image = await renderImage(line, { ignoreSpoiler: lineIndex === episodeCoverLineIndex });

        if (image) {
            flushParagraph();
            output.push(image);
            continue;
        }

        const attachment = await renderAttachment(line);
        if (attachment) {
            flushParagraph();
            output.push(attachment);
            continue;
        }

        if (quote) {
            quote.push(line);
            quoteAnchor.push(anchorLine);

            if (trimmed.endsWith(">")) {
                flushQuote();
            }

            continue;
        }

        if (/^\s*</.test(line)) {
            flushParagraph();
            quote = [line];
            quoteAnchor = [anchorLine];

            if (trimmed.endsWith(">")) {
                flushQuote();
            }

            continue;
        }

        const heading = renderHeading(line, anchorLine);

        if (heading) {
            flushParagraph();
            output.push(heading);
            continue;
        }

        if (trimmed === "") {
            flushParagraph();
            continue;
        }

        paragraph.push(line);
        paragraphAnchor.push(anchorLine);
    }

    flushParagraph();
    flushQuote();

    return output.join("");
}

export function bindDynamicText(root) {
    if (!root || root.dataset.dynamicTextBound === "true") {
        return;
    }

    root.dataset.dynamicTextBound = "true";

    root.addEventListener("click", (event) => {
        const spoiler = event.target.closest(
            ".dynamic-spoiler, .dynamic-image-spoiler",
        );

        if (!spoiler || !root.contains(spoiler)) return;

        const revealed = spoiler.classList.toggle("is-revealed");
        spoiler.setAttribute("aria-expanded", String(revealed));
        if (spoiler.classList.contains("dynamic-image-spoiler")) {
            spoiler.setAttribute(
                "aria-label",
                revealed ? "Imagem revelada. Clique para ocultar novamente." : "Imagem marcada como spoiler. Clique para revelar.",
            );
        }
    });

    root.addEventListener("click", async (event) => {
        const revealButton = event.target.closest("[data-attachment-reveal]");
        if (revealButton && root.contains(revealButton)) {
            const wrapper = revealButton.closest(".dynamic-attachment-spoiler");
            if (!wrapper || wrapper.dataset.revealing === "true") return;
            wrapper.dataset.revealing = "true";
            revealButton.disabled = true;
            revealButton.setAttribute("aria-busy", "true");
            revealButton.querySelector("small").textContent = "Revelando anexo...";
            try {
                const item = {
                    type: wrapper.dataset.attachmentType,
                    path: wrapper.dataset.attachmentPath,
                    filename: wrapper.dataset.attachmentName,
                };
                const url = item.type === "video"
                    ? await getChapterVideoUrl(item.path)
                    : await getChapterAttachmentUrl(item.path);
                if (!url) throw new Error("URL indisponível");
                wrapper.classList.remove("dynamic-attachment-spoiler");
                wrapper.classList.add("dynamic-attachment-revealed");
                wrapper.removeAttribute("data-revealing");
                wrapper.innerHTML = renderAttachmentCardContent(item, url);
            } catch (error) {
                console.warn("Não foi possível revelar o anexo.", error);
                revealButton.disabled = false;
                revealButton.removeAttribute("aria-busy");
                revealButton.querySelector("small").textContent = "Não foi possível carregar. Toque para tentar novamente.";
                wrapper.dataset.revealing = "false";
            }
            return;
        }

        const textButton = event.target.closest("[data-attachment-open-text]");
        if (textButton && root.contains(textButton)) {
            const card = textButton.closest(".dynamic-attachment-text");
            if (card) await openTextAttachment(card, textButton);
        }
    });
}