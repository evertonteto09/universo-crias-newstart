import { escapeHtml } from "./utils.js";

export const EMOJI_CATALOG = Object.freeze([
    { id: "1113196881007345726", name: "Fantasminha suquinho", file: "1113196881007345726.png" },
    { id: "1117810861097091134", name: "Zero observando", file: "1117810861097091134.png" },
    { id: "1171628585182838864", name: "Gato na guerra", file: "1171628585182838864.png" },
    { id: "1339388374263271434", name: "Gato fazendo joinha", file: "1339388374263271434.png" },
    { id: "1364037079507533905", name: "Cachorrinho", file: "1364037079507533905.png" },
    { id: "1364037208691970090", name: "Bebê estourado", file: "1364037208691970090.png" },
    { id: "1411891533854150656", name: "Gato palhaço", file: "1411891533854150656.png" },
    { id: "1453803004376645673", name: "Gato emocionado", file: "1453803004376645673.png" },
    { id: "1499030628761600010", name: "Pepe cruz", file: "1499030628761600010.png" },
    { id: "1559955451934802031", name: "Mamaco", file: "1559955451934802031.png" },
    { id: "1568365307570032800", name: "Jogador rebaixado", file: "1568365307570032800.png" },
    { id: "1568365346417549463", name: "Meme Does he know", file: "1568365346417549463.png" },
    { id: "1568365438155366430", name: "Jogador Ruim", file: "1568365438155366430.png" },
    { id: "1568365515498590249", name: "Gato estourado", file: "1568365515498590249.png" },
    { id: "1568365541591355392", name: "Goku análise", file: "1568365541591355392.png" },
    { id: "1568365580900114453", name: "Coeio", file: "1568365580900114453.png" },
    { id: "492031932717072395", name: "Calopsita caboiw", file: "492031932717072395.png" },
    { id: "356771720863940608", name: "Pensante", file: "356771720863940608.png" },
    { id: "585884192361938960", name: "Pensando", file: "585884192361938960.png" },
    { id: "837256747965874216", name: "Knuckles estourado", file: "837256747965874216.png" },
    { id: "954821095310123039", name: "Zero num sei", file: "954821095310123039.png" },
    { id: "1112775991446741053", name: "Zero comendo", file: "1112775991446741053.png" },
    { id: "1245115324383232061", name: "Pica calvo", file: "1245115324383232061.png" },
    { id: "596389627565309952", name: "Gatinho animado", file: "596389627565309952.gif" },
    { id: "611773973927165962", name: "Não creio", file: "611773973927165962.gif" },
    { id: "668674805528133663", name: "Análise", file: "668674805528133663.png" },
    { id: "685287393200439307", name: "Meu Deus...", file: "685287393200439307.png" },
    { id: "953443347148705884", name: "Sr incrível", file: "953443347148705884.png" },
    { id: "954822768556396604", name: "Loli", file: "954822768556396604.png" },
    { id: "955980169884078131", name: "Passarim", file: "955980169884078131.gif" },
    { id: "955980169951191070", name: "Pensando com estilo", file: "955980169951191070.png" },
    { id: "955980178213990400", name: "Pensamento rodante", file: "955980178213990400.gif" },
    { id: "994437701782732859", name: "Gatinho brilhante", file: "994437701782732859.png" },
    { id: "1015018223349010463", name: "Gatinho bravo", file: "1015018223349010463.png" },
    { id: "1021487436410400778", name: "Gatinho misericórdia", file: "1021487436410400778.png" },
    { id: "1175986679639719956", name: "Gatinho sabido", file: "1175986679639719956.png" },
    { id: "1195149647438680147", name: "Willian safado", file: "1195149647438680147.png" },
    { id: "1324556047951855741", name: "Haha brabo", file: "1324556047951855741.png" },
    { id: "1324768186683494421", name: "Gatinho buuhh", file: "1324768186683494421.png" },
    { id: "1402870421493387354", name: "Patinho", file: "1402870421493387354.gif" },
    { id: "1451312944456405252", name: "Pepe nem aí", file: "1451312944456405252.png" },
    { id: "1013540050761429053", name: "Pensamento feliz", file: "1013540050761429053.png" },
    { id: "1112761886375673926", name: "Gatinho coração", file: "1112761886375673926.gif" },
    { id: "1112762408994361526", name: "Gatinho linguinha", file: "1112762408994361526.png" },
    { id: "1112824677178560633", name: "Stitch", file: "1112824677178560633.png" },
    { id: "1112825393355960362", name: "Cachorrinho em chamas", file: "1112825393355960362.gif" },
    { id: "1113198056377159680", name: "Gatinho dançando", file: "1113198056377159680.gif" },
    { id: "1113211116240261140", name: "Gatinho nervoso", file: "1113211116240261140.gif" },
    { id: "1143404088147578952", name: "Sem vergonha", file: "1143404088147578952.png" },
    { id: "1355607891175800972", name: "Hehehe", file: "1355607891175800972.gif" },
    { id: "637032539961294849", name: "Panda triste", file: "637032539961294849.png" },
    { id: "663979425225900044", name: "Pato pensante", file: "663979425225900044.png" },
    { id: "686370257308483612", name: "Gato triste joinha", file: "686370257308483612.png" },
    { id: "732209464924438560", name: "F", file: "732209464924438560.png" },
    { id: "740955741128622080", name: "Pepe timido", file: "740955741128622080.gif" },
    { id: "751159995185365122", name: "Pepe chorando", file: "751159995185365122.png" },
    { id: "1089672880872226866", name: "Garotinha rgb", file: "1089672880872226866.gif" },
    { id: "1175205464825401354", name: "Ratinho comendo", file: "1175205464825401354.gif" },
    { id: "1239648112285454387", name: "Aplauso", file: "1239648112285454387.gif" },
    { id: "1239656161909674034", name: "Panda feliz", file: "1239656161909674034.gif" },
    { id: "1239656545919307877", name: "Passaro pipoca", file: "1239656545919307877.gif" },
    { id: "1264312379387285656", name: "Elmo no inferno", file: "1264312379387285656.gif" },
    { id: "1271193076609847356", name: "Fúria de natal", file: "1271193076609847356.gif" },
    { id: "1320146166595321890", name: "Tapão", file: "1320146166595321890.gif" },
    { id: "1373681226954838156", name: "Emocionada", file: "1373681226954838156.gif" },
    { id: "1373681500574318714", name: "Stitch chorando", file: "1373681500574318714.gif" },
    { id: "1559998892295327835", name: "Digitando", file: "1559998892295327835.gif" },
    { id: "1559998999857987605", name: "Chorando no canto", file: "1559998999857987605.gif" },
    { id: "1559999663673704528", name: "Chocalho de gato", file: "1559999663673704528.gif" },
]);

