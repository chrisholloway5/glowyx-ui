import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("select");

const trigger = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });

/** What a trigger measures and computes to, its arrow included. */
const look = (page: Page, name: string) =>
  trigger(page, name).evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height,
      arrow: el.querySelector("svg")?.getBoundingClientRect().width,
      fontSize: s.fontSize,
      background: s.backgroundColor,
    };
  });

test.describe("Select", () => {
  test("a trigger is 32, 40 or 44px high, and its arrow fits it", async ({ page }) => {
    await open(page);
    expect(await look(page, "Default")).toEqual(await look(page, "Middle"));
    expect(await look(page, "Small")).toMatchObject({ height: 32, fontSize: "13px", arrow: 14 });
    expect(await look(page, "Middle")).toMatchObject({ height: 40, fontSize: "14px", arrow: 16 });
    expect(await look(page, "Large")).toMatchObject({ height: 44, fontSize: "16px", arrow: 16 });
  });

  test("the options are the same size under every trigger", async ({ page }) => {
    await open(page);
    const heights: number[] = [];
    for (const name of ["Small", "Middle", "Large"]) {
      await trigger(page, name).focus();
      await page.keyboard.press("Enter");
      const option = page.getByRole("option", { name: "Apple" });
      await expect(option).toBeFocused();
      heights.push(await option.evaluate((el) => (el as HTMLElement).offsetHeight));
      await page.keyboard.press("Escape");
      await expect(option).toHaveCount(0);
    }
    expect(new Set(heights).size, heights.join()).toBe(1);
  });

  test("a read-only trigger is filled, opens, and keeps its value", async ({ page }) => {
    await open(page);
    const muted = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.backgroundColor = "var(--muted)";
      const { backgroundColor } = getComputedStyle(probe);
      probe.remove();
      return backgroundColor;
    });
    expect((await look(page, "Read-only")).background).toBe(muted);
    expect((await look(page, "Chosen")).background).not.toBe(muted);

    const readOnly = trigger(page, "Read-only");
    await readOnly.focus();
    await page.keyboard.press("p");
    await expect(readOnly).toHaveText("Apple");
    await page.keyboard.press("Enter");
    const pear = page.getByRole("option", { name: "Pear" });
    await expect(page.getByRole("option", { name: "Apple" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(pear).toBeFocused();
    await page.keyboard.press("Enter");
    await pear.click();
    await page.keyboard.press("Escape");
    await expect(pear).toHaveCount(0);
    await expect(readOnly).toHaveText("Apple");
  });
});

test.describe("Select on a phone held sideways", () => {
  test.use({ viewport: { width: 750, height: 340 }, hasTouch: true, isMobile: true });

  test("every size has the 16px text that stops iOS zooming in", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const name of ["Small", "Middle", "Large"]) {
      expect((await look(page, name)).fontSize, name).toBe("16px");
    }
  });
});
