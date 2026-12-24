import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";
import { MOTION_KEY } from "../src/site/motion-key";

/** The files of code that a page asks for, by the end of their address. */
function codeAsked(page: Page): string[] {
  const asked: string[] = [];
  page.on("request", (request) => {
    const [, file] = /\/code\/(.+)\.json/.exec(request.url()) ?? [];
    if (file) asked.push(file);
  });
  return asked;
}

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

/** The panel of the installation's Manual tab. */
async function openManual(page: Page) {
  await page
    .getByRole("tablist", { name: "Installation" })
    .getByRole("tab", { name: "Manual" })
    .click();
  return page.getByRole("tabpanel", { name: "Manual" });
}

test("a page fetches a file's code when somebody opens it, and once", async ({ page }) => {
  const asked = codeAsked(page);
  await page.goto("/docs/components/select/", { waitUntil: "networkidle" });
  // To the end and back: code that nobody opened isn't fetched by scrolling past.
  await page.getByRole("list", { name: "About this page" }).scrollIntoViewIfNeeded();
  expect(asked).toEqual([]);

  const manual = await openManual(page);
  await expect(manual.locator("pre").first()).toContainText('"use client";');
  expect(asked).toHaveLength(1);

  const other = manual.locator("summary").nth(1);
  await other.click();
  await expect(manual.locator("details[open] pre")).toHaveCount(2);
  expect(asked).toHaveLength(2);
  await other.click();
  await other.click();
  await expect(manual.locator("details[open] pre")).toHaveCount(2);
  expect(asked).toHaveLength(2);
});

withClipboard("a file is copied without being opened", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/components/select/");
  const manual = await openManual(page);
  const row = manual.getByRole("listitem").filter({ hasText: "popup-styles.ts" });
  await row.getByRole("button", { name: "Copy popup-styles.ts" }).click();
  await expect(row.getByRole("status")).toHaveText("Copied");
  await expect(row.locator("details")).not.toHaveAttribute("open");
  const code = await readClipboard(page);
  expect(code).toMatch(/^(?:import|export|\/\*)/);
  expect(code).not.toContain("glowyx-ui");
});

test("commands are in the words of the package manager that somebody uses, on every page", async ({
  page,
}) => {
  await page.goto("/docs/components/select/");
  const install = page.getByRole("region", { name: "Installation" });
  const choice = install.getByRole("group", { name: "Package manager" });
  await choice.getByRole("button", { name: "pnpm" }).click();
  await expect(install.getByText("pnpm add glowyx-ui")).toBeVisible();
  await install.getByRole("tab", { name: "CLI" }).click();
  await expect(install.getByText(/^pnpm dlx shadcn@latest add .+\/select\.json$/)).toBeVisible();
  await page.goto("/docs/components/button/");
  await expect(install.getByText(/^pnpm add glowyx-ui/)).toBeVisible();
});

test("a file that can't be fetched says so, leads to GitHub, and is asked for again", async ({
  page,
}) => {
  await page.route("**/code/**", (route) => route.abort());
  await page.goto("/docs/components/select/");
  const manual = await openManual(page);
  const row = manual.getByRole("listitem").first();
  await expect(row.getByRole("link", { name: "select.tsx on GitHub" })).toBeVisible();
  const again = row.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible();
  await page.unroute("**/code/**");
  await again.click();
  await expect(row.locator("pre")).toContainText('"use client";');
});

test("while motion is paused for the site, an example that moves waits for a press", async ({
  page,
}) => {
  await page.addInitScript((key) => localStorage.setItem(key, "off"), MOTION_KEY);
  await page.goto("/docs/components/gradient-text/");
  const examples = page.getByRole("region", { name: "Examples" });
  const waiting = examples.getByRole("button", { name: "Play this example" });
  await expect(waiting).toHaveCount(2);
  await waiting.first().click();
  await expect(waiting).toHaveCount(1);
  await waiting.click();
  await expect(examples.getByText("Slow and calm")).toBeVisible();
});

test("a page fits a 320px phone at twice the text size, with its commands in words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/docs/components/select/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const manual = await openManual(page);
  await manual.locator("summary").first().scrollIntoViewIfNeeded();
  await expect(manual.locator("pre").first()).toContainText('"use client";');
  const wider = await page
    .locator("main section")
    .evaluateAll((sections) =>
      sections.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.id || el.innerHTML),
    );
  expect(wider).toEqual([]);
  // The Copy button stands under the command, which has the width to itself.
  const command = await manual.locator(".code > code").first().boundingBox();
  expect(command?.width).toBeGreaterThan(200);
});

test("a page leads on to what the piece is made of and to the next ones", async ({ page }) => {
  await page.goto("/docs/components/icon-button/");
  const path = page.getByRole("navigation", { name: "Path" });
  await expect(path.getByRole("link").first()).toHaveAttribute("href", "/docs/components/");
  const made = page.getByRole("region", { name: "Built with" });
  await expect(made.getByRole("link", { name: "Tooltip", exact: true })).toHaveAttribute(
    "href",
    "/docs/components/tooltip/",
  );
  const more = page.getByRole("region", { name: "More in Forms and inputs" });
  await expect(more.getByRole("link")).toHaveCount(4);
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("the page holds a link to every file it can't show", async ({ page }) => {
    await page.goto("/docs/components/select/");
    const link = page.locator("a", { hasText: "select.tsx on GitHub" });
    await expect(link).toHaveAttribute("href", /^https:\/\/github\.com\/.+\/select\.tsx$/);
  });
});