const EMOJI_BY_ID = new Map(EMOJI_CATALOG.map((emoji) => [emoji.id, emoji]));
const EMOJI_TOKEN_REGEX = /\[\[emoji:(\d{16,20})\]\]/g;
const EMOJI_DIRECTORY_URL = new URL("../../emojis/", import.meta.url);
const VALUE_DESCRIPTOR = typeof HTMLTextAreaElement === "undefined"
    ? null
    : Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
const EDITOR_STATE = new WeakMap();

export function getEmojiMarkup(id) {
    const emoji = EMOJI_BY_ID.get(String(id));
    if (!emoji) return null;

    const imageUrl = new URL(emoji.file, EMOJI_DIRECTORY_URL).href;
    return `<img class="site-emoji" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(emoji.name)}" title="${escapeHtml(emoji.name)}" loading="lazy" decoding="async">`;
}

export function renderEmojiTokens(escapedText) {
    return String(escapedText ?? "").replace(EMOJI_TOKEN_REGEX, (token, id) => {
        return getEmojiMarkup(id) ?? token;
    });
}

export function renderEmojiText(value) {
    return renderEmojiTokens(escapeHtml(value));
}

function getNativeValue(textarea) {
    if (!VALUE_DESCRIPTOR) throw new Error("O editor de emojis precisa ser executado em um navegador.");
    return VALUE_DESCRIPTOR.get.call(textarea);
}

