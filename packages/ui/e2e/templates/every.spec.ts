/** What holds for every page of every whole template. A new template needs no line here. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { loadItems } from "../../../../scripts/items/load.ts";
import { onlyPieces } from "../../../../scripts/items/only.ts";
import { builtOf, pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { checks } from "../pieces/checks.ts";
import type { Shown } from "../pieces/list.ts";
import { isBuilt, needsBuild, openTemplate, pagesOfTemplate } from "./page.ts";

const only = onlyPieces();
const templates = (await loadItems())
  .filter((item) => item.kind === "template")
  .filter(({ id }) => only?.has(id) ?? true);

/** The checks of the pieces that a page of a site can fail too. Its sections have the rest behind them. */
const { console: quiet, axe, narrow, "large-text": largeText, focus, ...others } = checks;
const shared = {
  console: quiet,
  axe,
  narrow,
  "large-text": largeText,
  focus,
  "reduced-motion": others["reduced-motion"],
};

/**
 * What a page may weigh on its way to a reader, in gzipped bytes. React and Next alone are 134,000 of the
 * scripts, and a header with menus and a drawer 98,000. The styles are those of the whole site, which its pages
 * share. A site that needs more says so in its entry, with the reason.
 */
const most = { html: 80_000, scripts: 360_000, styles: 80_000 };

const attributes = (page: Page, selector: string, name: string) =>
  page
    .locator(selector)
    .evaluateAll((all, name) => all.map((each) => each.getAttribute(name) ?? ""), name);

/** A page without its scripts: what a search engine reads first, and whoever unpacks a shared link. */
const withoutScripts = (html: string) => html.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, "");

