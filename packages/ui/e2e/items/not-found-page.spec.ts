import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "not-found-page", show: "block" }, { props });
const search = (page: Page) => page.getByRole("searchbox");
const topOf = async (page: Page) => (await search(page).boundingBox())?.y ?? 0;
const invitations = ["helpers", "a house", "the press"].map((whom) => ({
  title: `Invite ${whom}`,
  href: `/guides/invite-${whom.replace(" ", "-")}`,
}));

for (const [look, width] of [
  ["site", 320],
  ["site", 1280],
  ["picture", 320],
  ["picture", 1280],
] as const) {
  test(`keeps the search where it is, whatever it knows of the address: ${look} at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    // The room is for what takes one line in it, which in the widest fonts these pages don't.
    const show = async (props: Readonly<Record<string, unknown>>) => {
      await open(page, props);
      await page.addStyleTag({ content: "body{font-family:Arial,sans-serif}" });
    };
    // What the server shows, which doesn't know the address.
    await show({ look, address: "/xq/zzkw" });
    await expect(page.getByText("The address has a typing mistake")).toBeVisible();
    const without = await topOf(page);

    await show({ look });
    await expect(page.getByRole("link", { name: "Print the day plan" }).first()).toBeVisible();
    expect(await topOf(page)).toBeCloseTo(without, 0);

    await show({ look, address: "/plans/club" });
    await expect(page.getByRole("link", { name: "The plan House" })).toBeVisible();
    expect(await topOf(page)).toBeCloseTo(without, 0);

    // On a phone they need more lines than one.
    if (width < 1000) return;
    await show({ look, address: "/guides/invite", pages: invitations });
    await expect(page.getByRole("link", { name: "Invite the press" })).toBeVisible();
    expect(await topOf(page)).toBeCloseTo(without, 0);
  });
}

test("keeps the room of a long sentence of yours when a guess takes its place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const description = "The address has a typing mistake, or the page has moved. ".repeat(4);
  await open(page, { address: "/xq/zzkw", description });
  await expect(page.getByText("The address has a typing mistake")).toBeVisible();
  const without = await topOf(page);
  await open(page, { description });
  await expect(page.getByText("The address has a typing mistake")).toBeHidden();
  expect(await topOf(page)).toBeCloseTo(without, 0);
});

for (const look of ["site", "plain", "picture"]) {
  test(`moves neither its title nor what follows when the way back comes: ${look}`, async ({
    page,
  }) => {
    const back = page.getByRole("button", { name: "Back to the page before" });
    const places = async () => [
      (await page.getByRole("heading", { level: 1 }).boundingBox())?.y,
      (await page.locator("section").first().boundingBox())?.height,
    ];
    await open(page, { look });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(back).toBeHidden();
    const alone = await places();
    await open(page, { look, code: "405" });
    await expect(back).toBeVisible();
    expect(await places()).toEqual(alone);
  });
}

test("cuts a long address in the middle, and stays as wide as the window @engines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, { address: `/${"abcdefgh-".repeat(34)}end` });
  const chip = page.locator("code");
  await expect(chip).toBeVisible();
  const box = await chip.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(320);
  expect(box?.height).toBe(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("shows the way back when the page before is one of this site @engines", async ({ page }) => {
  await open(page, { look: "plain" });
  await expect(page.getByRole("link", { name: "To the start page" })).toBeVisible();
  const first = page.url();
  await open(page, { look: "plain", code: "Nothing here" });
  expect(page.url()).not.toBe(first);
  await page.getByRole("button", { name: "Back to the page before" }).click();
  await expect(page).toHaveURL(first);
});

test("asks the search with Enter, and asks nothing with an empty field @engines", async ({
  page,
}) => {
  await open(page, { search: { action: "/search", name: "q" } });
  await search(page).press("Enter");
  await expect(search(page)).toBeFocused();
  await search(page).fill("day plan");
  await search(page).press("Enter");
  await expect(page).toHaveURL(/\/search\?q=day\+plan$/);
});

test("leaves no page alone in a row, however many there are", async ({ page }) => {
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 3, 4, 5, 6, 7, 8, 10]) {
      const popular = Array.from({ length: count }, (_, at) => ({
        title: `Page ${at}`,
        href: `/${at}`,
      }));
      await open(page, { popular });
      const rows = await page
        .getByRole("listitem")
        .filter({ hasText: /^Page \d$/ })
        .evaluateAll((all) => {
          const byTop = new Map<number, number>();
          for (const one of all) {
            const { top, width: wide } = one.getBoundingClientRect();
            byTop.set(Math.round(top), (byTop.get(Math.round(top)) ?? 0) + wide);
          }
          return [...byTop.values()];
        });
      const [first = 0] = rows;
      expect(rows.at(-1), `${count} at ${width} px`).toBeGreaterThan(first * 0.6);
    }
  }
});
