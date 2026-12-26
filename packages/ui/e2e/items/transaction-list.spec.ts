import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("transaction-list");
const everywhere = { tag: "@engines" };

test.beforeEach(({ page }) => page.clock.setFixedTime("2026-12-24T12:30:00Z"));

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

test(
  "a row opens wherever it is pressed: on the amount and at its edge",
  everywhere,
  async ({ page }) => {
    await open(page, "Pressed");
    const row = page.locator("[data-slot=item]").first();
    const amount = await box(row.locator("[data-slot=transaction-amount]"));
    await page.mouse.click(amount.x + amount.width / 2, amount.y + amount.height / 2);
    await expect(page.getByTestId("said")).toHaveText("bakery");
    const last = await box(page.locator("[data-slot=item]").last());
    await page.mouse.click(last.x + 2, last.y + last.height - 2);
    await expect(page.getByTestId("said")).toHaveText("far");
  },
);

for (const width of [320, 390, 768, 1920]) {
  test(
    `at ${width} px every name and amount is whole and keeps to its row`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "Read");
      const faults = await page.locator("[data-slot=item]").evaluateAll((rows) =>
        rows.flatMap((row) => {
          const { left, right, top, bottom } = row.getBoundingClientRect();
          const find = (slot: string) => row.querySelector<HTMLElement>(`[data-slot=${slot}]`);
          const [title, amount] = [find("item-title"), find("transaction-amount")];
          if (!title || !amount) return ["a part is missing"];
          const parts = [title, amount, find("transaction-original")].filter((one) => one !== null);
          const out = parts.filter((part) => {
            const at = part.getBoundingClientRect();
            return (
              at.left < left || at.right > right + 0.5 || at.top < top || at.bottom > bottom + 0.5
            );
          });
          const cut = parts.filter(
            (part) => part.scrollWidth > part.clientWidth + 1 && part === title,
          );
          // However long the amount is, there is room for a name beside it.
          const small =
            title.parentElement && title.parentElement.clientWidth < 70 ? ["squeezed"] : [];
          return [...out, ...cut].map(({ dataset }) => String(dataset.slot)).concat(small);
        }),
      );
      expect(faults).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    },
  );
}

test("from right to left the minus stays before the amount", everywhere, async ({ page }) => {
  await open(page, "FromRightToLeft");
  const amount = page
    .locator("[data-slot=transaction-amount] [data-slot=transaction-seen]")
    .first();
  await expect(amount).toHaveText("−€4.80");
  const [minus, digit] = await amount.evaluate((element) =>
    [0, 2].map((at) => {
      const range = document.createRange();
      const text = element.firstChild as Text;
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      return range.getBoundingClientRect().left;
    }),
  );
  expect(minus).toBeLessThan(digit as number);
  const row = await box(page.locator("[data-slot=item]").first());
  const media = await box(page.locator("[data-slot=item-media]").first());
  expect(media.x).toBeGreaterThan(row.x + row.width / 2);
});

test(
  "three thousand rows: the day sticks, the focus stays in sight, and the end is there",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 700 });
    await open(page, "Many");
    const rows = page.locator("[data-slot=item]");
    await expect(rows).toHaveCount(3000);
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();

    // What is far below isn't laid out, and has its room all the same.
    const isSeen = async (row: Locator) => {
      const { y, height: tall } = await box(row);
      return y >= 0 && y + tall <= 701;
    };
    await rows.nth(2000).evaluate((row) => row.scrollIntoView({ block: "center" }));
    await expect.poll(() => isSeen(rows.nth(2000))).toBe(true);
    expect(Math.abs((await height()) - before) / before).toBeLessThan(0.05);
    const day = rows.nth(2000).locator("xpath=ancestor::*[@data-slot='transaction-list-day']");
    await day.evaluate((element) => {
      scrollTo(0, scrollY + element.getBoundingClientRect().top + 150);
    });
    await expect
      .poll(async () => Math.round((await box(day.locator("[data-slot=day-heading]"))).y))
      .toBe(0);

    // Backwards, a row that would lie under the heading comes out below it.
    const second = day.getByRole("link").nth(1);
    await second.focus();
    const [heading, link] = [
      await box(day.locator("[data-slot=day-heading]")),
      await box(second.locator("xpath=ancestor::li[1]")),
    ];
    expect(link.y).toBeGreaterThanOrEqual(heading.y + heading.height - 1);

    await rows.last().evaluate((row) => row.scrollIntoView({ block: "end" }));
    await expect.poll(() => isSeen(rows.last())).toBe(true);
    await expect(rows.last()).toContainText("Shop 2999");
  },
);

test("the state shows without a colour", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit has no forced colours");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Pressed");
  await expect(page.getByText("Pending", { exact: true })).toBeVisible();
  const icon = page.locator("[data-slot=transaction-status-icon] svg");
  expect(await icon.evaluate((svg) => getComputedStyle(svg).stroke)).not.toBe("none");
  const colours = await page
    .locator("[data-slot=transaction-seen]")
    .evaluateAll((all) => all.map((one) => getComputedStyle(one).color));
  expect(new Set(colours).size).toBeLessThanOrEqual(2);
  await expect(page.locator("[data-slot=transaction-seen]").nth(1)).toHaveText(/^−/);
});
