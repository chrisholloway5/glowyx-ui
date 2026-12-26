import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("query-builder");
const everywhere = { tag: "@engines" };

const builder = (page: Page) => page.locator("[data-slot=query-builder]");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const list = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });
const text = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const sentence = (page: Page) => page.locator("[data-slot=query-builder-sentence]");
const value = async (page: Page) =>
  JSON.parse((await page.getByTestId("value").textContent()) ?? "null");
/** The ids from top to bottom, those of a group in brackets. */
const order = async (page: Page) => {
  type Item = { id: string; rules?: Item[] };
  const write = (rules: Item[]): string =>
    rules.map((item) => (item.rules ? `(${write(item.rules)})` : item.id)).join(" ");
  return write((await value(page)).rules);
};

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** What reaches out of the builder, by its slot. */
const sticksOut = (page: Page) =>
  builder(page).evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return [...element.querySelectorAll("[data-slot]")]
      .filter((one) => {
        const at = one.getBoundingClientRect();
        return at.width > 1 && (at.left < left - 0.5 || at.right > right + 0.5);
      })
      .map((one) => (one as HTMLElement).dataset.slot);
  });

test("a rule is built by the keyboard alone", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await button(page, "Add rule").focus();
  await page.keyboard.press("Enter");
  await expect(list(page, "Field of rule 1")).toBeFocused();
  await list(page, "Field of rule 1").selectOption("Name");
  await text(page, "Value of rule 1").focus();
  await page.keyboard.type("Ada");
  await expect(sentence(page)).toHaveText("Name contains Ada");
  // It lost neither the focus nor a letter on the way.
  await expect(text(page, "Value of rule 1")).toBeFocused();
  await button(page, "Remove rule 1").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Add rule")).toBeFocused();
});

test("the focus stays with a rule that a menu moves", everywhere, async ({ page }) => {
  await open(page, "Deep");
  await button(page, "More for rule 1").focus();
  const ways = ["(a b (c d)) e", "(b a (c d)) e", "(b (a c d)) e"];
  for (const [at, way] of ways.entries()) {
    await page.keyboard.press("Enter");
    const down = page.getByRole("menuitem", { name: "Move down" });
    await expect(down).toBeVisible();
    await down.press("Enter");
    await expect.poll(() => order(page)).toBe(way);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(button(page, `More for rule ${Math.min(at + 1, 2)}`)).toBeFocused();
  }
});

test("the focus goes to a copy, and back to what was grouped", everywhere, async ({ page }) => {
  await open(page, "Deep");
  await button(page, "More for rule 2").click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(list(page, "Field of rule 3")).toBeFocused();
  await expect(text(page, "Value of rule 3")).toHaveValue("2");
  // A closing menu still stands there while it fades.
  await expect(page.getByRole("menu")).toHaveCount(0);
  await button(page, "More for rule 1").click();
  await page.getByRole("menuitem", { name: "Put into a group" }).click();
  await expect(button(page, "More for rule 1")).toBeFocused();
  await expect(page.getByRole("group", { name: "Group 2, any of these, 1 rule" })).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await button(page, "More for group 2").click();
  await page.getByRole("menuitem", { name: "Ungroup" }).click();
  await expect(list(page, "Field of rule 1")).toBeFocused();
});

test("with room a rule is one line", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Deep");
  const parts = [
    list(page, "Field of rule 1"),
    list(page, "Operator of rule 1"),
    text(page, "Value of rule 1"),
    button(page, "Remove rule 1"),
    button(page, "More for rule 1"),
  ];
  const boxes = await Promise.all(parts.map(box));
  const middles = boxes.map(({ y, height }) => y + height / 2);
  for (const middle of middles) expect(Math.abs(middle - (middles[0] ?? 0))).toBeLessThan(1);
  for (const [at, one] of boxes.entries()) {
    const next = boxes[at + 1];
    if (next) expect(next.x).toBeGreaterThanOrEqual(one.x + one.width - 1);
  }
  expect(await sticksOut(page)).toEqual([]);
});

for (const width of [220, 280, 320]) {
  test(`three groups in each other fit into ${width}px`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "Deep");
    expect(await sticksOut(page)).toEqual([]);
    // Field, operator and value stand below each other, and the innermost still have room.
    const field = await box(list(page, "Field of rule 3"));
    const operator = await box(list(page, "Operator of rule 3"));
    expect(operator.y).toBeGreaterThan(field.y + field.height - 1);
    expect(field.width).toBeGreaterThan(width - 120);
    expect((await box(list(page, "Value of rule 3"))).width).toBeGreaterThan(40);
    if (width < 320) return;
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect(await sticksOut(page)).toEqual([]);
  });
}

test("in a row of flex boxes it takes the room that is there", async ({ page }) => {
  await open(page, "Lines");
  const width = await builder(page).evaluate((element) => {
    const parent = element.parentElement as HTMLElement;
    Object.assign(parent.style, { display: "flex", width: "400px" });
    element.style.flex = "1";
    return element.getBoundingClientRect().right - parent.getBoundingClientRect().right;
  });
  expect(width).toBeLessThanOrEqual(0);
  expect(await sticksOut(page)).toEqual([]);
});

test("a form is held back at the first rule that isn't finished", everywhere, async ({ page }) => {
  await open(page, "InForm");
  await button(page, "Send").click();
  await expect(page.getByTestId("sent")).toHaveText("");
  await expect(page.getByText("Enter a value")).toHaveCount(2);
  await expect(list(page, "Value of rule 2")).toBeFocused();
  await list(page, "Value of rule 2").click();
  await page.getByRole("option", { name: "Open" }).click();
  await page.keyboard.press("Escape");
  await text(page, "Value of rule 3").fill("Ada");
  await expect(page.getByText("Enter a value")).toHaveCount(0);
  await button(page, "Send").click();
  await expect(page.getByTestId("sent")).toContainText('"value":["open"]');
});

test("the browser's date field gives a day", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await button(page, "Add rule").click();
  await list(page, "Field of rule 1").selectOption("Due");
  await page.getByLabel("Value of rule 1").fill("2026-12-24");
  await expect(sentence(page)).toHaveText("Due is Dec 24, 2026");
  await list(page, "Operator of rule 1").selectOption("is between");
  await page.getByLabel("Highest value of rule 1").fill("2026-12-31");
  await expect(sentence(page)).toHaveText("Due is between Dec 24, 2026 and Dec 31, 2026");
});

test("a letter in one of a hundred rules leaves the others alone", async ({ page }) => {
  await open(page, "Many");
  await list(page, "Field of rule 50").selectOption("Name");
  const field = text(page, "Value of rule 50");
  await field.focus();
  // Nothing in the other rules changes in the page.
  await page.evaluate(() => {
    const seen = { count: 0 };
    Object.assign(window, { seen });
    const rules = [...document.querySelectorAll("[data-slot=query-rule]")];
    const observer = new MutationObserver((changes) => {
      seen.count += changes.filter(({ target }) => !rules[49]?.contains(target)).length;
    });
    for (const rule of rules) {
      observer.observe(rule, { subtree: true, childList: true, attributes: true });
    }
  });
  await page.keyboard.type("Ada");
  await expect(field).toHaveValue("Ada");
  expect(
    await page.evaluate(() => (window as never as { seen: { count: number } }).seen.count),
  ).toBe(0);
});

test("the server's HTML is as high as what the browser makes of it", async ({ page }) => {
  for (const width of [320, 1000]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Deep", { hydrate: "never" });
    const before = await box(builder(page));
    await open(page, "Deep");
    expect(await box(builder(page))).toEqual(before);
  }
});