function setNativeValue(textarea, value) {
    if (!VALUE_DESCRIPTOR) throw new Error("O editor de emojis precisa ser executado em um navegador.");
    VALUE_DESCRIPTOR.set.call(textarea, String(value ?? "").replace(/\r\n?/g, "\n"));
}

function emojiTokenLength(id) {
    return `[[emoji:${id}]]`.length;
}

function createEditorEmoji(id) {
    const emoji = EMOJI_BY_ID.get(String(id));
    if (!emoji) return null;

    const image = document.createElement("img");
    image.className = "emoji-editor-atom";
    image.src = new URL(emoji.file, EMOJI_DIRECTORY_URL).href;
    image.alt = emoji.name;
    image.title = emoji.name;
    image.dataset.emojiId = emoji.id;
    image.contentEditable = "false";
    image.draggable = false;
    image.setAttribute("aria-label", emoji.name);
    return image;
}

function createCanonicalFragment(value) {
    const fragment = document.createDocumentFragment();
    const text = String(value ?? "");
    const regex = /\[\[emoji:(\d{16,20})\]\]/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text))) {
        const emoji = createEditorEmoji(match[1]);
        if (!emoji) continue;

        if (match.index > lastIndex) {
            fragment.append(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        fragment.append(emoji);
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        fragment.append(document.createTextNode(text.slice(lastIndex)));
    }

    return fragment;
}

function appendValueToEditor(editor, value) {
    editor.replaceChildren(createCanonicalFragment(value));
}

function serializeEditorNode(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    if (node.tagName === "IMG") {
        const id = node.dataset.emojiId;
        return EMOJI_BY_ID.has(id) ? `[[emoji:${id}]]` : (node.alt || "");
    }

    if (node.tagName === "BR") return "\n";
    return serializeEditorChildren(node);
}

function serializeEditorChildren(parent) {
    const children = [...parent.childNodes];
    let result = "";

    children.forEach((child, index) => {
        const isBlock = child.nodeType === Node.ELEMENT_NODE && ["DIV", "P"].includes(child.tagName);
        if (isBlock) {
            if (result && !result.endsWith("\n")) result += "\n";
            result += serializeEditorNode(child);
            if (index < children.length - 1 && !result.endsWith("\n")) result += "\n";
        } else {
            result += serializeEditorNode(child);
        }
    });

    return result;
}

function getEditorValue(editor) {
    return serializeEditorChildren(editor);
}

function getEditorSelectionOffsets(editor, fallback) {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return { ...fallback };

    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer) && range.startContainer !== editor) {
        return { ...fallback };
    }
    if (!editor.contains(range.endContainer) && range.endContainer !== editor) {
        return { ...fallback };
    }

    try {
        const startRange = document.createRange();
        startRange.selectNodeContents(editor);
        startRange.setEnd(range.startContainer, range.startOffset);
        const endRange = document.createRange();
        endRange.selectNodeContents(editor);
        endRange.setEnd(range.endContainer, range.endOffset);
        return {
            start: serializeEditorChildren(startRange.cloneContents()).length,
            end: serializeEditorChildren(endRange.cloneContents()).length,
        };
    } catch {
        return { ...fallback };
    }
}

function getNodeSerializedLength(node) {
    return serializeEditorNode(node).length;
}

