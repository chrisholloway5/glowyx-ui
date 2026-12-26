import { expect, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";

const render = fixture("../items/message-actions.fixture");

async function open(page: Page) {
  await page.route("https://glowyx.test/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><meta name="viewport" content="width=device-width">',
    }),
  );
  await page.goto("https://glowyx.test/");
  await render(page);
}

const bar = (page: Page, name: string) => page.getByRole("toolbar", { name });
const tooltip = (page: Page) => page.locator("[data-slot=tooltip-content][data-open]");

async function paste(page: Page): Promise<string> {
  await page.getByLabel("Paste here").fill("");
  await page.getByLabel("Paste here").press("ControlOrMeta+V");
  return page.getByLabel("Paste here").inputValue();
}

/** What the page has given to the browser. Other browsers would paste what the computer's owner has copied. */
async function catchCopies(page: Page): Promise<() => Promise<string | undefined>> {
  await page.evaluate(() => {
    const keep = (text: string) => {
      document.documentElement.dataset.copied = text;
    };
    const clipboard = {
      writeText: async (text: string) => keep(text),
      write: async ([item]: ClipboardItem[]) =>
        keep((await (await item?.getType("text/plain"))?.text()) ?? ""),
    };
    Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
  });
  return () => page.evaluate(() => document.documentElement.dataset.copied);
}

test("copies to where one can paste it from", async ({ page }) => {
  await open(page);
  await bar(page, "Second").getByRole("button", { name: "Copy" }).click();
  await expect(bar(page, "Second").getByRole("button", { name: "Copy" })).toHaveAttribute(
    "data-copied",
    "",
  );
  expect(await paste(page)).toBe("text of Second");
});

test("its tooltip stays and says that it is copied @engines", async ({ page }) => {
  await open(page);
  const copied = await catchCopies(page);
  const copy = bar(page, "Second").getByRole("button", { name: "Copy" });
  await copy.hover();
  await expect(tooltip(page)).toHaveText("Copy");
  await copy.click();
  await expect(tooltip(page)).toHaveText("Copied");
  expect(await copied()).toBe("text of Second");
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toHaveCount(1);
  await expect(copy).not.toHaveAttribute("data-copied");
  await expect(tooltip(page)).toHaveText("Copy");
});

test("copies a text that is fetched first @engines", async ({ page }) => {
  await open(page);
  const copied = await catchCopies(page);
  const copy = page.getByRole("button", { name: "Copy what is fetched" });
  await copy.click();
  await expect(copy).toHaveAttribute("aria-busy", "true");
  await expect(copy).toHaveAttribute("data-copied", "");
  expect(await copied()).toBe("fetched");
});

test("a refused copy shows no tick, and says so @engines", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    document.execCommand = () => false;
  });
  const copy = bar(page, "Second").getByRole("button", { name: "Copy" });
  await copy.click();
  await expect(copy).toHaveAttribute("data-failed", "");
  await expect(tooltip(page)).toHaveText("Not copied");
  await expect(page.getByRole("status").filter({ hasText: "Not copied" })).toHaveCount(1);
});

test("is one Tab stop, with a tooltip for each button that the arrow keys reach", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Paste here").focus();
  await page.keyboard.press("Tab");
  // The actions of an answer that isn't the last show only now.
  await expect(page.getByTestId("First")).toHaveCSS("opacity", "1");
  for (const name of ["Copy", "Try again", "Good answer", "Bad answer", "Share"]) {
    await expect(bar(page, "First").getByRole("button", { name })).toBeFocused();
    await expect(tooltip(page)).toHaveText(name);
    await page.keyboard.press("ArrowRight");
  }
  await page.keyboard.press("Tab");
  await expect(bar(page, "Second").getByRole("button", { name: "Copy" })).toBeFocused();

  const mirrored = bar(page, "Mirrored");
  await mirrored.getByRole("button", { name: "Copy" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(mirrored.getByRole("button", { name: "Try again" })).toBeFocused();
});

test("the row stays in sight while its menu is open", async ({ page }) => {
  await open(page);
  const first = page.getByTestId("First");
  await first.hover();
  await first.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("menuitem", { name: "With the large model" })).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(first).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(first.getByRole("button", { name: "Try again" })).toBeFocused();
});

test("an action can open a menu of the app's own @engines", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Report" }).click();
  await expect(page.getByTestId("times")).toHaveText("1");
});

/** Width and height of the buttons, and the room between them. */
const sizes = (page: Page, name: string) =>
  bar(page, name).evaluate((el) => {
    const boxes = [...el.querySelectorAll("button")].map((each) => each.getBoundingClientRect());
    const [first, second] = boxes.toSorted((a, b) => a.left - b.left);
    return {
      sizes: [...new Set(boxes.map(({ width, height }) => `${width}x${height}`))],
      gap: (second?.left ?? 0) - (first?.right ?? 0),
    };
  });

test("buttons have 28 or 32px and 4px between them", async ({ page }) => {
  await open(page);
  expect(await sizes(page, "Second")).toEqual({ sizes: ["32x32"], gap: 4 });
  expect(await sizes(page, "Mirrored")).toEqual({ sizes: ["28x28"], gap: 4 });
});

test("without room the last ones move into a menu", async ({ page }) => {
  await open(page);
  const narrow = bar(page, "Narrow");
  await expect(narrow.getByRole("button", { name: "Copy" })).toBeVisible();
  await expect(narrow.getByRole("button", { name: "Share" })).toBeHidden();
  await narrow.getByRole("button", { name: "More tools" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Good answer" }).click();
  await narrow.getByRole("button", { name: "More tools" }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: "Good answer" })).toBeChecked();
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("both sizes have 36px", async ({ page }) => {
    await open(page);
    expect(await sizes(page, "Second")).toEqual({ sizes: ["36x36"], gap: 4 });
    expect(await sizes(page, "Mirrored")).toEqual({ sizes: ["36x36"], gap: 4 });
  });
});
