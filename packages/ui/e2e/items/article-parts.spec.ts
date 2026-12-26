import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("article-parts");

const box = async (page: Page, card: string, slot: string) => {
  const found = await page.locator(`[data-testid=${card}] [data-slot=${slot}]`).boundingBox();
  if (!found) throw new Error(`${slot} of ${card} has no box`);
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

test("opens the article wherever the card is pressed, and a topic where that is", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Grid");
  const media = await box(page, "long", "article-media");
  await page.mouse.click(media.x + 20, media.y + 20);
  await expect(page).toHaveURL(/#drying-a-hull$/);
  await page.getByRole("link", { name: "Boats" }).first().click();
  await expect(page).toHaveURL(/#boats$/);
  await page.getByRole("link", { name: "Ines Farrow" }).click();
  await expect(page).toHaveURL(/#ines$/);
  const summary = await box(page, "short", "article-summary");
  await page.mouse.click(summary.x + 5, summary.y + 5);
  await expect(page).toHaveURL(/#planks$/);
});

test("ends the cards of a row on one line, and shows the focus round the card", async ({
  page,
  browserName,
}) => {
  await open(page, "Grid");
  const [long, short] = [
    await box(page, "long", "article-meta"),
    await box(page, "short", "article-meta"),
  ];
  expect(short.bottom).toBeCloseTo(long.bottom, 0);
  const card = page.getByTestId("long");
  const title = card.getByRole("link", { name: /^Drying/ });
  // Safari's Tab leaves links out unless people set it otherwise, and no key reaches one in Playwright's WebKit.
  if (browserName === "webkit") await title.focus();
  else await page.keyboard.press("Tab");
  await expect(title).toBeFocused();
  expect(await card.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`never begins a line with a dot, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, "Facts", { dir });
    const lines = await page.getByTestId("facts").evaluateAll(
      (all, rtl) =>
        all.map((meta) => {
          const clip = meta.getBoundingClientRect();
          const start = rtl ? clip.right : clip.left;
          const away = (x: number) => (rtl ? start - x : x - start);
          const facts = Array.from(meta.children, (child) => child.getBoundingClientRect());
          return {
            wide: meta.scrollWidth - meta.clientWidth,
            facts: facts.map((fact, i) => {
              const edge = away(rtl ? fact.right : fact.left);
              return {
                first: i === 0 || Math.abs(fact.top - (facts[i - 1]?.top ?? 0)) > 2,
                // Where the dot ends, measured from where the box cuts.
                dot: edge - 11.5 + 3,
              };
            }),
          };
        }),
      dir === "rtl",
    );
    for (const { facts } of lines) {
      for (const { first, dot } of facts) {
        if (first) expect(dot).toBeLessThan(0);
        else expect(dot).toBeGreaterThan(3);
      }
    }
    expect(lines.at(-1)?.facts.filter(({ first }) => first).length).toBeGreaterThan(2);
  });
}

test("puts the picture beside the text where there is room", async ({ page }) => {
  await open(page, "Beside");
  const wide = [
    await box(page, "wide", "article-media"),
    await box(page, "wide", "article-title"),
  ] as const;
  expect(wide[0].right).toBeLessThan(wide[1].x);
  const narrow = [
    await box(page, "narrow", "article-media"),
    await box(page, "narrow", "article-title"),
  ] as const;
  expect(narrow[0].bottom).toBeLessThan(narrow[1].y);
  const row = [
    await box(page, "row", "article-media"),
    await box(page, "row", "article-title"),
  ] as const;
  expect(row[0].right).toBeLessThan(row[1].x);
  expect(row[0].width).toBe(80);
});

test("holds in 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "Beside");
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBe(0);
});
