/**
 * Takes pictures of pieces, to look at: `node packages/ui/e2e/pieces/pictures.ts <folder> <id>…`. Each
 * page in light, dark and wireframe mode at 1280px, in light mode at 320px, and from right to left.
 * Needs the app that build.ts makes.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { hasWireframe } from "./build.ts";
import { loadPieces } from "./list.ts";
import { openPiece, type PieceOptions } from "./page.ts";

const [folder = "", ...ids] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });

const views: Readonly<Record<string, PieceOptions & { width?: number }>> = {
  light: {},
  dark: { mode: "dark" },
  ...(hasWireframe() && { wireframe: { mode: "wireframe" } }),
  phone: { width: 320 },
  rtl: { dir: "rtl" },
};

const browser = await chromium.launch();
try {
  const pages = (await loadPieces()).filter(({ item }) => ids.includes(item.id));
  for (const { id, show } of pages.flatMap(({ pages }) => pages)) {
    // An example's name starts with its piece's id. A block and a table of variants have none.
    const name = show.startsWith(`${id}-`) ? show : `${id}-${show}`;
    await Promise.all(
      Object.entries(views).map(async ([view, { width = 1280, ...options }]) => {
        // The picture holds the whole page, so a low window leaves no empty floor below an example.
        const height = show === "block" ? 720 : 240;
        const page = await browser.newPage({ viewport: { width, height } });
        await openPiece(page, { id, show }, options);
        await page.evaluate(() => window.probes.settle());
        await page.screenshot({ path: join(folder, `${name}-${view}.png`), fullPage: true });
        await page.close();
      }),
    );
  }
} finally {
  await browser.close();
}
