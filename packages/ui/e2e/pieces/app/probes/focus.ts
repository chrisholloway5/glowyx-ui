import { frames } from "./calm.ts";
import { describe, few } from "./describe.ts";

const looks = [
  "outline",
  "box-shadow",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "background-color",
  "background-image",
  "color",
  "fill",
  "stroke",
  "text-decoration",
  "opacity",
  "transform",
  "translate",
  "scale",
  "clip-path",
] as const;

/** A style without what nobody sees: an outline that is transparent, the empty shadows of a utility. */
function look(style: CSSStyleDeclaration): string {
  return looks
    .map((name) => {
      const value = style.getPropertyValue(name);
      if (name === "outline" || name.startsWith("border-")) {
        const colour =
          name === "outline" ? style.outlineColor : style.getPropertyValue(`${name}-color`);
        const width = style.getPropertyValue(`${name}-width`);
        const kind = style.getPropertyValue(`${name}-style`);
        return kind === "none" || width === "0px" || clear(colour) ? "" : value;
      }
      if (name === "box-shadow") {
        return value
          .split(/,(?![^(]*\))/)
          .filter((shadow) => !clear(shadow) && /[1-9]/.test(shadow.replace(/\w+\([^)]*\)/, "")))
          .join();
      }
      return value;
    })
    .join("|");
}

/** Whether a colour, or what names one, is see-through. */
const clear = (value: string) => /\btransparent\b|rgba\([^)]*, 0\)|\/ 0(\.0+)?%?\)/.test(value);

/** The look of an element and of all that could show its focus for it: what is in, beside and around it. */
function lookAround(el: Element): string {
  const near = [el, ...Array.from(el.querySelectorAll("*")).slice(0, 40)];
  for (let up = el.parentElement, i = 0; up && up !== document.body && i < 5; i++) {
    near.push(...(i === 0 ? Array.from(up.children).slice(0, 12) : []), up);
    up = up.parentElement;
  }
  return near
    .flatMap((each) =>
      [undefined, "::before", "::after"].flatMap((pseudo) => {
        const style = getComputedStyle(each, pseudo);
        return pseudo && style.content === "none" ? [] : [look(style)];
      }),
    )
    .join("\n");
}

const focusable =
  "a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]";

/** Where Base UI catches the focus to send it on. Nobody stays there. */
const guard = (el: Element) => el.matches("[data-base-ui-focus-guard], [data-base-ui-inert] *");

/** A place that script moves the focus to, such as a dialog or the page's main part: it isn't pressed or typed in. */
const container = (el: Element) =>
  el.getAttribute("tabindex") === "-1" &&
  !el.matches(
    "a[href], button, input, select, textarea, [role=button], [role=checkbox], [role=gridcell], [role=link], [role^=menuitem], [role=option], [role=radio], [role=slider], [role=spinbutton], [role=switch], [role=tab], [role=treeitem]",
  );

/** The name a screen reader says for each of them. */
async function namesOf(els: readonly Element[]): Promise<Map<Element, string>> {
  const { default: axe } = await import("axe-core");
  const { text } = axe.commons as unknown as {
    text: { accessibleText: (el: Element) => string };
  };
  axe.setup(document);
  try {
    return new Map(els.map((el) => [el, text.accessibleText(el).trim()]));
  } finally {
    axe.teardown();
  }
}

/**
 * Focuses everything that takes focus, as a keyboard would, and says what doesn't show it or has no
 * name. Press a key before: a browser shows focus only to those who use the keyboard.
 */
export async function focusProblems(): Promise<string[]> {
  const problems: string[] = [];
  const still = document.createElement("style");
  still.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
  document.head.append(still);
  const blur = () => (document.activeElement as HTMLElement | null)?.blur();
  const all = Array.from(document.querySelectorAll<HTMLElement>(focusable)).filter(
    (el) => !guard(el) && !container(el),
  );
  const names = await namesOf(all);
  for (const el of all) {
    blur();
    await frames(1);
    if (!el.isConnected) continue;
    const before = lookAround(el);
    el.focus();
    // Hidden or disabled: it doesn't take focus after all.
    if (document.activeElement !== el) continue;
    if (!el.matches(":focus-visible")) throw new Error("The page takes this for a mouse");
    await frames(1);
    let shown = lookAround(el) !== before;
    // What lights up through an effect of React's needs a moment more.
    if (!shown) {
      await frames(3);
      shown = lookAround(el) !== before;
    }
    if (!shown) problems.push(`${describe(el)} doesn't show its focus`);
    if (!names.get(el)) problems.push(`${describe(el)} takes focus and has no name`);
  }
  blur();
  still.remove();
  return few(problems);
}
