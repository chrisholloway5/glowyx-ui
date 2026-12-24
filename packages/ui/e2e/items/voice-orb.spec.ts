import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/voice-orb.fixture");

const look = (page: Page, name: string) =>
  page.getByRole("img", { name }).evaluate((orb) => {
    const line = orb.querySelector("[data-slot=voice-orb-line]");
    return `${orb.getAttribute("style")} ${line?.getAttribute("d")}`;
  });
/** Whether it looks different after a quarter of a second. */
async function moves(page: Page, name: string) {
  const before = await look(page, name);
  await page.waitForTimeout(250);
  return (await look(page, name)) !== before;
}

test("grows with the sound, and moves only while somebody sees it", async ({ page }) => {
  await render(page);
  const width = (name: string) =>
    page
      .getByRole("img", { name })
      .locator("[data-slot=voice-orb-sphere]")
      .evaluate((sphere) => sphere.getBoundingClientRect().width);
  await expect
    .poll(async () => (await width("Loud is speaking")) - (await width("Quiet is speaking")))
    .toBeGreaterThan(12);
  expect(await moves(page, "Points")).toBe(true);
  await expect.poll(() => moves(page, "Muted")).toBe(false);
  expect(await moves(page, "Far below")).toBe(false);
  await page.getByRole("img", { name: "Far below" }).scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page, "Far below")).toBe(true);
  expect(await moves(page, "Points")).toBe(false);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands still, and an icon says the state", async ({ page }) => {
    await render(page);
    expect(await moves(page, "Points")).toBe(false);
    await expect(
      page.getByRole("img", { name: "Points is thinking" }).locator("[data-slot=voice-orb-icon]"),
    ).toBeVisible();
  });
});
