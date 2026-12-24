import { expect, type Locator, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/choice-styles.fixture");

/** The width of the ring: the widest spread of its shadows that are drawn outside. */
const ring = (locator: Locator) =>
  locator.evaluate((el) =>
    Math.max(
      0,
      ...getComputedStyle(el)
        .boxShadow.split(/,(?![^(]*\))/)
        .filter((shadow) => !shadow.includes("inset") && !shadow.includes("rgba(0, 0, 0, 0)"))
        .map((shadow) => Number.parseFloat(shadow.trim().split(" ").at(-1) ?? "0")),
    ),
  );

test("choosing changes the edge and no size", async ({ page }) => {
  await open(page);
  const team = page.getByTestId("Team");
  const before = await team.boundingBox();
  await team.click();
  await expect(team).toHaveCSS("border-top-color", await computedColor(page, "var(--primary)"));
  expect(await team.boundingBox()).toEqual(before);
  await expect(team).toHaveCSS("border-top-width", "1px");
});

test("the keyboard's focus is one ring, around the frame", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  const radio = page.getByRole("radio", { name: "Free" });
  await expect(radio).toBeFocused();
  await expect.poll(() => ring(page.getByTestId("Free"))).toBe(5); // 2 of offset and 3 of ring.
  await expect.poll(() => ring(radio)).toBeLessThan(2);
});

test("wrong wins over chosen, and a disabled one doesn't answer the mouse", async ({ page }) => {
  await open(page);
  const red = await computedColor(page, "var(--destructive)");
  await expect(page.getByTestId("wrong")).toHaveCSS("border-top-color", red);
  const off = page.getByTestId("off");
  const rest = await off.evaluate((el) => getComputedStyle(el).borderTopColor);
  await off.hover();
  await page.waitForTimeout(250);
  await expect(off).toHaveCSS("border-top-color", rest);
  const free = page.getByTestId("Free");
  await free.hover();
  await expect(free).not.toHaveCSS("border-top-color", rest);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("each state has an edge of its own", async ({ page }) => {
    await open(page);
    const team = page.getByTestId("Team");
    await team.click();
    await expect(team).toHaveCSS("border-top-color", await computedColor(page, "Highlight"));
    await expect(page.getByTestId("wrong")).toHaveCSS("border-top-style", "dashed");
    const off = page.getByTestId("off");
    await expect(off).toHaveCSS("border-top-color", await computedColor(page, "GrayText"));
    await expect(off).toHaveCSS("opacity", "1");
    const mark = page.getByTestId("off-mark");
    await expect(mark).toHaveCSS("background-color", await computedColor(page, "GrayText"));
    await expect(mark).toHaveCSS("border-top-color", await computedColor(page, "GrayText"));
  });
});
