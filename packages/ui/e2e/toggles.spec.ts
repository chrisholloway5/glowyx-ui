import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("toggles");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const inFieldset = ["Off, in a fieldset", "On, in a fieldset"];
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

  test("a disabled fieldset dims the toggles in it", async ({ page }) => {
    await open(page);
    for (const name of ["Off, disabled", ...inFieldset]) {
      await expect(button(page, name), name).toHaveCSS("opacity", "0.5");
      await expect(button(page, name), name).toHaveCSS("cursor", "not-allowed");
    }
  });

  test("a disabled toggle answers neither pointer nor press", async ({ page }) => {
    await open(page);
    for (const name of ["Off, disabled", "On, disabled", "Justify", ...inFieldset]) {
      const toggle = button(page, name);
      const { fill } = await look(toggle);
      await toggle.hover({ force: true });
      expect((await look(toggle)).fill, `${name}, hovered`).toBe(fill);
    }
  });

  test("a disabled toggle shows no press, and a className sets another", async ({ page }) => {
    // What the app's own Tailwind writes for the classes on the last two.
    const green = "background-color: rgb(0, 130, 54)";
    await open(page, {
      host: [
        ".active\\:bg-muted:active { background-color: var(--muted) }",
        `.data-pressed\\:bg-green-700[data-pressed] { ${green} }`,
        `.data-pressed\\:hover\\:bg-green-700[data-pressed]:hover { ${green} }`,
        `.data-pressed\\:active\\:bg-green-700[data-pressed]:active { ${green} }`,
      ].join("\n"),
    });
    await expect(button(page, "Own pressed fill")).toHaveCSS("background-color", "rgb(0, 130, 54)");
    for (const name of [
      "Off, disabled",
      "On, disabled",
      ...inFieldset,
      "Justify",
      "Own press",
      "Own pressed fill",
    ]) {
      const toggle = button(page, name);
      await toggle.hover({ force: true });
      const { fill } = await look(toggle);
      await page.mouse.down();
      expect((await look(toggle)).fill, name).toBe(fill);
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });

  test("words have room, and an icon size is a square", async ({ page }) => {
    await open(page);
    for (const [name, height, padding] of [
      ["sm", 32, "12px"],
      ["md", 40, "16px"],
      ["lg", 44, "20px"],
    ] as const) {
      const toggle = button(page, name);
      expect((await box(toggle)).height, name).toBe(height);
      await expect(toggle, name).toHaveCSS("padding-left", padding);
      await expect(toggle, name).toHaveCSS("padding-right", padding);
    }
    for (const [name, side] of [
      ["icon-sm", 32],
      ["icon", 40],
      ["icon-lg", 44],
    ] as const) {
      const { width, height } = await box(button(page, name));
      expect([width, height], name).toEqual([side, side]);
    }
    // A 16px icon, 16px on either side of it and the border.
    const wide = await box(button(page, "no icon size"));
    expect([wide.width, wide.height]).toEqual([50, 40]);
  });

  test("a group without room goes on to the next line, and stays inside its box", async ({
    page,
  }) => {
    await open(page);
    const frame = await box(group(page, "Range"));
    expect(frame.width).toBe(288);
    const toggles = await group(page, "Range")
      .getByRole("button")
      .evaluateAll((els) =>
        els.map((el) => {
          const { x, y, right, bottom } = el.getBoundingClientRect();
          return { x, y, right, bottom, corner: getComputedStyle(el).borderTopLeftRadius };
        }),
      );
    for (const toggle of toggles) expect(toggle.right).toBeLessThanOrEqual(frame.right);
    const lines = [...new Set(toggles.map((toggle) => toggle.y))];
    expect(lines.length).toBeGreaterThan(1);
    // Each line starts at the edge, 6px below the one above, and every toggle keeps its own corners.
    for (const [i, y] of lines.entries()) {
      const line = toggles.filter((toggle) => toggle.y === y);
      expect(line[0]?.x).toBe(frame.x);
      if (i > 0) expect(y - (toggles.find((t) => t.y === lines[i - 1])?.bottom ?? 0)).toBe(6);
    }
    expect(new Set(toggles.map((toggle) => toggle.corner)).size).toBe(1);
    expect(toggles[0]?.corner).not.toBe("0px");
  });

  test("a group beside a wide field keeps its toggles on one line", async ({ page }) => {
    await open(page);
    const toggles = group(page, "Beside an input").getByRole("button");
    const tops = await toggles.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
    expect(new Set(tops).size).toBe(1);
    const field = await box(page.getByRole("textbox", { name: "Search" }));
    expect((await box(group(page, "Beside an input"))).right).toBeLessThan(field.x);
  });

  test("a vertical group is as wide as its widest toggle, at the start edge", async ({ page }) => {
    for (const dir of ["ltr", "rtl"] as const) {
      await open(page, { dir });
      const down = group(page, "Down");
      const frame = await box(down.locator("xpath=.."));
      const toggles = await down.getByRole("button").evaluateAll((els) =>
        els.map((el) => {
          const { x, right, width } = el.getBoundingClientRect();
          return { x, right, width };
        }),
      );
      expect(toggles[0]?.width).toBeLessThan(frame.width / 2);
      for (const toggle of toggles) {
        expect(toggle).toEqual(toggles[0]);
        if (dir === "ltr") expect(toggle.x).toBe(frame.x);
        else expect(toggle.right).toBe(frame.right);
      }
    }
  });

  test("a vertical group stays one column in a short box", async ({ page }) => {
    await open(page);
    const tops = await group(page, "Down")
      .getByRole("button")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
    expect(tops[1]).toBeGreaterThan(tops[0] ?? 0);
    expect(tops[2]).toBeGreaterThan(tops[1] ?? 0);
  });

  test("a key has a key's corners, not a pill's", async ({ page }) => {
    await open(page);
    const corner = () =>
      page.getByTestId("key").evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(Number.parseFloat(await corner())).toBeCloseTo(5.33, 1);
    await open(page, { host: ":root { --radius: 3rem; }" });
    expect(await corner(), "at a large radius").toBe("6px");
    await open(page, { host: ":root { --radius: 0rem; }" });
    expect(await corner(), "at no radius").toBe("0px");
  });

  test("a key's text is centred, also in a taller key and in one made flex", async ({ page }) => {
    // styles.css has no such class: no component uses it.
    await open(page, { host: ".hidden { display: none }" });
    for (const id of ["key", "tall-key", "flex-key"]) {
      const off = await page.getByTestId(id).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const [text, key] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
        return [text.x + text.right - key.x - key.right, text.y + text.bottom - key.y - key.bottom];
      });
      for (const by of off) expect(Math.abs(by), id).toBeLessThanOrEqual(1);
    }
    await expect(page.getByTestId("hidden-key")).toBeHidden();
  });

  test("a key with an icon stands level with the key beside it", async ({ page }) => {
    await open(page);
    const [text, icon] = [
      await box(page.getByTestId("line-text")),
      await box(page.getByTestId("line-icon")),
    ];
    expect(icon.y).toBeCloseTo(text.y, 1);
    expect(icon.bottom).toBeCloseTo(text.bottom, 1);
  });

  test("keys keep their order in a right-to-left page", async ({ page }) => {
    for (const dir of ["ltr", "rtl"] as const) {
      await open(page, { dir });
      for (const part of [
        page.getByTestId("symbol"),
        page.getByTestId("nested-symbol").locator("span"),
      ]) {
        const symbol = await part.evaluate((el) =>
          [0, 1].map((at) => {
            const range = document.createRange();
            range.setStart(el.firstChild as Text, at);
            range.setEnd(el.firstChild as Text, at + 1);
            return range.getBoundingClientRect().x;
          }),
        );
        const text = await part.textContent();
        expect(symbol[0], `⌘ comes first in ${text}, ${dir}`).toBeLessThan(symbol[1] ?? 0);
      }
      const parts = await page
        .getByTestId("icon-key")
        .evaluate((el) => [...el.children].map((child) => child.getBoundingClientRect().x));
      expect(parts[0], `the icon comes before R, ${dir}`).toBeLessThan(parts[1] ?? 0);
    }
  });
});

