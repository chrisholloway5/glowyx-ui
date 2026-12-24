// No & < > or quotes in any of this: React 18 escapes them in a <style>, and the rule is lost.
const control = ":is(a,button,summary,[role=button])";
const able = ":not(:disabled,[aria-disabled=true])";

/** The control around `target` in the state `now`, or `target` itself when no control is around it. */
function selectors(target: string, now: string, inner: string): string {
  return [
    `${control}${able}${now} ${target}${inner}`,
    `${target}${able}${now}:not(${control} *)${inner}`,
  ].join(",");
}

/**
 * The half of `nearControl` that answers a mouse. Use it alone only where keyboard focus gets
 * declarations of its own. A tap doesn't count: a finger leaves nothing hovered when it goes.
 */
export function nearControlHover(target: string, declarations: string, inner = ""): string {
  return `@media (hover:hover){${selectors(target, ":hover", inner)}{${declarations}}}`;
}

/**
 * CSS for an effect's `<style>`: applies `declarations` to `target` while the link, button or summary
 * around it is hovered or has visible focus. With none around it, while `target` itself does. What is
 * disabled answers nothing.
 *
 * `target` is one attribute selector without quotes, such as `[data-glowyx-glitch-text]`. `inner` is
 * added behind it for a part of the target: `"::after"`, or `" [data-letter]"` with its space.
 */
export function nearControl(target: string, declarations: string, inner = ""): string {
  return `${nearControlHover(target, declarations, inner)}${selectors(target, ":focus-visible", inner)}{${declarations}}`;
}