function findDomPointForOffset(editor, requestedOffset) {
    const totalLength = getEditorValue(editor).length;
    let remaining = Math.max(0, Math.min(Number(requestedOffset) || 0, totalLength));

    const walk = (parent) => {
        const children = [...parent.childNodes];
        for (let index = 0; index < children.length; index += 1) {
            const node = children[index];
            const length = getNodeSerializedLength(node);

            if (node.nodeType === Node.TEXT_NODE) {
                if (remaining <= length) return { node, offset: remaining };
                remaining -= length;
                continue;
            }

            if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "IMG") {
                if (remaining === 0) return { node: parent, offset: index };
                if (remaining <= length) {
                    return remaining < length / 2
                        ? { node: parent, offset: index }
                        : { node: parent, offset: index + 1 };
                }
                remaining -= length;
                continue;
            }

            if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR") {
                if (remaining === 0) return { node: parent, offset: index };
                if (remaining <= 1) return { node: parent, offset: index + 1 };
                remaining -= 1;
                continue;
            }

            if (node.nodeType === Node.ELEMENT_NODE) {
                const nestedPoint = walk(node);
                if (nestedPoint) return nestedPoint;
                if (["DIV", "P"].includes(node.tagName) && index < children.length - 1) {
                    if (remaining === 0) return { node: parent, offset: index + 1 };
                    remaining = Math.max(0, remaining - 1);
                }
            }
        }
        return null;
    };

    return walk(editor) ?? { node: editor, offset: editor.childNodes.length };
}

function setEditorSelection(editor, start, end = start, direction = "none") {
    const startPoint = findDomPointForOffset(editor, start);
    const endPoint = findDomPointForOffset(editor, end);
    const range = document.createRange();
    try {
        range.setStart(startPoint.node, startPoint.offset);
        range.setEnd(endPoint.node, endPoint.offset);
    } catch {
        range.selectNodeContents(editor);
        range.collapse(false);
    }

    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    const state = EDITOR_STATE.get(editor);
    if (state) {
        state.lastSelection = {
            start: Math.min(start, end),
            end: Math.max(start, end),
            direction,
        };
    }
}

function dispatchTextareaInput(textarea, sourceEvent = null) {
    let event;
    try {
        event = new InputEvent("input", {
            bubbles: true,
            inputType: sourceEvent?.inputType || "insertText",
            data: sourceEvent?.data ?? null,
        });
    } catch {
        event = new Event("input", { bubbles: true });
    }
    textarea.dispatchEvent(event);
}

function dispatchForwardedEvent(textarea, type, originalEvent) {
    let forwarded;
    if (type === "beforeinput") {
        try {
            forwarded = new InputEvent(type, {
                bubbles: false,
                cancelable: true,
                inputType: originalEvent.inputType || "",
                data: originalEvent.data ?? null,
            });
        } catch {
            forwarded = new Event(type, { cancelable: true });
        }
    } else if (type === "keydown") {
        forwarded = new KeyboardEvent(type, {
            bubbles: false,
            cancelable: true,
            key: originalEvent.key,
            code: originalEvent.code,
            ctrlKey: originalEvent.ctrlKey,
            metaKey: originalEvent.metaKey,
            altKey: originalEvent.altKey,
            shiftKey: originalEvent.shiftKey,
            repeat: originalEvent.repeat,
        });
    } else {
        forwarded = new Event(type, { bubbles: false, cancelable: true });
    }

    textarea.dispatchEvent(forwarded);
    if (forwarded.defaultPrevented) originalEvent.preventDefault();
    if (forwarded.cancelBubble) originalEvent.stopImmediatePropagation();
    return forwarded;
}

