import { expect, type Page, test } from "@playwright/test";
import axe from "axe-core";
import { NARROW, pageProblems } from "../../../scripts/docs/check-page";
import { guideHref, guideList } from "../src/content/guides";
import { itemHref } from "../src/content/kinds";
import { movedSections } from "../src/content/moved";
import { effectLists } from "../src/content/what-pieces-do";
import { items } from "../src/lists/items";

const guides = guideList.map(({ slug }) => guideHref(slug));

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function axeProblems(page: Page) {
  await page.evaluate(axe.source);
  return page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
    });
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target)}`);
  });
}

/** What scrolls takes the focus as soon as the page has measured it, so ask until then. */
const passesAxe = (page: Page) => expect.poll(() => axeProblems(page)).toEqual([]);

/**
 * What moves by itself in the page's own content now. What follows the scrolling is always "running",
 * and moves only with it.
 */
const running = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((animation) => {
        const { target } = animation.effect as KeyframeEffect;
        return (
          animation.playState === "running" &&
          animation.timeline === document.timeline &&
          target?.closest("main") != null
        );
      }).length,
  );

for (const path of guides) {
  test.describe(path, () => {
    test("fits every width and larger text, and is silent in the console", async ({ page }) => {
      expect(await pageProblems(page, { path })).toEqual([]);
      for (const width of [768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await sideways(page), `${width}px`).toBeLessThanOrEqual(0);
      }
      // Larger text, and the space between letters, words and lines that WCAG 1.4.12 asks room for.
      await page.setViewportSize({ width: NARROW, height: 800 });
      for (const css of [
        "html { font-size: 200% }",
        "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
      ]) {
        const style = await page.addStyleTag({ content: css });
        expect(await sideways(page), css).toBeLessThanOrEqual(0);
        await style.evaluate((element) => (element as HTMLElement).remove());
      }
    });

    test("leads to each of its sections, clear of the header", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const header = page.locator("header").first();
      const links = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
      for (const link of await links.all()) {
        await link.click();
        const id = (await link.getAttribute("href"))?.slice(1);
        const heading = page.locator(`[id="${id}"]`);
        await expect(heading).toBeInViewport({ ratio: 1 });
        const [top, bottom] = await Promise.all([
          heading.evaluate((element) => element.getBoundingClientRect().top),
          header.evaluate((element) => element.getBoundingClientRect().bottom),
        ]);
        expect(top, id).toBeGreaterThanOrEqual(bottom);
      }
    });

    test("has nothing that axe finds, on a phone by day and a desktop by night", async ({
      page,
    }) => {
      await page.setViewportSize({ width: NARROW, height: 800 });
      await page.goto(path);
      await passesAxe(page);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.evaluate(() => localStorage.setItem("glowyx-theme", "dark"));
      await page.reload();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await passesAxe(page);
    });

    test("says every word without script, and has no button that does nothing", async ({
      page,
      browser,
    }) => {
      const count = (on: Page) =>
        Promise.all(["h2", "pre", "ol > li"].map((what) => on.locator(`main ${what}`).count()));
      await page.goto(path);
      const context = await browser.newContext({ javaScriptEnabled: false });
      const still = await context.newPage();
      await still.goto(path);
      expect(await count(still)).toEqual(await count(page));
      const buttons = still.locator("main button:visible:not([inert] *)");
      // The pieces that a guide shows are drawn as they are. What belongs to the site goes.
      expect(await buttons.filter({ hasText: /^(Copy|Pause motion|Play motion)/ }).count()).toBe(0);
      await context.close();
    });
  });
}

test.describe("Motion", () => {
  const path = guideHref("motion");
  const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

  test("stops the panel, and it stays stopped until the visitor starts it", async ({ page }) => {
    await page.goto(path);
    await expect.poll(() => running(page)).toBeGreaterThan(0);
    await button(page, "Pause motion").press("Enter");
    await expect.poll(() => running(page)).toBe(0);
    await expect(button(page, "Play motion")).toBeFocused();
    await page.reload();
    await expect(button(page, "Play motion")).toBeVisible();
    expect(await running(page)).toBe(0);
    await button(page, "Play motion").click();
    await expect.poll(() => running(page)).toBeGreaterThan(0);
  });

  test("has a sentence in place of the button for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.getByText("Your system asks for less motion")).toBeVisible();
    await expect(button(page, "Pause motion")).toBeHidden();
    expect(await running(page)).toBe(0);
  });
});

test("effects that end by themselves end within five seconds", async ({ page }) => {
  test.slow();
  for (const id of effectLists.ending) {
    const item = items.find((each) => each.id === id);
    if (!item || item.kind === "lib") throw new Error(`No page for ${id}`);
    await page.goto(itemHref(item));
    const preview = page.getByRole("tabpanel").or(page.getByRole("region", { name: "Playground" }));
    await preview.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(5500);
    const words = () => preview.first().innerText();
    const before = await words();
    await page.waitForTimeout(500);
    expect(await words(), id).toBe(before);
    expect(await running(page), id).toBe(0);
  }
});

test("charts run from left to right in a page that runs the other way", async ({ page }) => {
  await page.goto("/docs/components/line-chart/");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  // The days under the first chart, from the left.
  const days = () =>
    page
      .locator("main [data-slot=line-chart]")
      .first()
      .evaluate((chart) =>
        [...chart.querySelectorAll("*")]
          .filter(
            (el) =>
              el.children.length === 0 && !el.closest("table") && /^\d+ Dec$/.test(el.textContent),
          )
          .map((el) => ({
            day: Number.parseInt(el.textContent, 10),
            box: el.getBoundingClientRect(),
          }))
          .filter(({ box }) => box.width > 1)
          .sort((a, b) => a.box.left - b.box.left)
          .map(({ day }) => day),
      );
  await expect.poll(async () => (await days()).length).toBeGreaterThan(1);
  const found = await days();
  expect(found).toEqual([...found].sort((a, b) => a - b));
});

test("the theme sets the colour scheme, whatever a meta element says", async ({ page }) => {
  await page.goto(guideHref("dark-mode"));
  const scheme = await page.evaluate(() => {
    document.head.insertAdjacentHTML("beforeend", '<meta name="color-scheme" content="dark">');
    return getComputedStyle(document.documentElement).colorScheme;
  });
  expect(scheme).toBe("light");
});

test("a long command is whole on a phone and keeps clear of its button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(guideHref("nextjs"));
  const line = page.locator("main code", { hasText: "registry add" }).first();
  await line.scrollIntoViewIfNeeded();
  expect(await line.evaluate((code) => code.scrollWidth - code.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1440, height: 800 });
  const [code, copy] = await Promise.all([
    line.boundingBox(),
    line.locator("xpath=..").getByRole("button").boundingBox(),
  ]);
  expect((code?.x ?? 0) + (code?.width ?? 0)).toBeLessThanOrEqual(copy?.x ?? 0);
});

test("one choice of package manager holds for each command, on the next page too", async ({
  page,
}) => {
  await page.goto(guideHref("vite"));
  const commands = page.locator("main .code code", { hasText: /shadcn|vite|install|add/ });
  await expect(commands.first()).toHaveText(/^npm create vite@latest my-app -- /);
  await page.getByRole("button", { name: "pnpm", exact: true }).first().click();
  await expect(commands.first()).toHaveText(/^pnpm create vite my-app --template /);
  await expect(page.locator("main code", { hasText: /^np[mx] / })).toHaveCount(0);
  await page.goto(guideHref("getting-started"));
  await expect(page.locator("main .code code").first()).toHaveText("pnpm add glowyx-ui");
});

test("the panel in Arabic obeys the keys the way it says", async ({ page }) => {
  await page.goto(guideHref("right-to-left"));
  const tab = (name: string) => page.getByRole("tab", { name });
  await tab("الأسبوع").click();
  await page.keyboard.press("ArrowLeft");
  await expect(tab("الشهر")).toBeFocused();
  await page.getByRole("switch", { name: "DirectionProvider" }).click();
  await expect(page.getByText("the choice goes right")).toBeVisible();
  await tab("الأسبوع").click();
  await page.keyboard.press("ArrowLeft");
  await expect(tab("اليوم")).toBeFocused();
});

test("each name in the table has the whole width of a phone", async ({ page }) => {
  await page.setViewportSize({ width: NARROW, height: 800 });
  await page.goto(guideHref("getting-started"));
  const shares = await page
    .locator("main table")
    .first()
    .evaluate((table) =>
      [...table.querySelectorAll("tbody :is(th, td)")].map(
        (cell) => cell.getBoundingClientRect().width / table.getBoundingClientRect().width,
      ),
    );
  expect(shares.length).toBeGreaterThan(10);
  expect(Math.min(...shares)).toBeGreaterThan(0.95);
});

for (const [slug, words] of [
  ["getting-started", ["Edit profile", "Ines Sousa", "Save"]],
  ["dark-mode", ["Ines Sousa", "New", "Weekly report", "Cancel"]],
] as const) {
  test(`the picture in ${slug} keeps its words whole in large text on a phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: NARROW, height: 800 });
    await page.goto(guideHref(slug));
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    const picture = page.locator("main [inert]").first();
    await expect(picture.locator("[data-slot]").first()).toBeAttached();
    const broken = await picture.evaluate((box, expected) => {
      const edge = box.getBoundingClientRect();
      const found: string[] = [];
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? "";
        if (!expected.some((each) => each === text)) continue;
        // One word, one line: more boxes than words is a word in pieces.
        const range = document.createRange();
        range.selectNodeContents(node);
        const boxes = [...range.getClientRects()];
        const outside = boxes.some(({ left, right }) => left < edge.left || right > edge.right);
        if (boxes.length > text.split(" ").length || outside) found.push(text);
      }
      return found;
    }, words);
    expect(broken).toEqual([]);
  });
}

