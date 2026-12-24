import { inflateSync } from "node:zlib";

/** What each page of a PDF from Chromium draws, in order: its operators as text. */
function pagesOf(pdf: Buffer): string[] {
  const text = pdf.toString("latin1");
  return Array.from(text.matchAll(/\/Type \/Page\n[\s\S]*?\/Contents (\d+) 0 R/g), ([, id]) => {
    const object = text.indexOf(`\n${id} 0 obj`);
    const start = text.indexOf("stream\n", object) + "stream\n".length;
    const content = pdf.subarray(start, text.indexOf("endstream", start));
    // A blank page's is empty, and not compressed.
    return content.length > 1 ? inflateSync(content).toString("latin1") : "";
  });
}

/** The pages, counted from 1, that fill or draw a line with this colour, given as "#rrggbb". */
export function pagesWith(pdf: Buffer, color: string): number[] {
  return pagesOf(pdf).flatMap((page, i) => {
    const colors = Array.from(page.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) rg\b/gi), ([, ...rgb]) =>
      rgb.map((n) =>
        Math.round(Number(n) * 255)
          .toString(16)
          .padStart(2, "0"),
      ),
    );
    return colors.some((rgb) => `#${rgb.join("")}` === color) ? [i + 1] : [];
  });
}
