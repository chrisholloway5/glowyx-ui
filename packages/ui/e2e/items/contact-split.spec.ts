import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const show = { id: "contact-split", show: "block" };

const send = async (page: Page) => {
  await page.getByLabel("Name").fill("Ines Varga");
  await page.getByLabel("Email", { exact: true }).fill("ines@kelpworth.example");
  await page.getByLabel("Message", { exact: true }).fill("Can two houses share one plan?");
  await page.getByRole("button", { name: "Send message" }).click();
};

test("shows the number once at every width: as a button on a phone, and else as a line", async ({
  page,
}) => {
  for (const look of ["plain", "inverse"]) {
    await openPiece(page, show, { props: { look } });
    for (const width of [320, 390, 800, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const number = page.getByRole("link", { name: "Call +1 (212) 555-0142" });
      await expect(number, `${look} at ${width}`).toHaveCount(1);
      await expect(page.locator("a[href^=mailto]").filter({ visible: true })).toHaveCount(1);
      const height = (await number.boundingBox())?.height ?? 0;
      if (width < 672) expect(height).toBeGreaterThanOrEqual(40);
    }
  }
});

test("begins both sides on one line, and leaves the shorter one as high as it is", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { props: { hours: null } });
  const { facts, card } = await page.locator("section h2").evaluate((title) => {
    const [facts, card] = (title.closest(".grid") as Element).children;
    const box = (side: Element | undefined) => {
      const { top, bottom, left, right } = (side as Element).getBoundingClientRect();
      return { top, bottom, left, right };
    };
    return { facts: box(facts), card: box(card) };
  });
  expect(facts.top).toBe(card.top);
  expect(card.left).toBeGreaterThan(facts.right);
  expect(Math.abs(card.bottom - facts.bottom)).toBeGreaterThan(8);
});

test("says that the message has come, and keeps the facts and its height", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const card = page.getByRole("form", { name: "Write to us" });
  const before = await card.boundingBox();
  await send(page);
  const title = page.getByRole("heading", { name: "We have your message", level: 3 });
  await expect(title).toBeFocused();
  await expect(card).toContainText("The answer goes to ines@kelpworth.example. We answer within");
  // Nobody shall take the sample for a form that works.
  await expect(card).toContainText("nothing was sent");
  await expect(page.getByRole("link", { name: "Call +1 (212) 555-0142" })).toBeVisible();
  expect((await card.boundingBox())?.height).toBe(before?.height);
  await page.getByRole("button", { name: "Send another" }).click();
  await expect(page.getByLabel("Name")).toBeFocused();
});

test("can be read on the dark side in both modes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const mode of [undefined, "dark"] as const) {
    await openPiece(page, show, { mode, props: { look: "inverse" } });
    const panel = page.locator("section [data-slot=section-panel]");
    for (const text of [
      panel.locator("h2"),
      panel.getByText("third floor"),
      panel.getByText("Hours"),
      panel.getByRole("link", { name: /^Get directions/ }),
    ]) {
      expect(await leastContrast(page, text)).toBeGreaterThanOrEqual(4.5);
    }
  }
});
