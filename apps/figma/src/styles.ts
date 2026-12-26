/** Makes the library's text styles and shadows as styles in Figma, or brings them up to date. */
import type { EffectStyle, Figma } from "./api.ts";
import type { Fonts } from "./fonts.ts";
import type { KitEffectStyle, KitTextStyle } from "./kit.ts";
import { byMark, mark } from "./marks.ts";
import { effectOf, type Light, type Supply } from "./paint.ts";

export async function makeTextStyles(
  figma: Figma,
  fonts: Fonts,
  supply: Supply,
  wanted: readonly KitTextStyle[],
): Promise<void> {
  const made = byMark(await figma.getLocalTextStylesAsync());
  for (const { name, description, run } of wanted) {
    const key = `text:${name}`;
    const style = made.get(key) ?? figma.createTextStyle();
    // A style that was changed by hand may have a font that isn't loaded. Setting the font needs none.
    style.fontName = await fonts.get(run);
    style.name = name;
    style.description = description;
    style.fontSize = run.size;
    style.letterSpacing = { value: run.spacing ?? 0, unit: "PIXELS" };
    style.lineHeight =
      run.line === undefined ? { unit: "AUTO" } : { value: run.line, unit: "PIXELS" };
    const size = run.sizeVariable && supply.variable(run.sizeVariable, "both");
    if (size) style.setBoundVariable("fontSize", size);
    mark(style, key);
  }
}

/** By the variable's name and the light: "shadow-md", "shadow-md/dark". */
export type EffectStyles = ReadonlyMap<string, EffectStyle>;

export async function makeEffectStyles(
  figma: Figma,
  supply: Supply,
  wanted: readonly KitEffectStyle[],
  lights: readonly Light[],
): Promise<EffectStyles> {
  const made = byMark(await figma.getLocalEffectStylesAsync());
  const found = new Map<string, EffectStyle>();
  for (const light of lights) {
    const suffix = light === "dark" ? "/dark" : "";
    for (const { name, path, description, shadows } of wanted) {
      const key = `effect:${name}${suffix}`;
      const style = made.get(key) ?? figma.createEffectStyle();
      style.name = light === "dark" ? `${path}, dark` : path;
      style.description = description;
      style.effects = shadows.map((shadow) => effectOf(supply, shadow, light));
      mark(style, key);
      found.set(`${name}${suffix}`, style);
    }
  }
  return found;
}
