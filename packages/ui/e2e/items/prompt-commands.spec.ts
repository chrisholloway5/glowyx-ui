import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/prompt-commands.fixture");

const box = (page: Page, name: string) => page.getByRole("textbox", { name });
const list = (page: Page) => page.getByRole("listbox", { name: "Suggestions" });
const popup = (page: Page) => page.locator("[data-slot=prompt-commands]");
const still = (page: Page) =>
  popup(page).evaluate((el) => Promise.all(el.getAnimations().map((each) => each.finished)));

test("no letter is lost when the page draws the text box again as the list opens", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await box(page, "Middle").click();
  await page.keyboard.type("/t");
  await expect(box(page, "Middle")).toHaveValue("/t");
  await expect(list(page).getByRole("option").first()).toHaveText("translate");
});

test("Undo takes out what was put in, and the focus never leaves the text", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const middle = box(page, "Middle");
  await middle.click();
  await page.keyboard.type("/ta");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(middle).toHaveValue("/tasks ");
  await expect(list(page)).toHaveCount(0);
  await expect(middle).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(middle).toHaveValue("/ta");
  // Undo leaves the word marked. At its end one can choose again.
  await page.keyboard.press("End");
  await expect(list(page)).toBeVisible();
  await list(page).getByRole("option", { name: "table" }).click();
  await expect(middle).toHaveValue("/table ");
  await expect(middle).toBeFocused();
  await page.keyboard.type("of tides");
  await page.keyboard.press("Enter");
  await expect(page.getByText("/table of tides")).toBeVisible();
});

test("it is as wide as the prompt and 8px above it, and below where there is no room", async ({
  page,
}) => {
  await open(page);
  const form = async (name: string) => {
    const found = await page.getByRole("form", { name: `${name} form` }).boundingBox();
    if (!found) throw new Error("no form");
    return found;
  };
  const place = async () => {
    await still(page);
    const found = await popup(page).boundingBox();
    if (!found) throw new Error("no list");
    return found;
  };
  await box(page, "Middle").click();
  await page.keyboard.type("/");
  let [at, around] = [await place(), await form("Middle")];
  expect(at.width).toBeCloseTo(around.width, 0);
  expect(at.x).toBeCloseTo(around.x, 0);
  expect(around.y - (at.y + at.height)).toBeCloseTo(8, 0);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);

  await page.evaluate(() => {
    document.body.style.paddingTop = "60px";
    window.scrollTo(0, 0);
  });
  await box(page, "Top").click();
  await page.keyboard.type("/");
  [at, around] = [await place(), await form("Top")];
  expect(at.y - (around.y + around.height)).toBeCloseTo(8, 0);
  // One row would have room above, and the list would jump over the text.
  await page.keyboard.type("let");
  await expect(list(page).getByRole("option")).toHaveCount(1);
  expect((await place()).y).toBeCloseTo(at.y, 0);
});

test("the arrow keys scroll a long list, and Home shows its heading", async ({ page }) => {
  await open(page);
  const people = box(page, "People");
  await people.click();
  await page.keyboard.type("@");
  const last = list(page).getByRole("option", { name: "person-29" });
  await expect(last).not.toBeInViewport();
  await page.keyboard.press("End");
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(people).toHaveAttribute(
    "aria-activedescendant",
    (await last.getAttribute("id")) ?? "",
  );
  await page.keyboard.press("Home");
  await expect(list(page).getByText("People", { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(people).toBeFocused();
  await expect(people).not.toHaveAttribute("role");
});

test("in a dialog Escape closes the list first, and the mouse can choose", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "In a dialog" }).click();
  const inside = box(page, "Inside");
  await inside.click();
  await page.keyboard.type("/");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await inside.fill("");
  await page.keyboard.type("/l");
  await list(page).getByRole("option", { name: "letter" }).click();
  await expect(inside).toHaveValue("/letter ");
  await expect(inside).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the letters that match are as readable as the rest of the chosen command in forced colours", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  await box(page, "Middle").click();
  await page.keyboard.type("/t");
  const option = list(page).getByRole("option").first();
  await expect(option).toHaveAttribute("data-highlighted", "");
  const [mark, rest] = await option.evaluate((el) => {
    const found = el.querySelector("[data-slot=match-text-mark]") as Element;
    return [found, found.parentElement as Element].map((each) => getComputedStyle(each).color);
  });
  expect(mark).toBe(rest);
});
