import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/link.fixture");
const everywhere = { tag: "@engines" };

/** The middle of the arrow, and the lines that the words before it stand on. */
const arrowAndLines = (link: Locator) =>
  link.evaluate((link) => {
    const words = document.createRange();
    words.selectNode(link.firstChild as Text);
    const box = (link.querySelector("svg") as SVGElement).getBoundingClientRect();
    const lines = [...words.getClientRects()].filter(({ width }) => width > 1);
    return { arrow: (box.top + box.bottom) / 2, last: lines.at(-1), lines: lines.length };
  });

test("the arrow never stands alone on a line, at any width", everywhere, async ({ page }) => {
  await open(page);
  const text = page.getByTestId("narrow");
  const link = text.getByRole("link");
  let broken = 0;
  for (let width = 110; width <= 330; width += 4) {
    await text.evaluate((text, width) => {
      text.style.width = `${width}px`;
    }, width);
    const { arrow, last, lines } = await arrowAndLines(link);
    if (lines > 1) broken++;
    expect(arrow, `at ${width}px`).toBeGreaterThan(last?.top ?? Number.POSITIVE_INFINITY);
    expect(arrow, `at ${width}px`).toBeLessThan(last?.bottom ?? 0);
  }
  expect(broken).toBeGreaterThan(5);
});

test("a new tab is said with the name, in words that don't run together", async ({ page }) => {
  await open(page);
  const link = page.getByTestId("narrow").getByRole("link");
  await expect(link).toHaveAccessibleName("An introduction to accessibility (opens in a new tab)");
});

test("the keyboard's focus is an outline, and a click has none", everywhere, async ({ page }) => {
  await open(page);
  const outline = (link: Locator) =>
    link.evaluate((link) => {
      const { outlineStyle, outlineWidth } = getComputedStyle(link);
      return outlineStyle === "none" ? "none" : `${outlineStyle} ${outlineWidth}`;
    });
  // Safari leaves links out of the Tab order, so the script moves the focus. Without a click before it,
  // every browser takes that for the keyboard's.
  const link = page.getByTestId("narrow").getByRole("link");
  await link.focus();
  await expect.poll(() => outline(link)).toBe("solid 3px");
  const clicked = page.getByRole("link", { name: "Terms" });
  await clicked.click();
  expect(await outline(clicked)).toBe("none");
  expect(await outline(link)).toBe("none");
});

test("a link of its own is at least 24px high and wide", everywhere, async ({ page }) => {
  await open(page);
  const box = await page.getByRole("link", { name: "FAQ" }).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(24);
  expect(box?.width).toBeGreaterThanOrEqual(24);
});

test(
  "a link of its own breaks a word that is longer than its place",
  everywhere,
  async ({ page }) => {
    await open(page);
    const link = page.getByTestId("small").getByRole("link");
    const { inside, lines } = await link.evaluate((link) => {
      const words = document.createRange();
      words.selectNodeContents(link);
      const place = (link.parentElement as HTMLElement).getBoundingClientRect();
      const boxes = [...words.getClientRects()];
      return {
        inside: boxes.every(({ right }) => right <= place.right + 0.5),
        lines: boxes.length,
      };
    });
    expect(inside).toBe(true);
    expect(lines).toBe(2);
  },
);

test("the hidden words scroll with their link", async ({ page }) => {
  await open(page);
  // The page itself would grow by them if they were placed against it.
  const grown = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  );
  expect(grown).toBe(0);
  const scroller = page.getByTestId("scroller");
  await scroller.evaluate((scroller) => scroller.scrollTo(0, 1000));
  const link = await scroller.getByRole("link").boundingBox();
  const note = await scroller.locator("[data-slot=link-note]").boundingBox();
  expect(Math.abs((note?.y ?? 0) - (link?.y ?? 0))).toBeLessThan(24);
});

test("the arrow turns round where text runs right to left", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const scale = await page
    .getByTestId("narrow")
    .locator("svg")
    .evaluate((svg) => getComputedStyle(svg).scale);
  expect(scale).toBe("-1 1");
});
