/**
 * Takes the head of the mails of the template Magazine from its own front page, by day and by night, into
 * templates/magazine/public/pictures/: `node scripts/media/magazine/masthead.ts`, after
 * `node scripts/templates/build.ts magazine`. By hand, not in CI. Look at both before you commit them.
 */
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../items/load.ts";

const SITE = join(repo, ".templates/site");
const PAGE = "/templates/magazine/";
const types: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const browser = await chromium.launch();
for (const [colorScheme, name] of [
  ["light", "masthead"],
  ["dark", "masthead-night"],
] as const) {
  const page = await browser.newPage({
    viewport: { width: 600, height: 400 },
    deviceScaleFactor: 2,
    colorScheme,
  });
  await page.route("**/*", async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = join(SITE, pathname.endsWith("/") ? `${pathname}index.html` : pathname);
    const contentType = types[extname(file)] ?? "text/javascript";
    await route.fulfill({ body: await readFile(file), contentType }).catch(() => route.abort());
  });
  await page.goto(`http://localhost${PAGE}`);
  // Only the name, a little below the edge.
  await page.addStyleTag({
    content: `.front > :not(:first-child), .front [class~="min-h-14"], .front p { display: none !important; }
      .front { height: 168px; } .front .name { margin-top: 14px; }`,
  });
  await page.evaluate(() => document.fonts.ready);
  const picture = await page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 168 } });
  await sharp(picture)
    .png({ palette: true, colours: 64 })
    .toFile(join(repo, `templates/magazine/public/pictures/${name}.png`));
  await page.close();
}
await browser.close();
