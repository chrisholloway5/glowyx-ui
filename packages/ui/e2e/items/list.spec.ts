import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/list.fixture");
const everywhere = { tag: "@engines" };

/** How far the items' text starts from the list's edge, and how wide this number is in the list's font. */
const column = (list: Locator, number: string) =>
  list.evaluate((list, number) => {
    const probe = document.createElement("span");
    probe.style.fontVariantNumeric = "tabular-nums";
    // Out of the text, or a narrow item would break it in two.
    probe.style.position = "absolute";
    probe.textContent = `${number}.`;
    list.lastElementChild?.append(probe);
    const { width } = probe.getBoundingClientRect();
    probe.remove();
    const edge = list.getBoundingClientRect().left;
    const starts = [...list.children].map((item) => {
      const range = document.createRange();
      range.selectNodeContents(item);
      const lines = [...range.getClientRects()].map(({ left }) => left - edge);
      return Math.round(Math.max(...lines));
    });
    return { width, starts: [...new Set(starts)] };
  }, number);

test(
  "numbers end in one line, and the widest has room in a box that cuts",
  everywhere,
  async ({ page }) => {
    await open(page);
    const many = await column(page.getByTestId("many").locator("ol"), "120");
    expect(many.starts).toHaveLength(1);
    expect(many.starts[0]).toBeGreaterThan(many.width);
    // A list to 120 steps in further than one to 3, and no further than its numbers need.
    const few = await column(page.getByTestId("few"), "3");
    expect(many.starts[0]).toBeGreaterThan(few.starts[0] ?? 0);
    expect(many.starts[0]).toBeLessThan(many.width + 20);
    const down = await column(page.getByTestId("down"), "100");
    expect(down.starts[0]).toBeGreaterThan(down.width);
  },
);

test(
  "a value widens the column too, and a high neighbour doesn't part the items",
  everywhere,
  async ({ page }) => {
    await open(page);
    const list = page.getByTestId("jump");
    const { starts, width } = await column(list, "12040");
    expect(starts[0]).toBeGreaterThan(width);
    const gap = await list.evaluate(({ children: [one, two] }) => {
      if (!one || !two) return Number.NaN;
      return two.getBoundingClientRect().top - one.getBoundingClientRect().bottom;
    });
    expect(gap).toBeLessThan(20);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(`marks stand before the text, ${dir}`, everywhere, async ({ page }) => {
    await open(page, { dir });
    for (const name of ["ticks", "few"]) {
      const item = page.getByTestId(name).getByRole("listitem").nth(1);
      const [mark, list, box] = await item.evaluate((item) => {
        const mark = item.querySelector("[data-slot=list-marker]") as HTMLElement;
        const content = item.querySelector("[data-slot=list-content]") ?? item;
        return [mark, item.parentElement as HTMLElement, content].map((each) => {
          const { left, right } = each.getBoundingClientRect();
          return { left, right };
        });
      });
      if (!mark || !list || !box) throw new Error("nothing to measure");
      if (dir === "ltr") expect(mark.right).toBeLessThanOrEqual(box.left + 6);
      else expect(mark.left).toBeGreaterThanOrEqual(box.right - 6);
      expect(mark.left).toBeGreaterThanOrEqual(list.left - 1);
      expect(mark.right).toBeLessThanOrEqual(list.right + 1);
    }
  });
}

test("a tick stands beside the first line, also of a heading, and long words break", async ({
  page,
}) => {
  await open(page);
  const { mark, heading, over } = await page
    .getByTestId("ticks")
    .getByRole("listitem")
    .nth(1)
    .evaluate((item) => {
      const middle = (name: string) => {
        const { top, bottom } = (item.querySelector(name) as Element).getBoundingClientRect();
        return (top + bottom) / 2;
      };
      return {
        mark: middle("[data-slot=list-disk]"),
        heading: middle("h3"),
        over: item.scrollWidth - item.clientWidth,
      };
    });
  expect(Math.abs(mark - heading)).toBeLessThan(8);
  expect(over).toBeLessThanOrEqual(0);
});

test("a list whose items draw nothing takes no room", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("nothing")).toHaveCount(0);
});
