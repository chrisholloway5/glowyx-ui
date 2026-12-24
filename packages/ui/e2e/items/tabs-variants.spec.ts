import { expect, type Locator, type Page, test } from "@playwright/test";
import { askFromMenu, menuWays } from "../menu-ways.js";
import { fixture } from "../support.js";

const open = fixture("../items/tabs-variants.fixture");

const row = (page: Page, overflow: string) => page.getByTestId(overflow);
const setWidth = (section: Locator, width: number) =>
  section.evaluate((el, width) => {
    el.style.width = `${width}px`;
  }, width);

/** Whether a tab lies wholly in its list. */
async function isInView(section: Locator, name: string) {
  const tab = await section.getByRole("tab", { name }).boundingBox();
  const list = await section.getByRole("tablist").boundingBox();
  if (!tab || !list) return false;
  return tab.x >= list.x - 0.5 && tab.x + tab.width <= list.x + list.width + 0.5;
}

/** How far the indicator is from the selected tab, in px. */
const markIsOff = (section: Locator) =>
  section.evaluate((el) => {
    const [mark, tab] = [
      el.querySelector("[data-slot=tabs-indicator]")?.getBoundingClientRect(),
      el.querySelector("[aria-selected=true]")?.getBoundingClientRect(),
    ];
    if (!mark || !tab) return 999;
    return Math.max(Math.abs(mark.x - tab.x), Math.abs(mark.width - tab.width));
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`a tab selected from outside comes into its row and the page stays, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    for (const overflow of ["clip", "arrows", "menu"]) {
      const section = row(page, overflow);
      await section.getByRole("button", { name: "Show staff" }).click();
      await page.evaluate(() => scrollTo(0, 60));
      await expect.poll(() => isInView(section, "Staff"), overflow).toBe(true);
      await expect.poll(() => markIsOff(section), overflow).toBeLessThan(1);
      expect(await page.evaluate(() => scrollY)).toBe(60);
      await page.evaluate(() => scrollTo(0, 0));
    }
    const { scrollWidth, clientWidth } = await page.evaluate(() => document.documentElement);
    expect(scrollWidth).toBe(clientWidth);
  });

  test(`arrows walk to the other end and back, and go when all fits, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const section = row(page, "arrows");
    const arrows = section.locator("[data-slot=tabs-arrow]");
    const list = section.getByRole("tablist");
    await expect(arrows).toHaveCount(2);
    await expect(arrows.first()).toHaveAttribute("data-disabled", "");
    const overview = await section.getByRole("tab", { name: "Overview" }).boundingBox();
    // Quickly, as people do: each press counts from where the row is by then.
    await expect(async () => {
      await arrows.last().click();
      await expect(arrows.last()).toHaveAttribute("data-disabled", "", { timeout: 500 });
    }).toPass();
    expect(await isInView(section, "Staff")).toBe(true);
    await expect(section.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(async () => {
      await arrows.first().click();
      await expect(arrows.first()).toHaveAttribute("data-disabled", "", { timeout: 500 });
    }).toPass();
    // The start is where less than a pixel is left.
    const back = await section.getByRole("tab", { name: "Overview" }).boundingBox();
    expect(Math.abs((back?.x ?? 0) - (overview?.x ?? 0))).toBeLessThanOrEqual(1);
    await expect(page.locator("body")).toBeFocused();
    // Exactly the room that the tabs need without arrows.
    const needed = await list.evaluate((el) => el.scrollWidth);
    await setWidth(section, needed + 1);
    await expect(arrows).toHaveCount(0);
    await setWidth(section, needed - 10);
    await expect(arrows).toHaveCount(2);
  });
}

test("the menu hands the chosen tab the place and the focus, by keyboard alone", async ({
  page,
}) => {
  await open(page);
  const section = row(page, "menu");
  await section.getByRole("tab", { name: "Overview" }).focus();
  await page.keyboard.press("Tab");
  const more = section.getByRole("button", { name: /more tabs$/ });
  await expect(more).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  const staff = section.getByRole("tab", { name: "Staff" });
  await expect(staff).toBeFocused();
  await expect(staff).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => markIsOff(section)).toBeLessThan(1);
  // On from there, and round again without a stop at a tab that is out of sight.
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowRight");
  await expect(staff).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(section.getByRole("tab", { name: "Overview" })).toBeFocused();
});

for (const way of menuWays) {
  test(`a dialog in which the owner asks first keeps the focus and gives it back, by ${way.by}, ${way.pace}`, async ({
    page,
  }) => {
    await open(page);
    const button = page.getByTestId("asking").getByRole("button", { name: /more tabs$/ });
    const dialog = page.getByRole("dialog", { name: "Leave without saving?" });
    await askFromMenu(way, { button, entry: "Staff", dialog });
    await expect(button).toBeFocused();
  });
}

test("the row with a menu settles at every width, down to one tab", async ({ page }) => {
  await open(page);
  const section = row(page, "menu");
  const list = section.getByRole("tablist");
  await section.getByRole("button", { name: "Show staff" }).click();
  for (const width of [170, 220, 150, 420, 1000, 300]) {
    await setWidth(section, width);
    await expect
      .poll(async () => {
        const more = section.getByRole("button", { name: /more tabs?$/ });
        const box = await section.boundingBox();
        // The button can go between the two looks at it.
        const last = await ((await more.count()) ? more : list)
          .boundingBox({ timeout: 500 })
          .catch(() => null);
        if (!box || !last) return false;
        return last.x + last.width <= box.x + box.width + 0.5;
      }, `${width}`)
      .toBe(true);
    // The row is measured a frame after its width has changed.
    await expect.poll(() => isInView(section, "Staff"), `${width}`).toBe(true);
  }
  await setWidth(section, 1000);
  await expect(section.getByRole("tab")).toHaveCount(7);
  await expect(page.getByTestId("narrow").getByRole("tab", { name: "Orders" })).toHaveCount(24);
});

test("the indicator is in place at once, glides to a tab, and doesn't after a resize", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const ran: string[] = [];
    Object.assign(window, { ran });
    addEventListener("transitionrun", ({ target, propertyName }) => {
      if ((target as HTMLElement).dataset.slot === "tabs-indicator") ran.push(propertyName);
    });
  });
  const ran = () => page.evaluate(() => (window as never as { ran: string[] }).ran.splice(0));
  const section = row(page, "clip");
  expect(await markIsOff(section)).toBeLessThan(1);
  await section.getByRole("tab", { name: "Overview" }).evaluate((tab) => {
    tab.style.paddingInline = "2rem";
  });
  await expect.poll(() => markIsOff(section)).toBeLessThan(1);
  expect(await ran()).toEqual([]);
  await section.getByRole("tab", { name: "Orders" }).click();
  await expect.poll(() => markIsOff(section)).toBeLessThan(1);
  expect(await ran()).toContain("left");
});

test("tabs with the full width are equal until one needs more", async ({ page }) => {
  await open(page);
  const tabs = page.getByTestId("full").getByRole("tab");
  const widths = () =>
    tabs.evaluateAll((all) => all.map((tab) => Math.round(tab.getBoundingClientRect().width)));
  const [a, b, c] = await widths();
  expect(a).toBe(b);
  expect(b).toBe(c);
  await setWidth(page.getByTestId("full"), 240);
  const [small = 0, wide = 0, other] = await widths();
  expect(wide).toBeGreaterThan(small);
  expect(small).toBe(other);
});
