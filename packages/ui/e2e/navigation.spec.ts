import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("navigation");

test("a disabled Previous rendered as a link goes nowhere, by mouse or by keyboard", async ({
  page,
}) => {
  await open(page);
  const pages = page.getByRole("navigation", { name: "Pagination" });
  const before = page.url();
  const previous = pages.getByRole("link", { name: "Previous" });
  await previous.click({ force: true });
  await previous.focus();
  await expect(previous).toBeFocused();
  await page.keyboard.press("Enter");
  expect(page.url()).toBe(before);
  // The same presses do move along a link that is in use.
  await pages.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/#2$/);
});

test("the focus stays on a Next that its own press disables", async ({ page }) => {
  await open(page);
  const nav = page.getByRole("navigation", { name: "Last step" });
  const next = nav.getByRole("link", { name: "Next" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  // The browser takes the focus off an element in its next frame, not at once.
  await page.waitForTimeout(100);
  await expect(next).toBeFocused();
  // It is no stop on the way back.
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("button", { name: "After" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(next).not.toBeFocused();
});

test("what is out of use doesn't light up under the mouse or a press", async ({ page }) => {
  await open(page);
  const pages = page.getByRole("navigation", { name: "Pagination" });
  const buttons = page.getByRole("navigation", { name: "Buttons" });
  const tabs = page.getByRole("tablist", { name: "Settings" });
  const look = (locator: Locator) =>
    locator.evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.backgroundColor} ${style.color} ${style.boxShadow}`;
    });
  const underMouse = async (locator: Locator) => {
    await locator.hover({ force: true });
    await page.waitForTimeout(200);
    return look(locator);
  };
  for (const part of [
    pages.getByRole("link", { name: "Previous" }),
    buttons.getByRole("button", { name: "Previous" }),
    buttons.getByRole("button", { name: "2" }),
    buttons.getByRole("link", { name: "3" }),
    tabs.getByRole("tab", { name: "Billing" }),
    page.getByRole("tab", { name: "Closed" }),
    page.getByRole("tab", { name: "Chosen" }),
    page.getByRole("tab", { name: "Other" }),
  ]) {
    const rest = await look(part);
    expect(await underMouse(part), String(part)).toBe(rest);
    await page.mouse.down();
    await page.waitForTimeout(200);
    expect(await look(part), `${part}, pressed`).toBe(rest);
    await page.mouse.up();
  }
  // What is in use still does.
  for (const part of [
    pages.getByRole("link", { name: "Next" }),
    tabs.getByRole("tab", { name: "Password" }),
  ]) {
    const rest = await look(part);
    expect(await underMouse(part), String(part)).not.toBe(rest);
  }
});

test("a disabled fieldset dims the tabs in it", async ({ page }) => {
  await open(page);
  for (const name of ["Billing", "Chosen", "Other"]) {
    await expect(page.getByRole("tab", { name }), name).toHaveCSS("opacity", "0.5");
    await expect(page.getByRole("tab", { name }), name).toHaveCSS("cursor", "not-allowed");
  }
});

const heightOf = async (locator: Locator) => (await locator.boundingBox())?.height ?? 0;

test("a vertical tab list ends with its last tab, unless it is told to stretch", async ({
  page,
}) => {
  await open(page);
  const list = page.getByTestId("vertical");
  const box = await list.boundingBox();
  const last = await list.getByRole("tab", { name: "Privacy" }).boundingBox();
  if (!box || !last) throw new Error("the list is not on the page");
  // 4px is the list's own padding.
  expect(box.y + box.height).toBeCloseTo(last.y + last.height + 4, 0);
  expect(await heightOf(page.getByTestId("stretched"))).toBeGreaterThanOrEqual(320);
});

test("a vertical tab list with more tabs than Tabs has room for scrolls inside it", async ({
  page,
}) => {
  await open(page);
  // Stretched, it also keeps to a max-height, which a percentage can't see.
  for (const id of ["set height", "set max-height"]) {
    const list = page.getByTestId(id);
    expect(await heightOf(list), id).toBeCloseTo(150, 0);
    const last = list.getByRole("tab", { name: "Section 7" });
    await expect(last).not.toBeInViewport();
    await list.getByRole("tab", { name: "Section 1" }).focus();
    await page.keyboard.press("End");
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();
  }
});

test("the arrow keys follow the page's direction inside DirectionProvider", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const list = page.getByTestId("provider");
  const first = list.getByRole("tab", { name: "First" });
  const second = list.getByRole("tab", { name: "Second" });
  await first.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute("aria-selected", "true");
  const [a, b] = [await first.boundingBox(), await second.boundingBox()];
  expect(b?.x ?? 0).toBeLessThan(a?.x ?? 0);
  await page.keyboard.press("ArrowRight");
  await expect(first).toBeFocused();
  // dir alone turns the picture round but not the keys, which is why the docs name the provider.
  const alone = page.getByTestId("page-direction");
  await alone.getByRole("tab", { name: "First" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(alone.getByRole("tab", { name: "Third" })).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in forced colours, ${colorScheme}`, () => {
    test.use({ forcedColors: "active", colorScheme, viewport: { width: 640, height: 900 } });

    /** How the browser draws an element. */
    const drawn = (locator: Locator) =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          fill: style.backgroundColor,
          text: style.color,
          bar: getComputedStyle(element, "::after").backgroundColor,
          outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
          shadow: style.boxShadow,
          opacity: style.opacity,
        };
      });

    /** The states as they should be drawn, in this palette's colours. */
    async function states(page: Page) {
      const system = (name: string) =>
        page.evaluate((color) => {
          const probe = document.createElement("i");
          probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
          document.body.append(probe);
          const value = getComputedStyle(probe).color;
          probe.remove();
          return value;
        }, name);
      const text = await system("HighlightText");
      const grey = await system("GrayText");
      return {
        chosen: { fill: await system("Highlight"), text, opacity: "1" },
        outOfUse: { text: grey, opacity: "1" },
        chosenOutOfUse: { fill: grey, text: await system("Canvas"), opacity: "1" },
        focused: { outline: `solid 2px ${await system("CanvasText")}`, shadow: "none" },
      };
    }

    test("the selected tab stands out, under the mouse and with the focus too", async ({
      page,
    }) => {
      await open(page);
      const { chosen, outOfUse, chosenOutOfUse, focused } = await states(page);
      const tabs = page.getByRole("tablist", { name: "Settings" });
      const account = tabs.getByRole("tab", { name: "Account" });
      expect(await drawn(account)).toMatchObject({ ...chosen, bar: chosen.text });
      expect(await drawn(tabs.getByRole("tab", { name: "Password" }))).not.toMatchObject(chosen);
      expect(await drawn(tabs.getByRole("tab", { name: "Billing" }))).toMatchObject(outOfUse);
      await tabs.getByRole("tab", { name: "Billing" }).hover();
      await page.waitForTimeout(200);
      expect(await drawn(tabs.getByRole("tab", { name: "Billing" }))).toMatchObject(outOfUse);
      const closed = page.getByRole("tab", { name: "Closed" });
      expect(await drawn(closed)).toMatchObject({ ...chosenOutOfUse, bar: chosenOutOfUse.text });
      // The same, in a disabled fieldset.
      expect(await drawn(page.getByRole("tab", { name: "Other" }))).toMatchObject(outOfUse);
      expect(await drawn(page.getByRole("tab", { name: "Chosen" }))).toMatchObject(chosenOutOfUse);
      await account.hover();
      await page.waitForTimeout(200);
      expect(await drawn(account)).toMatchObject(chosen);
      await tabs.getByRole("tab", { name: "Password" }).focus();
      await page.keyboard.press("ArrowLeft");
      await expect(account).toBeFocused();
      await page.waitForTimeout(200);
      expect(await drawn(account)).toMatchObject({ ...chosen, ...focused });
    });

    test("what is inside the selected tab and the current page takes their colours", async ({
      page,
    }) => {
      await open(page);
      const { chosen } = await states(page);
      for (const id of ["tab-extras", "page-extras"]) {
        const parts = await page.getByTestId(id).evaluate((element) =>
          Array.from(element.children, (child) => {
            const style = getComputedStyle(child);
            return [child.textContent, style.color, style.backgroundColor, style.borderTopColor];
          }),
        );
        expect(parts, id).toEqual(
          ["plain", "12", "icon", "3", "4"].map((text) => [
            text,
            chosen.text,
            "rgba(0, 0, 0, 0)",
            chosen.text,
          ]),
        );
      }
    });

    test("a tab list has an edge", async ({ page }) => {
      await open(page);
      const { focused } = await states(page);
      for (const list of [
        page.getByRole("tablist", { name: "Settings" }),
        page.getByTestId("vertical"),
      ]) {
        const edge = await list.evaluate((element) => {
          const { borderTopStyle, borderTopWidth, borderTopColor } = getComputedStyle(element);
          return `${borderTopStyle} ${borderTopWidth} ${borderTopColor}`;
        });
        expect(edge).toBe(focused.outline.replace("2px", "1px"));
      }
    });

    test("the current page stands out, and one that is out of use is grey", async ({ page }) => {
      await open(page);
      const { chosen, outOfUse, chosenOutOfUse, focused } = await states(page);
      const pages = page.getByRole("navigation", { name: "Pagination" });
      const current = pages.getByRole("link", { name: "1" });
      expect(await drawn(current)).toMatchObject(chosen);
      expect(await drawn(pages.getByRole("link", { name: "2" }))).not.toMatchObject(chosen);
      expect(await drawn(pages.getByRole("link", { name: "3" }))).toMatchObject(outOfUse);
      expect(await drawn(pages.getByRole("link", { name: "Previous" }))).toMatchObject(outOfUse);
      await current.hover();
      await page.waitForTimeout(200);
      expect(await drawn(current)).toMatchObject(chosen);
      await pages.getByRole("link", { name: "Previous" }).focus();
      await page.keyboard.press("Tab");
      await expect(current).toBeFocused();
      await page.waitForTimeout(200);
      expect(await drawn(current)).toMatchObject({ ...chosen, ...focused });

      const buttons = page.getByRole("navigation", { name: "Buttons" });
      expect(await drawn(buttons.getByRole("button", { name: "1" }))).toMatchObject(chosen);
      expect(await drawn(buttons.getByRole("button", { name: "2" }))).toMatchObject(chosenOutOfUse);
      const both = buttons.getByRole("link", { name: "3" });
      expect(await drawn(both)).toMatchObject(chosenOutOfUse);
      await both.hover();
      await page.waitForTimeout(200);
      expect(await drawn(both)).toMatchObject(chosenOutOfUse);
      expect(await drawn(buttons.getByRole("button", { name: "Previous" }))).toMatchObject(
        outOfUse,
      );
    });
  });
}
