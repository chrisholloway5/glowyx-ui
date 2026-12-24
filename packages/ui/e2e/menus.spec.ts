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

    for (const { name, show, disabled } of lists) {
      test(`${name} rings a disabled item too when the arrow keys stop at it`, async ({ page }) => {
        await open(page, { dark });
        await show(page);
        const off = itemOf(page, disabled);
        await expect(async () => {
          await page.keyboard.press("ArrowDown");
          await expect(off).toHaveAttribute("data-highlighted", "", { timeout: 200 });
        }).toPass();
        // The item is dimmed and its line with it, so the line starts from a stronger colour.
        const strong = await colour(page, "var(--foreground)");
        expect(await css(off, "box-shadow")).toContain(`${strong} 0px 0px 0px 1px inset`);
        expect(await css(off, "opacity")).toBe("0.5");
      });
    }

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
      // The fill needs no line: `input` isn't one of the system's colours.
      expect(await css(target, "box-shadow")).not.toContain("1px inset");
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
    // A part with a fill of its own would keep it behind the highlight's text.
    const invite = itemOf(page, "Invite");
    await invite.hover();
    await expect(invite).toHaveAttribute("data-highlighted", "");
    const badge = invite.locator("[data-slot=badge]");
    expect(await css(badge, "color")).toBe(text);
    expect(await css(badge, "background-color")).toBe("rgba(0, 0, 0, 0)");
    // The submenu's trigger last: once it is open, the way back to the other items is blocked a while.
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
    expect(await css(trigger, "box-shadow")).not.toContain("1px inset");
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

/** The open popup, at its full size. */
async function popup(page: Page) {
  const box = page.locator("[data-slot$=-content][data-open]");
  await expect(box).toBeVisible();
  await expect(box).toHaveCSS("scale", "none");
  return box;
}

