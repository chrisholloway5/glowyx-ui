import { expect, type Locator, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { inPart, seen, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-focus");
const everywhere = { tag: "@engines" };

const looks = ["ring", "double", "block", "inset", "glow"] as const;

/** What takes the focus, and what shows it where that is something around it. */
const parts: Record<string, { focus: string; frame?: string }> = {
  button: { focus: "[data-testid=button]" },
  "quiet button": { focus: "[data-testid=button-outline]" },
  toggle: { focus: "[data-testid=toggle]" },
  link: { focus: "[data-testid=link]" },
  input: { focus: "[data-testid=input]" },
  select: { focus: "[data-testid=select]" },
  number: { focus: "[data-slot=number-field] input", frame: "[data-slot=number-field]" },
  search: { focus: "[data-slot=search-field] input", frame: "[data-slot=search-field]" },
  checkbox: { focus: "[data-testid=checkbox]" },
  radio: { focus: "[data-testid=radio]" },
  switch: { focus: "[data-testid=switch]" },
  tab: { focus: "[data-testid=tab]" },
};

const inOuter = (page: Page, selector: string) =>
  page.locator(`[data-testid=outer] > :not([data-testid=inner]) ${selector}`);

/**
 * What the focus changes around an element, in pixels: how many of them differ from before by 3:1 or more,
 * as a share of a line of 2px all round it, its round corners counted. That is how WCAG 2.4.13 does it.
 */
async function shareOfALine(page: Page, target: Locator, frame: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = await frame.boundingBox();
  if (!box) throw new Error("Not on the page");
  const clip = { x: box.x - 9, y: box.y - 9, width: box.width + 18, height: box.height + 18 };
  const shot = async () => (await page.screenshot({ clip, caret: "hide" })).toString("base64");
  const before = await shot();
  await target.focus();
  const after = await shot();
  await target.blur();
  const changed = await page.evaluate(
    async (shots) => {
      const [a, b] = await Promise.all(
        shots.map(async (shot) => {
          const image = new Image();
          image.src = `data:image/png;base64,${shot}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context?.drawImage(image, 0, 0);
          return context?.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!a || !b) throw new Error("No picture");
      const light = (data: Uint8ClampedArray, at: number) => {
        const [r = 0, g = 0, b = 0] = [...data.slice(at, at + 3)].map((value) => {
          const share = value / 255;
          return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      };
      let count = 0;
      for (let at = 0; at < a.length; at += 4) {
        const [one, two] = [light(a, at), light(b, at)];
        if (Math.max(one, two) / Math.min(one, two) >= 3) count += 1;
      }
      return count;
    },
    [before, after],
  );
  const [corner = "0"] = await styles(frame, "border-top-left-radius");
  const round = Math.min(Number.parseFloat(corner), box.width / 2, box.height / 2);
  const around = 2 * (box.width + box.height) - (8 - 2 * Math.PI) * round;
  return changed / (2 * around);
}

/**
 * A little less than all of it: a line inside is shorter, and the pixels of a round corner are mixed. The
 * narrower the button, the more that counts: with the letters of Linux, one has 0.797.
 */
const ENOUGH = 0.78;

async function expectSeen(page: Page, what: string) {
  for (const [name, { focus, frame = focus }] of Object.entries(parts)) {
    const share = await shareOfALine(page, inOuter(page, focus), inOuter(page, frame));
    expect.soft(share, `${name}, ${what}`).toBeGreaterThan(ENOUGH);
  }
}

for (const dark of [false, true])
  test(`each is as strong as a line of 2px with 3:1, by ${dark ? "night" : "day"}`, async ({
    page,
  }) => {
    test.slow();
    await open(page, "Nested", { dark });
    for (const look of looks) {
      await wear(page, { root: `focus-style-${look}` });
      await expectSeen(page, look);
    }
  });

test("the double, the block and the inset ones are seen on the ring's own colour", async ({
  page,
}) => {
  test.slow();
  await open(page, "Nested");
  await page.addStyleTag({ content: "[data-testid=outer] { background: var(--ring) }" });
  for (const look of ["double", "block", "inset"]) {
    await wear(page, { root: `focus-style-${look}` });
    for (const name of ["button", "input", "checkbox", "switch"]) {
      const target = inOuter(page, parts[name]?.focus ?? "");
      expect
        .soft(await shareOfALine(page, target, target), `${name}, ${look}`)
        .toBeGreaterThan(ENOUGH);
    }
  }
});

test("nothing of the inset one is lost in a box that cuts", async ({ page }) => {
  await open(page, "Nested", { root: "focus-style-inset" });
  await page.addStyleTag({ content: "[data-testid=outer] * { clip-path: inset(0) }" });
  for (const name of ["button", "input", "toggle", "tab"]) {
    const target = inOuter(page, parts[name]?.focus ?? "");
    expect.soft(await shareOfALine(page, target, target), name).toBeGreaterThan(ENOUGH);
  }
});

const own = ["box-shadow", "outline-style", "outline-width", "outline-offset"];

test("a part has its own in any order, and goes back to the ring", everywhere, async ({ page }) => {
  await open(page, "Nested");
  const lookOf = async (part: "outer" | "inner") => {
    const button = inPart(page, part, "button");
    await button.focus();
    const look = await seen(button, ...own, "background-color");
    await button.blur();
    return look.join(" | ");
  };
  const plain = await lookOf("outer");
  const alone: Record<string, string> = {};
  for (const look of looks) {
    await wear(page, { outer: `focus-style-${look}` });
    alone[look] = await lookOf("outer");
  }
  expect(new Set(Object.values(alone)).size).toBe(looks.length);
  const [shadow = ""] = plain.split(" | ");
  expect(alone.ring).toContain(shadow);
  for (const outer of looks)
    for (const inner of looks) {
      await wear(page, { outer: `focus-style-${outer}`, inner: `focus-style-${inner}` });
      expect(await lookOf("inner"), `${inner} in ${outer}`).toBe(alone[inner]);
    }
});

test("the pointer shows none of them on a button", everywhere, async ({ page }) => {
  await open(page, "Nested");
  for (const look of looks) {
    await wear(page, { root: `focus-style-${look}` });
    const button = inPart(page, "outer", "button");
    const before = await styles(button, "box-shadow", "background-image");
    await button.click();
    expect(await styles(button, "box-shadow", "background-image"), look).toEqual(before);
  }
});

test("the block fills a button and a link, and leaves what tells a state", async ({ page }) => {
  await open(page, "Nested", { root: "focus-style-block" });
  for (const [name, filled] of [
    ["button", true],
    ["button-outline", true],
    ["link", true],
    ["toggle", false],
    ["switch", false],
    ["input", false],
  ] as const) {
    const part = inPart(page, "outer", name);
    await part.focus();
    const [fill] = await styles(part, "background-color");
    if (filled) {
      expect(fill, name).toBe("rgb(255, 221, 0)");
      await expect(part).toHaveCSS("color", "rgb(11, 12, 12)");
    } else expect(fill, name).not.toBe("rgb(255, 221, 0)");
  }
});

test("forced colours have the system's outline in each", async ({ page, browserName }) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Nested");
  for (const look of looks) {
    await wear(page, { root: `focus-style-${look}` });
    const button = inPart(page, "outer", "button");
    await button.focus();
    expect(await styles(button, ...own), look).toEqual(["none", "solid", "2px", "2px"]);
  }
});
