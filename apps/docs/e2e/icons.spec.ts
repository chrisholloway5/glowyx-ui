import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import axe from "axe-core";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";
import { pageProblems } from "../../../scripts/docs/check-page";
import { counts } from "../src/lists/counts";
import { iconGroups } from "../src/lists/groups";

const PAGE = "/docs/icons/";
const words = (page: Page) => page.getByRole("searchbox", { name: "Find an icon" });
const icon = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const found = (page: Page) => page.getByRole("status").filter({ hasText: /icons$/ });
const drawn = (page: Page) => page.locator("[data-icon] path:first-child").count();
/** Opens the page with its script awake: the shapes of its style have come. */
async function open(page: Page, address = PAGE) {
  await page.goto(address);
  await expect(page.locator("[data-drawn]").first()).toBeAttached();
}
/** What axe finds wrong in a part of the page. */
async function violations(page: Page, part: string) {
  await page.evaluate(axe.source);
  return page.evaluate(async (selector) => {
    const { violations: found } = await (window as unknown as { axe: typeof axe }).axe.run(
      selector,
    );
    return found.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" ")}`);
  }, part);
}
const focused = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement).dataset.icon);

for (const path of [PAGE, "/docs/icons/time/", "/docs/icons/ai/"]) {
  test(`${path} is whole, silent in the console and fits a 320px phone`, async ({ page }) => {
    expect(await pageProblems(page, { path })).toEqual([]);
  });
}

test("every icon is a button with its name, and only those near the window are drawn", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 2000 });
  await open(page);
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const buttons = nodes.filter(({ role, name }) => role?.value === "button" && name?.value);
  expect(buttons.length).toBeGreaterThanOrEqual(counts.drawings);

  await page.mouse.move(800, 1000);
  for (let turn = 0; turn < 6; turn += 1) {
    await expect.poll(() => drawn(page)).toBeGreaterThan(60);
    expect(await drawn(page)).toBeLessThanOrEqual(400);
    await page.mouse.wheel(0, 1700);
    await page.waitForTimeout(100);
  }
  // What the window shows is drawn, wherever it has come to.
  const empty = () =>
    page.locator("[data-icon]").evaluateAll(
      (cells) =>
        cells.filter((cell) => {
          const { top, bottom } = cell.getBoundingClientRect();
          return bottom > 0 && top < innerHeight && !cell.querySelector("path");
        }).length,
    );
  await expect.poll(empty).toBe(0);
});

test("an icon is found by its use, and what is chosen stays in the address", async ({ page }) => {
  await open(page);
  await expect(found(page)).toHaveText(`${counts.drawings.toLocaleString("en")} icons`);
  await words(page).fill("delete");
  await expect(found(page)).toHaveText(/^\d+ of 1,\d+ icons$/);
  // The plain thing before its variations.
  await expect(page.locator("[data-icon]").first()).toHaveText("Trash");

  await page.getByRole("button", { name: "Solid" }).click();
  await page.getByRole("button", { name: "Colour" }).click();
  await page.getByRole("textbox", { name: "Any colour", exact: true }).fill("teal");
  await page.keyboard.press("Escape");
  await page.getByRole("slider", { name: "Size" }).press("End");
  await expect(page).toHaveURL(/\?q=delete&style=solid&size=48&color=008080$/);

  await page.reload();
  const trash = icon(page, "Trash").locator("svg");
  await expect(trash).toHaveCSS("color", "rgb(0, 128, 128)");
  await expect(trash).toHaveAttribute("data-drawn", "solid trash");
  expect((await trash.boundingBox())?.height).toBe(48);
});

test("the category is a choice, and nothing found offers what is", async ({ page }) => {
  await page.goto(`${PAGE}?q=trash&category=time`);
  await expect(page.getByText("No icon in Time fits “trash”.")).toBeVisible();
  await page.getByRole("button", { name: /^Show \d+ icons? in other categories$/ }).click();
  await expect(icon(page, "Trash")).toBeVisible();

  await words(page).fill("umbrella qqqq");
  await page.getByRole("button", { name: "umbrella", exact: true }).click();
  await expect(words(page)).toBeFocused();
  await expect(icon(page, "Umbrella")).toBeVisible();

  await words(page).fill("");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Time" }).click();
  await expect(page.locator("[data-icon]")).toHaveCount(iconGroups.time?.count ?? 0);
});

withClipboard(
  "the arrow keys move from icon to icon, and Enter opens and copies one",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    await words(page).press("ArrowDown");
    const first = await focused(page);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    expect(await focused(page)).toBe(first);
    // Down through the rows of the first category into the next one.
    for (let row = 0; row < 3; row += 1) await page.keyboard.press("ArrowDown");
    expect(await focused(page)).toBe("arrow-down");
    await expect(icon(page, "Arrow down")).toBeInViewport();
    await page.keyboard.press("Control+End");
    await expect(page.locator("[data-icon]").last()).toBeFocused();

    // One Tab stop: the next one is after all icons.
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBeUndefined();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Control+Home");

    await words(page).fill("calendar");
    await words(page).press("Enter");
    const sheet = page.getByRole("dialog", { name: "Calendar" });
    await expect(sheet.getByRole("button", { name: "Copy component" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(sheet.getByRole("status")).toHaveText("Copied: component");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "<CalendarIcon size={24} />",
    );
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(icon(page, "Calendar")).toBeFocused();
  },
);

withClipboard(
  "an icon opened from an address is copied and downloaded as it looks",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, `${PAGE}?icon=arrow-right&style=bold&size=32&color=e0457b`);
    const sheet = page.getByRole("dialog", { name: "Arrow right" });
    await expect(sheet.getByRole("button", { name: "Bold" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(sheet.getByText("In right-to-left text")).toBeVisible();
    // A drawing without a pixel would leave its canvas empty.
    await expect
      .poll(() =>
        sheet.locator("canvas").evaluate((canvas: HTMLCanvasElement) =>
          canvas
            .getContext("2d")
            ?.getImageData(0, 0, 16, 16)
            .data.some((value) => value > 0),
        ),
      )
      .toBe(true);

    await sheet.getByRole("button", { name: "Copy SVG" }).click();
    await expect(sheet.getByRole("status")).toHaveText("Copied: SVG");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('width="32" height="32"');
    expect(copied).toContain('stroke="#e0457b" stroke-width="2.25"');

    await sheet.getByRole("button", { name: "Duotone" }).click();
    await expect(
      sheet.getByText('<ArrowRightDuotoneIcon size={32} style={{ color: "#e0457b" }} />'),
    ).toBeVisible();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      sheet.getByRole("button", { name: "Download SVG" }).click(),
    ]);
    expect(file.suggestedFilename()).toBe("arrow-right-duotone.svg");
    expect(readFileSync(await file.path(), "utf8")).toContain('opacity="0.25"');

    await sheet.getByRole("button", { name: "forward" }).click();
    await expect(sheet).toBeHidden();
    await expect(words(page)).toHaveValue("forward");
  },
);

test("the Back button closes an icon and keeps what was typed and chosen", async ({ page }) => {
  await open(page);
  await words(page).fill("calendar");
  // At once, before the words are in the address.
  await words(page).press("Enter");
  const sheet = page.getByRole("dialog", { name: "Calendar" });
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(/icon=calendar/);
  await sheet.getByRole("button", { name: "Solid" }).click();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(words(page)).toHaveValue("calendar");
  await expect(page).toHaveURL(/\?q=calendar&style=solid$/);

  // Closed in another way, it leaves no step behind that Back would have to take twice.
  const steps = await page.evaluate(() => history.length);
  for (let turn = 0; turn < 2; turn += 1) {
    await icon(page, "Calendar").click();
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\?q=calendar&style=solid$/);
  }
  expect(await page.evaluate(() => history.length)).toBe(steps);
});

test("from an open icon there is a way to the next one", async ({ page }) => {
  await open(page, `${PAGE}?q=calendar`);
  const names = await page.locator("[data-icon]").allTextContents();
  const [first = "", second = ""] = names;
  await icon(page, first).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: `Next: ${second}` }).click();
  await expect(sheet).toHaveAccessibleName(second);
  await page.keyboard.press("ArrowLeft");
  await expect(sheet).toHaveAccessibleName(first);
  // Round to the last one.
  await page.keyboard.press("ArrowLeft");
  await expect(sheet).toHaveAccessibleName(names.at(-1) ?? "");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-icon]").last()).toBeFocused();
});

test("nothing is copied of a drawing that hasn't come yet", async ({ page }) => {
  let come = () => {};
  const waited = new Promise<void>((done) => {
    come = done;
  });
  await page.route("**/icons/categories/time.json", async (route) => {
    await waited;
    await route.continue();
  });
  await open(page, `${PAGE}?icon=calendar`);
  const svg = page.getByRole("dialog").getByRole("button", { name: "Copy SVG" });
  await expect(svg).toBeDisabled();
  come();
  await expect(svg).toBeEnabled();
});

test("a style that is on its way says so", async ({ page }) => {
  let come = () => {};
  const waited = new Promise<void>((done) => {
    come = done;
  });
  await page.route("**/icons/solid.json", async (route) => {
    await waited;
    await route.continue();
  });
  await open(page);
  await page.getByRole("button", { name: "Solid" }).click();
  await expect(page.locator("main [aria-busy=true]")).toHaveCount(1);
  come();
  await expect(page.locator('[data-drawn^="solid"]').first()).toBeAttached();
  await expect(page.locator("main [aria-busy=true]")).toHaveCount(0);
});

test("words of the address that mean nothing are left out", async ({ page }) => {
  await open(page, `${PAGE}?category=constructor&color=toString&style=loud`);
  await expect(found(page)).toHaveText(`${counts.drawings.toLocaleString("en")} icons`);
  await expect(icon(page, "Brain").locator("svg")).toHaveAttribute("data-drawn", "outline brain");
});

test("a phone shows icons in its first view, and has every setting", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await expect(icon(page, "Agent steps")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("combobox", { name: "Category" })).toBeVisible();
  await page.getByRole("button", { name: "Duotone" }).click();
  await page.getByRole("button", { name: "Size and colour, 24 px" }).click();
  await page.getByRole("slider", { name: "Size" }).press("End");
  // Back where it began, the second tone isn't a choice any more.
  await page.getByRole("slider", { name: "Second tone" }).press("ArrowRight");
  await expect(page).toHaveURL(/tone=30/);
  await page.getByRole("slider", { name: "Second tone" }).press("ArrowLeft");
  await expect(page).toHaveURL(/\?style=duotone&size=48$/);
});

test("shapes that don't come can be asked for again", async ({ page }) => {
  await page.route("**/icons/solid.json", (route) => route.abort());
  await open(page);
  await page.getByRole("button", { name: "Solid" }).click();
  await expect(page.getByText("This style couldn't load.")).toBeVisible();
  await page.unroute("**/icons/solid.json");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator('[data-drawn^="solid"]').first()).toBeAttached();
});

test("the archives are there", async ({ page, request }) => {
  await page.goto(PAGE);
  await page.getByText("Or one style").click();
  const links = page.locator("main a[download]");
  await expect(links).toHaveCount(6);
  for (const link of await links.all()) {
    const answer = await request.head((await link.getAttribute("href")) as string);
    expect(answer.ok()).toBe(true);
  }
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });
  test("a category shows all its icons and nothing that needs script", async ({ page }) => {
    await page.goto("/docs/icons/time/");
    expect(await drawn(page)).toBe(iconGroups.time?.count);
    await expect(words(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Solid" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Weather" })).toBeVisible();
  });

  test("the page of all icons shows no empty boxes, and leads to the categories", async ({
    page,
  }) => {
    await page.goto(PAGE);
    const empty = await page
      .locator("[data-icon]")
      .evaluateAll((all) =>
        all.filter((one) => one.checkVisibility() && !one.querySelector("path")),
      );
    expect(empty).toHaveLength(0);
    const categories = page.getByRole("navigation", { name: "Categories" }).getByRole("link");
    await expect(categories).toHaveCount(Object.keys(iconGroups).length);
  });
});

for (const mode of ["light", "dark"] as const) {
  test(`the icons and an open one have no axe violations in ${mode} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await open(page, `${PAGE}?q=calendar`);
    expect(await violations(page, "main")).toEqual([]);
    await icon(page, "Calendar").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await violations(page, "[role=dialog]")).toEqual([]);
  });
}

for (const width of [320, 1280]) {
  test(`the icons at ${width}px with twice the text size need no sideways scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, `${PAGE}?icon=calendar`);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.getByRole("dialog")).toBeVisible();
    const wide = () =>
      page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("[role=dialog], [role=dialog] *")]
          .filter((element) => element.scrollWidth > element.clientWidth + 1)
          .filter((element) => getComputedStyle(element).overflowX !== "visible")
          .map((element) => element.className),
      );
    expect(await wide()).toEqual([]);
  });
}
