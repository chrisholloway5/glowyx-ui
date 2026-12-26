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

test("nothing moves when code arrives, whether its box scrolls or shows all of it", async ({
  page,
}) => {
  let answer = () => {};
  const asked = new Promise<void>((done) => {
    answer = done;
  });
  await page.route("**/code/**", async (route) => {
    await asked;
    await route.continue();
  });
  await page.goto("/docs/components/select/", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Code", exact: true }).first().click();
  const manual = await openManual(page);
  // Files of a few lines, and some with more than a box shows at once.
  const files = manual.getByRole("listitem");
  await expect(files.nth(5)).toBeVisible();
  for (const file of await files.all()) {
    if ((await file.locator("details[open]").count()) === 0) await file.locator("summary").click();
  }
  const boxes = [page.getByRole("tabpanel", { name: "Code" }).first(), ...(await files.all())];
  const heights = () =>
    Promise.all(boxes.map(async (box) => Math.round((await box.boundingBox())?.height ?? 0)));
  const before = await heights();
  expect(Math.min(...before)).toBeGreaterThan(100);
  answer();
  for (const box of boxes) await expect(box.locator("pre")).toContainText("export");
  expect(await heights()).toEqual(before);
});

// Until then it holds words, commands and links alone (site/tab-opened.ts).
for (const title of ["CLI", "Manual"]) {
  test(`the installation's ${title} tab is whole in the first frame that shows it`, async ({
    page,
  }) => {
    // The code of the open file comes later, and has its room.
    await page.route("**/code/**", () => {});
    await page.goto("/docs/components/select/", { waitUntil: "networkidle" });
    const tab = page
      .getByRole("tablist", { name: "Installation" })
      .getByRole("tab", { name: title });
    const first = tab.evaluate(
      (tab) =>
        new Promise<number>((done) => {
          tab.addEventListener("click", () =>
            requestAnimationFrame(() => {
              const panel = document.querySelector(`[data-tab="${tab.textContent}"]`);
              done(panel?.getBoundingClientRect().height ?? 0);
            }),
          );
        }),
    );
    await tab.click();
    const panel = page.getByRole("tabpanel", { name: title });
    await expect(panel.getByRole("group", { name: "Package manager" })).toBeVisible();
    await page.waitForTimeout(300);
    expect(await first).toBeGreaterThan(300);
    expect((await panel.boundingBox())?.height).toBe(await first);
  });
}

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

  test("a piece's page says each way to install it", async ({ page }) => {
    await page.goto("/docs/components/select/");
    const install = page.getByRole("region", { name: "Installation" });
    await expect(install.getByText(/^npm install glowyx-ui/)).toBeVisible();
    await expect(install.getByText(/^npx shadcn@latest add .+\/select\.json$/)).toBeVisible();
    await expect(install.getByText(/^npm install @base-ui\/react/)).toBeVisible();
    await expect(install.getByRole("link", { name: "select.tsx on GitHub" })).toBeVisible();
    await expect(install.getByRole("button")).toHaveCount(0);
  });

  test("every tab's panel shows, under its name", async ({ page }) => {
    await page.goto("/docs/blocks/analytics-dashboard/");
    const panels = page.locator("main [role=tabpanel]");
    await expect(panels).toHaveCount(3);
    for (const panel of await panels.all()) await expect(panel).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(0);
    const names = await panels.evaluateAll((all) =>
      all.map((panel) => getComputedStyle(panel, "::before").content),
    );
    expect(names).toEqual(['"CLI"', '"Package"', '"Manual"']);
    // What a panel holds can be read or followed. A button would do nothing.
    await expect(panels.getByRole("link").first()).toBeVisible();
    await expect(panels.getByRole("button")).toHaveCount(0);
  });
});
