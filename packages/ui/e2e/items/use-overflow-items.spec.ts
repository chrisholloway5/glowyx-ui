import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-overflow-items.fixture");

const settled = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );

async function setBox(page: Page, style: string): Promise<void> {
  await page.getByTestId("box").evaluate((box, css) => {
    box.style.cssText = css;
  }, style);
  await settled(page);
}

/** Changes the box around the row, and gives what is seen in the row then. */
async function resize(page: Page, style: string): Promise<string[]> {
  await setBox(page, style);
  return shown(page);
}

/** The words in the row that are seen. Fails when one of them sticks out, or when the page scrolls. */
async function shown(page: Page): Promise<string[]> {
  const { words, out } = await page.getByTestId("row").evaluate((row) => {
    const seen = [...row.children].filter((el) => getComputedStyle(el).visibility === "visible");
    const box = row.getBoundingClientRect();
    const sticks = seen.filter((el) => {
      const { left, right } = el.getBoundingClientRect();
      return left < box.left + 4.8 || right > box.right - 4.8;
    });
    if (document.documentElement.scrollWidth > innerWidth) sticks.push(document.documentElement);
    return { words: seen.map((el) => el.textContent ?? ""), out: sticks.map((el) => el.tagName) };
  });
  expect(out).toEqual([]);
  return words;
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`fits at every width, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    const all = await shown(page);
    expect(all).toHaveLength(6);
    let count = 6;
    for (let width = 600; width >= 96; width -= 9) {
      const words = await resize(page, `width: ${width}px`);
      expect(words.length).toBeLessThanOrEqual(count);
      count = words.length;
    }
    expect(await shown(page)).toEqual(["6 more"]);
    expect(await resize(page, "width: 600px")).toEqual(all);
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`words of the other direction make no ${dir} page scroll`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const other = dir === "ltr" ? "rtl" : "ltr";
    // Names in Arabic on an English page, or the other way round. Inside a transform nothing is
    // fixed to the window any more.
    for (const box of ["", "; transform: scale(1)"]) {
      await page.getByTestId("row").evaluate((row, direction) => {
        for (const item of row.children) (item as HTMLElement).dir = direction;
      }, other);
      expect((await resize(page, `width: 200px${box}`)).at(-1)).toMatch(/more$/);
      expect(await resize(page, `width: 600px${box}`)).toHaveLength(6);
    }
  });
}

for (const [what, css, seen] of [
  // Each item is as wide as the row while it shows, and as its words once it is hidden.
  ["aren't laid out in a line", { row: "flex-direction: column", item: "" }, ["6 more"]],
  [
    "have a width that only holds in the row",
    { row: "", item: "flex-basis: 160px" },
    ["Reply", "Forward to somebody", "4 more"],
  ],
] as const) {
  test(`comes to rest when the items ${what}`, { tag: "@engines" }, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await open(page);
    await page.getByTestId("row").evaluate((row, { row: ofRow, item }) => {
      row.style.cssText += ofRow;
      for (const one of row.children) (one as HTMLElement).style.cssText += item;
    }, css);
    for (const width of [470, 450, 440]) {
      await setBox(page, `width: ${width}px`);
      const more = await page.getByText(/^\d more$/).elementHandle();
      for (let i = 0; i < 4; i++) {
        expect(await shown(page), `${width}px`).toEqual(seen);
        await settled(page);
      }
      // Nobody could press a button that is a new one in each frame.
      expect(await more?.evaluate((button) => button.isConnected)).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}

test("the last item is back at exactly the width of all", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // A row that shrinks to its items is as wide as all of them.
  const width = await page.getByTestId("row").evaluate((row) => {
    row.style.width = "max-content";
    const { width } = row.getBoundingClientRect();
    row.style.width = "";
    return width;
  });
  expect((await resize(page, `width: ${width - 0.5}px`)).at(-1)).toMatch(/more$/);
  expect(await resize(page, `width: ${width}px`)).toHaveLength(6);
});

test("measures when a hidden parent shows it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await setBox(page, "width: 600px; display: none");
  await setBox(page, "width: 200px; display: none");
  const words = await resize(page, "width: 200px");
  expect(words.at(-1)).toMatch(/more$/);
});

test("moves the focus to the button, and back", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const focused = () => page.evaluate(() => document.activeElement?.textContent);
  await page.getByRole("button", { name: "Delete" }).focus();
  await resize(page, "width: 200px");
  expect(await focused()).toMatch(/more$/);
  // What is hidden is out of the Tab order.
  await page.keyboard.press("Shift+Tab");
  expect(await shown(page)).toContain(await focused());
  await page.getByRole("button", { name: /more$/ }).focus();
  await resize(page, "width: 600px");
  expect(await focused()).toBe("Forward to somebody");
});
