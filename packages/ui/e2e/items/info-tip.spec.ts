import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/info-tip.fixture");
const tip = (page: Page, name: string) => page.getByRole("button", { name });
const popup = (page: Page, name: string) => page.getByRole("dialog", { name });

test("the mouse opens it, can go into it, and closes it by leaving", async ({ page }) => {
  await open(page);
  await tip(page, "About the secret").hover();
  const shown = popup(page, "About the secret");
  await expect(shown).toBeVisible();
  // Playwright's own hover may scroll the page when the popup still grows, and then it turns over.
  await shown.evaluate((el) => Promise.all(el.getAnimations().map(({ finished }) => finished)));
  const link = await shown.getByRole("link").boundingBox();
  if (!link) throw new Error("The link has no place.");
  await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2, { steps: 5 });
  await page.waitForTimeout(400);
  await expect(shown).toBeVisible();
  await page.getByText("Last line").hover();
  await expect(shown).toBeHidden();
});

test("a press keeps what the mouse has opened, and the next one closes it for good", async ({
  page,
}) => {
  await open(page);
  const button = tip(page, "About the tax number");
  const shown = popup(page, "About the tax number");
  await button.hover();
  await expect(shown).toBeVisible();
  await button.click();
  await page.getByText("Last line").hover();
  await page.waitForTimeout(400);
  await expect(shown).toBeVisible();
  await button.click();
  await expect(shown).toBeHidden();
  await page.waitForTimeout(600);
  await expect(shown).toBeHidden();
});

test("Tab goes on to the control past a text, and into a popup with a link", async ({ page }) => {
  await open(page);
  await tip(page, "About the tax number").focus();
  await page.keyboard.press("Enter");
  await expect(popup(page, "About the tax number")).toBeVisible();
  await expect(tip(page, "About the tax number")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".plain input")).toBeFocused();
  await expect(popup(page, "About the tax number")).toBeHidden();

  await page.keyboard.press("Tab");
  await expect(tip(page, "About the secret")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(popup(page, "About the secret")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "More" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(tip(page, "About the secret")).toBeFocused();
});

test("a long one is at most 60% of the window high, and the arrow keys scroll it", async ({
  page,
}) => {
  await open(page);
  await tip(page, "About it all").focus();
  await page.keyboard.press("Enter");
  const body = popup(page, "About it all").locator("[data-slot=info-tip-body]");
  await expect(body).toBeFocused();
  const height = await body.evaluate((element) => element.clientHeight / innerHeight);
  expect(height).toBeLessThanOrEqual(0.6);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test("the button stays on the line of the label's last word, at any width", async ({ page }) => {
  await open(page, { host: ".narrow{overflow:hidden}" });
  const apart = await page.locator(".narrow").evaluate((box: HTMLElement) => {
    const text = box.querySelector("label")?.firstChild as Text;
    const button = box.querySelector("button") as HTMLElement;
    const last = document.createRange();
    last.setStart(text, text.data.lastIndexOf(" ") + 1);
    last.setEnd(text, text.data.length);
    const widths: number[] = [];
    let lines = 0;
    for (let width = 110; width < 330; width += 3) {
      box.style.width = `${width}px`;
      const word = last.getBoundingClientRect();
      const { top, height, left, right } = button.getBoundingClientRect();
      lines = Math.max(lines, box.offsetHeight / word.height);
      const beside = left - word.right;
      const off = Math.abs(top + height / 2 - (word.top + word.height / 2));
      const isOut = right > box.getBoundingClientRect().right + 0.5;
      if (isOut || off > 3 || beside < 0 || beside > 8) widths.push(width);
    }
    return { widths, lines };
  });
  expect(apart.lines).toBeGreaterThan(2);
  expect(apart.widths).toEqual([]);
});

test("Escape closes it and not the dialog around it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Edit" }).click();
  await tip(page, "About the size").click();
  await expect(popup(page, "About the size")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup(page, "About the size")).toBeHidden();
  await expect(popup(page, "Company")).toBeVisible();
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  test("a tap opens it, and a tap elsewhere closes it", async ({ page }) => {
    await open(page);
    await tip(page, "About the tax number").tap();
    await expect(popup(page, "About the tax number")).toBeVisible();
    await page.getByText("Last line").tap();
    await expect(popup(page, "About the tax number")).toBeHidden();
  });
});

test("on paper the words stand in brackets behind the label, without the button", async ({
  page,
}) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  await expect(tip(page, "About the tax number")).toBeHidden();
  const written = await page
    .locator(".plain [data-slot=info-tip]")
    .evaluate((element) => getComputedStyle(element, "::after").content);
  expect(written).toBe('" (Eleven digits.)"');
});
