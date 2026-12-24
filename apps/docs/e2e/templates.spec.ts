import { expect, type FrameLocator, test } from "@playwright/test";

test("the block page has its sections in order, with names from the code set as code", async ({
  page,
}) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  const sections = page.locator("main section[aria-labelledby]");
  await expect(sections.locator("> h2")).toHaveText([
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
  await page.getByRole("tab", { name: "Preview" }).focus();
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
  expect(stops).toEqual(
    expect.arrayContaining(["Desktop 1280", "Open full page", "Getting started"]),
  );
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

test("the block page shows the code and three ways to install it", async ({ page }) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  await page.getByRole("tab", { name: "Code" }).click();
  const code = page.getByRole("tabpanel", { name: "Code" });
  await expect(code.getByText("analytics-dashboard-data.ts", { exact: true })).toBeVisible();
  await expect(code).toContainText('from "glowyx-ui"');

  await expect(page.getByRole("tabpanel", { name: "Package" })).toContainText(
    "npm install glowyx-ui cn lucide-react",
  );
  await page.getByRole("tab", { name: "CLI" }).click();
  await expect(page.getByRole("tabpanel", { name: "CLI" })).toContainText(
    "npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json",
  );
  // With shadcn/ui's own Card, Table and the rest it doesn't compile, so say so before the CLI asks.
  await expect(page.getByRole("tabpanel", { name: "CLI" })).toContainText(
    "the CLI asks before replacing it. The block needs ours",
  );
  await expect(
    page
      .getByRole("tabpanel", { name: "CLI" })
      .getByRole("link", { name: "Coming from shadcn/ui" }),
  ).toHaveAttribute("href", /\/docs\/getting-started\/#coming-from-shadcn-ui$/);
  await page.getByRole("tab", { name: "Manual" }).click();
  const manual = page.getByRole("tabpanel", { name: "Manual" });
  await expect(manual.getByRole("link", { name: "Donut Chart" })).toHaveAttribute(
    "href",
    /\/docs\/components\/donut-chart\/$/,
  );
  await expect(
    manual.getByText("components/analytics-dashboard/analytics-dashboard-data.ts", { exact: true }),
  ).toBeVisible();
  await expect(manual).toContainText('from "@/components/ui/line-chart"');
  await expect(manual).not.toContainText("@/registry/");

  // Hundreds of lines scroll in their own box, so the sections below stay within reach.
  for (const file of [code.locator("pre").first(), manual.locator("pre").last()]) {
    await expect(file).not.toBeEmpty();
    const box = await file.evaluate((el) => [el.clientHeight, el.scrollHeight]);
    expect(box[0]).toBeLessThan(400);
    expect(box[1]).toBeGreaterThan(1000);
  }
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

  await page.getByRole("button", { name: "Tablet 768" }).click();
  await expect.poll(inner).toBe(768);
  expect(await columnsOf(frame)).toBe(2);

  const phone = page.getByRole("button", { name: "Phone 360" });
  await phone.click();
  await expect.poll(inner).toBe(360);
  expect(await columnsOf(frame)).toBe(1);
  // Pressing it again changes nothing.
  await phone.click();
  await expect(phone).toHaveAttribute("aria-pressed", "true");
  await expect.poll(inner).toBe(360);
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

  await page.getByRole("link", { name: "Open full page" }).click();
  await expect(page).toHaveURL(/\/blocks\/analytics-dashboard\/$/);
  await expect(page).toHaveTitle("Analytics dashboard, full page | Glowyx UI");
  await expect(page.getByRole("navigation", { name: "Docs" })).toHaveCount(0);
  await expect(page.locator("main h1")).toHaveText("Overview");
  await expect(page.locator("body > header")).toBeVisible();
});

test("on a phone the preview is as wide as the page, without a choice of screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("main h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Phone 360" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Open full page" })).toBeVisible();
  const [box, main] = [
    await page.locator("iframe").boundingBox(),
    await page.locator("main").boundingBox(),
  ];
  expect(box?.width).toBeLessThanOrEqual(main?.width ?? 0);
  expect(await frame.locator("html").evaluate((html) => html.clientWidth)).toBeGreaterThan(300);
});

test("the gallery of templates shows each as a picture that nothing gets stuck in", async ({
  page,
}) => {
  await page.goto("/docs/blocks/");
  await expect(page.locator("main h1")).toHaveText("Templates");
  const entry = page.locator("main section li").first();
  await expect(entry.locator("iframe")).toHaveCount(1);
  await expect(page.frameLocator("main iframe").first().locator("main h1")).toBeVisible();
  // Neither Tab nor a screen reader goes into it. With more templates a filter and links stand before it.
  await entry.getByRole("link").evaluate((link) => {
    const stops = [...document.querySelectorAll<HTMLElement>("main, main :is(a, button, input)")];
    stops[stops.indexOf(link as HTMLElement) - 1]?.focus();
  });
  await page.keyboard.press("Tab");
  await expect(entry.getByRole("link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/blocks\/[a-z\d-]+\/$/);
});