for (const { id, pages, size } of templates) {
  if (!isBuilt(id)) {
    // To throw here would stop the tests of all other projects too.
    test(`${id} is built`, () => needsBuild(id));
    continue;
  }

  test.describe(id, () => {
    const paths = pagesOfTemplate(id);

    test("has the pages that its entry names", () => {
      for (const { path } of pages) {
        if (path !== "/404") expect(paths).toContain(`${path.replace(/\/$/, "")}/`);
      }
    });

    test("each page says in its head what it is, and no two say the same", async ({ page }) => {
      const titles = new Map<string, string>();
      for (const path of paths) {
        const html = await readFile(join(SITE, pathOf(id), path, "index.html"), "utf8");
        await page.setContent(withoutScripts(html));
        const title = await page.title();
        expect(titles.get(title), `${path} has the title of another page`).toBeUndefined();
        titles.set(title, path);
        // The first page stands beside the layout, whose pattern for titles goes only to the pages below it.
        const [name = ""] = await attributes(page, "meta[property='og:site_name']", "content");
        expect(name, `${path}: the name of the site`).not.toBe("");
        expect(title, path).toContain(name);
        const [description = ""] = await attributes(page, "meta[name=description]", "content");
        expect(description.length, `${path}: its description`).toBeGreaterThan(40);
        expect(description.length, `${path}: its description`).toBeLessThan(170);
        await expect(page.locator("h1"), path).toHaveCount(1);
        const [picture = ""] = await attributes(page, "meta[property='og:image']", "content");
        await readFile(join(SITE, new URL(picture).pathname));
        const [own = ""] = await attributes(page, "link[rel=canonical]", "href");
        expect(new URL(own).pathname.replace(/\/$/, "")).toBe(
          `${pathOf(id)}${path}`.replace(/\/$/, ""),
        );
      }
    });

    test("has every page in its site map, and no other", async () => {
      // The demo goes without one, which belongs at the root of an address.
      const map = await readFile(join(builtOf(id), "sitemap.xml.body"), "utf8");
      const listed = Array.from(map.matchAll(/<loc>([^<]+)</g), ([, address = ""]) =>
        new URL(address).pathname.replace(pathOf(id), "").replace(/\/?$/, "/"),
      );
      expect(listed.sort()).toEqual(paths);
    });

    test("has a page of its own for a wrong address, which leads back", async ({ page }) => {
      const html = await readFile(join(SITE, pathOf(id), "404.html"), "utf8");
      await page.setContent(withoutScripts(html));
      await expect(page.locator("h1")).toHaveCount(1);
      const links = await attributes(page, "main a[href]", "href");
      expect(links.some((href) => href.startsWith(`${pathOf(id)}/`))).toBe(true);
    });

    test("every link inside leads to a page and a place that is there", async ({ page }) => {
      const places = new Map<string, Set<string>>();
      const links = new Map<string, string[]>();
      for (const path of paths) {
        const html = await readFile(join(SITE, pathOf(id), path, "index.html"), "utf8");
        await page.setContent(withoutScripts(html));
        const address = `${pathOf(id)}${path}`;
        places.set(address, new Set(await attributes(page, "[id]", "id")));
        links.set(address, await attributes(page, "a[href]", "href"));
      }
      const lost: string[] = [];
      for (const [from, targets] of links) {
        for (const target of new Set(targets)) {
          const url = new URL(target, `http://localhost${from}`);
          if (url.origin !== "http://localhost") continue;
          const isFile = /\.[a-z\d]+$/.test(url.pathname);
          const found = places.get(url.pathname.replace(/\/?$/, "/"));
          const place = decodeURIComponent(url.hash.slice(1));
          if (isFile) await readFile(join(SITE, url.pathname)).catch(() => lost.push(target));
          else if (!found || (place && !found.has(place))) lost.push(`${target} on ${from}`);
        }
      }
      expect(lost).toEqual([]);
    });

    test("no page is heavy", async () => {
      const limits = {
        ...most,
        ...(size && { scripts: size.limit }),
        ...(size?.styles && { styles: size.styles }),
      };
      const heavy: string[] = [];
      for (const path of paths) {
        const html = await readFile(join(SITE, pathOf(id), path, "index.html"), "utf8");
        // The one for old browsers says `nomodule`: those of today leave it.
        const scripts = html.matchAll(/<script(?![^>]*nomodule)[^>]*\ssrc="([^"?]+)/gi);
        const styles = html.matchAll(/<link(?=[^>]*rel="stylesheet")[^>]*\shref="([^"?]+)/g);
        const weigh = async (found: Iterable<RegExpMatchArray>) => {
          const files = new Set(Array.from(found, ([, file = ""]) => decodeURIComponent(file)));
          const sizes = [...files].map(
            async (file) => gzipSync(await readFile(join(SITE, file))).length,
          );
          return (await Promise.all(sizes)).reduce((sum, each) => sum + each, 0);
        };
        const weights = {
          html: gzipSync(html).length,
          scripts: await weigh(scripts),
          styles: await weigh(styles),
        };
        expect(weights.scripts, `${path}: its scripts`).toBeGreaterThan(50_000);
        for (const what of ["html", "scripts", "styles"] as const) {
          if (weights[what] > limits[what])
            heavy.push(`${path}: ${what} ${weights[what]} of ${limits[what]}`);
        }
      }
      expect(heavy).toEqual([]);
    });

    const [first = "/", ...further] = paths;
    const pathIn = (address: string) =>
      new URL(address, "http://localhost").pathname.replace(pathOf(id), "").replace(/\/?$/, "/");

    /** Opens the first page, and says of a link on it where it leads and what stands there. */
    async function besideLink(page: Page, context: BrowserContext) {
      await openTemplate(page, { id, show: first });
      // What stands at an address with a question mark may come from the browser, and its title too.
      const inside = `a[href^="${pathOf(id)}/"]:not([href*="#"], [href*="?"]):visible`;
      const links = await attributes(page, inside, "href");
      // The logo leads to the page that is open.
      const target = links.find((link) => further.includes(pathIn(link)));
      if (!target) throw new Error(`nobody sees a link to another page on ${first}`);
      const there = await context.newPage();
      await openTemplate(there, { id, show: pathIn(target) });
      const title = await there.title();
      const heading = await there.locator("h1").first().innerText();
      await there.close();
      const link = page.locator(`a[href="${target}"]:visible`).first();
      return { link, path: pathIn(target), title, heading };
    }

    test("goes from page to page without loading anew", async ({ page, context }) => {
      test.skip(further.length === 0, "it has one page");
      const { link, path, title } = await besideLink(page, context);
      await page.evaluate(() => Object.assign(window, { stayed: true }));
      await link.click();
      await expect(page).toHaveURL(({ pathname }) => pathIn(pathname) === path);
      await expect(page).toHaveTitle(title);
      expect(await page.evaluate(() => "stayed" in window)).toBe(true);
    });

    test("opens a page also when what is fetched ahead of it breaks off", async ({
      page,
      context,
    }) => {
      test.skip(further.length === 0, "it has one page");
      const { link, heading } = await besideLink(page, context);
      // Next.js draws nothing where a page should be if its prefetch breaks off after the page's own answer.
      await page.route(/_rsc=/, async (route) => {
        const headers = route.request().headers();
        const isAhead = (headers["next-router-segment-prefetch"] ?? "").includes("__PAGE__");
        if (isAhead || !headers["next-router-prefetch"]) {
          await new Promise((done) => setTimeout(done, 200));
        }
        await (isAhead ? route.abort("connectionreset") : route.fallback());
      });
      await link.click();
      await expect(page.locator("h1").first()).toHaveText(heading, { useInnerText: true });
    });

    test("says that a page is on its way when that takes a while", async ({ page, context }) => {
      test.skip(further.length === 0, "it has one page");
      const { link, heading } = await besideLink(page, context);
      let answer = () => {};
      const isAnswered = new Promise<void>((done) => {
        answer = done;
      });
      await page.route(/_rsc=/, async (route) => {
        await isAnswered;
        await route.fallback();
      });
      const sign = page.locator("[data-page-coming]");
      await link.click();
      await expect(sign).toHaveCSS("opacity", "1");
      answer();
      await expect(page.locator("h1").first()).toHaveText(heading, { useInnerText: true });
      await expect(sign).toHaveCount(0);
    });

    // The page for wrong addresses is one that people see too.
    for (const path of [...paths, "/404/"]) {
      const shown: Shown = { id, kind: "template", show: path, open: openTemplate };
      for (const [name, check] of Object.entries(shared)) {
        test(`${path} ${name}`, async ({ page }) => {
          if (name === "focus") test.slow();
          const problems = await check(page, shown);
          if (problems.length > 0) throw new Error(problems.join("\n"));
        });
      }

      test(`${path} without scripts`, async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await openTemplate(page, shown, { scripts: false });
        await expect(page.locator("h1")).toBeVisible();
        // What only a script would bring to light. A text for another width is seen in that one.
        const unseenAt = async (width: number) => {
          await page.setViewportSize({ width, height: 800 });
          return await page.locator("main :is(h1, h2, h3, p, a)").evaluateAll((all) => {
            const words = (text: string) => text.replace(/\s+/g, " ").trim();
            // biome-ignore lint/performance/useDomNodeTextContent: what is seen, and not all that is there
            const seen = words(document.querySelector("main")?.innerText ?? "");
            return (
              all
                .filter((each) => !each.closest("[hidden], details, .sr-only, [aria-hidden=true]"))
                // Words for paper alone, such as the address of the page.
                .filter((each) => !each.closest('[class~="hidden"][class~="print:block"]'))
                // A form that needs a script may be put away, if words are seen in its place. The rules
                // of a style are none.
                .filter((each) => {
                  const away = each.closest('[class~="noscript:hidden"]');
                  const others = [...(away?.parentElement?.children ?? [])];
                  return !others.some(
                    (other) =>
                      other instanceof HTMLElement &&
                      other.matches('[class~="noscript:block"], noscript') &&
                      other.checkVisibility() &&
                      // biome-ignore lint/performance/useDomNodeTextContent: what is seen, and not all that is there
                      words(other.innerText),
                  );
                })
                .filter((each) =>
                  each.checkVisibility()
                    ? !each.checkVisibility({ opacityProperty: true })
                    : !seen.includes(words(each.textContent)),
                )
                .map((each) => words(each.textContent))
            );
          });
        };
        const onPhones = await unseenAt(390);
        expect((await unseenAt(1280)).filter((text) => onPhones.includes(text))).toEqual([]);
        await context.close();
      });

      test(`${path} stays as wide as a phone with long words in its headings`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await openTemplate(page, shown);
        const wider = await page.evaluate(() => {
          const headings = [...document.querySelectorAll("main :is(h1, h2, h3, h4)")].filter(
            (each) => each.checkVisibility() && !each.closest(".sr-only"),
          );
          for (const each of headings) {
            const texts = document.createTreeWalker(each, NodeFilter.SHOW_TEXT);
            while (texts.nextNode()) {
              const text = texts.currentNode as Text;
              if (/\p{L}{3}/u.test(text.data)) text.data = "Donaudampfschifffahrtskapitän";
            }
          }
          return document.documentElement.scrollWidth - innerWidth;
        });
        expect(wider).toBeLessThanOrEqual(0);
      });

      test(`${path} stays where it is while it wakes up`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openTemplate(page, shown);
        const moved = await page.evaluate(
          () =>
            new Promise<number>((done) => {
              let sum = 0;
              new PerformanceObserver((list) => {
                for (const each of list.getEntries())
                  sum += (each as unknown as { value: number }).value;
              }).observe({ type: "layout-shift", buffered: true });
              setTimeout(() => done(sum), 1000);
            }),
        );
        expect(moved).toBeLessThan(0.01);
      });
    }

    test("prints dark words on white paper, also at night", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await openTemplate(page, { id, show: "/" });
      await expect(page.locator("html")).toHaveClass(/(^| )dark( |$)/);
      await page.emulateMedia({ media: "print", colorScheme: "dark" });
      const pale = await page.evaluate(() => {
        dispatchEvent(new Event("beforeprint"));
        const brush = document
          .createElement("canvas")
          .getContext("2d", { willReadFrequently: true });
        if (!brush) throw new Error("no canvas");
        // On white, as the browser leaves out every ground that doesn't ask to be printed.
        const contrast = (color: string) => {
          brush.fillStyle = "#fff";
          brush.fillRect(0, 0, 1, 1);
          brush.fillStyle = color;
          brush.fillRect(0, 0, 1, 1);
          const [r = 0, g = 0, b = 0] = [...brush.getImageData(0, 0, 1, 1).data].map((each) =>
            each <= 10 ? each / 3294.6 : ((each / 255 + 0.055) / 1.055) ** 2.4,
          );
          return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
        };
        return [...document.querySelectorAll("main :is(h1, h2, h3, p)")]
          .filter((each) => {
            const { color, printColorAdjust } = getComputedStyle(each);
            return each.checkVisibility() && printColorAdjust !== "exact" && contrast(color) < 4.5;
          })
          .map((each) => each.textContent);
      });
      expect(pale).toEqual([]);
      await page.evaluate(() => dispatchEvent(new Event("afterprint")));
      await expect(page.locator("html")).toHaveClass(/(^| )dark( |$)/);
    });
  });
}
