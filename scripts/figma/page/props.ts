/** The properties that are read of every element. Their place in the list is their place in a style. */
const sides = ["top", "right", "bottom", "left"] as const;
const corners = ["top-left", "top-right", "bottom-right", "bottom-left"] as const;

export const PROPS = [
  "display",
  "position",
  "visibility",
  "opacity",
  "z-index",
  "isolation",
  "transform",
  "translate",
  "overflow-x",
  "overflow-y",
  "clip-path",
  "flex-direction",
  "flex-grow",
  "align-self",
  "align-items",
  "justify-content",
  "row-gap",
  "column-gap",
  "min-height",
  ...sides.map((side) => `padding-${side}` as const),
  ...sides.map((side) => `border-${side}-width` as const),
  ...sides.map((side) => `border-${side}-style` as const),
  ...sides.map((side) => `border-${side}-color` as const),
  ...corners.map((corner) => `border-${corner}-radius` as const),
  "outline-style",
  "outline-width",
  "outline-color",
  "outline-offset",
  "background-color",
  "background-image",
  "background-size",
  "background-position",
  "background-repeat",
  "background-clip",
  "background-origin",
  "box-shadow",
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "letter-spacing",
  "line-height",
  "text-align",
  "text-indent",
  "text-transform",
  "text-decoration-line",
  "text-decoration-color",
  "text-decoration-style",
  "text-decoration-thickness",
  "text-underline-offset",
  "white-space",
  "text-wrap-style",
  "text-overflow",
  "-webkit-line-clamp",
  "-webkit-text-fill-color",
  "-webkit-text-stroke-color",
  "-webkit-text-stroke-width",
  "paint-order",
  "writing-mode",
  "direction",
  "filter",
  "backdrop-filter",
  "mix-blend-mode",
  "mask-image",
  "mask-size",
  "mask-position",
  "mask-repeat",
  "mask-composite",
  "mask-origin",
  "mask-clip",
  "object-fit",
  "content",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "vector-effect",
  "stop-color",
  "stop-opacity",
  "width",
  "height",
] as const;
export type Prop = (typeof PROPS)[number];

/** Read a second time as a sheet says them, before the page works them out: "auto", "100%". */
export const MAPPED = [
  "width",
  "height",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
] as const;

const places = new Map<string, number>(PROPS.map((name, at) => [name, at]));

/** The value of a property in a style that the page gave. */
export const get = (style: readonly string[] | undefined, name: Prop): string =>
  style?.[places.get(name) ?? -1] ?? "";

/** A width, height or margin as the sheet says it. */
export const said = (style: readonly string[] | undefined, name: (typeof MAPPED)[number]): string =>
  style?.[PROPS.length + MAPPED.indexOf(name)] ?? "";

/** A length in pixels, 0 for a word such as "auto". */
export const px = (style: readonly string[] | undefined, name: Prop): number =>
  Number.parseFloat(get(style, name)) || 0;