test.describe("in forced colours", () => {
  test.use({
    forcedColors: "active",
    viewport: { width: 800, height: 900 },
    contextOptions: { reducedMotion: "reduce" },
  });

  test("a pressed toggle is highlighted, in a group and out of it", async ({ page }) => {
    await open(page);
    const highlight = await colour(page, "Highlight");
    for (const name of ["On", "Center"]) {
      const toggle = button(page, name);
      const on = await look(toggle);
      expect(on.fill, name).toBe(highlight);
      expect(on.text, name).toBe(await colour(page, "HighlightText"));
      expect(on.sides, name).toEqual([highlight, highlight, highlight, highlight]);
      expect(on.shadow, name).toBe("none");
      await toggle.hover();
      expect((await look(toggle)).fill, `${name}, hovered`).toBe(highlight);
      await page.mouse.down();
      expect((await look(toggle)).fill, `${name}, held down`).toBe(highlight);
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
    for (const name of ["Off", "Left"]) {
      const off = await look(button(page, name));
      expect(off.fill, name).not.toBe(highlight);
      expect(off.sides, name).not.toContain(highlight);
    }
  });

  test("what is inside a pressed toggle takes its colours", async ({ page }) => {
    await open(page);
    const parts = await page.getByTestId("extras").evaluate((el) =>
      Array.from(el.children, (child) => {
        const s = getComputedStyle(child);
        return [child.textContent, s.color, s.backgroundColor, s.borderTopColor];
      }),
    );
    const text = await colour(page, "HighlightText");
    expect(parts).toEqual(
      ["plain", "12", "3", "4"].map((name) => [name, text, "rgba(0, 0, 0, 0)", text]),
    );
  });

  test("focus shows on a pressed toggle by an outline", async ({ page }) => {
    await open(page);
    const toggle = button(page, "On");
    await expect(toggle).toHaveCSS("outline-style", "none");
    await button(page, "Off").focus();
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveCSS("outline-style", "solid");
    await expect(toggle).toHaveCSS("outline-color", await colour(page, "CanvasText"));
  });

  test("a disabled toggle is grey, and still says whether it is pressed", async ({ page }) => {
    await open(page);
    const grey = await colour(page, "GrayText");
    for (const name of ["Off, disabled", "Justify", "Off, in a fieldset"]) {
      const off = await look(button(page, name));
      expect(off, name).toMatchObject({
        text: grey,
        sides: [grey, grey, grey, grey],
        opacity: "1",
      });
      expect(off.fill, name).not.toBe(grey);
    }
    for (const name of ["On, disabled", "On, in a fieldset"]) {
      const toggle = button(page, name);
      await toggle.hover({ force: true });
      expect(await look(toggle), name).toMatchObject({
        fill: grey,
        text: await colour(page, "Canvas"),
        sides: [grey, grey, grey, grey],
        opacity: "1",
      });
    }
  });

  test("a group draws one line round each toggle and none of its own", async ({ page }) => {
    await open(page);
    const align = group(page, "Align");
    await expect(align).toHaveCSS("border-top-width", "0px");
    await expect(align).toHaveCSS("outline-style", "none");
    const toggles = await align.getByRole("button").evaluateAll((els) =>
      els.map((el) => {
        const { x, right } = el.getBoundingClientRect();
        return { x, right, line: getComputedStyle(el).borderTopWidth };
      }),
    );
    for (const [i, toggle] of toggles.entries()) {
      expect(toggle.line).toBe("1px");
      if (i > 0) expect(toggle.x - (toggles[i - 1]?.right ?? 0)).toBeCloseTo(6, 1);
    }
  });
});
