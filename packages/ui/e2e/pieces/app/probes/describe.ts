/** An element in a report: `button[data-slot=button] "Save changes" (outline, sm, loading)`. */
export function describe(el: Element): string {
  const slot = el.closest("[data-slot]");
  const own = el.getAttribute("data-slot");
  const id = el.id && !/[«:_]/.test(el.id) ? `#${el.id}` : "";
  const mark = own ? `[data-slot=${own}]` : "";
  const text = (el.textContent || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
  const words = text ? ` "${text.length > 40 ? `${text.slice(0, 40)}…` : text}"` : "";
  const inside = !own && slot ? ` in ${slot.getAttribute("data-slot")}` : "";
  const variant = el.closest("[data-variant]")?.getAttribute("data-variant");
  return `${el.localName}${id}${mark}${words}${inside}${variant ? ` (${variant})` : ""}`;
}

/** The first few of many, and how many more there are. */
export function few(problems: readonly string[], limit = 12): string[] {
  const different = [...new Set(problems)];
  return different.length > limit
    ? [...different.slice(0, limit), `and ${different.length - limit} more`]
    : different;
}
