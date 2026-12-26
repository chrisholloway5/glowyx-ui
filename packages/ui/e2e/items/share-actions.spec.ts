import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("share-actions");

const status = (page: Page) => page.getByRole("status");

test.beforeEach(async ({ page }) => {
  // The machine's own clipboard is left alone: what is written stands on the html element.
  await page.addInitScript(() => {
    navigator.clipboard.writeText = async (text) => {
      document.documentElement.dataset.copied = text;
    };
  });
});

/** Gives the browser a share sheet that is closed again at once, or takes it away. */
const sheet = (page: Page, has: boolean) =>
  page.addInitScript((has) => {
    const share = () => Promise.reject(new DOMException("closed", "AbortError"));
    Object.defineProperty(Navigator.prototype, "share", {
      configurable: true,
      value: has ? share : undefined,
    });
  }, has);

/** What shows, in its order and where, with the text below. */
const seen = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("[data-action], p"))
      .filter((each) => each.checkVisibility())
      .map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        return [each.dataset.action ?? "after", x, y, width, height] as const;
      }),
  );
const names = (all: Awaited<ReturnType<typeof seen>>) => all.map(([name]) => name);

test("asks nothing of anybody before a press", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Rows");
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  for (const each of await page.locator("[data-action]:visible").all()) {
    await each.hover();
    await each.focus();
  }
  await page.getByRole("button", { name: "Copy link" }).first().click();
  await expect(status(page).filter({ hasText: "Link copied" })).toHaveCount(1);
  expect(asked).toEqual([]);
});

for (const width of [320, 1280]) {
  test(`offers the copy to a mouse, and nothing moves when React wakes up at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const has of [true, false]) {
      await sheet(page, has);
      await open(page, "Rows", { hydrate: "never" });
      const before = await seen(page);
      await open(page, "Rows");
      expect(await seen(page)).toEqual(before);
      const [row, words] = [
        ["copy", "email", "harbour", "print"],
        ["copy", "email"],
      ];
      expect(names(before)).toEqual([...row, ...words, "after"]);
    }
    await open(page, "Bare", { hydrate: "never" });
    const before = await seen(page);
    expect(names(before)).toEqual(["copy", "email", "device", "after"]);
    await open(page, "Bare");
    expect(await seen(page)).toEqual(before);
  });
}

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 700 } });

  test("offers the sheet, in targets of 44 px, and nothing moves when React wakes up", async ({
    page,
  }) => {
    await sheet(page, true);
    await open(page, "Rows", { hydrate: "never" });
    const before = await seen(page);
    expect(names(before).slice(0, 4)).toEqual(["device", "email", "harbour", "print"]);
    for (const [name, , , width, height] of before.slice(0, -1)) {
      expect([name, height]).toEqual([name, 44]);
      expect(width).toBeGreaterThanOrEqual(44);
    }
    await open(page, "Rows");
    expect(await seen(page)).toEqual(before);
    // The sheet was closed: nothing is said, and the button is as it was.
    const share = page.getByRole("button", { name: "Share", exact: true }).first();
    await share.tap();
    await expect(share.locator("svg.lucide-share-2")).toBeVisible();
    await expect(status(page).filter({ hasText: /./ })).toHaveCount(0);
  });

  test("offers the copy in the sheet's place where there is none", async ({ page }) => {
    await sheet(page, false);
    await open(page, "Rows");
    const after = await seen(page);
    expect(names(after).slice(0, 4)).toEqual(["copy", "email", "harbour", "print"]);
    expect(after[0]?.slice(3)).toEqual([44, 44]);
  });
});

test("copies from a menu that closes on the press, and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await sheet(page, false);
  await open(page, "InAMenu");
  const trigger = page.getByRole("button", { name: "Share this page" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Copy link" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute(
    "data-copied",
    "https://kelpworth.example/guides/tides",
  );
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(status(page)).toHaveText("Link copied");
  // The tick has gone after two seconds.
  await expect(trigger.locator("svg.lucide-share-2")).toBeVisible();
});

test("takes no room on paper, and keeps the focus that a print would cost it", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Rows");
  const print = page.getByRole("button", { name: "Print" });
  await print.focus();
  const below = () => page.getByText("After").evaluate((text) => text.getBoundingClientRect().top);
  expect(await below()).toBeGreaterThan(70);
  await page.emulateMedia({ media: "print" });
  // The paragraph's own margin is all there is above it.
  expect(await below()).toBeLessThan(20);
  // Firefox prints a copy of the page. Here it only pretends to, and then every element loses the focus.
  if (browserName === "firefox") return;
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  await page.emulateMedia({ media: "screen" });
  await expect(print).toBeFocused();
});
