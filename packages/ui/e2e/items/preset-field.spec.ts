import { expect, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { inPart, lineContrast, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-field");
const everywhere = { tag: "@engines" };

const looks = ["outline", "filled", "underline", "plain"] as const;
/** Each control's frame, by its test id or by the slot of what stands round its input. */
const frames = {
  input: "[data-testid=input]",
  "input-sm": "[data-testid=input-sm]",
  select: "[data-testid=select]",
  number: "[data-slot=number-field]",
  combobox: "[data-slot=combobox-frame]",
  "native select": "[data-slot=native-select]",
  search: "[data-slot=search-field]",
  textarea: "[data-testid=textarea]",
};

const seen = (colour = "") => !/^rgba\(.*, 0\)$|\/ 0\)$|^transparent$/.test(colour);

/** Which edges a frame shows, whether it has a fill of its own, and its corner. */
async function lookOf(page: Page, part: "outer" | "inner", frame: string) {
  const box = page.locator(
    part === "inner"
      ? `[data-testid=inner] ${frame}`
      : `[data-testid=outer] > :not([data-testid=inner]) ${frame}`,
  );
  const [top, bottom, corner = ""] = await styles(
    box,
    "border-top-color",
    "border-bottom-color",
    "border-top-left-radius",
  );
  const edge = seen(top) ? "all" : seen(bottom) ? "below" : "none";
  return `${edge}, ${Number.parseFloat(corner) > 0 ? "round" : "square"}`;
}

const expected = {
  outline: "all, round",
  filled: "below, round",
  underline: "below, square",
  plain: "below, round",
};

test("every control follows each look, also inside another one", everywhere, async ({ page }) => {
  await open(page, "Nested");
  for (const [at, outer] of looks.entries()) {
    const inner = looks[(at + 1) % looks.length] ?? "outline";
    await wear(page, { outer: `fields-${outer}`, inner: `fields-${inner}` });
    for (const [name, frame] of Object.entries(frames)) {
      const whole = (look: keyof typeof expected) =>
        look === "underline" && name === "textarea" ? expected.outline : expected[look];
      expect(await lookOf(page, "outer", frame), `${name}, ${outer}`).toBe(whole(outer));
      expect(await lookOf(page, "inner", frame), `${name}, ${inner} in ${outer}`).toBe(
        whole(inner),
      );
    }
  }
});

test("the line below has 3:1 on a page and on a muted card, by day and by night", async ({
  page,
}) => {
  for (const dark of [false, true]) {
    await open(page, "Nested", { dark });
    await page.addStyleTag({ content: ".on-muted { background: var(--muted) }" });
    for (const look of looks.slice(1)) {
      for (const surface of ["", "on-muted"]) {
        await wear(page, { root: `fields-${look}`, outer: surface });
        const what = `${look} ${surface} ${dark ? "dark" : "light"}`;
        for (const id of ["input", "select"]) {
          const { outside, inside, fill } = await lineContrast(inPart(page, "outer", id), "bottom");
          expect(Math.min(outside, inside), what).toBeGreaterThanOrEqual(3);
          if (look === "filled") expect(fill, what).toBeGreaterThan(1.1);
        }
      }
    }
  }
});

test("it is mixed anew in a dark part of a light page", async ({ page }) => {
  await open(page, "Nested", { root: "fields-filled", inner: "dark" });
  await page.addStyleTag({
    content: "[data-testid=inner] { background: var(--background); color: var(--foreground) }",
  });
  const { outside, inside, fill } = await lineContrast(inPart(page, "inner", "input"), "bottom");
  expect(Math.min(outside, inside)).toBeGreaterThanOrEqual(3);
  expect(fill).toBeGreaterThan(1.1);
});

const edges = ["top", "right", "bottom", "left"].map((side) => `border-${side}-color`);

test("an error and the focus look the same in all four", async ({ page }) => {
  await open(page, "Nested");
  const errors: string[][] = [];
  const focused: string[][] = [];
  for (const look of looks) {
    await wear(page, { root: `fields-${look}` });
    errors.push(await styles(inPart(page, "outer", "input-invalid"), ...edges));
    const input = inPart(page, "outer", "input");
    await input.focus();
    await expect(input).toHaveCSS("box-shadow", /0px 0px 0px 3px/);
    await expect
      .poll(async () => new Set(await styles(input, ...edges)).size, `${look}: one colour`)
      .toBe(1);
    focused.push(await styles(input, ...edges));
    await input.blur();
  }
  expect(new Set(errors.flat()).size).toBe(1);
  expect(new Set(focused.flat()).size).toBe(1);
  expect(errors[0]).not.toEqual(focused[0]);
});

test("the variant prop wins", async ({ page }) => {
  await open(page, "Nested");
  const all = [...edges, "background-color", "border-top-left-radius", "padding-left"];
  const outlines: string[][] = [];
  const softs: string[][] = [];
  for (const look of looks) {
    await wear(page, { root: `fields-${look}` });
    outlines.push(await styles(inPart(page, "outer", "input-outline"), ...all));
    softs.push(await styles(inPart(page, "outer", "input-soft"), ...all));
  }
  expect(new Set(outlines.map(String)).size).toBe(1);
  expect(new Set(softs.map(String)).size).toBe(1);
});

test("a plain field shows its whole edge under the pointer", async ({ page }) => {
  await open(page, "Nested", { root: "fields-plain" });
  const input = inPart(page, "outer", "input");
  await input.hover();
  await expect.poll(async () => (await styles(input, ...edges)).every(seen)).toBe(true);
});

test("forced colours draw the whole edge in each", async ({ page, browserName }) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Nested");
  for (const look of looks) {
    await wear(page, { root: `fields-${look}` });
    const colours = await styles(inPart(page, "outer", "input"), ...edges);
    expect(colours.every(seen), look).toBe(true);
  }
});
