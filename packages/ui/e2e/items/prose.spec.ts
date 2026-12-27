import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("prose");
test.use({ viewport: { width: 900, height: 700 } });

const css = (part: Locator, name: string) =>
  part.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), name);
const px = async (part: Locator, name: string) => Number.parseFloat(await css(part, name));
const wider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("what is in a component looks as it does outside a text", { tag: "@engines" }, async ({
  page,
}) => {
  const prose = await open(page, "Beside");
  // What every text hands down to what is in it: its size, its colour, its line height.
  await prose.evaluate((el) => {
    const style = getComputedStyle(el);
    const beside = document.querySelector<HTMLElement>("[data-beside]");
    for (const name of ["font-size", "color", "hyphens", "overflow-wrap"]) {
      beside?.style.setProperty(name, style.getPropertyValue(name));
    }
    // A number, as the text has it: a heading in it then gets the height of its own size.
    const line = Number.parseFloat(style.lineHeight) / Number.parseFloat(style.fontSize);
    beside?.style.setProperty("line-height", line.toFixed(3));
    // Firefox keeps the smaller size of code in it until it is put in anew.
    if (beside) document.body.append(beside);
  });
  const looks = (copy: string) =>
    page.locator(`[data-copy=${copy}]`).evaluate((root) =>
      [...root.querySelectorAll("*")].map((el) => {
        const all = [undefined, "::before", "::after", "::marker"].map((pseudo) => {
          const style = getComputedStyle(el, pseudo);
          const names = [...style].filter((name) => !name.startsWith("--"));
          return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
        });
        return { name: `${el.localName} ${el.getAttribute("data-slot") ?? ""}`, all };
      }),
    );
  const inside = await looks("in");
  expect(inside.length).toBeGreaterThan(30);
  expect(inside).toEqual(await looks("out"));
});

for (const host of ["none", "reset"] as const) {
  test(`plain elements are set like a page of a book (${host})`, { tag: "@engines" }, async ({
    page,
  }) => {
    const prose = await open(page, "Plain", { host });
    const size = await px(prose, "font-size");
    const title = prose.getByRole("heading", { name: "Low water" });
    expect(size).toBe(16);
    expect(await px(title, "font-size")).toBeCloseTo(size * 1.35, 1);
    expect(await px(title, "margin-top")).toBe(0);
    expect(await css(title, "font-weight")).toBe("600");
    const first = prose.locator("p").first();
    const gap = size * 1.15;
    expect(await px(first, "margin-top")).toBeCloseTo(gap * 0.55, 1);
    expect(await px(first, "margin-bottom")).toBe(0);
    const link = prose.getByRole("link");
    expect(await css(link, "text-decoration-line")).toBe("underline");
    expect(await css(link, "color")).not.toBe(await css(prose, "color"));
    const list = prose.locator("ul").first();
    expect(await css(list, "list-style-type")).toBe("disc");
    expect(await css(list.locator("ul"), "list-style-type")).toBe("circle");
    expect(await px(list, "padding-left")).toBeCloseTo(size * 1.6, 1);
    const line = prose.locator("hr");
    expect(await px(line, "border-top-width")).toBe(1);
    expect(await css(line, "border-top-style")).toBe("solid");
    expect(await px(line, "border-bottom-width")).toBe(0);
    expect(await px(line, "margin-top")).toBeCloseTo(gap * 2, 1);
    expect((await line.boundingBox())?.width).toBeGreaterThan(400);
    // A class and a style on an element win.
    const own = prose.getByText("Set by hand.");
    expect(await px(own, "font-size")).toBe(14);
    expect(await px(own, "margin-top")).toBe(3);
    // A heading that is a component stands as close to its text as a plain one.
    const last = prose.getByText("The end.");
    expect(await px(last, "margin-top")).toBeCloseTo(gap * 0.55, 1);
    // And as far from the text before it, in parts of its own size.
    for (const part of await prose.locator("> [data-slot$=heading]").all()) {
      expect(await px(part, "margin-top")).toBeCloseTo(
        (await px(part, "font-size")) * 1.15 * 1.6,
        1,
      );
    }
  });
}

test("an app's own rules for plain elements add no room", async ({ page }) => {
  const prose = await open(page, "Plain");
  const room = () =>
    prose.evaluate((root) =>
      // Our components have looks of their own.
      [...root.querySelectorAll("*")]
        .filter((el) => el.closest("[data-slot]") === root)
        .map((el) => {
          const { margin, paddingLeft } = getComputedStyle(el);
          return `${el.localName} ${margin} ${paddingLeft}`;
        }),
    );
  const before = await room();
  // As many an app has them, after our styles and in no layer.
  await page.addStyleTag({
    content:
      "h2,h3{margin:0 0 .5rem}p,ul{margin:0 0 1rem}ul{padding-left:2rem}li{margin:2px 0}hr{margin:1rem}",
  });
  expect(await room()).toEqual(before);
});

test("a film and a picture have room above them, and a box to tick stays in the text", {
  tag: "@engines",
}, async ({ page }) => {
  const prose = await open(page, "Bare");
  for (const part of ["iframe", "img"]) {
    const gap = await prose
      .locator(part)
      .evaluate(
        (el) =>
          el.getBoundingClientRect().top -
          (el.previousElementSibling?.getBoundingClientRect().bottom ?? 0),
      );
    expect(gap).toBeGreaterThan(16 * 1.15 - 1);
  }
  const start = async (part: Locator) => (await part.boundingBox())?.x ?? 0;
  const text = await start(prose);
  expect(await start(prose.getByLabel("I have read the tables"))).toBeGreaterThanOrEqual(text);
  // In a list it stands where the sign would be.
  const box = await start(prose.getByLabel("Boots"));
  expect(box).toBeGreaterThanOrEqual(text);
  expect(box).toBeLessThan(text + 16 * 1.6);
});

