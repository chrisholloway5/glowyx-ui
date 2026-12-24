import { createRequire } from "node:module";
import { expect, type FrameLocator, test } from "@playwright/test";
import type { AxeResults } from "axe-core";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";

test("the block page has its sections in order, with names from the code set as code", async ({
  page,
}) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  const sections = page.locator("main section[aria-labelledby]");
  await expect(sections.first()).toBeVisible();
  const titles = await sections.locator("> h2").allTextContents();
  // The last one is there as soon as another template of its kind is.
  expect(titles.filter((title) => title !== "More like it")).toEqual([
    "Installation",
    "Usage",
    "Built with",
    "Make it yours",
    "Keyboard and accessibility",
    "Motion and performance",
  ]);
  const makeItYours = page.getByRole("region", { name: "Make it yours" });
  await expect(makeItYours.locator("p code")).toHaveText([
    "analytics-dashboard-data.ts",
    "periods",
    "recentOrders",
    "periods",
    "recentOrders",
    "recentOrders",
    "OrdersCard",
    "emptyLabel",
    "--chart-1",
    "--chart-5",
    "hsl(12 76% 61%)",
    "--muted-foreground",
    "12 76% 61%",
    "hsl()",
    "@theme",
  ]);
  await expect(makeItYours).not.toContainText("`");
});

test("nothing on the block page takes focus under the site header", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  await page.getByRole("button", { name: "Desktop", exact: true }).focus();
  const stops: string[] = [];
  const hidden: string[] = [];
  // As far as the first link after the preview and the installation.
  while (!stops.includes("Toggle Group") && stops.length < 40) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const header = document.querySelector("body > header") as HTMLElement;
      const focused = document.activeElement as HTMLElement;
      const name = focused.textContent.trim();
      const covered =
        focused.getBoundingClientRect().top < header.getBoundingClientRect().bottom - 0.5;
      return { name, covered };
    });
    stops.push(stop.name);
    if (stop.covered) hidden.push(stop.name.slice(0, 40));
  }
  expect(stops).toEqual(expect.arrayContaining(["Open alone", "Getting started"]));
  expect(stops).toContain("Toggle Group");
  expect(hidden).toEqual([]);
});

test("a link to a section leaves its heading just under the site header", async ({ page }) => {
  await page.goto("/docs/blocks/analytics-dashboard/#make-it-yours");
  const heading = page.getByRole("heading", { name: "Make it yours" });
  const bottom = (await page.locator("body > header").boundingBox())?.height ?? 0;
  await expect.poll(async () => (await heading.boundingBox())?.y).toBeGreaterThan(bottom);
  expect((await heading.boundingBox())?.y).toBeLessThan(bottom + 60);
});

