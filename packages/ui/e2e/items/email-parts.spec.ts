import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// Email Button, Email Columns, Email Lines and Email Code, each as it is sent.
const openPage = fixture("../items/email-parts.fixture");

/** Opens the mail as a mail program does: without our stylesheet and without a script. */
async function openMail(page: Page, width: number, which: "ltr" | "rtl" | "long" = "ltr") {
  await page.setViewportSize({ width, height: 900 });
  await openPage(page);
  const html = await page.getByRole("textbox", { name: which, exact: true }).inputValue();
  await page.setContent(html);
  await expect(page.getByText("What the test looks at:")).toBeVisible();
}
async function box(found: Locator) {
  const { x, y, width, height } = (await found.boundingBox()) ?? {};
  if (x === undefined || y === undefined || width === undefined || height === undefined)
    throw new Error("It isn't there");
  return { x, y, width, height, right: x + width, bottom: y + height };
}
const link = (page: Page, name: string) => page.getByRole("link", { name });
const image = (page: Page, name: string) => page.getByRole("img", { name });
/** The ground of a muted column: the cell that its words stand in. */
const ground = (page: Page, id: string) => page.locator(`#${id} > tbody > tr > td`);

test.describe("on a phone of 320px", () => {
  test("nothing goes beyond the edge, and what doesn't fit stands below", {
    tag: "@engines",
  }, async ({ page }) => {
    await openMail(page, 320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    const first = await box(image(page, "The first"));
    const second = await box(page.getByText("The second"));
    expect(second.y).toBeGreaterThanOrEqual(first.bottom);
    // The picture that stands behind its words on a wide screen comes before them here.
    const words = await box(page.getByText("Words of the turned"));
    expect((await box(image(page, "Its picture"))).bottom).toBeLessThanOrEqual(words.y);
    const yes = await box(link(page, "Yes, I'm coming"));
    const no = await box(link(page, "No, not this time"));
    expect(no.y).toBeGreaterThan(yes.bottom);
  });

  test("the grounds of two columns don't touch when one falls below the other", {
    tag: "@engines",
  }, async ({ page }) => {
    await openMail(page, 320);
    const [red, green] = [await box(ground(page, "Red")), await box(ground(page, "Green"))];
    expect(green.x).toBe(red.x);
    expect(Math.round(green.y - red.bottom)).toBe(16);
  });

  test("a name breaks into lines beside a price that stays in one", {
    tag: "@engines",
  }, async ({ page }) => {
    await openMail(page, 320);
    const price = await page.getByText("€1,218.50").evaluate((cell) => {
      const words = document.createRange();
      words.selectNodeContents(cell);
      const { x, height } = words.getBoundingClientRect();
      return { x, height };
    });
    expect(price.height).toBeLessThan(22);
    const name = page.getByText("Hand-thrown stoneware mug");
    // Words, and not letters: three lines at most.
    expect((await box(name)).height).toBeLessThanOrEqual(60);
    expect((await box(name)).right).toBeLessThan(price.x);
    const picture = await box(page.locator("tr", { has: name }).last().locator("img"));
    expect(picture).toMatchObject({ width: 48, height: 48 });
    expect((await box(name)).x - picture.right).toBeCloseTo(12, 0);
  });
});

test("the longest words and sums stay in a phone, and no short word is broken for them", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 320, "long");
  const beyond = await page.evaluate(() => {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    for (let node = words.nextNode(); node; node = words.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      const { left, right, width } = range.getBoundingClientRect();
      if (width && (left < 0 || right > 320)) found.push(node.textContent ?? "");
    }
    return { found, scroll: document.documentElement.scrollWidth };
  });
  expect(beyond).toEqual({ found: [], scroll: 320 });
  for (const name of ["Delivery", "Altogether"]) {
    const height = await page.getByRole("rowheader", { name }).evaluate((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getBoundingClientRect().height;
    });
    expect(height, name).toBeLessThan(26);
  }
  // A long label leaves room for the number behind it.
  const number = await page.getByText("00340434161094021501").evaluate((cell) => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    return range.getBoundingClientRect().height;
  });
  expect(number).toBeLessThan(42);
});

