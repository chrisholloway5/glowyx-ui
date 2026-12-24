/** What may take the focus by itself. The rest is asked in `takesFocus`. */
const CANDIDATES =
  "a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]";

/** The element round this one as the page is drawn: through slots, and out of a shadow root. */
function above(element: Element): Element | null {
  const parent: Node | null = element.assignedSlot ?? element.parentNode;
  if (parent?.nodeType === Node.DOCUMENT_FRAGMENT_NODE) return (parent as ShadowRoot).host ?? null;
  return parent?.nodeType === Node.ELEMENT_NODE ? (parent as Element) : null;
}

/** The number in `tabindex`, or `undefined` without a valid one. The property is wrong for editors and players. */
function tabIndexOf(element: Element): number | undefined {
  const index = Number.parseInt(element.getAttribute("tabindex") ?? "", 10);
  return Number.isNaN(index) ? undefined : index;
}

/** Whether people can type in what stands directly in this element. */
function isEditable(element: Element | null): boolean {
  for (let at = element; at; at = at.parentElement) {
    const value = at.getAttribute("contenteditable")?.toLowerCase();
    if (value === "false") return false;
    if (value === "" || value === "true" || value === "plaintext-only") return true;
    // Any other word, such as "inherit", leaves it to the element round this one.
  }
  return false;
}

/** Whether this is the line of a `<details>` that opens it. Any further summary is plain text. */
function isOpener(element: Element): boolean {
  const parent = element.parentElement;
  return (
    parent?.localName === "details" &&
    [...parent.children].find((child) => child.localName === "summary") === element
  );
}

/** Whether its kind takes the focus, wherever it is. */
function takesFocus(element: Element): boolean {
  if (!element.matches(CANDIDATES) || element.matches(":disabled")) return false;
  if (element.localName === "input" && (element as HTMLInputElement).type === "hidden")
    return false;
  if (tabIndexOf(element) !== undefined) return true;
  switch (element.localName) {
    case "summary":
      return isOpener(element);
    // In an editor a link is text, and only the editor as a whole has the focus.
    case "a":
      return !isEditable(element.parentElement);
    case "button":
    case "input":
    case "select":
    case "textarea":
    case "iframe":
    case "audio":
    case "video":
      return true;
    default:
      return isEditable(element) && !isEditable(element.parentElement);
  }
}

/** Whether it is drawn, and nothing round it is inert. */
function isReachable(element: Element): boolean {
  if (!element.isConnected) return false;
  // Safari before 17.4 and jsdom don't have it, and get their answer from the styles further down.
  const knows = typeof element.checkVisibility === "function";
  // The second name is what Chrome called the first one until version 121.
  if (knows && !element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })) {
    return false;
  }
  if (!knows && !/^(visible)?$/.test(getComputedStyle(element).visibility)) return false;
  for (let at: Element | null = element; at; at = above(at)) {
    if (at.hasAttribute("inert")) return false;
    if (knows) continue;
    if (getComputedStyle(at).display === "none") return false;
    const parent: Element | null = at.parentElement;
    if (parent?.localName === "details" && !parent.hasAttribute("open") && !isOpener(at)) {
      return false;
    }
    // Drawn only where the shadow root has a slot for it.
    if (parent?.shadowRoot && !at.assignedSlot) return false;
  }
  return true;
}

/**
 * Whether `element.focus()` would work right now: not on what is disabled, hidden, inert or not made
 * for it. `tabindex="-1"` counts, though Tab passes it by.
 *
 * It reads the page as it is, so call it in an event or an effect, never while rendering.
 */
export function isFocusable(element: Element): boolean {
  // Such a host hands the focus to the first thing inside that takes it.
  if (element.shadowRoot?.delegatesFocus) {
    return [...element.shadowRoot.querySelectorAll("*")].some(isFocusable);
  }
  return takesFocus(element) && isReachable(element);
}

/** What Tab reaches in `elements` and all they hold, a positive tabindex first. */
function stopsIn(elements: Iterable<Element>): HTMLElement[] {
  const found: { index: number; stops: HTMLElement[] }[] = [];
  const visit = (element: Element) => {
    const { shadowRoot } = element;
    const index = tabIndexOf(element) ?? 0;
    if (index >= 0 && !shadowRoot?.delegatesFocus && isFocusable(element)) {
      found.push({ index, stops: [element as HTMLElement] });
    }
    const slotted =
      element.localName === "slot" ? (element as HTMLSlotElement).assignedElements() : [];
    if (shadowRoot || slotted.length > 0) {
      // Each shadow root and each slot has an order of its own, and stands in this one as a whole.
      if (index >= 0) found.push({ index, stops: stopsIn(shadowRoot?.children ?? slotted) });
    } else {
      for (const child of element.children) visit(child);
    }
  };
  for (const element of elements) visit(element);
  return found
    .sort(
      (a, b) => (a.index || Number.POSITIVE_INFINITY) - (b.index || Number.POSITIVE_INFINITY) || 0,
    )
    .flatMap(({ stops }) => stops);
}

const isGroupedRadio = (element: Element): element is HTMLInputElement =>
  element.localName === "input" &&
  (element as HTMLInputElement).type === "radio" &&
  (element as HTMLInputElement).name !== "";

const inOneGroup = (a: HTMLInputElement, b: HTMLInputElement) =>
  a.name === b.name && a.form === b.form && a.getRootNode() === b.getRootNode();

/**
 * The elements inside `root` that Tab stops at, in the order it reaches them. Radio buttons of one
 * group are one stop: the chosen one, or the first while none is. Open shadow roots are looked into;
 * closed ones and frames can't be. `root` itself isn't in the list, nor are the areas of an image map.
 *
 * It reads the page as it is, so call it in an event or an effect, never while rendering. A box that
 * scrolls is only in it with a `tabindex` of its own: browsers disagree on whether Tab stops there.
 * Links are in it, though Safari's Tab passes them by unless its user has asked for them.
 */
export function tabbableIn(root: Element): HTMLElement[] {
  const seen: HTMLInputElement[] = [];
  return stopsIn(root.shadowRoot?.children ?? root.children).filter((element) => {
    if (!isGroupedRadio(element)) return true;
    const scope = element.getRootNode() as Document | ShadowRoot;
    const chosen = [...scope.querySelectorAll<HTMLInputElement>('input[type="radio" i]')].find(
      // One that is disabled or hidden can't stand for its group: Chrome and Firefox take the first then.
      (radio) => radio.checked && inOneGroup(radio, element) && isFocusable(radio),
    );
    // Also when the chosen one lies outside root: Tab passes the others by all the same.
    if (chosen) return chosen === element;
    if (seen.some((radio) => inOneGroup(radio, element))) return false;
    seen.push(element);
    return true;
  });
}
