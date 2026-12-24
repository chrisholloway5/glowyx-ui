import { expect, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";

const render = fixture("../items/copy-button.fixture");
const tooltip = "[data-slot=tooltip-content]";

async function open(page: Page, address: string) {
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await render(page);
}

async function paste(page: Page, field = "Paste here"): Promise<string> {
  await page.getByLabel(field).fill("");
  await page.getByLabel(field).press("ControlOrMeta+V");
  return page.getByLabel(field).inputValue();
}

test("copies, and its tooltip says so until the pointer leaves", async ({ page }) => {
  await open(page, "https://glowyx.test/");
  const copy = page.getByRole("button", { name: "Copy the line" });
  await copy.hover();
  await expect(page.locator(tooltip)).toHaveText("Copy the line");
  await copy.click();
  await expect(page.locator(tooltip)).toHaveText("Copied");
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(page.locator(tooltip)).toHaveCount(0);
  expect(await paste(page)).toBe("first line");
});

test("works in a dialog on a page that has no clipboard to write to", async ({ page }) => {
  await open(page, "http://glowyx.test/");
  expect(await page.evaluate(() => "clipboard" in navigator)).toBe(false);
  await page.getByRole("button", { name: "Keys" }).click();
  const copy = page.getByRole("dialog").getByRole("button", { name: "Copy the key" });
  await copy.click();
  await expect(copy).toHaveAttribute("data-copied", "");
  await expect(copy).toBeFocused();
  // What it says is inside the dialog: nothing outside an open one is read.
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("Copied");
  expect(await paste(page, "Paste in the dialog")).toBe("key 42");
});

test("with a word, a button keeps its size and place in every state", async ({ page }) => {
  await open(page, "https://glowyx.test/");
  const row = page.getByTestId("words").getByRole("button");
  const boxes = () =>
    row.evaluateAll((all) =>
      all.map((button) => {
        const { x, width, height } = button.getBoundingClientRect();
        return { x, width, height };
      }),
    );
  const before = await boxes();
  expect(before.map(({ height }) => height)).toEqual([24, 32, 40, 44]);
  for (const button of await row.all()) await button.click();
  await expect(row.first()).toHaveAccessibleName("Copied");
  expect(await boxes()).toEqual(before);
});

test("shows a spinner in the icon's place while it fetches", async ({ page }) => {
  await open(page, "https://glowyx.test/");
  const copy = page.getByRole("button", { name: "Copy a new link" });
  const before = await copy.boundingBox();
  await copy.click();
  await expect(copy).toHaveAttribute("aria-busy", "true");
  expect(await copy.boundingBox()).toEqual(before);
  await expect(page.locator("[data-slot=copy-button][data-copied]")).toHaveCount(1);
  expect(await paste(page)).toBe("https://example.com/new");
});

test("what it says takes no room: not in a group, not in a box that scrolls", async ({ page }) => {
  await open(page, "https://glowyx.test/");
  const corners = await page
    .getByTestId("group")
    .getByRole("button", { name: "Copy the address" })
    .evaluate((button) => {
      const style = getComputedStyle(button);
      return [style.borderStartStartRadius, style.borderStartEndRadius].map(Number.parseFloat);
    });
  expect(corners[0]).toBe(0);
  expect(corners[1]).toBeGreaterThan(10);
  const scrolls = await page
    .getByTestId("scroller")
    .evaluate((box) => box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth);
  expect(scrolls).toBe(false);
});