test("on a wide screen the columns share the line, less the space between", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 1000);
  const first = await box(image(page, "The first"));
  const second = await box(page.getByText("The second"));
  // The card begins at 200 and has a line of 1px and 28px at the side.
  expect(first).toMatchObject({ x: 229, width: 175 });
  expect(second).toMatchObject({ x: 229 + 175 + 16, width: 350 });
  const turned = await box(image(page, "Its picture"));
  expect(turned).toMatchObject({ x: 229 + 263 + 16, width: 263 });
  expect((await box(page.getByText("Words of the turned"))).x).toBe(229);
  const [red, blue] = [await box(ground(page, "Red")), await box(ground(page, "Blue"))];
  expect(blue.y).toBe(red.y);
  expect(blue.right).toBeLessThanOrEqual(771);
  const yes = await box(link(page, "Yes, I'm coming"));
  const no = await box(link(page, "No, not this time"));
  expect(no.y).toBe(yes.y);
  // Both of them together stand in the middle.
  expect(Math.abs((yes.x + no.right) / 2 - 500)).toBeLessThanOrEqual(1);
});

test("from right to left the first column stands at the right, in both orders", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 1000, "rtl");
  expect((await box(image(page, "The first"))).right).toBe(771);
  expect((await box(page.getByText("Words of the turned"))).right).toBe(771);
  expect((await box(image(page, "Its picture"))).x).toBeLessThan(300);
  expect((await box(link(page, "Follow the parcel"))).right).toBeGreaterThan(765);
  const name = await box(page.getByText("Hand-thrown stoneware mug"));
  expect((await box(page.getByText("€1,218.50"))).right).toBeLessThan(name.x);
});

test("all of a button's face can be pressed, up to its corners", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 1000);
  const name = link(page, "Follow the parcel");
  const [face, pressed] = [await box(page.locator("td", { has: name }).last()), await box(name)];
  // The line round it takes a pixel on each side.
  expect(pressed.width).toBeCloseTo(face.width - 2, 0);
  expect(pressed.height).toBeCloseTo(face.height - 2, 0);
  expect(pressed.height).toBeGreaterThanOrEqual(40);
  expect((await box(link(page, "The whole width"))).width).toBe(540);
  await name.click({ position: { x: 6, y: pressed.height - 6 } });
  await expect(page).toHaveURL(/#pressed$/);
});

test("the code looks spaced, and a copy of it has no spaces", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 320);
  const code = page.getByRole("group", { name: "4 8 1 9 2 0" });
  const [start, end] = [
    await box(code.locator("span").first()),
    await box(code.locator("span").last()),
  ];
  expect(end.y).toBe(start.y);
  expect(end.x - start.right).toBeCloseTo(8, 0);
  // What two presses mark, as people do before they copy.
  await code.dblclick({ position: { x: 20, y: 18 } });
  expect(await page.evaluate(() => String(getSelection()).trim())).toBe("481920");
});

test("a code that is wider than a phone is broken between its groups, and still copied whole", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page, 320, "long");
  const code = page.getByRole("group", { name: "4 8 1 9 2 0 4 6" });
  const [first, second] = [
    await box(code.locator("span").first()),
    await box(code.locator("span").last()),
  ];
  expect(second.y).toBeGreaterThanOrEqual(first.bottom - 8);
  for (const { height } of [first, second]) expect(height).toBeLessThan(50);
  // Three presses: for Firefox a word ends with its line, so that two mark the first group alone.
  await code.locator("span").first().click({ clickCount: 3 });
  expect(await page.evaluate(() => String(getSelection()).trim())).toBe("48192046");
});