test("the block page shows three ways to install it, and its files by name", async ({ page }) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  const cli = page.getByRole("tabpanel", { name: "CLI" });
  await expect(cli).toContainText(
    "npx shadcn@latest add https://glowyx-ui.com/r/analytics-dashboard.json",
  );
  // With shadcn/ui's own Card, Table and the rest it doesn't compile, so say so before the CLI asks.
  await expect(cli).toContainText("the CLI asks before replacing it. The template needs ours");
  await expect(cli.getByRole("link", { name: "Coming from shadcn/ui" })).toHaveAttribute(
    "href",
    /\/docs\/getting-started\/#coming-from-shadcn-ui$/,
  );

  await page.getByRole("tab", { name: "Package" }).click();
  const own = page.getByRole("tabpanel", { name: "Package" });
  await expect(own).toContainText("npm install glowyx-ui cn lucide-react");
  await expect(own.getByText("analytics-dashboard-data.ts", { exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Manual" }).click();
  const manual = page.getByRole("tabpanel", { name: "Manual" });
  await expect(manual.getByRole("link", { name: "Donut Chart" })).toHaveAttribute(
    "href",
    /\/docs\/components\/donut-chart\/$/,
  );
  await expect(
    manual.getByText("components/analytics-dashboard/analytics-dashboard-data.ts", { exact: true }),
  ).toBeVisible();
});

test("the block page carries none of the template's code", async ({ page }) => {
  const answer = await page.goto("/docs/blocks/analytics-dashboard/");
  // A line of its file, and a word of its data.
  expect(await answer?.text()).not.toMatch(/Cast-iron casserole|const recentOrders/);
});

/** How many columns the dashboard's cards stand in. */
const columnsOf = (frame: FrameLocator) =>
  frame
    .locator("[data-slot=card]:has(h2)")
    .evaluateAll(
      (cards) => new Set(cards.map((card) => Math.round(card.getBoundingClientRect().left))).size,
    );

test("the preview shows a template as a desktop, a tablet or a phone does", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const box = page.locator("iframe");
  const frame = page.frameLocator("iframe");
  const inner = () => frame.locator("html").evaluate((html) => html.clientWidth);
  const main = await page.locator("main").boundingBox();

  await expect(frame.locator("main h1")).toHaveText("Overview");
  await expect.poll(inner).toBe(1280);
  expect(await columnsOf(frame)).toBe(3);
  // Drawn smaller as a whole: the desktop fits the column.
  expect((await box.boundingBox())?.width).toBeLessThanOrEqual(main?.width ?? 0);

  await page.getByRole("button", { name: "Tablet", exact: true }).click();
  await expect.poll(inner).toBe(768);
  expect(await columnsOf(frame)).toBe(2);

  const phone = page.getByRole("button", { name: "Phone", exact: true });
  await phone.click();
  await expect.poll(inner).toBe(360);
  expect(await columnsOf(frame)).toBe(1);
  // Pressing it again changes nothing.
  await phone.click();
  await expect(phone).toHaveAttribute("aria-pressed", "true");
  await expect.poll(inner).toBe(360);

  // So does whoever gets the address.
  await expect(page).toHaveURL(/\?size=phone$/);
  await page.reload();
  await expect.poll(inner).toBe(360);
});

test("the frame of a low template is no higher than it needs", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route(/\/blocks\/analytics-dashboard\/$/, async (route) => {
    if (new URL(route.request().url()).pathname.includes("/docs/")) return route.fallback();
    const answer = await route.fetch();
    const low = "<style>#content > * { height: 200px !important; overflow: hidden }</style>";
    await route.fulfill({ response: answer, body: (await answer.text()) + low });
  });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const height = async () => (await page.locator("iframe").boundingBox())?.height ?? 0;
  // Its menus would still have room.
  await expect.poll(height).toBeLessThan(390);
  expect(await height()).toBeGreaterThan(370);
});