function removeAdjacentEmojiAtom(editor, direction) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed) return false;

    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer) && range.startContainer !== editor) return false;

    let parent = range.startContainer;
    let candidate = null;

    if (parent.nodeType === Node.TEXT_NODE) {
        const textOffset = range.startOffset;
        const atBoundary = direction === "backward"
            ? textOffset === 0
            : textOffset === (parent.nodeValue ?? "").length;
        if (!atBoundary) return false;
        candidate = direction === "backward" ? parent.previousSibling : parent.nextSibling;
        parent = parent.parentNode;
    } else {
        candidate = parent.childNodes[direction === "backward" ? range.startOffset - 1 : range.startOffset] ?? null;
    }

    if (!candidate || candidate.nodeType !== Node.ELEMENT_NODE || candidate.tagName !== "IMG" || !EMOJI_BY_ID.has(candidate.dataset.emojiId)) {
        return false;
    }

    const imageParent = candidate.parentNode;
    const imageIndex = [...imageParent.childNodes].indexOf(candidate);
    candidate.remove();

    const caret = document.createRange();
    caret.setStart(imageParent, Math.min(imageIndex, imageParent.childNodes.length));
    caret.collapse(true);
    selection.removeAllRanges();
    selection.addRange(caret);
    syncEditorFromDom(editor, null);
    return true;
}

function insertTextAtEditorSelection(editor, text) {
    const selection = window.getSelection();
    let range;
    if (selection?.rangeCount && (editor.contains(selection.anchorNode) || selection.anchorNode === editor)) {
        range = selection.getRangeAt(0);
    } else {
        const state = EDITOR_STATE.get(editor);
        const offsets = state?.lastSelection ?? { start: getEditorValue(editor).length, end: getEditorValue(editor).length };
        const start = findDomPointForOffset(editor, offsets.start);
        const end = findDomPointForOffset(editor, offsets.end);
        range = document.createRange();
        range.setStart(start.node, start.offset);
        range.setEnd(end.node, end.offset);
    }

    range.deleteContents();
    const textNode = document.createTextNode(String(text ?? ""));
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    syncEditorFromDom(editor, null);
}

function insertCanonicalTextAtEditorSelection(editor, text) {
    const selection = window.getSelection();
    let range;
    if (selection?.rangeCount && (editor.contains(selection.anchorNode) || selection.anchorNode === editor)) {
        range = selection.getRangeAt(0);
    } else {
        const state = EDITOR_STATE.get(editor);
        const offsets = state?.lastSelection ?? { start: getEditorValue(editor).length, end: getEditorValue(editor).length };
        const start = findDomPointForOffset(editor, offsets.start);
        const end = findDomPointForOffset(editor, offsets.end);
        range = document.createRange();
        range.setStart(start.node, start.offset);
        range.setEnd(end.node, end.offset);
    }

    range.deleteContents();
    const fragment = createCanonicalFragment(text);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);
    if (lastNode?.parentNode) range.setStartAfter(lastNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    syncEditorFromDom(editor, null);
}

function syncEditorFromDom(editor, sourceEvent) {
    const state = EDITOR_STATE.get(editor);
    if (!state) return;

    const nextValue = getEditorValue(editor);
    const maxLength = Number(state.textarea.maxLength);
    if (maxLength > 0 && nextValue.length > maxLength) {
        const offsets = getEditorSelectionOffsets(editor, state.lastSelection);
        appendValueToEditor(editor, state.lastValidValue);
        const caret = Math.min(state.lastValidValue.length, offsets.start);
        setEditorSelection(editor, caret, caret);
        editor.dataset.limitReached = "true";
        return;
    }

    state.lastValidValue = nextValue;
    state.lastSelection = getEditorSelectionOffsets(editor, state.lastSelection);
    delete editor.dataset.limitReached;
    setNativeValue(state.textarea, nextValue);
    dispatchTextareaInput(state.textarea, sourceEvent);
}

