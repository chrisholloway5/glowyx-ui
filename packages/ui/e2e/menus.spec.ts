import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

// Popups grow from 95% as they open. Without the motion they can be measured at once.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const open = fixture("menus");

/** The lists that share popupClasses: how each opens, and an item of it that a pointer can rest on. */
const lists = [
  {
    name: "Menu",
    show: (page: Page) => page.getByRole("button", { name: "Options", exact: true }).click(),
    item: "Edit",
    disabled: "Locked",
  },
  {
    name: "Context Menu",
    show: (page: Page) => page.getByText("Report.pdf").click({ button: "right" }),
    item: "Edit",
    disabled: "Locked",
  },
  {
    name: "Select",
    show: (page: Page) => page.getByRole("combobox", { name: "Fruit" }).click(),
    item: "Date",
    disabled: "Banana",
  },
  {
    name: "Combobox",
    show: (page: Page) => page.getByRole("combobox", { name: "City" }).click(),
    item: "Vigo",
    disabled: "Faro",
  },
];

/** An item of an open menu or list, by its text. */
const itemOf = (page: Page, text: string) =>
  page.locator("[role^=menuitem], [role=option]").filter({ hasText: text });

/** How the browser writes a CSS colour, on an element of its own that forced colours leave alone. */
const colour = (page: Page, value: string) =>
  page.evaluate((css) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = `forced-color-adjust: none; color: ${css}`;
    const result = getComputedStyle(probe).color;
    probe.remove();
    return result;
  }, value);

const css = (target: Locator, property: string) =>
  target.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

for (const dark of [false, true]) {
  test.describe(`the highlight, ${dark ? "dark" : "light"}`, () => {
    /** The 1px line inside the item's edge, in `input`: 3:1 against the popup. */
    const ring = async (page: Page) =>
      `${await colour(page, "var(--input)")} 0px 0px 0px 1px inset`;

    for (const { name, show, item, disabled } of lists) {
      test(`${name} rings the item under the pointer, and no disabled one`, async ({ page }) => {
        await open(page, { dark });
        await show(page);
        const line = await ring(page);
        const target = itemOf(page, item);
        await target.hover();
        await expect(target).toHaveAttribute("data-highlighted", "");
        expect(await css(target, "box-shadow")).toContain(line);
        expect(await css(target, "background-color")).toBe(await colour(page, "var(--muted)"));
        const off = itemOf(page, disabled);
        await off.hover({ force: true });
        await expect(off).not.toHaveAttribute("data-highlighted");
        expect(await css(off, "box-shadow")).not.toContain(line);
      });
    }

    test("the arrow keys ring a disabled item too, for the focus is on it", async ({ page }) => {
      await open(page, { dark });
      await page.getByRole("button", { name: "Options", exact: true }).focus();
      await page.keyboard.press("Enter");
      await expect(itemOf(page, "Edit")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      const locked = itemOf(page, "Locked");
      await expect(locked).toBeFocused();
      expect(await css(locked, "box-shadow")).toContain(await ring(page));
      expect(await css(locked, "opacity")).toBe("0.5");
    });

    test("a destructive item has the ring too, and a submenu's trigger while it is open", async ({
      page,
    }) => {
      await open(page, { dark });
      await page.getByRole("button", { name: "Options", exact: true }).click();
      const line = await ring(page);
      const destructive = itemOf(page, "Delete");
      await destructive.hover();
      await expect(destructive).toHaveAttribute("data-highlighted", "");
      expect(await css(destructive, "box-shadow")).toContain(line);

      const trigger = itemOf(page, "Send to");
      await trigger.hover();
      const email = itemOf(page, "Email");
      await email.hover();
      // The highlight has moved on, so this ring is the open trigger's own.
      await expect(email).toHaveAttribute("data-highlighted", "");
      await expect(trigger).toHaveAttribute("data-popup-open", "");
      await expect(trigger).not.toHaveAttribute("data-highlighted");
      expect(await css(trigger, "box-shadow")).toContain(line);
    });
  });
}

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  for (const { name, show, item, disabled } of lists) {
    test(`${name} fills the highlighted item and greys the disabled one`, async ({ page }) => {
      await open(page);
      await show(page);
      const target = itemOf(page, item);
      await target.hover();
      await expect(target).toHaveAttribute("data-highlighted", "");
      expect(await css(target, "background-color")).toBe(await colour(page, "Highlight"));
      expect(await css(target, "color")).toBe(await colour(page, "HighlightText"));
      const off = itemOf(page, disabled);
      expect(await css(off, "color")).toBe(await colour(page, "GrayText"));
      expect(await css(off, "opacity")).toBe("1");
      const line = page.locator("[data-slot$=-separator]");
      expect(await css(line, "background-color")).toBe(await colour(page, "CanvasText"));
    });
  }

  test("icons, check marks and shortcuts take the highlighted item's colour", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Options", exact: true }).click();
    const text = await colour(page, "HighlightText");
    const marks: [string, string][] = [
      ["Edit", "[data-slot=menu-shortcut]"],
      ["Grid", "svg"],
      ["Name", "svg"],
      ["Delete", "svg"],
      ["Delete", "[data-slot=menu-shortcut]"],
      ["Send to", "svg"],
    ];
    for (const [name, mark] of marks) {
      const target = itemOf(page, name);
      await target.hover();
      await expect(target).toHaveAttribute("data-highlighted", "");
      expect(await css(target.locator(mark), "color"), `${name}: ${mark}`).toBe(text);
    }
    // A part with a fill of its own would keep it behind the highlight's text.
    const invite = itemOf(page, "Invite");
    await invite.hover();
    await expect(invite).toHaveAttribute("data-highlighted", "");
    const badge = invite.locator("[data-slot=badge]");
    expect(await css(badge, "color")).toBe(text);
    expect(await css(badge, "background-color")).toBe("rgba(0, 0, 0, 0)");
    const locked = itemOf(page, "Locked").locator("[data-slot=menu-shortcut]");
    expect(await css(locked, "color")).toBe(await colour(page, "GrayText"));
  });

  test("a submenu's trigger stays filled while its menu is open", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Options", exact: true }).click();
    const trigger = itemOf(page, "Send to");
    await trigger.hover();
    const email = itemOf(page, "Email");
    await email.hover();
    await expect(email).toHaveAttribute("data-highlighted", "");
    await expect(trigger).not.toHaveAttribute("data-highlighted");
    expect(await css(trigger, "background-color")).toBe(await colour(page, "Highlight"));
    expect(await css(trigger, "color")).toBe(await colour(page, "HighlightText"));
    expect(await css(trigger.locator("svg"), "color")).toBe(await colour(page, "HighlightText"));
  });

  test("the arrow keys outline a disabled item, which keeps its grey", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Options", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(itemOf(page, "Edit")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    const locked = itemOf(page, "Locked");
    await expect(locked).toBeFocused();
    expect(await css(locked, "outline-style")).toBe("solid");
    expect(await css(locked, "outline-color")).toBe(await colour(page, "Highlight"));
    expect(await css(locked, "color")).toBe(await colour(page, "GrayText"));
    expect(await css(locked, "background-color")).not.toBe(await colour(page, "Highlight"));
  });
});