for (const slug of ["right-to-left", "common-tasks"] as const) {
  test(`the switches in ${slug} show their names in large text on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: NARROW, height: 800 });
    await page.goto(guideHref(slug));
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    const names = page.locator("main [role=switch] ~ code");
    await expect(names.first()).toBeVisible();
    const over = await names.evaluateAll((all) =>
      all.map((name) => {
        const range = document.createRange();
        range.selectNodeContents(name);
        // The page's own margin is 16 px of its 320.
        return Math.max(0, range.getBoundingClientRect().right - (innerWidth - 16));
      }),
    );
    expect(Math.max(...over)).toBe(0);
  });
}

test.describe("Getting started", () => {
  const path = guideHref("getting-started");

  test("shows the dialog as a picture that nothing reaches", async ({ page }) => {
    await page.goto(path);
    const plate = page.locator("[inert]", { hasText: "Edit profile" });
    await expect(plate.getByText("Save")).toBeVisible();
    const box = await plate.boundingBox();
    const dialog = await plate.locator("[data-slot=dialog-content]").boundingBox();
    expect(dialog?.y).toBeGreaterThan(box?.y ?? Number.POSITIVE_INFINITY);
    // The real one on the page still opens, and Escape closes it.
    const opener = page.getByRole("button", { name: "Edit profile" });
    await opener.click();
    await expect(page.getByRole("dialog", { name: "Edit profile" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Edit profile" })).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(plate.getByText("Save")).toBeVisible();
  });

  for (const id of [
    "dark-mode",
    "style-a-part",
    "nextjs-with-webpack",
    "content-security-policy",
  ] as const) {
    test(`takes #${id} on to its page`, async ({ page, browser }) => {
      await page.goto("/docs/hooks/");
      await page.goto(`${path}#${id}`);
      await expect(page).toHaveURL(new RegExp(`${movedSections[id]}$`));
      const [, hash] = movedSections[id].split("#");
      if (hash) await expect(page.locator(`[id="${hash}"]`)).toBeInViewport();
      await page.goBack();
      await expect(page).toHaveURL(/\/docs\/hooks\/$/);

      const context = await browser.newContext({ javaScriptEnabled: false });
      const still = await context.newPage();
      await still.goto(`${path}#${id}`);
      await expect(still.locator(`[id="${id}"]`)).toBeInViewport();
      await context.close();
    });
  }

  test("leaves its own sections, and links followed on the page, where they are", async ({
    page,
  }) => {
    await page.goto(`${path}#prefix-or-v3`);
    await expect(page.locator("#prefix-or-v3")).toBeInViewport();
    // Next.js writes the address that it was opened with once more as the page starts to work.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => {
      window.location.hash = "#dark-mode";
    });
    await expect(page.locator("#dark-mode")).toBeInViewport();
    await expect(page).toHaveURL(/\/docs\/getting-started\/#dark-mode$/);
  });
});
