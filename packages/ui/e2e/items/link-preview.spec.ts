import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("link-preview");
const everywhere = { tag: "@engines" };

const heights = (parts: Locator) =>
  parts.evaluateAll((all) =>
    all.map((one) => Math.round(one.getBoundingClientRect().height * 10) / 10),
  );
const slot = (within: Page | Locator, name: string) =>
  within.locator(`[data-slot=link-preview-${name}]`);
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};

test("moves nothing when it hydrates", everywhere, async ({ page }) => {
  const places = () =>
    page
      .locator("[data-slot=link-preview]")
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
  for (const width of [320, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    for (const scene of ["Narrow", "Removable"]) {
      await open(page, scene, { hydrate: "never" });
      const sent = await places();
      await open(page, scene);
      expect(await places()).toEqual(sent);
    }
  }
});

test("a row is as high while it loads as with whatever arrives", everywhere, async ({ page }) => {
  // All in sight, since a picture further down isn't asked for yet.
  await page.setViewportSize({ width: 400, height: 3000 });
  await open(page, "Arriving");
  const before = [];
  for (const size of ["sm", "md", "lg"]) before.push(await heights(page.getByTestId(size)));
  for (const all of before) expect(new Set(all).size).toBe(1);
  await page.getByRole("button", { name: "Arrive" }).click();
  await expect(page.getByRole("link")).toHaveCount(18);
  // The broken ones have closed up: three of six have a picture that shows.
  await expect(slot(page, "picture")).toHaveCount(2 * 3 + 1);
  for (const [i, size] of ["sm", "md", "lg"].entries()) {
    expect(await heights(page.getByTestId(size))).toEqual(before[i]);
  }
});

test("a long title takes a line of the text, and both are cut", everywhere, async ({ page }) => {
  await open(page, "Arriving");
  await page.getByRole("button", { name: "Arrive" }).click();
  const row = page.getByTestId("md").filter({ hasText: "April and May" });
  const lines = slot(row, "lines");
  expect(await lines.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  const three = await lines.evaluate(
    (el) => el.clientHeight / Number.parseFloat(getComputedStyle(el).lineHeight),
  );
  expect(three).toBeCloseTo(3, 1);
});

test("a card closes up without its picture", everywhere, async ({ page }) => {
  await open(page, "Cards");
  await expect(slot(page.getByTestId("broken"), "picture")).toHaveCount(0);
  const [whole, waiting, broken, without] = [
    await boxOf(page.getByTestId("whole")),
    await boxOf(page.getByTestId("waiting")),
    await boxOf(page.getByTestId("broken")),
    await boxOf(page.getByTestId("without")),
  ];
  expect(waiting.height).toBeCloseTo(whole.height, 0);
  expect(broken.height).toBe(without.height);
  expect(whole.height - without.height).toBeCloseTo(298 / 1.91, 0);
  await expect(page.getByTestId("whole").locator("img")).toHaveJSProperty("complete", true);
});

test(
  "in 220 px the real address is whole, and nothing sticks out",
  everywhere,
  async ({ page }) => {
    await open(page, "Narrow");
    for (const id of ["short", "long"]) {
      const row = await boxOf(page.getByTestId(id));
      const domain = slot(page.getByTestId(id), "domain");
      const box = await boxOf(domain);
      expect(box.x).toBeGreaterThanOrEqual(row.x);
      expect(box.x + box.width).toBeLessThanOrEqual(row.x + row.width);
      expect(box.y + box.height).toBeLessThanOrEqual(row.y + row.height);
      // Whole: every letter lies in what shows of the line.
      const cut = await domain.evaluate((el) => {
        const all = document.createRange();
        all.selectNodeContents(el);
        const text = all.getBoundingClientRect();
        const shown = el.parentElement?.getBoundingClientRect() ?? new DOMRect();
        return text.bottom > shown.bottom + 1 || text.right > shown.right + 1;
      });
      expect(cut).toBe(false);
    }
    // There is no room for the name beside it, so none of it shows.
    const name = page.getByTestId("long").locator("[data-slot=link-preview-site-name]");
    const place = await boxOf(slot(page.getByTestId("long"), "place"));
    expect((await boxOf(name)).y).toBeGreaterThanOrEqual(place.y + place.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  },
);

test(
  "within a sentence it breaks with the lines, and is one link",
  everywhere,
  async ({ page }) => {
    await open(page, "Narrow");
    const link = page.getByTestId("inline").getByRole("link");
    await expect(link).toHaveAccessibleName("Tide tables for March harbour.example");
    const { lines, widest } = await link.evaluate((el) => {
      const all = [...el.getClientRects()];
      return { lines: all.length, widest: Math.max(...all.map(({ width }) => width)) };
    });
    expect(lines).toBeGreaterThan(1);
    expect(widest).toBeLessThanOrEqual(220);
  },
);

test("opens wherever it is pressed, and is removed by its button", everywhere, async ({ page }) => {
  await open(page, "Removable");
  const [row, card] = [
    page.locator("[data-layout=row]"),
    page.locator("[data-layout=card][data-slot=link-preview]"),
  ];
  const { height, width } = await boxOf(row);
  await row.click({ position: { x: width / 2, y: height - 6 } });
  await expect(page).toHaveURL(/#row$/);
  // The link lies over the text, so the mouse is told where to go and not what to press.
  const text = await boxOf(slot(card, "description"));
  await page.mouse.click(text.x + 20, text.y + 8);
  await expect(page).toHaveURL(/#card$/);
  // On a card without a picture no word lies under the button.
  const button = await boxOf(slot(card, "remove"));
  const words = await boxOf(slot(card, "lines"));
  expect(words.x + words.width).toBeLessThanOrEqual(button.x);
  await slot(row, "remove").click();
  await expect(page.getByRole("link")).toHaveCount(0);
  await expect(page).toHaveURL(/#card$/);
});

test("the focus goes round the whole of it", everywhere, async ({ page, browserName }) => {
  await open(page, "Removable");
  const link = page.getByRole("link").first();
  // WebKit's Tab passes by links.
  if (browserName === "webkit") await link.focus();
  else await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(page.locator("[data-layout=row]")).toHaveCSS("outline-style", "solid");
  await expect(page.locator("[data-layout=row]")).toHaveCSS("outline-width", "3px");
});

test("has its size in a tab that opens later", everywhere, async ({ page }) => {
  await open(page, "InATab");
  await page.getByRole("tab", { name: "Two" }).click();
  const whole = page.getByTestId("whole");
  await expect(whole).toBeVisible();
  const { width } = await boxOf(whole);
  const picture = await boxOf(slot(whole, "picture"));
  expect(picture.height).toBeCloseTo((width - 2) / 1.91, 0);
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("a quiet ground has a line", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    await open(page, "Cards");
    await expect(page.getByTestId("whole")).toHaveCSS("border-top-width", "1px");
  });
});
