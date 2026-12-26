import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("contact-details");

const setWidth = (box: Locator, width: number) =>
  box.evaluate((element, width) => {
    (element as HTMLElement).style.width = `${width}px`;
  }, width);

/** What sticks out of the box at its sides. */
const outside = (box: Locator) =>
  box.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return Array.from(element.querySelectorAll("*"))
      .filter((each) => {
        const own = each.getBoundingClientRect();
        // What only a screen reader reads is a pixel wide, wherever it is.
        return own.width > 1 && (own.right > right + 0.5 || own.left < left - 0.5);
      })
      .map((each) => each.getAttribute("data-slot") ?? each.tagName);
  });

/** Where a piece of the link's text begins, and the lines it takes, by their tops. */
const placeOf = (link: Locator, piece: string) =>
  link.evaluate((element, piece) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.textContent?.indexOf(piece) ?? -1;
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + piece.length);
      const rects = [...range.getClientRects()];
      const lines = [...new Set(rects.map(({ top }) => Math.round(top)))];
      const { left, right } = range.getBoundingClientRect();
      return { left, right, lines };
    }
    throw new Error(`The link doesn't say ${piece}`);
  }, piece);

const call = "Call +44 113 496 0123";
const address = "reception@the-copper-ladle.example";
const domain = "@the-copper-ladle.example";

test("stands in one, two or all columns, and never as three and one", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "Grids");
  const box = page.getByTestId("box");
  const columns = async (id: string) =>
    page
      .locator(`#${id}`)
      .evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(" ").length);
  const found: Record<number, number[]> = {};
  for (const width of [220, 400, 430, 700, 740, 940, 980]) {
    await setWidth(box, width);
    found[width] = [await columns("two"), await columns("three"), await columns("four")];
    expect(await outside(box), `at ${width} px`).toEqual([]);
  }
  expect(found).toEqual({
    220: [1, 1, 1],
    400: [1, 1, 1],
    430: [2, 2, 2],
    700: [2, 2, 2],
    740: [2, 3, 2],
    940: [2, 3, 2],
    980: [2, 3, 4],
  });
});

test("breaks an email before the @ first, and a number between its groups", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow");
  const box = page.getByTestId("box");
  const email = page.getByRole("link", { name: address });
  await setWidth(box, 420);
  const { lines } = await placeOf(email, "reception");
  expect((await placeOf(email, domain)).lines).toEqual(lines);

  await setWidth(box, 290);
  const name = await placeOf(email, "reception");
  const rest = await placeOf(email, domain);
  expect([name.lines.length, rest.lines.length]).toEqual([1, 1]);
  expect(rest.lines[0]).toBeGreaterThan(name.lines[0] ?? 0);

  await setWidth(box, 120);
  const phone = page.getByRole("link", { name: call });
  const tops = new Set<number>();
  for (const group of ["+44", "113", "496", "0123"]) {
    const own = await placeOf(phone, group);
    expect(own.lines, group).toHaveLength(1);
    tops.add(own.lines[0] ?? 0);
  }
  expect(tops.size).toBeGreaterThan(1);
  expect(await outside(box)).toEqual([]);
});

test("keeps numbers and mail addresses in order on a page that runs the other way", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow", { dir: "rtl" });
  await setWidth(page.getByTestId("box"), 420);
  const phone = page.getByRole("link", { name: call });
  expect((await placeOf(phone, "+44")).left).toBeLessThan((await placeOf(phone, "0123")).left);
  const email = page.getByRole("link", { name: address });
  expect((await placeOf(email, "reception")).left).toBeLessThan(
    (await placeOf(email, domain)).left,
  );
  // Over two lines, both begin where the words around them do.
  await setWidth(page.getByTestId("box"), 290);
  const name = await placeOf(email, "reception");
  const rest = await placeOf(email, domain);
  expect(rest.lines[0]).toBeGreaterThan(name.lines[0] ?? 0);
  expect(Math.abs(rest.right - name.right)).toBeLessThan(2);
});

test("underlines both parts of a mail address under the pointer", async ({ page }) => {
  await open(page, "Rows");
  const email = page.getByRole("link", { name: address });
  const line = () =>
    email
      .locator("[data-slot=contact-detail-domain]")
      .evaluate((part) => getComputedStyle(part).textDecorationLine);
  expect(await line()).toBe("none");
  await email.hover();
  await expect.poll(line).toBe("underline");
});

test("has the words of all facts on one edge, and the room of the icons only with them", async ({
  page,
}) => {
  await open(page, "Icons");
  const edges = (id: string) =>
    page.getByTestId(id).evaluate((list) => {
      const start = list.getBoundingClientRect().left;
      const words = Array.from(list.querySelectorAll("dt, dd"), (part) => {
        const range = document.createRange();
        // The icon comes first in a term, and its words last.
        range.selectNodeContents(part.lastChild ?? part);
        return (part.tagName === "DT" ? range : part).getBoundingClientRect().left - start;
      });
      return [...new Set(words.map(Math.round))];
    });
  expect(await edges("with")).toEqual([30]);
  expect(await edges("without")).toEqual([0]);
  await expect(page.getByTestId("without").locator("svg.lucide-phone")).toBeHidden();
  await expect(page.getByTestId("with").locator("svg.lucide-phone")).toBeVisible();
});