test.describe("one long word on a 320px screen", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  const long = [
    { name: "Menu", show: (page: Page) => page.getByRole("button", { name: "Long menu" }).click() },
    {
      name: "Context Menu",
      show: (page: Page) => page.getByText("Long area").click({ button: "right" }),
    },
    {
      name: "Select",
      show: (page: Page) => page.getByRole("combobox", { name: "Long select" }).click(),
    },
    {
      name: "Combobox",
      show: (page: Page) => page.getByRole("combobox", { name: "Long combobox" }).click(),
    },
  ];

  for (const dir of ["ltr", "rtl"] as const) {
    for (const { name, show } of long) {
      test(`${name} stays on the screen with its text inside, ${dir}`, async ({ page }) => {
        await open(page, { dir });
        await show(page);
        const box = await popup(page);
        const measured = await box.evaluate((el) => {
          const range = document.createRange();
          const texts = Array.from(el.querySelectorAll("[role^=menuitem], [role=option]"));
          const edges = texts.flatMap((item) => {
            range.selectNodeContents(item);
            return Array.from(range.getClientRects());
          });
          const rect = el.getBoundingClientRect();
          return {
            left: rect.left,
            right: rect.right,
            textLeft: Math.min(...edges.map((edge) => edge.left)),
            textRight: Math.max(...edges.map((edge) => edge.right)),
            page: document.documentElement.scrollWidth,
            sideways: [el, ...el.querySelectorAll("[data-slot$=-list]")].some(
              (part) => part.scrollWidth > part.clientWidth,
            ),
          };
        });
        expect(measured.left).toBeGreaterThanOrEqual(0);
        expect(measured.right).toBeLessThanOrEqual(320);
        expect(measured.textLeft).toBeGreaterThanOrEqual(measured.left);
        expect(measured.textRight).toBeLessThanOrEqual(measured.right);
        expect(measured.page).toBe(320);
        expect(measured.sideways, "scrolls sideways").toBe(false);
      });
    }
  }

  for (const dir of ["ltr", "rtl"] as const) {
    test(`a long address leaves room for what stands beside it, ${dir}`, async ({ page }) => {
      await open(page, { dir });
      await page.getByRole("combobox", { name: "Person" }).click();
      await popup(page);
      const list = page.locator("[data-slot=combobox-list]");
      expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      const options = await page.getByRole("option").all();
      expect(options).toHaveLength(7);
      for (const [at, option] of options.entries()) {
        // How far the text and the parts run past the option's padding, on the worse side.
        const over = await option.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const { paddingLeft, paddingRight } = getComputedStyle(el);
          const range = document.createRange();
          range.selectNodeContents(el);
          const rects = Array.from(range.getClientRects());
          return Math.max(
            box.left + Number.parseFloat(paddingLeft) - Math.min(...rects.map((r) => r.left)),
            Math.max(...rects.map((r) => r.right)) - box.right + Number.parseFloat(paddingRight),
          );
        });
        expect(over, `option ${at}`).toBeLessThanOrEqual(0.5);
      }
      // The words beside the address stay whole.
      const role = page.getByText(/^Admin/);
      for (const text of await role.all()) {
        expect(
          await text.evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return range.getClientRects().length;
          }),
        ).toBe(1);
      }
    });
  }

  test("a dot or a key keeps its size beside a label that wraps", async ({ page }) => {
    await open(page);
    await page.getByRole("combobox", { name: "Status" }).click();
    await popup(page);
    for (const option of await page.getByRole("option").all()) {
      // One line is 32px high: the label has wrapped.
      expect((await option.boundingBox())?.height).toBeGreaterThan(40);
    }
    const widths = await page
      .getByTestId("dot")
      .evaluateAll((dots) => dots.map((el) => el.getBoundingClientRect().width));
    expect(widths).toEqual([10, 10, 10, 10, 10, 10, 10]);
    const key = page.locator("[data-slot=combobox-list] [data-slot=kbd]");
    expect(await key.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const list = page.locator("[data-slot=combobox-list]");
    expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });

  test("a list still lines up with the field it belongs to", async ({ page }) => {
    await open(page);
    const width = async (selector: string) =>
      (await page.locator(selector).evaluate((el) => el.getBoundingClientRect())).width;
    await page.getByRole("combobox", { name: "Fruit" }).click();
    await popup(page);
    expect(await width("[data-slot=select-content]")).toBeGreaterThanOrEqual(
      await width("[data-slot=select-trigger][aria-label=Fruit]"),
    );
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-slot=select-content]")).toBeHidden();
    await page.getByRole("combobox", { name: "Long combobox" }).click();
    await popup(page);
    expect(await width("[data-slot=combobox-content]")).toBe(
      await width("[data-slot=combobox-frame]:has([aria-label='Long combobox'])"),
    );
  });

  test("a second piece of text in an option stays whole beside a long label", async ({ page }) => {
    await open(page);
    await page.getByRole("combobox", { name: "Country" }).click();
    await popup(page);
    for (const code of ["+971", "+387", "+1784", "+239"]) {
      const lines = await page.getByText(code, { exact: true }).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getClientRects().length;
      });
      expect(lines, code).toBe(1);
    }
  });

  test("a popover breaks a long word, but not the label beside a field", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Size" }).click();
    const box = await popup(page);
    const measured = await box.evaluate((el) => {
      const lines = (target: Element) => {
        const range = document.createRange();
        range.selectNodeContents(target);
        return Array.from(range.getClientRects());
      };
      const text = lines(el.querySelector("p") as Element);
      return {
        right: el.getBoundingClientRect().right,
        textRight: Math.max(...text.map((line) => line.right)),
        labelLines: lines(el.querySelector("label") as Element).length,
      };
    });
    expect(measured.textRight).toBeLessThanOrEqual(measured.right);
    expect(measured.labelLines).toBe(1);
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  test.describe(`a shortcut, ${dir}`, () => {
    test.use({ viewport: { width: 320, height: 720 } });

    /** How far the keys end from their item's end, and the height of their text in lines. */
    const place = (keys: Locator, rtl: boolean) =>
      keys.evaluate((el, isRtl) => {
        const item = (el.closest("[role^=menuitem]") as Element).getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        // The text and not its box: WebKit can draw the one away from the other.
        const own = range.getBoundingClientRect();
        const tops = new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top)));
        return {
          gap: isRtl ? own.left - item.left : item.right - own.right,
          lines: tops.size,
        };
      }, rtl);

    test("reads its keys in order, 8px from the item's end", async ({ page }) => {
      await open(page, { dir });
      await page.getByRole("button", { name: "Options", exact: true }).click();
      await popup(page);
      const shortcut = page.getByText("⌘E");
      const lefts = await shortcut.evaluate((el) => {
        const text = el.firstChild as Text;
        return [0, 1].map((at) => {
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          return range.getBoundingClientRect().left;
        });
      });
      expect(lefts[0]).toBeLessThan(lefts[1] as number);
      expect((await place(shortcut, dir === "rtl")).gap).toBeCloseTo(8, 0);
      // Beside its label, where there is room.
      const height = async (text: string) => (await itemOf(page, text).boundingBox())?.height;
      expect(await height("Edit")).toBe(await height("Grid"));
    });

    test("stays on one line beside a long label", async ({ page }) => {
      await open(page, { dir });
      await page.getByRole("button", { name: "Long menu" }).click();
      await popup(page);
      for (const keys of ["Ctrl+Shift+K", "Ctrl+Shift+N"]) {
        const { gap, lines } = await place(page.getByText(keys), dir === "rtl");
        expect(lines, keys).toBe(1);
        expect(gap, keys).toBeCloseTo(8, 0);
      }
    });

    test("leaves its label whole words when the text is twice as large", async ({ page }) => {
      await open(page, { dir, host: "html { font-size: 32px }" });
      await page.getByRole("button", { name: "Keys" }).click();
      const box = await popup(page);
      expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      for (const word of ["Preferences", "private", "Restart", "Downloads", "Browsing"]) {
        const { lines, beside } = await itemOf(page, word).evaluate((el, text) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let label = walker.nextNode() as Text;
          while (!label.data.includes(text)) label = walker.nextNode() as Text;
          const range = document.createRange();
          range.setStart(label, label.data.indexOf(text));
          range.setEnd(label, label.data.indexOf(text) + text.length);
          const own = range.getBoundingClientRect();
          range.selectNodeContents(label);
          const all = range.getBoundingClientRect();
          const icon = el.querySelector("svg")?.getBoundingClientRect();
          return {
            lines: Math.round(own.height / (range.getClientRects()[0] as DOMRect).height),
            beside: !icon || (icon.top >= all.top - 8 && icon.bottom <= all.bottom + 8),
          };
        }, word);
        expect(lines, word).toBe(1);
        expect(beside, `${word}'s icon is beside it`).toBe(true);
      }
      // On a line of their own, and still at the item's end.
      for (const keys of ["Ctrl+Shift+P", "Ctrl+Shift+J", "Ctrl+Shift+H"]) {
        const { gap } = await place(page.getByText(keys), dir === "rtl");
        expect(gap, keys).toBeCloseTo(16, 0);
      }
    });
  });
}

