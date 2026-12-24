import type { FontFallback, FontMetrics } from "../../packages/ui/src/lib/font-fallbacks.ts";

/** What the package's own module exports. */
interface Fallbacks {
  fontFallbacks: Readonly<Record<string, FontMetrics>>;
  fontFallbackCss: (font: string) => FontFallback;
}

/** The stylesheet of each font that has a stand-in, by its name: `inter.css`. */
export function cssFiles({
  fontFallbacks,
  fontFallbackCss,
}: Fallbacks): ReadonlyMap<string, string> {
  return new Map(
    Object.keys(fontFallbacks).flatMap((id): [string, string][] => {
      const { css, fontFamily } = fontFallbackCss(id);
      if (!css) return [];
      return [
        [
          `${id.replace(/^font-/, "")}.css`,
          `/* A stand-in while the font loads. Use it with: font-family: ${fontFamily}; */\n${css}`,
        ],
      ];
    }),
  );
}
