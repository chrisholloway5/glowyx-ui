import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "./support.js";

const open = fixture("select");

const trigger = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });

/** The chosen option's label in a trigger, or the placeholder. */
const valueIn = (page: Page, name: string) =>
  trigger(page, name).locator("[data-slot=select-value]");

/** What a trigger measures and computes to, its arrow included. */
const look = (page: Page, name: string) =>
  trigger(page, name).evaluate((el) => {
    const s = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const arrow = el.querySelector("[data-slot=select-icon] svg")?.getBoundingClientRect();
    return {
      height: box.height,
      arrow: arrow?.width,
      // How far the arrow's middle is from the trigger's.
      offset: arrow && Math.round(arrow.y + arrow.height / 2 - box.y - box.height / 2),
      fontSize: s.fontSize,
      background: s.backgroundColor,
    };
  });

test.describe("Select", () => {
  test("a trigger is 32, 40 or 44px high, and its arrow fits it and stands in its middle", async ({
    page,
  }) => {
    await open(page);
    expect(await look(page, "Default")).toEqual(await look(page, "Middle"));
    expect(await look(page, "Small")).toMatchObject({
      height: 32,
      fontSize: "13px",
      arrow: 14,
      offset: 0,
    });
    expect(await look(page, "Middle")).toMatchObject({
      height: 40,
      fontSize: "14px",
      arrow: 16,
      offset: 0,
    });
    expect(await look(page, "Large")).toMatchObject({
      height: 44,
      fontSize: "16px",
      arrow: 16,
      offset: 0,
    });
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

  test("a placeholder is lighter than a value", async ({ page }) => {
    await open(page);
    const [quiet, text] = [
      await computedColor(page, "var(--muted-foreground)"),
      await computedColor(page, "var(--foreground)"),
    ];
    expect(quiet).not.toBe(text);
    await expect(valueIn(page, "Default")).toHaveCSS("color", quiet);
    await expect(valueIn(page, "Chosen")).toHaveCSS("color", text);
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

  test("a form action puts it back to its default, with the focus where it was", async ({
    page,
  }) => {
    await open(page);
    const inForm = trigger(page, "In a form");
    const submitted = () =>
      page.evaluate(() => new FormData(document.forms[0] as HTMLFormElement).get("fruit"));
    await inForm.focus();
    await page.keyboard.press("p");
    await expect(inForm).toHaveText("Pear");
    expect(await submitted()).toBe("pear");
    await page.evaluate(() => document.forms[0]?.requestSubmit());
    await expect(inForm).toHaveText("Apple");
    await expect(inForm).toBeFocused();
    expect(await submitted()).toBe("apple");
  });

  test("a reset closes an open list and gives the focus back to the trigger", async ({ page }) => {
    await open(page);
    const inForm = trigger(page, "In a form");
    const apple = page.getByRole("option", { name: "Apple" });
    const pear = page.getByRole("option", { name: "Pear" });
    const reset = () => page.evaluate(() => document.forms[0]?.reset());

    await inForm.focus();
    await page.keyboard.press("Enter");
    await expect(apple).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(pear).toBeFocused();
    await reset();
    await expect(apple).toHaveCount(0);
    await expect(inForm).toBeFocused();

    // Opened with the mouse, and the keyboard goes on from there.
    await inForm.click();
    await expect(apple).toBeVisible();
    await reset();
    await expect(apple).toHaveCount(0);
    await expect(inForm).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(apple).toBeFocused();
  });

  // With nothing chosen, the list's frame gets the focus and not an option.
  for (const how of ["click", "tap"] as const) {
    test(`a reset gives the focus back when an empty Select was opened by ${how}`, async ({
      browser,
    }) => {
      const page = await browser.newPage({ hasTouch: how === "tap" });
      await open(page);
      const empty = trigger(page, "Empty in a form");
      const apple = page.getByRole("option", { name: "Apple" });
      await empty[how]();
      await expect(apple).toBeVisible();
      // An option under the mouse would take the focus.
      if (how === "click") await page.mouse.move(0, 0);
      await expect(page.locator("[data-slot=select-content]")).toBeFocused();
      await empty.evaluate((el) => (el as HTMLButtonElement).form?.reset());
      await expect(apple).toHaveCount(0);
      await expect(empty).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(apple).toBeFocused();
      await page.close();
    });
  }

  test("Enter in the only text field submits its form, beside a Select without a name", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("textbox", { name: "Search" }).press("Enter");
    await expect(page.getByText("1 searches")).toBeVisible();
  });

  test("its label dims with it, as an Input's does", async ({ page }) => {
    await open(page);
    const opacity = (text: string) =>
      page.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).opacity);
    expect(await opacity("Off input")).toBe("0.5");
    expect(await opacity("Off select")).toBe("0.5");
  });

  test("the value stands beside an icon put before it", async ({ page }) => {
    await open(page);
    const gaps = await trigger(page, "With an icon").evaluate((el) => {
      const [icon, value, arrow] = [...el.children].map((child) => child.getBoundingClientRect());
      const end = el.getBoundingClientRect().right;
      return icon && value && arrow && [value.left - icon.right, end - arrow.right];
    });
    // The gap between the parts, and the trigger's padding and border.
    expect(gaps).toEqual([8, 13]);
  });
});

test.describe("Select in forced colours", () => {
  test.use({ forcedColors: "active" });

  const edge = (page: Page, name: string) =>
    trigger(page, name).evaluate((el) => {
      const { borderTopWidth, borderTopStyle, borderTopColor, color, opacity } =
        getComputedStyle(el);
      return { borderTopWidth, borderTopStyle, borderTopColor, color, opacity };
    });

  test("an invalid trigger has another border than a valid one", async ({ page }) => {
    await open(page);
    expect(await edge(page, "Default")).toMatchObject({
      borderTopWidth: "1px",
      borderTopStyle: "solid",
    });
    expect(await edge(page, "Invalid")).toMatchObject({
      borderTopWidth: "2px",
      borderTopStyle: "dashed",
    });
  });

  test("a disabled trigger is GrayText at full strength", async ({ page }) => {
    await open(page);
    const gray = await computedColor(page, "GrayText");
    expect(await edge(page, "Disabled")).toMatchObject({
      color: gray,
      borderTopColor: gray,
      opacity: "1",
    });
    expect((await edge(page, "Default")).color).not.toBe(gray);
  });

  test("a placeholder is GrayText, as an Input's is, and a value is not", async ({ page }) => {
    await open(page);
    const gray = await computedColor(page, "GrayText");
    await expect(valueIn(page, "Default")).toHaveCSS("color", gray);
    await expect(valueIn(page, "Chosen")).not.toHaveCSS("color", gray);
  });

  test("the chosen option, and no other, has a check mark in the colour of its text", async ({
    page,
  }) => {
    await open(page);
    await trigger(page, "Chosen").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "Apple" })).toBeFocused();
    const marks = await page.getByRole("option").evaluateAll((options) =>
      options.map((option) => {
        const mark = option.querySelector("svg");
        if (!mark) return null;
        const { stroke, opacity } = getComputedStyle(mark);
        return stroke === getComputedStyle(option).color && opacity === "1";
      }),
    );
    expect(marks).toEqual([true, null, null]);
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

  test("a list wider than its trigger starts where the trigger starts", async ({ page }) => {
    await open(page);
    const narrow = trigger(page, "Narrow");
    await narrow.tap();
    const list = page.locator("[data-slot=select-content]");
    await expect(list).toBeVisible();
    // Its scale-in would move the edge.
    await list.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const [box, listBox] = [await narrow.boundingBox(), await list.boundingBox()];
    expect(listBox?.width).toBeGreaterThan(box?.width ?? 0);
    expect(Math.abs((listBox?.x ?? 0) - (box?.x ?? 0))).toBeLessThanOrEqual(1);
  });
});
