import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/text-rects.fixture");

type By = "line" | "word" | "letter";
const rectsOf = (page: Page, name: string, by: By) =>
  page.evaluate(([name, by]) => window.rectsOf(name, by), [name, by] as const);
const missOf = (page: Page, name: string, by: By) =>
  page.evaluate(([name, by]) => window.missOf(name, by), [name, by] as const);
const textOf = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => el.textContent ?? "");

test("finds every piece where it stands", { tag: "@engines" }, async ({ page, browserName }) => {
  await open(page);
  for (const name of ["latin", "arabic", "japanese", "emoji", "mixed", "tight", "hyphen"]) {
    const text = await textOf(page, name);
    for (const by of ["line", "word", "letter"] as const) {
      const pieces = (await rectsOf(page, name, by)).map(({ text }) => text);
      expect(pieces.join("").replaceAll(" ", ""), `${name} by ${by}`).toBe(
        text.replaceAll(" ", ""),
      );
      // Chrome counts the hyphen it draws to what follows it too, so the range is no measure there.
      // WebKit on Linux measures a joined Arabic letter elsewhere each time.
      const joined = name === "arabic" && by === "letter" && browserName === "webkit";
      if (name !== "hyphen" && !(joined && process.platform === "linux")) {
        expect(await missOf(page, name, by), `${name} by ${by}`).toBeLessThan(1);
      }
    }
    expect(
      (await rectsOf(page, name, "line")).map(({ text }) => text).join(" ").length,
    ).toBeGreaterThanOrEqual(text.length);
  }
  expect((await rectsOf(page, "emoji", "letter")).map(({ text }) => text)).toContain("👩‍👩‍👧");
});

test("tells the lines apart", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // A word that is larger and a note that is raised stay on the line.
  expect(await rectsOf(page, "mixed", "line")).toMatchObject([
    { text: "Only three seats1 left", line: 0 },
  ]);
  for (const name of ["latin", "arabic", "japanese", "tight"]) {
    const lines = await rectsOf(page, name, "line");
    expect(lines.length, name).toBeGreaterThan(1);
    expect(lines.map(({ line }) => line)).toEqual(lines.map((_, i) => i));
    const tops = lines.map(({ y }) => y);
    expect(tops, name).toEqual([...tops].sort((a, b) => a - b));
  }
  const words = await rectsOf(page, "hyphen", "word");
  expect(words.length).toBeGreaterThan(1);
  expect(words.map(({ line }) => line)).toEqual(words.map((_, i) => i));
  // Each part begins where its line does, 26px below the one before, inside the padding of 12px.
  words.forEach(({ x, y }, i) => {
    expect(x).toBeCloseTo(12, 0);
    expect(y - (words[0]?.y ?? 0)).toBeCloseTo(26 * i, 0);
  });
});

test("isn't misled by a transform, a scroll or an inline box", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const real = await rectsOf(page, "latin", "word");
  const small = await rectsOf(page, "small", "word");
  expect(small).toHaveLength(real.length);
  small.forEach((rect, i) => {
    expect(rect.text).toBe(real[i]?.text);
    for (const side of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(rect[side] - (real[i]?.[side] ?? 0))).toBeLessThan(0.5);
    }
  });
  expect(await missOf(page, "small", "word")).toBeLessThan(0.5);
  await page.getByTestId("scrolled").evaluate((el) => el.scrollTo(0, 30));
  expect(await missOf(page, "scrolled", "word")).toBeLessThan(0.5);
  expect(await missOf(page, "inline", "word")).toBeLessThan(0.5);
});

test("hidden text gives nothing, vertical text one piece", async ({ page }) => {
  await open(page);
  expect(await rectsOf(page, "hidden", "word")).toEqual([]);
  const vertical = await rectsOf(page, "vertical", "word");
  expect(vertical.map(({ text }) => text)).toEqual(["The night train leaves"]);
});
