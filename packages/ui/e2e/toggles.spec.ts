import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("toggles");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

/** What `css` computes to on the page, so that a colour compares with one the browser wrote. */
const colour = (page: Page, css: string) =>
  page.evaluate((value) => {
    const probe = document.createElement("i");
    probe.style.cssText = `forced-color-adjust: none; color: ${value}`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, css);

const look = (toggle: Locator) =>
  toggle.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      fill: s.backgroundColor,
      text: s.color,
      sides: [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor],
      width: s.borderTopWidth,
      shadow: s.boxShadow,
      opacity: s.opacity,
    };
  });

const box = (part: Locator) =>
  part.evaluate((el) => {
    const { x, y, right, bottom, width, height } = el.getBoundingClientRect();
    return { x, y, right, bottom, width, height };
  });

test.describe("in normal colours", () => {
  // Without transitions, a fill can be read at once.
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a pressed toggle takes the brand colour, and its text stays the page's", async ({
    page,
  }) => {
    const green = "oklch(0.45 0.13 150)";
    await open(page, { host: `:root { --primary: ${green}; }` });
    const brand = await colour(page, green);
    for (const name of ["On", "Center"]) {
      const on = await look(button(page, name));
      expect(on.sides, name).toEqual([brand, brand, brand, brand]);
      expect(on.width).toBe("1px");
      expect(on.fill).toBe(await colour(page, `color-mix(in oklab, ${green} 10%, transparent)`));
      expect(on.text).toBe(await colour(page, "var(--foreground)"));
    }
    expect((await look(button(page, "Off"))).sides).not.toContain(brand);
  });

  test("no neighbour in a group lies over the pressed toggle's border", async ({ page }) => {
    await open(page);
    const over = await button(page, "Center").evaluate((el) => {
      el.scrollIntoView();
      const { left, right, top, bottom } = el.getBoundingClientRect();
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      return [
        [left + 0.5, y],
        [right - 0.5, y],
        [x, top + 0.5],
        [x, bottom - 0.5],
      ].map(([px = 0, py = 0]) => document.elementFromPoint(px, py)?.textContent);
    });
    expect(over).toEqual(["Center", "Center", "Center", "Center"]);
    const pressed = await box(button(page, "Center"));
    expect((await box(button(page, "Left"))).right).toBeLessThan(pressed.x);
    expect((await box(button(page, "Right"))).x).toBeGreaterThan(pressed.right);
  });

  test("a toggle shows the press, one step past its hover", async ({ page }) => {
    await open(page);
    const press = "color-mix(in oklab, var(--muted) 90%, var(--foreground))";
    for (const [name, hover, active] of [
      ["Off", "var(--muted)", press],
      ["Outline", "var(--muted)", press],
      [
        "On",
        "color-mix(in oklab, var(--primary) 15%, transparent)",
        "color-mix(in oklab, var(--primary) 20%, transparent)",
      ],
    ] as const) {
      const toggle = button(page, name);
      await toggle.hover();
      expect((await look(toggle)).fill, `${name}, hovered`).toBe(await colour(page, hover));
      await page.mouse.down();
      expect((await look(toggle)).fill, `${name}, held down`).toBe(await colour(page, active));
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });

  test("a disabled toggle shows no press, and a className sets another", async ({ page }) => {
    await open(page);
    for (const name of ["Off, disabled", "On, disabled", "Justify", "Own press"]) {
      const toggle = button(page, name);
      await toggle.hover({ force: true });
      const { fill } = await look(toggle);
      await page.mouse.down();
      expect((await look(toggle)).fill, name).toBe(fill);
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });
});
