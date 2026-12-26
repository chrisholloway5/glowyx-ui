import type { TemplateItem } from "./item.ts";

/** The piece with every value of a setting of a template's look, whose file its stylesheet imports. */
export const presetOf: Readonly<
  Record<Exclude<keyof TemplateItem["look"]["settings"], "theme" | "wireframe">, string>
> = {
  brand: "preset-brand",
  gray: "preset-gray",
  corners: "preset-radius",
  density: "preset-density",
  depth: "preset-shadow",
  fields: "preset-field",
  focus: "preset-focus",
  motion: "preset-motion",
  text: "preset-text",
  night: "preset-night",
  contrast: "mode-contrast",
  signals: "mode-signals",
};