test("an icon is 16px in every kind of item, and the rows are as high as each other", async ({
  page,
}) => {
  await open(page);
  const measure = (item: Locator) =>
    item.evaluate((el) => {
      const icon = (el.querySelector("svg") as Element).getBoundingClientRect();
      return { icon: [icon.width, icon.height], row: el.getBoundingClientRect().height };
    });
  await page.getByRole("button", { name: "Marks" }).click();
  await popup(page);
  const plain = await measure(itemOf(page, "Plain"));
  expect(plain.icon).toEqual([16, 16]);
  expect(await measure(itemOf(page, "Check"))).toEqual(plain);
  expect(await measure(itemOf(page, "Radio"))).toEqual(plain);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await page.getByRole("combobox", { name: "Long combobox" }).click();
  await popup(page);
  const option = page.getByRole("option").filter({ has: page.locator("span:not([data-slot])") });
  expect((await measure(option)).icon).toEqual([16, 16]);
});

test("an icon in a Select's option is 16px, in the middle of its text's line", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox", { name: "Long select" }).click();
  await popup(page);
  const { icon, offset, gap } = await itemOf(page, "Report").evaluate((el) => {
    const mark = (el.querySelector("svg") as Element).getBoundingClientRect();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let label = walker.nextNode() as Text;
    while (!label.data.includes("Report")) label = walker.nextNode() as Text;
    const range = document.createRange();
    range.setStart(label, label.data.indexOf("Report"));
    range.setEnd(label, label.data.length);
    const text = range.getBoundingClientRect();
    return {
      icon: [mark.width, mark.height],
      offset: mark.y + mark.height / 2 - text.y - text.height / 2,
      gap: text.left - mark.right,
    };
  });
  expect(icon).toEqual([16, 16]);
  expect(Math.abs(offset)).toBeLessThanOrEqual(1);
  expect(gap).toBeCloseTo(8, 0);
  const height = async (text: string) => (await itemOf(page, text).boundingBox())?.height;
  expect(await height("Report")).toBe(await height("Short"));
});

test("a Sparkline in a menu item fills its own box, not an icon's", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Marks" }).click();
  await popup(page);
  const plot = itemOf(page, "Visits").locator("[data-slot=sparkline-plot]");
  const { line, box } = await plot.evaluate((el) => {
    const size = (part: Element) => {
      const { width, height } = part.getBoundingClientRect();
      return [width, height];
    };
    return { line: size(el.querySelector("svg") as Element), box: size(el) };
  });
  expect(box[0]).toBeGreaterThan(30);
  expect(line).toEqual(box);
});

for (const { name, show, item } of lists) {
  test(`${name}'s separator is as wide as its items`, async ({ page }) => {
    await open(page);
    await show(page);
    await popup(page);
    const edges = (target: Locator) =>
      target.evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right };
      });
    expect(await edges(page.locator("[data-slot$=-separator]"))).toEqual(
      await edges(itemOf(page, item)),
    );
  });
}

test("a submenu opens to the left in a right-to-left page, with ArrowLeft", async ({ page }) => {
  // In the middle of the page, where there is room on both sides.
  await open(page, { dir: "rtl", host: "main { margin: auto }" });
  await page.getByRole("button", { name: "Options", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(itemOf(page, "Edit")).toBeFocused();
  await page.keyboard.press("s");
  const trigger = itemOf(page, "Send to");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  const submenu = page.getByRole("menu").filter({ hasText: "Email" });
  await expect(submenu).toBeVisible();
  await expect(submenu).toHaveCSS("scale", "none");
  const left = (await trigger.boundingBox())?.x as number;
  const box = await submenu.boundingBox();
  const right = (box?.x ?? 0) + (box?.width ?? 0);
  expect(Math.abs(right - left)).toBeLessThanOrEqual(8);
});

test("an item that opens an Alert Dialog hands the focus back to the menu's button", async ({
  page,
}) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "File" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Delete file" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog", { name: "Delete this file?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expect(page.getByRole("menu")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(trigger).toBeFocused();
});