function installTextareaFacade(textarea, editor, state) {
    Object.defineProperty(textarea, "value", {
        configurable: true,
        get() {
            return getEditorValue(editor);
        },
        set(value) {
            const nextValue = String(value ?? "").replace(/\r\n?/g, "\n");
            setNativeValue(textarea, nextValue);
            appendValueToEditor(editor, nextValue);
            state.lastValidValue = nextValue;
            state.lastSelection = { start: nextValue.length, end: nextValue.length, direction: "none" };
        },
    });

    Object.defineProperty(textarea, "selectionStart", {
        configurable: true,
        get() {
            const current = getEditorSelectionOffsets(editor, state.lastSelection);
            return current.start;
        },
    });
    Object.defineProperty(textarea, "selectionEnd", {
        configurable: true,
        get() {
            const current = getEditorSelectionOffsets(editor, state.lastSelection);
            return current.end;
        },
    });
    Object.defineProperty(textarea, "setSelectionRange", {
        configurable: true,
        value(start, end = start, direction = "none") {
            setEditorSelection(editor, start, end, direction);
        },
    });
    Object.defineProperty(textarea, "setRangeText", {
        configurable: true,
        value(replacement, start, end, selectionMode = "preserve") {
            const value = getEditorValue(editor);
            const current = getEditorSelectionOffsets(editor, state.lastSelection);
            const from = Math.max(0, Math.min(start ?? current.start, value.length));
            const to = Math.max(from, Math.min(end ?? current.end, value.length));
            const inserted = String(replacement ?? "");
            const nextValue = value.slice(0, from) + inserted + value.slice(to);
            this.value = nextValue;

            if (selectionMode === "select") {
                this.setSelectionRange(from, from + inserted.length);
            } else if (selectionMode === "start") {
                this.setSelectionRange(from, from);
            } else if (selectionMode === "preserve") {
                const cursor = current.start <= from ? current.start : current.start >= to
                    ? current.start + inserted.length - (to - from)
                    : from + inserted.length;
                this.setSelectionRange(cursor, cursor);
            } else {
                const cursor = from + inserted.length;
                this.setSelectionRange(cursor, cursor);
            }
        },
    });
    Object.defineProperty(textarea, "focus", {
        configurable: true,
        value(options) {
            editor.focus(options);
        },
    });
}

