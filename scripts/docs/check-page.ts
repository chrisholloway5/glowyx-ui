/** What every page of the docs site must do. The browser tests and `page.ts` ask the same. */
import type { Page } from "@playwright/test";
import type { PageItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn, itemHref } from "../../apps/docs/src/content/kinds.ts";
import { panelOf } from "./panel/scene.ts";

/** The narrowest phone that everything has to fit. */
export const NARROW = 320;

export interface Expected {
  path: string;
  /** Shows the piece, ways to install it and its props. */
  drawn?: boolean;
  /** Opens on its live panel. Without one it opens on an example. */
  panel?: boolean;
  /** Has a table of variants to open. */
  variants?: boolean;
  /** A template alone, as it would be in an app. Its headings are its own, and a row of logos has none. */
  alone?: boolean;
}

/** The pages of a piece. A template also has one where it stands alone. */
export function pagesOf(item: PageItem): Expected[] {
  const drawn = isDrawn(item);
  const own = {
    path: itemHref(item),
    drawn,
    panel: drawn && panelOf(item) !== undefined,
    variants: drawn && item.variants !== null,
  };
  return item.kind === "block" ? [own, { path: `/blocks/${item.id}/`, alone: true }] : [own];
}

/** Presses the button of the variants until they open: before the page's script is there, a press is lost. */
async function openVariants(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: /^Show all \d+ variants$/ });
  const opened = page.getByRole("button", { name: "Hide the variants" });
  await button.waitFor();
  for (let presses = 0; presses < 20; presses += 1) {
    const answer = button.click({ timeout: 1000 }).then(() => opened.waitFor({ timeout: 1000 }));
    if (await answer.then(() => true).catch(() => opened.isVisible())) return;
  }
  throw new Error("the button does nothing");
}

/** Opens a page as wide as a narrow phone and says what is wrong with it. */
export async function pageProblems(page: Page, expected: Expected): Promise<string[]> {
  const { path, drawn, panel, variants, alone } = expected;
  const problems: string[] = [];
  const missing = async (what: string, there: Promise<unknown>) => {
    await there.catch(() => problems.push(`has no ${what}`));
  };
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`says in the console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`throws: ${error.message}`));
  await page.setViewportSize({ width: NARROW, height: 800 });
  const response = await page.goto(path);
  if (!response?.ok()) return [`answers ${response?.status() ?? "nothing"}`];

  if (alone) {
    const drawing = page.locator("main :is(h1, h2, h3, p, li, a, button, input, img, svg)");
    await missing("content", drawing.filter({ visible: true }).first().waitFor());
  } else {
    // A template's page may have two: its own, and the template's.
    await missing("heading", page.locator("main h1").first().waitFor());
  }
  if (drawn) {
    if (panel) {
      await missing("live panel", page.getByRole("region", { name: "Playground" }).waitFor());
    } else {
      const preview = page.getByRole("tab", { name: "Preview", selected: true });
      await missing("preview", preview.first().waitFor());
    }
    await missing("way to install it", page.getByRole("tab", { name: "CLI" }).waitFor());
    await missing("table of props", page.getByRole("table", { name: /props/i }).first().waitFor());
  }
  if (variants) await missing("table of variants", openVariants(page));
  // Of two with one address, links and names find the first alone.
  const twice = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll("#content, h2[id], h3[id]"), ({ id }) => id);
    return [...new Set(ids)].filter(
      (id) => document.querySelectorAll(`#${CSS.escape(id)}`).length > 1,
    );
  });
  for (const id of twice) problems.push(`has two parts with the address #${id}`);
  const width = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth;
  });
  if (width > NARROW) problems.push(`is ${width}px wide in a window of ${NARROW}px`);
  return problems;
}
