import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";

const source = (path: string) => readFileSync(join(import.meta.dirname, "..", "src", path), "utf8");

/** The addresses of code that a page fetches from now on. */
function fetchedCode(page: Page): string[] {
  const paths: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/code/")) paths.push(pathname);
  });
  return paths;
}

withClipboard(
  "an example's code comes when somebody opens its tab, and Copy takes all of it",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const fetched = fetchedCode(page);
    await page.goto("/docs/components/combobox/", { waitUntil: "networkidle" });
    expect(fetched).toEqual([]);

    await page.getByRole("tab", { name: "Code" }).first().click();
    const panel = page.getByRole("tabpanel", { name: "Code" }).first();
    const code = source("examples/combobox-basic.tsx").trimEnd();
    await expect(panel.locator("code")).toHaveText(code, { useInnerText: false });
    expect(fetched).toEqual(["/code/examples/combobox-basic.tsx.html"]);
    await panel.getByRole("button", { name: "Copy" }).click();
    await expect(panel.getByRole("status")).toHaveText("Copied");
    expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r", "")).toBe(
      code,
    );
  },
);

test("the files to copy by hand come one by one, as far as somebody reads", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const fetched = fetchedCode(page);
  await page.goto("/docs/components/toast/", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Manual" }).click();
  const files = page.getByRole("tabpanel", { name: "Manual" }).locator("figure:has(figcaption)");
  await expect(files.first().locator("code")).toContainText("export");
  const count = await files.count();
  expect(count).toBeGreaterThan(2);
  expect(fetched.length).toBeLessThan(count);
  await files.last().scrollIntoViewIfNeeded();
  await expect(files.last().locator("code")).toContainText("export");
});

test("nothing moves when the code arrives", async ({ page }) => {
  let answer = () => {};
  const asked = new Promise<void>((done) => {
    answer = done;
  });
  await page.route("**/code/**", async (route) => {
    await asked;
    await route.continue();
  });
  await page.goto("/docs/components/separator/");
  await page.getByRole("tab", { name: "Code" }).first().click();
  const box = page.getByRole("tabpanel", { name: "Code" }).first().locator("figure");
  const before = (await box.boundingBox())?.height ?? 0;
  expect(before).toBeGreaterThan(100);
  answer();
  await expect(box.locator("code")).toContainText("import");
  expect((await box.boundingBox())?.height).toBeCloseTo(before, 0);
});

test("code that doesn't come leaves a link to it and says what to do", async ({ page }) => {
  await page.route("**/code/**", (route) => route.abort());
  await page.goto("/docs/components/separator/");
  await page.getByRole("tab", { name: "Code" }).first().click();
  const panel = page.getByRole("tabpanel", { name: "Code" }).first();
  await expect(panel).toContainText("The code didn't load.");
  await page.unroute("**/code/**");
  await panel.getByRole("link", { name: "separator-basic.tsx" }).click();
  await expect(page.locator("pre")).toContainText('from "glowyx-ui"');
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every tab's panel shows under its name, with a link to each file", async ({ page }) => {
    await page.goto("/docs/blocks/analytics-dashboard/");
    const panels = page.locator("main [role=tabpanel]");
    await expect(panels).toHaveCount(5);
    for (const panel of await panels.all()) await expect(panel).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(0);
    await expect(page.locator("main").getByRole("button", { name: "Copy" })).toHaveCount(0);
    const name = await panels
      .last()
      .evaluate((panel) => getComputedStyle(panel, "::before").content);
    expect(name).toBe('"Manual"');

    const file = "components/analytics-dashboard/analytics-dashboard.tsx";
    await panels.last().getByRole("link", { name: file }).click();
    await expect(page.locator("pre")).toContainText('from "@/components/ui/line-chart"');
    await expect(page.locator("pre")).toContainText("export function AnalyticsDashboard");
  });

  test("the sidebar leads to every piece, of closed groups by the list of all", async ({
    page,
  }) => {
    await page.goto("/docs/components/button/");
    const sidebar = page.getByRole("navigation", { name: "Docs" });
    await expect(sidebar.getByRole("link", { name: "Button", exact: true })).toBeVisible();
    await expect(sidebar.getByRole("button")).toHaveCount(0);
    await sidebar.getByRole("link", { name: "Charts", exact: true }).click();
    await expect(page).toHaveURL(/\/docs\/components\/#charts$/);
    const charts = page.getByRole("region", { name: "Charts", exact: true });
    await expect(charts.getByRole("link", { name: "Line Chart", exact: true })).toBeVisible();
  });

  test("the sidebar is open on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/docs/components/button/");
    const sidebar = page.getByRole("navigation", { name: "Docs" });
    await expect(sidebar.getByRole("link", { name: "Components", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Browse docs" })).toHaveCount(0);
  });
});