function mountRichEmojiEditor(textarea) {
    const existing = EDITOR_STATE.get(textarea);
    if (existing) return existing.editor;

    const initialValue = getNativeValue(textarea);
    const editor = document.createElement("div");
    editor.className = "emoji-rich-editor";
    editor.contentEditable = "true";
    editor.spellcheck = true;
    editor.setAttribute("role", "textbox");
    editor.setAttribute("aria-multiline", "true");
    const labelClone = textarea.closest("label")?.cloneNode(true);
    labelClone?.querySelectorAll("textarea, .emoji-rich-editor").forEach((node) => node.remove());
    const labelText = labelClone?.textContent?.replace(/\s+/g, " ").trim();
    editor.setAttribute("aria-label", textarea.getAttribute("aria-label") || labelText || "Texto");
    editor.setAttribute("data-placeholder", textarea.getAttribute("placeholder") || "Escreva aqui...");
    editor.setAttribute("data-maxlength", String(textarea.maxLength > 0 ? textarea.maxLength : ""));
    editor.style.minHeight = `${Math.max(4, Number(textarea.rows) || 6) * 1.5}em`;
    if (textarea.required) editor.setAttribute("aria-required", "true");
    if (textarea.className) editor.classList.add(...textarea.className.split(/\s+/).filter(Boolean));

    const state = {
        textarea,
        editor,
        lastValidValue: initialValue,
        lastSelection: { start: initialValue.length, end: initialValue.length, direction: "none" },
    };
    EDITOR_STATE.set(textarea, state);
    EDITOR_STATE.set(editor, state);

    textarea.parentNode.insertBefore(editor, textarea);
    textarea.classList.add("emoji-source-textarea");
    textarea.required = false;
    textarea.tabIndex = -1;
    textarea.setAttribute("aria-hidden", "true");

    installTextareaFacade(textarea, editor, state);
    appendValueToEditor(editor, initialValue);

    const rememberSelection = () => {
        state.lastSelection = getEditorSelectionOffsets(editor, state.lastSelection);
    };
    ["keyup", "mouseup", "click", "focus", "blur", "input"].forEach((type) => {
        editor.addEventListener(type, rememberSelection);
    });

    editor.addEventListener("beforeinput", (event) => {
        dispatchForwardedEvent(textarea, "beforeinput", event);
        if (event.defaultPrevented) return;

        if (["insertParagraph", "insertLineBreak"].includes(event.inputType)) {
            event.preventDefault();
            insertTextAtEditorSelection(editor, "\n");
            return;
        }

        if (event.inputType === "deleteContentBackward" && removeAdjacentEmojiAtom(editor, "backward")) {
            event.preventDefault();
            return;
        }
        if (event.inputType === "deleteContentForward" && removeAdjacentEmojiAtom(editor, "forward")) {
            event.preventDefault();
        }
    });

    editor.addEventListener("keydown", (event) => {
        dispatchForwardedEvent(textarea, "keydown", event);
        if (event.defaultPrevented) return;

        if (event.key === "Enter") {
            event.preventDefault();
            insertTextAtEditorSelection(editor, "\n");
            return;
        }
        if (event.key === "Backspace" && removeAdjacentEmojiAtom(editor, "backward")) {
            event.preventDefault();
            return;
        }
        if (event.key === "Delete" && removeAdjacentEmojiAtom(editor, "forward")) {
            event.preventDefault();
        }
    });

    editor.addEventListener("input", (event) => {
        if (event.defaultPrevented) return;
        syncEditorFromDom(editor, event);
    });

    editor.addEventListener("copy", (event) => {
        const selection = window.getSelection();
        if (!selection?.rangeCount || selection.isCollapsed) return;
        const range = selection.getRangeAt(0);
        if (!editor.contains(range.commonAncestorContainer) && range.commonAncestorContainer !== editor) return;
        const copiedValue = serializeEditorChildren(range.cloneContents());
        if (event.clipboardData) {
            event.clipboardData.setData("text/plain", copiedValue);
            event.preventDefault();
        }
    });

    editor.addEventListener("cut", (event) => {
        dispatchForwardedEvent(textarea, "cut", event);
        if (event.defaultPrevented) return;
        const selection = window.getSelection();
        if (!selection?.rangeCount || selection.isCollapsed) return;
        const range = selection.getRangeAt(0);
        if (!editor.contains(range.commonAncestorContainer) && range.commonAncestorContainer !== editor) return;
        const cutValue = serializeEditorChildren(range.cloneContents());
        if (event.clipboardData) event.clipboardData.setData("text/plain", cutValue);
        event.preventDefault();
        range.deleteContents();
        syncEditorFromDom(editor, event);
    });

    editor.addEventListener("paste", (event) => {
        dispatchForwardedEvent(textarea, "paste", event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        const plainText = (event.clipboardData?.getData("text/plain") ?? "").replace(/\r\n?/g, "\n");
        insertCanonicalTextAtEditorSelection(editor, plainText);
    });
    editor.addEventListener("drop", (event) => {
        dispatchForwardedEvent(textarea, "drop", event);
        if (!event.defaultPrevented) event.preventDefault();
    });

    const form = textarea.closest("form");
    form?.addEventListener("reset", () => {
        queueMicrotask(() => {
            const resetValue = getNativeValue(textarea);
            appendValueToEditor(editor, resetValue);
            state.lastValidValue = resetValue;
            state.lastSelection = { start: resetValue.length, end: resetValue.length, direction: "none" };
        });
    });

    return editor;
}

let activePickerHost = null;
let globalPickerListenersReady = false;
let pickerSequence = 0;
const pickerTextareaByHost = new WeakMap();

function closePicker(host) {
    if (!host) return;
    const toggle = host.querySelector("[data-emoji-picker-toggle]");
    const panel = host.querySelector("[data-emoji-picker-panel]");
    if (panel) panel.hidden = true;
    if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "😊 Inserir emoji";
    }
    host.dataset.open = "false";
    if (activePickerHost === host) activePickerHost = null;
}

