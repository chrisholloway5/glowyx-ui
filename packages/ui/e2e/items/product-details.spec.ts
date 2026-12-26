import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "product-details", show: "block" };
const more = (page: Page) => page.getByRole("button", { name: /^Show all/ });

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("on a phone each long part shows its first lines and a button that names it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const measures = page.getByRole("button", { name: "Show all Measures" });
  await expect(measures).toBeVisible();
  const list = page.locator("[data-slot=show-more-content]", { hasText: "Sleeve" });
  const folded = (await list.boundingBox())?.height ?? 0;
  expect(folded).toBeLessThan(130);
  // The first fact is wholly in sight.
  const value = await page.getByText("104 cm").boundingBox();
  const box = await list.boundingBox();
  expect((value?.y ?? 0) + (value?.height ?? 0)).toBeLessThan((box?.y ?? 0) + folded);
  await measures.click();
  await expect.poll(async () => (await list.boundingBox())?.height ?? 0).toBeGreaterThan(folded);
  // Two lines are no reason for a button.
  await expect(page.getByRole("button", { name: "Show all To download" })).toHaveCount(0);
});

test("from a tablet on nothing folds, in no look", async ({ page }) => {
  for (const look of ["columns", "sheet"])
    for (const width of [768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await openPiece(page, show, { props: { look } });
      await expect(page.getByRole("heading", { name: "Care" })).toBeVisible();
      await expect(more(page)).toHaveCount(0);
      const cut = await page
        .locator("[data-slot=show-more-content]")
        .evaluateAll((parts) => parts.filter((it) => it.scrollHeight > it.clientHeight + 1).length);
      expect(cut).toBe(0);
    }
});

test("what is folded opens when the browser goes to it, as its search does", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await expect(page.getByRole("button", { name: "Show all Material" })).toBeVisible();
  await page.getByText("Taped by hand").evaluate((text) => text.scrollIntoView());
  await expect(page.getByRole("button", { name: "Show less Material" })).toBeVisible();
  await expect(page.getByText("Taped by hand")).toBeInViewport();
});

test("an article number without a space breaks, and moves nothing out of the page", {
  tag: "@engines",
}, async ({ page }) => {
  const facts = [
    {
      label: "Donaudampfschifffahrtsgesellschaft",
      value: "MW-1042-RC-000000000000000000000000000",
    },
  ];
  for (const look of ["columns", "sheet", "folded"])
    for (const width of [320, 1000]) {
      await page.setViewportSize({ width, height: 800 });
      await openPiece(page, show, { props: { look, groups: [{ title: "Origin", facts }] } });
      await expect(page.getByRole("heading", { name: /^Origin/ })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
});

test("in a sheet the title of a part stands on the line of its first fact", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { props: { look: "sheet" } });
  /** Where the letters stand: an empty box without a height sits on the line that they stand on. */
  const lineOf = (text: string) =>
    page
      .getByText(text, { exact: true })
      .first()
      .evaluate((it) => {
        const mark = document.createElement("span");
        mark.style.display = "inline-block";
        it.prepend(mark);
        const { bottom } = mark.getBoundingClientRect();
        mark.remove();
        return bottom;
      });
  for (const [title, first] of [
    ["Measures", "Length"],
    ["Origin", "Sewn in"],
    ["Care", "Wash at 30 degrees, gently"],
    ["To download", "Coating it again.pdf"],
  ] as const)
    expect(Math.abs((await lineOf(title)) - (await lineOf(first))), title).toBeLessThanOrEqual(1.5);
});

test("a value stands near its name, however wide the page is", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const look of ["columns", "sheet", "folded"]) {
    await openPiece(page, show, { props: { look } });
    const pairs = page.locator("dl > div").filter({ visible: true });
    await expect(pairs.first()).toBeVisible();
    const widest = await pairs.evaluateAll((all) =>
      Math.max(...all.map((it) => it.getBoundingClientRect().width)),
    );
    expect(widest, look).toBeLessThanOrEqual(480);
  }
});

test("a measure reads from its number on in a page that runs from right to left", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { props: { chosen: { Size: "L" } }, dir: "rtl" });
  for (const [text, from, to] of [
    ["107 cm", "107", "cm"],
    ["26 by 18 cm", "26", "cm"],
    ["1.2 MB", "1.2", "MB"],
  ] as const) {
    const [number = 0, unit = 0] = await page.getByText(text).evaluate(
      (it, words) => {
        const node = document.createTreeWalker(it, NodeFilter.SHOW_TEXT).nextNode() as Text;
        return words.map((word) => {
          const range = document.createRange();
          range.setStart(node, node.data.indexOf(word));
          range.setEnd(node, node.data.indexOf(word) + word.length);
          return range.getBoundingClientRect().left;
        });
      },
      [from, to],
    );
    expect(number, text).toBeLessThan(unit);
  }
});

test("a folded part that is open doesn't say its first facts twice", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { props: { look: "folded" } });
  const material = page.getByRole("button", { name: /^Material/ });
  const said = material.getByText("Cotton with a coating free of wax");
  await expect(said).toBeVisible();
  await material.click();
  await expect(said).toBeHidden();
  await expect(page.getByRole("definition").filter({ hasText: "Cotton with" })).toBeVisible();
});

test("beside a longer part a short one keeps its facts under its title", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await openPiece(page, show, { props: { story: [], highlights: [] } });
  /** From the upper edge of the title to that of its facts: a title that is stretched counts too. */
  const depthOf = async (title: string) => {
    const heading = page.getByRole("heading", { name: title });
    const above = await heading.boundingBox();
    const below = await heading.locator("xpath=following-sibling::*[1]").boundingBox();
    return (below?.y ?? 0) - (above?.y ?? 0);
  };
  const longest = await depthOf("Measures");
  for (const title of ["Material", "Origin", "Care"])
    expect(Math.abs((await depthOf(title)) - longest), title).toBeLessThanOrEqual(1);
});
