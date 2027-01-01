/*
 * Compatibilidade de rotas do Universo dos Crias.
 * No GitHub Pages, o Jekyll publica as páginas com permalink amigável.
 * Em servidores locais (VS Code Live Preview/Live Server), os arquivos
 * continuam com seus nomes .html. Este módulo adapta a navegação somente
 * nesses ambientes locais, preservando query strings e hashes.
 */
(() => {
    if (window.CriasPermalinkCompat) return;

    const hostname = String(window.location.hostname || "").toLowerCase();
    const protocol = String(window.location.protocol || "").toLowerCase();
    const isPrivateIpv4 = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(hostname);
    const isLocalPreview = protocol === "file:"
        || hostname === "localhost"
        || hostname === "::1"
        || isPrivateIpv4
        || hostname.endsWith(".vscode.dev")
        || hostname.endsWith(".github.dev")
        || hostname.endsWith(".githubpreview.dev")
        || hostname.includes("vscode-webview");

    const routeEntries = [
        ["/historia/", "/historia.html"],
        ["/episodio/", "/episodio.html"],
        ["/conta/", "/conta.html"],
        ["/notificacoes/", "/notificacoes.html"],
        ["/aplicativo/", "/aplicativo.html"],
        ["/crias-presence/", "/crias-presence.html"],
        ["/novidades/", "/novidades.html"],
        ["/portal-escritor/login/", "/portal-escritor/login.html"],
        ["/portal-escritor/story-editor/", "/portal-escritor/story-editor.html"],
        ["/portal-escritor/chapter-editor/", "/portal-escritor/chapter-editor.html"],
    ];

    function replaceRouteSuffix(pathname, from, to) {
        if (pathname.endsWith(from)) {
            return `${pathname.slice(0, -from.length)}${to}`;
        }
        return null;
    }

    function canonicalizeSourcePage(url) {
        if (!isLocalPreview || url.origin !== window.location.origin) return url;

        for (const [canonicalPath, sourcePath] of routeEntries) {
            const canonical = replaceRouteSuffix(url.pathname, sourcePath, canonicalPath);
            if (canonical) {
                url.pathname = canonical;
                break;
            }
        }
        return url;
    }

    function mapCanonicalRouteToSource(url) {
        if (!isLocalPreview || url.origin !== window.location.origin) return url;

        for (const [canonicalPath, sourcePath] of routeEntries) {
            const source = replaceRouteSuffix(url.pathname, canonicalPath, sourcePath);
            if (source) {
                url.pathname = source;
                break;
            }
        }
        return url;
    }

    function resolve(target, base = window.location.href) {
        let baseUrl;
        try {
            baseUrl = new URL(base, window.location.href);
        } catch {
            return String(target ?? "");
        }

        if (isLocalPreview) canonicalizeSourcePage(baseUrl);

        let result;
        try {
            result = new URL(String(target ?? ""), baseUrl);
        } catch {
            return String(target ?? "");
        }

        if (isLocalPreview && result.origin === window.location.origin) {
            mapCanonicalRouteToSource(result);
        }
        return result.href;
    }

    function navigate(target, options = {}) {
        const destination = resolve(target);
        if (options.replace) {
            window.location.replace(destination);
        } else {
            window.location.assign(destination);
        }
    }

    function rewriteElement(element) {
        if (!(element instanceof Element)) return;

        const attribute = element.matches("a[href], area[href]") ? "href"
            : element.matches("form[action]") ? "action"
                : null;
        if (!attribute) return;

        const raw = element.getAttribute(attribute);
        if (!raw || raw.startsWith("#") || /^(?:mailto:|tel:|javascript:|data:|blob:)/i.test(raw)) return;

        try {
            const resolved = resolve(raw);
            const next = new URL(resolved);
            if (next.origin !== window.location.origin) return;

            const normalized = `${next.pathname}${next.search}${next.hash}`;
            if (raw !== normalized) element.setAttribute(attribute, normalized);
        } catch {
            // Mantém o destino original caso não seja uma URL navegável.
        }
    }

    function rewriteExistingLinks(root = document) {
        if (root instanceof Element) rewriteElement(root);
        root.querySelectorAll?.("a[href], area[href], form[action]").forEach(rewriteElement);
    }

    function stripRawJekyllFrontMatter() {
        if (!isLocalPreview) return;
        const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);

        const frontMatterPattern = /^\uFEFF?\s*---[ \t]*\r?\n[\s\S]*?^[ \t]*---[ \t]*(?:\r?\n)?/m;
        for (const node of nodes) {
            const value = node.nodeValue || "";
            if (!/^\uFEFF?\s*---/.test(value)) continue;
            const match = value.match(frontMatterPattern);
            if (!match || !/\bpermalink\s*:/.test(match[0])) continue;
            node.nodeValue = value.slice(match[0].length);
            if (!node.nodeValue.trim()) node.parentNode?.removeChild(node);
            break;
        }
    }

    const api = Object.freeze({
        isLocalPreview,
        resolve,
        navigate,
        rewriteExistingLinks,
    });
    window.CriasPermalinkCompat = api;

    // Corrige front matter visível quando o arquivo é servido cru pelo VS Code.
    stripRawJekyllFrontMatter();

    // Corrige links existentes e também os que são criados dinamicamente pelos módulos.
    rewriteExistingLinks();
    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            if (mutation.type === "attributes") {
                rewriteElement(mutation.target);
                continue;
            }
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) rewriteExistingLinks(node);
            });
        }
    });
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["href", "action"],
        childList: true,
        subtree: true,
    });
})();
