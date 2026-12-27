import type { Browser, Page } from "@playwright/test";
import { appDir } from "../pieces/build.ts";
import { serve } from "../pieces/page.js";

/**
 * The same page in a browser that runs no scripts, as it stands now: what a server sent and nothing woke
 * up. Open the piece in `page` first. Close the page's context at the end.
 */
export async function withoutScripts(browser: Browser, page: Page): Promise<Page> {
  const html = await page.content();
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: page.viewportSize(),
  });
  const still = await context.newPage();
  const origin = await serve(still, appDir, undefined);
  await still.route(`${origin}/still`, (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: html.replace("<head>", `<head><base href="${page.url()}">`),
    }),
  );
  await still.goto(`${origin}/still`);
  return still;
}
