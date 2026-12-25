import type { FontItem } from "../../content/item.ts";

type Font = Pick<FontItem["font"], "family" | "dependency" | "fallback">;

/** The name its package gives a font: "Inter Variable", so that it can stand beside a local "Inter". */
export const familyOf = ({ family, dependency }: Font): string =>
  dependency.startsWith("@fontsource-variable/") ? `${family} Variable` : family;

/** A whole value for font-family. */
export const stackOf = (font: Font): string => `"${familyOf(font)}", ${font.fallback}`;

/** The id of an entry with this title: "Noto Sans Thai" is font-noto-sans-thai. */
export const idOf = (title: string): string => `font-${title.toLowerCase().replaceAll(" ", "-")}`;

/** The family that holds the axes beside the weight. The site loads it when somebody moves one. */
export const axesFamilyOf = (font: Font): string => `${familyOf(font)} Axes`;