test("a Code Block has room above it, and none that the browser adds", {
  tag: "@engines",
}, async ({ page }) => {
  const prose = await open(page, "Code");
  const rooms = await prose
    .locator("[data-slot=code-block]")
    .evaluateAll((blocks) => blocks.map((block) => getComputedStyle(block).margin));
  const gap = 16 * 1.15;
  const above = rooms.map((room) => Number.parseFloat(room));
  expect(above[0]).toBeGreaterThan(gap - 1);
  // The app's own class wins.
  expect(above[1]).toBe(4);
  // Closer to a heading, which belongs to it.
  expect(above[2]).toBeGreaterThan(gap * 0.5);
  expect(above[2]).toBeLessThan(gap);
  expect(above[3]).toBe(0);
  for (const room of rooms) expect(room).toMatch(/^[\d.]+px( 0px 0px)?$/);
});

test("a text in a component is set as any other", async ({ page }) => {
  const looks = (prose: Locator) =>
    prose.evaluate((root) =>
      [...root.querySelectorAll("*")].map((el) => {
        const style = getComputedStyle(el);
        return [
          el.localName,
          ...["font-size", "margin-top", "padding-left", "list-style-type", "color"].map((name) =>
            style.getPropertyValue(name),
          ),
        ];
      }),
    );
  const plain = await looks(await open(page, "Plain"));
  expect(await looks(await open(page, "InACard"))).toEqual(plain);
});

test("a text right in another one has its own size and room", async ({ page }) => {
  const prose = await open(page, "Nested");
  const outer = prose.getByText("Outside, second.");
  const inner = prose.getByText("Inside, second.");
  expect(await px(outer, "font-size")).toBe(16);
  expect(await px(inner, "font-size")).toBe(14);
  expect(await px(outer, "margin-top")).toBeCloseTo(16 * 1.15, 1);
  expect(await px(inner, "margin-top")).toBeCloseTo(14 * 1.15 * 0.65, 1);
  expect(await px(page.locator("#inner"), "margin-top")).toBeGreaterThan(5);
  // And its own sign for a change of scene.
  expect(await px(page.locator("#inner > hr"), "border-top-width")).toBe(1);
  expect(await px(page.locator("[data-glowyx-prose] > hr"), "border-top-width")).toBe(0);
});

test("nothing that is there moves when more is written", { tag: "@engines" }, async ({ page }) => {
  const prose = await open(page, "Growing");
  const tops = () =>
    prose.evaluate((el) =>
      [...el.querySelectorAll("*")].map((one) => one.getBoundingClientRect().y),
    );
  let before = await tops();
  for (let count = 2; count < 10; count++) {
    await page.getByRole("button", { name: "Next" }).click();
    await expect(prose.locator("> *")).toHaveCount(count);
    const after = await tops();
    expect(after.slice(0, before.length)).toEqual(before);
    before = after;
  }
});

test("on a small phone a long address, a long word and a table stay inside", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const prose = await open(page, "Wide");
  expect(await wider(page)).toBe(0);
  const width = (await prose.boundingBox())?.width ?? 0;
  for (const part of await prose.locator("*:not(pre *)").all()) {
    const box = await part.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 0.5);
  }
  // Where a line of inline code ends depends on its font, so other widths are asked, too.
  const out = await prose.evaluate((el) => {
    const code = el.querySelector("p > code") as HTMLElement;
    return Array.from({ length: 40 }, (_, i) => 281 + i).filter((width) => {
      (el as HTMLElement).style.width = `${width}px`;
      const { left } = el.getBoundingClientRect();
      return [...code.getClientRects()].some(({ right }) => right - left > width + 0.5);
    });
  });
  expect(out).toEqual([]);
  // Code keeps its lines and scrolls in its own box.
  expect(
    await prose.locator("pre").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeGreaterThan(500);
});

test("from right to left lists and quotes begin on the right, and code still on the left", async ({
  page,
}) => {
  const prose = await open(page, "Plain", { dir: "rtl" });
  const list = prose.locator("ul").first();
  expect(await px(list, "padding-right")).toBeCloseTo(25.6, 1);
  expect(await px(list, "padding-left")).toBe(0);
  const wide = await open(page, "Wide", { dir: "rtl" });
  expect(await css(wide.locator("pre"), "direction")).toBe("ltr");
  expect(await wider(page)).toBe(0);
});

test("numbers the headings of the text, and leaves the others out", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium tells what it reads out");
  await open(page, "Numbered");
  const session = await page.context().newCDPSession(page);
  const { nodes } = (await session.send("Accessibility.getFullAXTree")) as {
    nodes: { role?: { value: string }; name?: { value: string } }[];
  };
  expect(nodes.filter((node) => node.role?.value === "heading").map((n) => n.name?.value)).toEqual([
    "1 Low water",
    "1.1 Before it",
    "Not counted",
    "1.2 After it",
    "2 High water",
    "2.1 Again",
  ]);
});

test("on paper the text is black, code wraps, and links say where they go", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const prose = await open(page, "Paper", { dark: true });
  expect(await css(prose, "color")).toBe("rgb(0, 0, 0)");
  const after = (name: string) =>
    prose
      .getByRole("link", { name })
      .evaluate((el) => getComputedStyle(el, "::after").getPropertyValue("content"));
  expect(await after("the tables")).toContain("https://example.com/tides");
  expect(await after("below")).toBe("none");
  expect(await after("Not this one")).toBe("none");
  expect(await css(prose.locator("pre"), "white-space-collapse")).toBe("preserve");
  expect(await prose.locator("pre").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
