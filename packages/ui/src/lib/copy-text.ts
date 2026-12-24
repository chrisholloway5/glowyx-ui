/**
 * What to copy: text, text with the same in HTML, or a function that fetches the text. Call
 * `copyText` in the press itself and let the function do the fetching: after an `await`, Safari
 * refuses.
 */
export type CopySource =
  string | { text: string; html?: string | undefined } | (() => Promise<string>);

/** Selects a hidden piece of text and copies it as a person would, which needs no permission. */
function copyBySelection(text: string, html: string | undefined, near: Element | undefined) {
  const selection = document.getSelection();
  if (!selection || typeof document.execCommand !== "function") return false;

  const focused = document.activeElement;
  // Beside the button: behind an open dialog nothing can be selected.
  let beside = near?.isConnected ? near : focused;
  for (
    let root = beside?.getRootNode();
    root instanceof ShadowRoot;
    root = root.host.getRootNode()
  ) {
    beside = root.host;
  }
  const field =
    focused instanceof HTMLTextAreaElement || focused instanceof HTMLInputElement
      ? focused
      : undefined;
  // null in a field without a caret, such as a checkbox.
  const caret = field
    ? ([field.selectionStart, field.selectionEnd, field.selectionDirection ?? undefined] as const)
    : undefined;
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;

  // A span and not a text box: it is never focused, so no focus trap, screen reader or phone
  // keyboard hears of it.
  const span = document.createElement("span");
  span.textContent = text || " ";
  span.setAttribute("aria-hidden", "true");
  span.style.cssText =
    "all:initial;position:fixed;top:0;left:0;clip-path:inset(50%);white-space:pre;-webkit-user-select:text;user-select:text";
  if (beside?.parentElement && beside !== document.body) beside.after(span);
  else document.body.append(span);

  // First of all listeners, so that the page's own can't change what is copied.
  const fill = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    event.clipboardData.setData("text/plain", text);
    if (html !== undefined) event.clipboardData.setData("text/html", html);
  };
  window.addEventListener("copy", fill, true);
  try {
    selection.selectAllChildren(span);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    window.removeEventListener("copy", fill, true);
    span.remove();
    selection.removeAllRanges();
    if (anchorNode && focusNode) {
      selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
    }
    if (focused instanceof HTMLElement && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
    }
    if (field && caret && caret[0] !== null) field.setSelectionRange(...caret);
  }
}

/** Whether `write` reached the clipboard. It may be missing, throw at once, or be refused later. */
async function attempt(write: () => Promise<void>): Promise<boolean> {
  try {
    await write();
    return true;
  } catch {
    return false;
  }
}

const blob = (text: string, type: string) => new Blob([text], { type });

async function copyFetched(
  fetchText: () => Promise<string>,
  near: Element | undefined,
): Promise<boolean> {
  try {
    const fetched = fetchText();
    // Handed over in the press, before the text is there. An older browser throws here and gets it later.
    const written = await attempt(() => {
      const content = fetched.then((text) => blob(text, "text/plain"));
      content.catch(() => {});
      return navigator.clipboard.write([new ClipboardItem({ "text/plain": content })]);
    });
    return written || (await copyText(await fetched, { near }));
  } catch {
    return false;
  }
}

/**
 * Puts text on the clipboard. Resolves to `true` only if it is there, and never rejects. Works on
 * plain http and in frames too, where the browser has no clipboard API or refuses it. `near` is the
 * button that was pressed: in a dialog, that way needs it.
 */
export async function copyText(
  source: CopySource,
  { near }: { near?: Element | undefined } = {},
): Promise<boolean> {
  if (typeof document === "undefined") return false;
  if (typeof source === "function") return copyFetched(source, near);
  const { text, html } = typeof source === "string" ? { text: source, html: undefined } : source;
  if (html !== undefined) {
    const both = await attempt(() =>
      navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": blob(text, "text/plain"),
          "text/html": blob(html, "text/html"),
        }),
      ]),
    );
    if (both) return true;
    // The other way can write both as well.
    if (copyBySelection(text, html, near)) return true;
  }
  return (
    (await attempt(() => navigator.clipboard.writeText(text))) || copyBySelection(text, html, near)
  );
}