withClipboard(
  "the command to install a template is one press away from its preview",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/blocks/analytics-dashboard/");
    await page.getByRole("button", { name: "Copy command" }).click();
    await expect(page.getByRole("button", { name: "Copied", exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx shadcn@latest add https://glowyx-ui.com/r/analytics-dashboard.json",
    );
  },
);

for (const path of ["/docs/blocks/", "/docs/blocks/analytics-dashboard/"])
  test(`${path} fits a phone with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.locator("main h1")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

test("a template in its frame has no header of the site's, and alone on a page it has", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("main h1")).toBeVisible();
  await expect(frame.locator("body > header")).toBeHidden();
  await expect(frame.getByRole("link", { name: "Skip to content" })).toBeHidden();

  await page.getByRole("link", { name: "Open alone" }).click();
  await expect(page).toHaveURL(/\/blocks\/analytics-dashboard\/$/);
  await expect(page).toHaveTitle("Analytics dashboard, full page | Glowyx UI");
  await expect(page.getByRole("navigation", { name: "Docs" })).toHaveCount(0);
  await expect(page.locator("main h1")).toHaveText("Overview");
  await expect(page.locator("body > header")).toBeVisible();
  await page.getByRole("link", { name: "Docs page" }).click();
  await expect(page).toHaveURL(/\/docs\/blocks\/analytics-dashboard\/$/);
});

test("the edge of the preview sets its width, with a pointer and with the arrow keys", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("main h1")).toBeVisible();
  const inner = () => frame.locator("html").evaluate((html) => html.clientWidth);
  const edge = page.getByRole("separator", { name: "Width of the preview" });

  await page.getByRole("button", { name: "Tablet", exact: true }).click();
  const box = await edge.boundingBox();
  if (!box) throw new Error("the preview has no edge");
  const at = { x: box.x + box.width / 2, y: box.y + 60 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x - 84, at.y, { steps: 4 });
  await page.mouse.up();
  // It stands in the middle, so it loses as much at its other side.
  await expect(edge).toHaveAttribute("aria-valuenow", "600");
  await expect.poll(inner).toBe(600);

  await edge.press("ArrowRight");
  await expect(edge).toHaveAttribute("aria-valuetext", "610 pixels");
  await edge.press("Home");
  await expect.poll(inner).toBe(320);
  await edge.press("End");
  await expect(page.getByRole("button", { name: "Desktop", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("on a phone the preview is as wide as the page, without a choice of screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("main h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Phone", exact: true })).toBeHidden();
  await expect(page.getByRole("link", { name: "Open alone" })).toBeVisible();
  const [box, main] = [
    await page.locator("iframe").boundingBox(),
    await page.locator("main").boundingBox(),
  ];
  expect(box?.width).toBeLessThanOrEqual(main?.width ?? 0);
  expect(await frame.locator("html").evaluate((html) => html.clientWidth)).toBeGreaterThan(300);
});

test("the gallery runs the templates in view, and nothing gets stuck in one", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/");
  await expect(page.locator("main h1")).toHaveText("Templates");
  const frames = page.locator("[data-card] iframe");
  await expect(frames.first()).toBeVisible();
  await expect(
    page.frameLocator("[data-card] iframe").first().locator("main > *").first(),
  ).toBeVisible();
  expect(await frames.count()).toBeLessThanOrEqual(6);

  // Neither Tab nor a screen reader goes into it.
  await page.getByRole("button", { name: "Desktop", exact: true }).focus();
  const card = page.locator("[data-card]").first();
  await page.keyboard.press("Tab");
  await expect(card.getByRole("link")).toBeFocused();
  await expect(card.getByRole("link")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/blocks\/[a-z\d-]+\/$/);
});

test("the gallery shows every template on a phone's screen, and its address says so", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/");
  const card = page.locator("[data-card]").first();
  const shape = async () => {
    const box = await card.locator("[data-template-screen]").boundingBox();
    return box ? box.width / box.height : 0;
  };
  await expect.poll(shape).toBeGreaterThan(1.2);
  await page.getByRole("button", { name: "Phone", exact: true }).click();
  await expect.poll(shape).toBeLessThan(0.7);
  await expect(page).toHaveURL(/\?size=phone$/);
  await page.reload();
  await expect.poll(shape).toBeLessThan(0.7);
});

test("on a phone the gallery shows a phone's screens, and runs none of them", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/docs/blocks/");
  await expect(page.getByRole("button", { name: "Phone", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // Longer than a card in a wider window waits before it runs its template.
  await page.waitForTimeout(400);
  await expect(page.locator("main iframe")).toHaveCount(0);
});

for (const path of ["/docs/blocks/", "/docs/blocks/analytics-dashboard/"])
  for (const colorScheme of ["light", "dark"] as const)
    test(`${path} has no accessibility problems in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core") });
      // What runs in the frames is a page of its own, with tests of its own.
      const problems = await page.evaluate(async () => {
        const { axe } = window as unknown as {
          axe: { run(context: object, options: object): Promise<AxeResults> };
        };
        const { violations } = await axe.run(
          { exclude: ["iframe"] },
          { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
        );
        return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
      });
      expect(problems).toEqual([]);
    });
