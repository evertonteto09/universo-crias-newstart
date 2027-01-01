const STYLE_ID = "crias-find-replace-styles";
let instanceCounter = 0;

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .crias-find-replace-panel {
            display: grid;
            gap: 14px;
            margin: 12px 0 16px;
            padding: 18px;
            border: 1px solid var(--border);
            border-radius: 18px;
            background: var(--surface-2);
            box-shadow: var(--shadow);
        }
        .crias-find-replace-panel[hidden] { display: none !important; }
        .crias-find-replace-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .crias-find-replace-heading strong { color: var(--text); }
        .crias-find-replace-fields {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
        }
        .crias-find-replace-fields label {
            display: grid;
            gap: 7px;
            margin: 0;
            color: var(--text);
            font-size: .9rem;
            font-weight: 700;
        }
        .crias-find-replace-fields input {
            width: 100%;
            min-width: 0;
        }
        .crias-find-replace-options label {
            display: inline-flex;
            align-items: center;
            gap: 9px;
            margin: 0;
            color: var(--muted);
            font-size: .88rem;
            cursor: pointer;
        }
        .crias-find-replace-options input {
            width: 17px;
            height: 17px;
            margin: 0;
            accent-color: var(--accent);
        }
        .crias-find-replace-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .crias-find-replace-actions button { flex: 0 1 auto; }
        .crias-find-replace-status {
            min-height: 1.35em;
            margin: 0;
            color: var(--muted);
            font-size: .88rem;
            line-height: 1.45;
        }
        .crias-find-replace-status[data-state="error"] { color: #ff8585; }
        .crias-find-replace-status[data-state="success"] { color: #70dba0; }
        @media (max-width: 620px) {
            .crias-find-replace-fields { grid-template-columns: minmax(0, 1fr); }
            .crias-find-replace-actions button { flex: 1 1 100%; }
        }
    `;
    document.head.append(style);
}

function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rangesOverlap(start, end, ranges) {
    return ranges.some((range) => {
        const rangeStart = Number(range?.start);
        const rangeEnd = Number(range?.end);
        return Number.isFinite(rangeStart)
            && Number.isFinite(rangeEnd)
            && start < rangeEnd
            && end > rangeStart;
    });
}

function dispatchTextareaInput(textarea) {
    let event;
    try {
        event = new InputEvent("input", {
            bubbles: true,
            inputType: "insertReplacementText",
            data: null,
        });
    } catch {
        event = new Event("input", { bubbles: true });
    }
    textarea.dispatchEvent(event);
}

/**
 * Adds a Ctrl+H-compatible find-and-replace panel to a plain textarea.
 * Protected ranges are excluded from both finding and replacing.
 */
export function bindFindReplace({
    textarea,
    triggerButton,
    panelHost,
    getProtectedRanges = () => [],
}) {
    if (!textarea || !panelHost) return null;
    if (textarea.dataset.criasFindReplaceBound === "true") return null;

    textarea.dataset.criasFindReplaceBound = "true";
    ensureStyles();
    instanceCounter += 1;

    const panel = document.createElement("section");
    panel.className = "crias-find-replace-panel";
    panel.hidden = true;
    panel.setAttribute("aria-label", "Localizar e substituir");
    panel.innerHTML = `
        <div class="crias-find-replace-heading">
            <strong>Localizar e substituir</strong>
            <button type="button" class="secondary-button" data-action="close" aria-label="Fechar localizar e substituir">Fechar</button>
        </div>
        <div class="crias-find-replace-fields">
            <label for="crias-find-${instanceCounter}">
                Localizar
                <input id="crias-find-${instanceCounter}" type="search" autocomplete="off" placeholder="Palavra ou expressão">
            </label>
            <label for="crias-replace-${instanceCounter}">
                Substituir por
                <input id="crias-replace-${instanceCounter}" type="text" autocomplete="off" placeholder="Novo texto">
            </label>
        </div>
        <div class="crias-find-replace-options">
            <label>
                <input type="checkbox" data-field="match-case">
                Diferenciar maiúsculas e minúsculas
            </label>
        </div>
        <div class="crias-find-replace-actions">
            <button type="button" class="secondary-button" data-action="find-next">Localizar próxima</button>
            <button type="button" class="secondary-button" data-action="replace-next">Substituir</button>
            <button type="button" class="primary-button" data-action="replace-all">Substituir todas</button>
        </div>
        <p class="crias-find-replace-status" data-field="status" role="status" aria-live="polite">Digite um termo para localizar.</p>
    `;
    panelHost.replaceChildren(panel);

    const findInput = panel.querySelector(`#crias-find-${instanceCounter}`);
    const replaceInput = panel.querySelector(`#crias-replace-${instanceCounter}`);
    const matchCaseInput = panel.querySelector('[data-field="match-case"]');
    const status = panel.querySelector('[data-field="status"]');
    const closeButton = panel.querySelector('[data-action="close"]');
    const findNextButton = panel.querySelector('[data-action="find-next"]');
    const replaceNextButton = panel.querySelector('[data-action="replace-next"]');
    const replaceAllButton = panel.querySelector('[data-action="replace-all"]');

    function setStatus(message, state = "") {
        status.textContent = message;
        if (state) status.dataset.state = state;
        else delete status.dataset.state;
    }

    function currentMatches() {
        const needle = findInput.value;
        if (!needle) return [];

        const flags = matchCaseInput.checked ? "gu" : "giu";
        const expression = new RegExp(escapeRegExp(needle), flags);
        const value = textarea.value;
        let protectedRanges = [];

        try {
            protectedRanges = getProtectedRanges(value) || [];
        } catch (error) {
            console.warn("Não foi possível identificar trechos protegidos para localizar/substituir:", error);
        }

        const matches = [];
        for (const match of value.matchAll(expression)) {
            const start = Number(match.index) || 0;
            const end = start + match[0].length;
            if (!rangesOverlap(start, end, protectedRanges)) {
                matches.push({ start, end, text: match[0] });
            }
        }
        return matches;
    }

    function updateCount() {
        const needle = findInput.value;
        if (!needle) {
            setStatus("Digite um termo para localizar.");
            return [];
        }

        const matches = currentMatches();
        const count = matches.length;
        setStatus(`${count} ${count === 1 ? "ocorrência encontrada" : "ocorrências encontradas"}.`);
        return matches;
    }

    function selectMatch(match, message = "Ocorrência selecionada.") {
        textarea.focus();
        textarea.setSelectionRange(match.start, match.end);
        setStatus(message, "success");
    }

    function findNext({ from = null, announce = true } = {}) {
        const matches = updateCount();
        if (!matches.length) {
            setStatus(findInput.value ? "Nenhuma ocorrência encontrada." : "Digite um termo para localizar.");
            return null;
        }

        const cursor = from === null
            ? Math.max(Number(textarea.selectionEnd) || 0, Number(textarea.selectionStart) || 0)
            : Math.max(0, Number(from) || 0);
        const match = matches.find((item) => item.start >= cursor) || matches[0];
        selectMatch(match, announce ? "Ocorrência selecionada." : "Próxima ocorrência selecionada.");
        return match;
    }

    function applyValue(nextValue, cursor) {
        const maxLength = Number(textarea.maxLength);
        if (maxLength >= 0 && nextValue.length > maxLength) {
            setStatus(`A substituição ultrapassaria o limite de ${maxLength} caracteres deste campo.`, "error");
            return false;
        }

        textarea.value = nextValue;
        const safeCursor = Math.max(0, Math.min(Number(cursor) || 0, nextValue.length));
        textarea.focus();
        textarea.setSelectionRange(safeCursor, safeCursor);
        dispatchTextareaInput(textarea);
        updateCount();
        return true;
    }

    function replaceNext() {
        const needle = findInput.value;
        if (!needle) {
            setStatus("Digite uma palavra ou expressão para substituir.", "error");
            findInput.focus();
            return;
        }

        const matches = currentMatches();
        if (!matches.length) {
            setStatus("Nenhuma ocorrência encontrada.");
            return;
        }

        const selectionStart = Number(textarea.selectionStart) || 0;
        const selectionEnd = Number(textarea.selectionEnd) || 0;
        let match = matches.find((item) => item.start === selectionStart && item.end === selectionEnd);
        if (!match) {
            const cursor = Math.max(selectionEnd, selectionStart);
            match = matches.find((item) => item.start >= cursor) || matches[0];
        }

        const replacement = replaceInput.value;
        const nextValue = textarea.value.slice(0, match.start)
            + replacement
            + textarea.value.slice(match.end);
        const cursor = match.start + replacement.length;
        if (!applyValue(nextValue, cursor)) return;

        const remaining = currentMatches();
        const next = remaining.find((item) => item.start >= cursor) || remaining[0];
        if (next) {
            selectMatch(next, "Texto substituído. Próxima ocorrência selecionada.");
        } else {
            textarea.focus();
            textarea.setSelectionRange(cursor, cursor);
            setStatus("Texto substituído. Não há outras ocorrências.", "success");
        }
    }

    function replaceAll() {
        const needle = findInput.value;
        if (!needle) {
            setStatus("Digite uma palavra ou expressão para substituir.", "error");
            findInput.focus();
            return;
        }

        const matches = currentMatches();
        if (!matches.length) {
            setStatus("Nenhuma ocorrência encontrada.");
            return;
        }

        const replacement = replaceInput.value;
        const originalValue = textarea.value;
        let nextValue = originalValue;
        const originalCursor = Number(textarea.selectionStart) || 0;
        let adjustedCursor = originalCursor;

        for (const match of matches) {
            if (match.end <= originalCursor) {
                adjustedCursor += replacement.length - (match.end - match.start);
            }
        }

        for (const match of [...matches].reverse()) {
            nextValue = nextValue.slice(0, match.start)
                + replacement
                + nextValue.slice(match.end);
        }

        if (!applyValue(nextValue, adjustedCursor)) return;
        const count = matches.length;
        setStatus(`${count} ${count === 1 ? "ocorrência substituída" : "ocorrências substituídas"}.`, "success");
    }

    function openPanel() {
        panel.hidden = false;
        triggerButton?.setAttribute("aria-expanded", "true");
        findInput.focus();
        findInput.select();
        updateCount();
    }

    function closePanel() {
        panel.hidden = true;
        triggerButton?.setAttribute("aria-expanded", "false");
        triggerButton?.focus();
    }

    triggerButton?.addEventListener("click", openPanel);
    closeButton.addEventListener("click", closePanel);
    findNextButton.addEventListener("click", () => findNext());
    replaceNextButton.addEventListener("click", replaceNext);
    replaceAllButton.addEventListener("click", replaceAll);
    findInput.addEventListener("input", updateCount);
    matchCaseInput.addEventListener("change", updateCount);

    findInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            findNext();
        }
    });
    replaceInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            replaceNext();
        }
    });

    textarea.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "h") {
            event.preventDefault();
            openPanel();
        }
    });

    return {
        open: openPanel,
        close: closePanel,
        refresh: updateCount,
    };
}
