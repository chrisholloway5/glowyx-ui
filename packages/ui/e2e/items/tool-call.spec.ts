import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tool-call");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return { ...box, bottom: box.y + box.height, right: box.x + box.width };
}

test("the line is 40px high in all six states, whatever it holds @engines", async ({ page }) => {
  await open(page, "Lines");
  const calls = page.locator("[data-slot=tool-call]");
  await expect(calls).toHaveCount(36);
  await expect(page.locator("[data-slot=tool-call-time]")).toHaveCount(12);
  // A failed one has its reason below the line, and none is given here.
  const heights = await calls.evaluateAll((all) =>
    all.map((call) => Math.round(call.getBoundingClientRect().height * 100) / 100),
  );
  expect(new Set(heights)).toEqual(new Set([40]));
});

test("where there is little room the summary goes below the title @engines", async ({ page }) => {
  await open(page, "Narrow");
  const title = await boxOf(page.locator("[data-slot=tool-call-title]"));
  const summary = page.locator("[data-slot=tool-call-summary]");
  const { y, x, height, right } = await boxOf(summary);
  expect(y).toBeGreaterThanOrEqual(title.bottom);
  expect(x).toBeCloseTo(title.x, 0);
  expect(height).toBe(20);
  expect(right).toBeLessThanOrEqual((await boxOf(page.locator("[data-slot=tool-call-time]"))).x);
  // The icon and the state stay beside the first line.
  const middle = ({ y, height }: { y: number; height: number }) => y + height / 2;
  const icon = await boxOf(page.locator("[data-slot=tool-call-icon]"));
  const state = await boxOf(page.locator("[data-slot=tool-call-state-icon]"));
  expect(middle(state)).toBeCloseTo(middle(icon), 0);
  expect(middle(icon)).toBeLessThan(y);
});

test("words without a place to break stay in a narrow column @engines", async ({ page }) => {
  await open(page, "Unbroken");
  const column = page.getByTestId("column");
  const { x, right } = await boxOf(column);
  const out = await column.evaluate(
    (element, { left, right }) =>
      [...element.querySelectorAll("*")]
        .filter((each) => {
          const box = each.getBoundingClientRect();
          return box.width > 1 && (box.left < left - 0.5 || box.right > right + 0.5);
        })
        // What is cut inside a line of its own doesn't show.
        .filter(
          (each) => !each.closest("[data-slot=tool-call-summary],[data-slot=tool-call-title]"),
        )
        .map((each) => each.getAttribute("data-slot") ?? each.tagName),
    { left: x, right },
  );
  expect(out).toEqual([]);
  expect(await column.evaluate((element) => element.scrollWidth)).toBe(280);
});

test("a long value scrolls by the keyboard, and a short one is no stop @engines", async ({
  page,
}) => {
  await open(page, "Long");
  const line = page.getByRole("button", { name: "Searched the orders" });
  await line.focus();
  await page.keyboard.press("Tab");
  const output = page.getByRole("group", { name: "Output" });
  await expect(output).toBeFocused();
  expect((await boxOf(output)).height).toBe(256);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => output.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test("the rest of a value comes on demand, and takes the focus with it @engines", async ({
  page,
}) => {
  await open(page, "Long");
  const output = page.locator("[data-slot=tool-call-output]");
  await expect(output).not.toContainText("Line 899");
  await page.getByRole("button", { name: "Show all" }).focus();
  await page.keyboard.press("Enter");
  await expect(output).toContainText("Line 899");
  await expect(page.getByRole("group", { name: "Output" })).toBeFocused();
});

test("opens for an answer and leaves the focus where it is @engines", async ({ page }) => {
  await open(page, "Asks");
  const go = page.getByRole("button", { name: "Go on" });
  const line = page.getByRole("button", { name: /Searched the orders/ });
  await expect(line).toHaveAttribute("aria-expanded", "false");
  await go.focus();
  await page.keyboard.press("Enter");
  await expect(line).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Allow" })).toBeVisible();
  await expect(go).toBeFocused();
  // Space on the line closes it, and doesn't scroll the page.
  await line.focus();
  await page.keyboard.press("Space");
  await expect(line).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: "Allow" })).toHaveCount(0);
});

test("Try again hands the focus to the line @engines", async ({ page }) => {
  await open(page, "Fails");
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
  await expect(page.locator("[data-slot=tool-call-trigger]")).toBeFocused();
});

test("a pill leaves the lines of a text where they are, and opens below its own @engines", async ({
  page,
}) => {
  await open(page, "InText");
  const plain = await boxOf(page.getByTestId("plain"));
  const text = page.getByTestId("pill");
  const pill = page.getByRole("button", { name: /Tides/ });
  const closed = await boxOf(text);
  expect(closed.height).toBe(plain.height);
  const { bottom } = await boxOf(pill);
  await pill.click();
  const content = page.locator("[data-slot=tool-call-content]");
  await expect(content).toContainText("10:42");
  await expect(content).not.toHaveAttribute("data-starting-style");
  const box = await boxOf(content);
  expect(box.y).toBeGreaterThanOrEqual(bottom);
  expect(box.width).toBe(360);
  expect((await boxOf(pill)).bottom).toBe(bottom);
});
