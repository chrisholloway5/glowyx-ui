import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/product-filters.fixture");

const choiceOf = async (page: Page, id: string) =>
  JSON.parse((await page.locator(`#${id}-value`).textContent()) ?? "null");

test("a key takes off one chip, and the focus goes to the next", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const side = page.locator("#side");
  const chip = (name: string) =>
    side.getByRole("button", { name: `Remove filter: ${name}`, exact: true });
  await chip("Linen").focus();
  await page.keyboard.press("Enter");
  await expect(chip("Linen")).toHaveCount(0);
  await expect(chip("Cotton")).toBeFocused();
  expect(await choiceOf(page, "side")).toEqual({ material: ["cotton", "wool"] });
  await page.keyboard.press("Space");
  await expect(chip("Wool")).toBeFocused();
  await page.keyboard.press("Enter");
  // The group it was of, which stays as it was.
  const group = side.getByRole("button", { name: "Material" });
  await expect(group).toBeFocused();
  await expect(group).toHaveAttribute("aria-expanded", "true");
  expect(await choiceOf(page, "side")).toEqual({ material: [] });
});

test("the button for more leads to the first new option and leaves it alone", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const brand = page.locator("#side").getByRole("group", { name: "Brand" });
  await brand.getByRole("button", { name: "Show 26 more" }).focus();
  await page.keyboard.press("Enter");
  const fifth = brand.getByRole("checkbox", { name: "Brand 5", exact: true });
  await expect(fifth).toBeFocused();
  await expect(fifth).not.toBeChecked();
  await page.keyboard.press("Space");
  await expect(fifth).toBeChecked();
  // Folded again, the button is still in sight, and what is on still shows.
  await brand.getByRole("button", { name: "Show fewer" }).click();
  await expect(brand.getByRole("button", { name: "Show 25 more" })).toBeInViewport();
  await expect(brand.getByRole("checkbox")).toHaveCount(5);
  await expect(fifth).toBeChecked();
});

test("all of a row can be pressed, and nothing where nothing is left", async ({ page }) => {
  await openPage(page);
  const material = page.locator("#side").getByRole("group", { name: "Material" });
  await material.getByText("12").first().click();
  await expect(material.getByRole("checkbox", { name: "Linen 12 products" })).not.toBeChecked();
  const silk = material.getByRole("checkbox", { name: "Silk 0 products" });
  await material.getByText("Silk").click({ force: true });
  await expect(silk).not.toBeChecked();
  await silk.focus();
  await page.keyboard.press("Space");
  await expect(silk).not.toBeChecked();
  await expect(silk).toBeFocused();
  expect(await choiceOf(page, "side")).toEqual({ material: ["cotton", "wool"] });
});

test("the arrow keys choose in a group of one", async ({ page }) => {
  await openPage(page);
  const rating = page.locator("#side").getByRole("radiogroup", { name: "Rating" });
  await rating.getByRole("radio", { name: "Any" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(rating.getByRole("radio", { name: "Four stars" })).toBeChecked();
  expect((await choiceOf(page, "side")).rating).toEqual(["four-stars"]);
  await page.keyboard.press("ArrowUp");
  await expect(rating.getByRole("radio", { name: "Any" })).toBeChecked();
  expect((await choiceOf(page, "side")).rating).toEqual([]);
});

test("a dragged price counts once, when it is let go", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  const side = page.locator("#side");
  const thumb = side.locator("[data-slot=slider-thumb]").last();
  await thumb.scrollIntoViewIfNeeded();
  const box = await thumb.boundingBox();
  if (!box) throw new Error("There is no thumb.");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 6 });
  await page.mouse.move(x - 110, y, { steps: 6 });
  await expect(side.getByRole("textbox", { name: "To" })).not.toHaveValue("");
  await expect(page.locator("#side-calls")).toHaveText("0");
  await page.mouse.up();
  await expect(page.locator("#side-calls")).toHaveText("1");
  const { price } = await choiceOf(page, "side");
  expect(price[0]).toBeNull();
  expect(price[1]).toBeLessThan(150);
  await expect(side.getByRole("button", { name: "Remove filter: €0" })).toBeVisible();
});

test("a drawer applies what was chosen in it only by its button", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const chips = page.locator("#drawer").getByRole("list", { name: "Filters in use" });
  const open = page.locator("#drawer").getByRole("button", { name: "Filters", exact: true });
  const drawer = page.getByRole("dialog", { name: "Filters" });

  await open.click();
  await drawer.getByRole("checkbox", { name: "L", exact: true }).click();
  await expect(drawer.getByRole("button", { name: "Show 20 products" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(chips.getByRole("button", { name: /^Remove/ })).toHaveCount(1);
  expect(await choiceOf(page, "drawer")).toEqual({ size: ["m"] });

  await open.click();
  await expect(drawer.getByRole("checkbox", { name: "L", exact: true })).not.toBeChecked();
  await drawer.getByRole("checkbox", { name: "S", exact: true }).click();
  await drawer.getByRole("button", { name: "Show 20 products" }).click();
  await expect(drawer).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(await choiceOf(page, "drawer")).toEqual({ size: ["s", "m"] });
});

test("a chip has the name of an option in a popover that is closed again", async ({ page }) => {
  await openPage(page);
  const area = page.locator("#drawer");
  await area.getByRole("button", { name: "Colour" }).click();
  await page.getByRole("checkbox", { name: "Moss green" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("checkbox", { name: "Moss green" })).toHaveCount(0);
  await expect(area.getByRole("button", { name: "Remove filter: Moss green" })).toBeVisible();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await openPage(page);
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    const out = await page.locator("#narrow").evaluate((section) => {
      const room = section.getBoundingClientRect();
      return [...section.querySelectorAll<HTMLElement>("*")]
        .filter((each) => !each.closest(".sr-only, [aria-hidden=true] svg, input"))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < room.left - 1 || right > room.right + 1);
        })
        .map((each) => `${each.tagName} ${each.dataset.slot} ${each.textContent?.slice(0, 20)}`);
    });
    expect(out).toEqual([]);
  });
}