function ensureGlobalPickerListeners() {
    if (globalPickerListenersReady || typeof document === "undefined") return;
    globalPickerListenersReady = true;

    document.addEventListener("click", (event) => {
        if (!activePickerHost) return;
        if (!activePickerHost.isConnected) {
            activePickerHost = null;
            return;
        }
        if (!activePickerHost.contains(event.target)) {
            closePicker(activePickerHost);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && activePickerHost) {
            closePicker(activePickerHost);
        }
    });
}

export function mountEmojiPicker({ textarea, host }) {
    if (!textarea || !host || host.dataset.emojiPickerReady === "true") return;

    const editor = mountRichEmojiEditor(textarea);
    host.dataset.emojiPickerReady = "true";
    host.classList.add("emoji-picker-host");
    pickerTextareaByHost.set(host, textarea);
    ensureGlobalPickerListeners();

    const panelId = `emoji-picker-panel-${++pickerSequence}`;
    host.innerHTML = `
        <button
            type="button"
            class="secondary-button emoji-picker-toggle"
            data-emoji-picker-toggle
            aria-expanded="false"
            aria-controls="${panelId}"
        >
            😊 Inserir emoji
        </button>
        <section
            id="${panelId}"
            class="emoji-picker-panel"
            data-emoji-picker-panel
            aria-label="Tabela de emojis"
            hidden
        >
            <p class="emoji-picker-heading">Escolha um emoji</p>
            <div class="emoji-picker-grid" role="group" aria-label="Emojis disponíveis">
                ${EMOJI_CATALOG.map((emoji) => {
                    const imageUrl = new URL(emoji.file, EMOJI_DIRECTORY_URL).href;
                    return `
                        <button
                            type="button"
                            class="emoji-picker-option"
                            data-emoji-id="${emoji.id}"
                            title="${escapeHtml(emoji.name)}"
                            aria-label="Inserir ${escapeHtml(emoji.name)}"
                        >
                            <img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">
                        </button>
                    `;
                }).join("")}
            </div>
            <p class="emoji-picker-feedback" data-emoji-picker-feedback role="status" aria-live="polite"></p>
        </section>
    `;

    host.addEventListener("click", (event) => {
        const toggle = event.target.closest("[data-emoji-picker-toggle]");
        if (toggle) {
            event.preventDefault();
            if (activePickerHost && activePickerHost !== host) {
                closePicker(activePickerHost);
            }

            const panel = host.querySelector("[data-emoji-picker-panel]");
            const isOpen = host.dataset.open === "true";
            if (isOpen) {
                closePicker(host);
            } else {
                panel.hidden = false;
                host.dataset.open = "true";
                activePickerHost = host;
                toggle.setAttribute("aria-expanded", "true");
                toggle.textContent = "✕ Fechar emojis";
            }
            return;
        }

        const choice = event.target.closest("[data-emoji-id]");
        if (!choice) return;
        event.preventDefault();

        const target = pickerTextareaByHost.get(host);
        const emojiId = choice.dataset.emojiId;
        if (!target || !EMOJI_BY_ID.has(emojiId)) return;

        const token = `[[emoji:${emojiId}]]`;
        const start = Number.isInteger(target.selectionStart) ? target.selectionStart : target.value.length;
        const end = Number.isInteger(target.selectionEnd) ? target.selectionEnd : start;
        const currentValue = String(target.value ?? "");
        const maxLength = Number(target.maxLength);
        const nextLength = currentValue.length - (end - start) + token.length;
        const feedback = host.querySelector("[data-emoji-picker-feedback]");

        if (maxLength > 0 && nextLength > maxLength) {
            if (feedback) feedback.textContent = `Este emoji ultrapassaria o limite de ${maxLength} caracteres.`;
            return;
        }

        target.setRangeText(token, start, end, "end");
        target.dispatchEvent(new Event("input", { bubbles: true }));
        if (feedback) feedback.textContent = `${EMOJI_BY_ID.get(emojiId).name} inserido.`;
        closePicker(host);
        target.focus({ preventScroll: true });
    });

    editor.dataset.emojiRichEditor = "true";
}