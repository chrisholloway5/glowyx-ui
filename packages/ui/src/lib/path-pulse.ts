/**
 * Light that travels along drawn lines. The lines are the mask of a lane, and one soft light slides
 * under it by `transform` alone, so the compositor does the work: an animated dash or gradient would
 * have the browser paint the whole drawing again for every frame.
 *
 *     <div data-glowyx-example data-paused={…}>
 *       <div data-pulse-rest style={{ "--glowyx-path-pulse-lines": allLines }} />
 *       <div data-pulse-lane="x" style={{ "--glowyx-path-pulse-lines": someLines }}>
 *         <div data-pulse-light />
 *       </div>
 *       <style>{pulseCss("[data-glowyx-example]")}</style>
 *     </div>
 *
 * `data-pulse-rest` is the drawing at rest. Two or three lanes with unequal times keep the lines from
 * pulsing together. The lines are `data:` pictures: where a page's security policy forbids those in
 * `img-src`, neither the lines nor the light show.
 */
import { cobalt, coral } from "./glow.js";

/**
 * The lines as a CSS image for `--glowyx-path-pulse-lines`, `url(data:…)`. `paths` are the `d` of svg
 * paths in a box of `width` by `height`; the drawing stretches to the element, and the lines stay
 * `stroke` pixels wide. Without a path that can be drawn it is an empty picture, which hides the light.
 */
export function pathMask(
  paths: readonly string[],
  width: number,
  height: number,
  stroke: number,
): string {
  const drawn = paths
    // Whatever isn't part of a path would end the attribute or the address.
    .map((path) => path.replace(/[^a-z\d.,+-]+/gi, " ").trim())
    .filter(Boolean)
    // Each on its own, so that one that is wrong takes no other with it.
    .map((path) => `<path vector-effect='non-scaling-stroke' d='${path}'/>`)
    .join("");
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'>` +
    `<g fill='none' stroke='#000' stroke-width='${stroke}' stroke-linejoin='round'>${drawn}</g></svg>`;
  // Only what needs it: encodeURIComponent would make commas three times as long. The address has no
  // quotes around it, since React 18 escapes those in a style element.
  return `url(data:image/svg+xml,${svg.replace(/[^a-z\d.,+\-:/=]/gi, encodeURIComponent).replace(/'/g, "%27")})`;
}

/** The way a light goes along lines in a box of this size: its longer side. */
export function pulseAxis({ width, height }: { width: number; height: number }): "x" | "y" {
  return height > width ? "y" : "x";
}

/** The light from its front to its tail. `lean` is how far 20 degrees reach over the lane. */
function light(angle: number, lean: string): string {
  const first = `var(--glowyx-path-pulse-1,${cobalt})`;
  const second = `var(--glowyx-path-pulse-2,${coral})`;
  // Along the gradient, which leans, a length on the line is cos 20 degrees of itself.
  const at = (share: number) =>
    `calc(${lean}*.342 + var(--glowyx-path-pulse-length,120px)*${Number((share * 0.94).toFixed(3))})`;
  return (
    `linear-gradient(${angle}deg,transparent ${at(0)},${first} ${at(0.05)} ${at(0.2)},` +
    // The dip before the second colour keeps purple out from between cobalt and coral.
    `color-mix(in oklab,${first} 45%,transparent) ${at(0.32)},${second} ${at(0.45)},` +
    // It ends in a trace of its own colour: Firefox draws a grey fringe towards plain transparent.
    `color-mix(in oklab,${second} 1%,transparent) ${at(1)},transparent ${at(1)})`
  );
}

/**
 * The rules for the parts above, for a component's style element. `root` selects the element that has
 * `data-paused`, such as `[data-glowyx-light-paths]`. None of & < > " ' is in the text.
 *
 * `data-pulse-lane` is `x` or `y`; `data-pulse-back` beside it sends the light from right to left, or
 * upwards. On the root or a lane may stand, each beginning with `--glowyx-path-pulse-`: `duration`
 * (6s), `delay` (0s), `length` (120px, measured along the lane), `1` and `2` (the colours of the front
 * and the tail) and `line` (the colour at rest, the border's). With reduced motion the light waits
 * outside its lane, and the drawing at rest is the picture; `at`, a share of the way from 0 to 1,
 * shows it there instead. A part whose lines aren't known yet, as before they are measured, shows
 * nothing. In forced colours the drawing at rest has the colour of text.
 */
export function pulseCss(root: string): string {
  const lane = `${root} [data-pulse-lane]`;
  const lit = `${root} [data-pulse-light]`;
  const [across, down] = [`${root} [data-pulse-lane=x]`, `${root} [data-pulse-lane=y]`];
  const size = (lean: string) => `calc(var(--glowyx-path-pulse-length,120px) + ${lean}*.364)`;
  const at = "var(--glowyx-path-pulse-at,0)";
  // Without the variable `mask` would be none, and the whole light would show.
  const lines = "var(--glowyx-path-pulse-lines,linear-gradient(transparent,transparent))";
  /** From just outside one edge to just outside the other. */
  const way = (share: string, edge: string) => `calc((100% + ${edge})*${share} - 100%)`;
  return [
    `${lane},${root} [data-pulse-rest]{position:absolute;inset:0;overflow:hidden;`,
    `-webkit-mask:${lines} 0 0/100% 100% no-repeat;`,
    `mask:${lines} 0 0/100% 100% no-repeat}`,
    `${root} [data-pulse-rest]{background:var(--glowyx-path-pulse-line,var(--border,oklch(0.9 0.008 265)))}`,
    // There every other background takes the page's own colour, and the drawing would be gone.
    `@media (forced-colors: active){${root} [data-pulse-rest]{background:CanvasText}}`,
    `${lane}{container-type:size}`,
    `${lit}{position:absolute;top:0;left:0;will-change:transform}`,
    `${across} [data-pulse-light]{width:${size("100cqh")};height:100%;background:${light(290, "100cqh")};`,
    `transform:translate3d(${way(at, "100cqw")},0,0)}`,
    `${down} [data-pulse-light]{width:100%;height:${size("100cqw")};background:${light(20, "100cqw")};`,
    `transform:translate3d(0,${way(at, "100cqh")},0)}`,
    `${across}[data-pulse-back] [data-pulse-light]{background:${light(70, "100cqh")};`,
    `transform:translate3d(${way(`(1 - ${at})`, "100cqw")},0,0)}`,
    `${down}[data-pulse-back] [data-pulse-light]{background:${light(160, "100cqw")};`,
    `transform:translate3d(0,${way(`(1 - ${at})`, "100cqh")},0)}`,
    "@keyframes glowyx-path-pulse-x{from{transform:translate3d(-100%,0,0)}to{transform:translate3d(100cqw,0,0)}}",
    "@keyframes glowyx-path-pulse-y{from{transform:translate3d(0,-100%,0)}to{transform:translate3d(0,100cqh,0)}}",
    "@media (prefers-reduced-motion: no-preference){",
    `${lit}{animation:glowyx-path-pulse-x var(--glowyx-path-pulse-duration,6s) linear var(--glowyx-path-pulse-delay,0s) infinite}`,
    `${down} [data-pulse-light]{animation-name:glowyx-path-pulse-y}`,
    `${lane}[data-pulse-back] [data-pulse-light]{animation-direction:reverse}}`,
    `${root}[data-paused] [data-pulse-light]{animation-play-state:paused}`,
  ].join("");
}
