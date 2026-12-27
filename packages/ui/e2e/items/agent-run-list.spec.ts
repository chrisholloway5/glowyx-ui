import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/agent-run-list.fixture");

const titles = (page: Page) =>
  page
    .getByRole("list", { name: "Agents" })
    .locator("[data-slot=agent-run-title] > span:first-child")
    .allTextContents();
const log = (page: Page) => page.getByRole("list", { name: "Log" }).getByRole("listitem");
const row = (page: Page, name: string) =>
  page.locator("[data-slot=agent-run-row]").filter({ hasText: name });

test("a row stays under the pointer, and goes up when the pointer leaves", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Report waits soon" }).click();
  await page.getByRole("button", { name: "Stop Invoices" }).hover();
  const report = page.locator("[data-slot=agent-run]").filter({ hasText: "Report" });
  await expect(report).toHaveAttribute("data-status", "waiting");
  expect(await titles(page)).toEqual(["Invoices", "Photos", "Report"]);
  await page.mouse.down();
  await page.mouse.up();
  await expect(log(page)).toHaveText(["stop Invoices"]);
  // The pressed button has the focus now, and holds the rows too.
  await page.mouse.move(5, 600);
  expect(await titles(page)).toEqual(["Invoices", "Photos", "Report"]);
  await page.mouse.click(5, 600);
  await expect.poll(() => titles(page)).toEqual(["Report", "Invoices", "Photos"]);
});

test("a press anywhere on a row opens it, and one on Stop only stops", async ({ page }) => {
  await open(page);
  const box = await row(page, "Photos").boundingBox();
  if (!box) throw new Error("no row");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 3);
  await page.getByRole("button", { name: "Stop Photos" }).click();
  await expect(log(page)).toHaveText(["open Photos", "stop Photos"]);
});

test("the line of a card stands at its lower edge, beside a higher one too", async ({ page }) => {
  await open(page);
  const card = page.getByRole("list", { name: "Cards" }).getByRole("listitem").first();
  const line = card.getByRole("progressbar");
  const bottom = async (of: typeof card) => {
    const box = await of.boundingBox();
    return (box?.y ?? 0) + (box?.height ?? 0);
  };
  expect(Math.abs((await bottom(card)) - (await bottom(line)))).toBeLessThanOrEqual(2);
});

test("a button with long words stays whole in a narrow list", async ({ page }) => {
  await open(page);
  const list = page.getByRole("list", { name: "Narrow" });
  const outer = await list.boundingBox();
  const button = await list.getByRole("button").boundingBox();
  if (!outer || !button) throw new Error("no button");
  expect(button.x + button.width).toBeLessThan(outer.x + outer.width);
});
