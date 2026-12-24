import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("dock");
testEffectPage("dock", open, { scene: "Few" });

// On a machine without a mouse, such as a server, Firefox says that nothing can hover. Here it has a
// mouse (2 is a fine pointer, 4 a hover), as the other two always do. They ignore this.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const boxOf = async (piece: Locator) => {
  const box = await piece.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

const middleOf = async (piece: Locator) => {
  const { x, y, width, height } = await boxOf(piece);
  return { x: x + width / 2, y: y + height / 2 };
};

const items = (root: Locator) => root.locator("[data-dock-item]");
const labels = (root: Locator) => root.locator("[data-dock-label]");

/** The labels that can be read now. A hidden one is there too, shrunk to a dot. */
const showing = (root: Locator) =>
  labels(root).evaluateAll((all) =>
    all.filter((el) => Number(getComputedStyle(el).opacity) > 0.99).map((el) => el.textContent),
  );

const scales = (root: Locator) =>
  root
    .locator("[data-dock-icon]")
    .evaluateAll((all) =>
      all.map((el) => Math.round(new DOMMatrix(getComputedStyle(el).transform).a * 100) / 100),
    );

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Gives an item visible focus. WebKit's Tab leaves links out unless the reader asks for them. */
async function tabTo(page: Page, browserName: string, root: Locator, index: number) {
  const item = items(root).nth(index);
  if (browserName === "webkit") {
    await page.keyboard.press("Shift");
    await item.focus();
  } else for (let i = 0; i <= index; i++) await page.keyboard.press("Tab");
  await expect(item).toBeFocused();
}

for (const [scene, dir] of [
  ["Few", "ltr"],
  ["Few", "rtl"],
  ["Larger", "ltr"],
  ["Smaller", "ltr"],
  ["Zoomed", "ltr"],
] as const) {
  test(`what you aim at is what you get, ${scene} ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    test.slow();
    const root = await open(page, scene, { dir });
    const bar = await boxOf(root);
    const rest = await items(root).evaluateAll((all) =>
      all.map((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right, label: el.textContent };
      }),
    );
    const y = bar.y + bar.height / 2;
    // A stop every 7 px, in leaps from one to the next: a lens that comes late is found out.
    const from = Math.min(...rest.map(({ left }) => left)) + 1;
    const stops = Math.floor((Math.max(...rest.map(({ right }) => right)) - from) / 7);
    for (let stop = 0; stop < stops; stop++) {
      const x = from + 7 * ((stop * 11) % stops);
      await page.mouse.move(x, y);
      await page.waitForTimeout(60);
      const under = await page.evaluate(
        ([left, top]) =>
          document.elementFromPoint(left, top)?.closest("[data-dock-item]")?.textContent,
        [x, y] as const,
      );
      // On the line between two items it may be either.
      const right = rest
        .filter((el) => el.left - 1 <= x && x <= el.right + 1)
        .map(({ label }) => label);
      expect(right, `at ${x}`).toContain(under);
      // The label is the only name people see, so it has to be that of the item they would click.
      const named = root.locator("[data-active]");
      await expect(named, `at ${x}`).toHaveCount(1);
      expect(right, `the label at ${x}`).toContain(await named.textContent());
    }
  });
}

test("in a scaled parent the focus lights the item it is on, and so does the pointer after it", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Larger");
  const rest = await middleOf(items(root).nth(3));
  await tabTo(page, browserName, root, 3);
  await expect.poll(() => showing(root)).toEqual(["Inbox"]);
  await page.waitForTimeout(500);
  expect(Math.abs((await middleOf(items(root).nth(3))).x - rest.x)).toBeLessThan(1);
  const { x, y } = await middleOf(items(root).nth(0));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Home", "Inbox"]);
  await page.mouse.move(5, 700);
  await expect.poll(() => showing(root)).toEqual(["Inbox"]);
  await page.waitForTimeout(500);
  expect(Math.abs((await middleOf(items(root).nth(3))).x - rest.x)).toBeLessThan(1);
});

for (const [scene, k] of [
  ["Few", 1],
  ["Larger", 1.5],
  ["Smaller", 0.7],
] as const)
  test(`grown icons stay edge to edge, inside a bar that grows with them, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, scene);
    const { x, y } = await middleOf(items(root).nth(2));
    const before = await boxOf(root);
    await page.mouse.move(x, y);
    await expect.poll(async () => (await scales(root))[2]).toBeGreaterThan(1.37);
    await page.waitForTimeout(400);
    const icons = await root.locator("[data-dock-icon]").evaluateAll((all) =>
      all.map((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right };
      }),
    );
    for (const [i, { left }] of icons.entries())
      if (i > 0) expect(Math.abs(left - (icons[i - 1]?.right ?? 0))).toBeLessThan(0.5);
    const start = await boxOf(root.locator("[data-dock-cap=start]"));
    const end = await boxOf(root.locator("[data-dock-cap=end]"));
    // 8 px of padding and a 1 px border on each side, as at rest.
    expect(Math.abs((icons[0]?.left ?? 0) - start.x - 9 * k)).toBeLessThan(0.5);
    expect(Math.abs(end.x + end.width - (icons[4]?.right ?? 0) - 9 * k)).toBeLessThan(0.5);
    expect(await boxOf(root)).toEqual(before);
  });

test("every target is at least 44 px each way", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Few");
  // With the labels out of the way, the icon alone gives an item its height.
  for (let i = 0; i < 5; i++) {
    const { width, height } = await boxOf(items(root).nth(i));
    expect(width).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
  }
});

test("the pointer on one item and focus on another show two labels, and Escape hides both", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Few");
  await tabTo(page, browserName, root, 2);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  const label = await boxOf(labels(root).nth(2));
  expect(label.y + label.height).toBeLessThan((await boxOf(root)).y);

  const { x, y } = await middleOf(items(root).nth(3));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects", "Inbox"]);
  await page.waitForTimeout(400);
  const [a, b] = [await boxOf(labels(root).nth(2)), await boxOf(labels(root).nth(3))];
  expect(b.x - a.x - a.width).toBeGreaterThan(3);

  await page.keyboard.press("Escape");
  await expect.poll(() => showing(root)).toEqual([]);
  await expect(items(root).nth(2)).toBeFocused();
  // The pointer visits others: the focused label stays away, and theirs come.
  const next = await middleOf(items(root).nth(4));
  await page.mouse.move(next.x, next.y, { steps: 4 });
  await expect.poll(() => showing(root)).toEqual(["Settings"]);
});

test("a second label goes with the focus or the pointer it belongs to", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(0));
  // Left of the middle: the lens on the last item moves this one to the left.
  await page.mouse.move(x - 14, y);
  await tabTo(page, browserName, root, 4);
  await expect.poll(() => showing(root)).toEqual(["Home", "Settings"]);
  await page.mouse.move(5, 700);
  await expect.poll(() => showing(root)).toEqual(["Settings"]);
});

test("the pointer can go onto a label and along it", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "End");
  const last = items(root).nth(2);
  const { x, y } = await middleOf(last);
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Notifications and alerts"]);
  await page.waitForTimeout(400);
  const label = await boxOf(labels(root).nth(2));
  // It rests in the 6 px between the icon and the label on its way.
  await page.mouse.move(x, label.y + label.height + 3, { steps: 6 });
  await page.waitForTimeout(600);
  expect(await showing(root)).toEqual(["Notifications and alerts"]);
  await page.mouse.move(label.x + 6, label.y + label.height / 2, { steps: 12 });
  await page.waitForTimeout(400);
  expect(await showing(root)).toEqual(["Notifications and alerts"]);
});

for (const [scene, reducedMotion] of [
  ["End", "no-preference"],
  ["End", "reduce"],
  ["EndLarger", "no-preference"],
  ["EndLarger", "reduce"],
] as const) {
  test(`its longest label stays on the page and never makes it scroll sideways, ${scene} ${reducedMotion}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, scene);
    expect(await sideways(page)).toBe(0);
    const { x, y } = await middleOf(items(root).nth(2));
    await page.mouse.move(x, y);
    await expect.poll(() => showing(root)).toEqual(["Notifications and alerts"]);
    await page.waitForTimeout(400);
    expect(await sideways(page)).toBe(0);
    const label = await boxOf(labels(root).nth(2));
    expect(Math.abs(label.x + label.width - 1272)).toBeLessThan(1);
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`never makes a box round it scroll sideways, ${reducedMotion}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await open(page, "Boxes");
    const dock = (name: string) => page.getByRole("navigation", { name });
    const over = (name: string) =>
      dock(name).evaluate(({ parentElement: box }) => box && box.scrollWidth - box.clientWidth);
    for (const [name, index, label] of [
      ["Narrow", 1, "Search"],
      ["Narrow", 2, "Notifications"],
      ["Wide", 2, "Projects"],
    ] as const) {
      const { x, y } = await middleOf(items(dock(name)).nth(index));
      await page.mouse.move(x, y);
      await expect.poll(() => showing(dock(name))).toEqual([label]);
      await page.waitForTimeout(400);
      expect(await over(name), label).toBe(0);
    }
    if (reducedMotion === "reduce") return;
    // Where the box has room, and where it doesn't hold the dock, the icons grow in full.
    expect((await scales(dock("Wide")))[2]).toBeGreaterThan(1.37);
    const { x, y } = await middleOf(items(dock("Fixed")).nth(2));
    await page.mouse.move(x, y);
    await expect.poll(async () => (await scales(dock("Fixed")))[2]).toBeGreaterThan(1.37);
  });
}

test("goes back to rest when it is scrolled away from a still pointer", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => scales(root)).toEqual([1, 1, 1, 1, 1]);
  await expect.poll(() => showing(root)).toEqual([]);
});

test("grows with the reader's text size", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Few");
  await page.addStyleTag({ content: "html{font-size:32px}" });
  expect((await boxOf(items(root).nth(2))).width).toBeGreaterThanOrEqual(88);
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.waitForTimeout(500);
  const label = await boxOf(labels(root).nth(2));
  const icon = await boxOf(root.locator("[data-dock-icon]").nth(2));
  expect(Math.abs(icon.y - label.y - label.height - 6)).toBeLessThan(1);
});

test("a window that grows doesn't flash every label", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Few");
  await page.setViewportSize({ width: 600, height: 720 });
  await expect.poll(() => showing(root)).toHaveLength(5);
  await root.evaluate((el) => {
    el.addEventListener("transitionrun", ({ target }) => {
      const label = target instanceof Element ? target.closest("[data-dock-label]") : null;
      if (label) document.title += ` ${label.textContent}`;
    });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(() => showing(root)).toEqual([]);
  await expect(page).toHaveTitle("Few");
  // One that people have seen still fades.
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.evaluate(() => {
    document.title = "Few";
  });
  await page.mouse.move(5, 600);
  await expect(page).toHaveTitle(/Projects/);
});

test("only the current page has a line, wherever the pointer is", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Few");
  const lines = () =>
    root.locator("[data-dock-lamp]").evaluateAll((all) =>
      all.map((el) => {
        const { height, opacity } = getComputedStyle(el);
        return height === "3px" && opacity === "1";
      }),
    );
  expect(await lines()).toEqual([false, true, false, false, false]);
  const { x, y } = await middleOf(items(root).nth(3));
  await page.mouse.move(x, y);
  await expect.poll(async () => (await scales(root))[3]).toBeGreaterThan(1.3);
  expect(await lines()).toEqual([false, true, false, false, false]);
});

test("a disabled button shows its label too", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Tools");
  await expect(page.getByRole("button", { name: "Erase" })).toBeDisabled();
  const { x, y } = await middleOf(items(root).nth(1));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Erase"]);
  // The icon is dimmed. The label floats over the page, which must not show through it.
  await expect(root.locator("[data-dock-icon]").nth(1)).toHaveCSS("opacity", "0.5");
  await expect(items(root).nth(1)).toHaveCSS("opacity", "1");
});

test("at the top of a page its labels hang below it", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Below");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.waitForTimeout(400);
  const label = await boxOf(labels(root).nth(2));
  const icon = await boxOf(root.locator("[data-dock-icon]").nth(2));
  expect(Math.abs(label.y - icon.y - icon.height - 6)).toBeLessThan(1);
});

test("a floating label is one line, however long", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Long");
  await items(root).nth(1).hover();
  await expect.poll(() => showing(root)).toHaveLength(1);
  expect((await boxOf(labels(root).nth(1))).height).toBeCloseTo(24, 1);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("a label wider than the screen takes more lines, and the others keep to one", {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Long");
    expect(await sideways(page)).toBe(0);
    const [short, long, word] = [
      await boxOf(labels(root).nth(0)),
      await boxOf(labels(root).nth(1)),
      await boxOf(labels(root).nth(2)),
    ];
    for (const { x, width } of [long, word]) {
      expect(x).toBeGreaterThanOrEqual(8);
      expect(x + width).toBeLessThanOrEqual(312);
    }
    expect(short.height).toBeCloseTo(19, 1);
    expect(long.height).toBeCloseTo(33, 1);
    expect(word.height).toBeGreaterThan(30);
  });

  test("every label shows, in one row of five or two of seven", { tag: "@engines" }, async ({
    page,
  }) => {
    let root = await open(page, "Fixed");
    expect(await showing(root)).toHaveLength(5);
    expect(await sideways(page)).toBe(0);
    const tops = (of: Locator) =>
      items(of).evaluateAll((all) => [...new Set(all.map((el) => el.getBoundingClientRect().top))]);
    expect(await tops(root)).toHaveLength(1);
    // There is room to grow, but the labels would be in the way.
    const { x, y } = await middleOf(items(root).nth(2));
    await page.mouse.move(x, y);
    await expect(items(root).nth(2)).toHaveAttribute("data-active");
    await page.waitForTimeout(400);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);

    root = await open(page, "Seven");
    expect(await showing(root)).toHaveLength(7);
    expect(await sideways(page)).toBe(0);
    const [first = 0, second = 0, ...more] = await tops(root);
    expect(more).toEqual([]);
    const { height } = await boxOf(items(root).first());
    expect(second - first - height).toBeCloseTo(8, 0);

    for (const box of await items(root).evaluateAll((all) =>
      all.map((el) => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height };
      }),
    )) {
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  for (const dark of [false, true]) {
    test(`its labels can be read over the lamps in ${dark ? "dark" : "light"} mode`, {
      tag: "@engines",
    }, async ({ page }) => {
      const root = await open(page, "Few", { dark });
      // Beside the line between two items: the lamp of the one that isn't nearest is at its brightest.
      const box = await boxOf(items(root).nth(2));
      await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
      await expect(items(root).nth(2)).toHaveAttribute("data-active");
      await page.waitForTimeout(600);
      for (const found of await contrastNextToText(page, labels(root), [0]))
        expect(found).toBeGreaterThanOrEqual(4.5);
    });
  }
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} the label and the lamp still show, and nothing grows`, { tag: "@engines" }, async ({
    page,
    browserName,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Few", { hydrate });
    const lamp = root.locator("[data-dock-lamp]").nth(3);
    const { x, y } = await middleOf(items(root).nth(3));
    await page.mouse.move(x, y);
    await expect.poll(() => showing(root)).toEqual(["Inbox"]);
    await expect(lamp).toHaveCSS("opacity", "1");
    await tabTo(page, browserName, root, 0);
    await expect.poll(() => showing(root)).toEqual(["Home", "Inbox"]);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);
  });
}

test("Escape hides a label under reduced motion too", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Few");
  await items(root).nth(3).hover();
  await expect.poll(() => showing(root)).toEqual(["Inbox"]);
  await page.keyboard.press("Escape");
  await expect.poll(() => showing(root)).toEqual([]);
});

test("prints at rest, with every name", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(async () => (await scales(root))[2]).toBeGreaterThan(1.3);
  await page.emulateMedia({ media: "print" });
  // The label under the pointer may still be fading in.
  await expect.poll(() => showing(root)).toHaveLength(5);
  const moved = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-dock-item],[data-dock-icon],[data-dock-cap],[data-dock-label]")]
      .map((piece) => getComputedStyle(piece).transform)
      .filter((transform) => transform !== "none"),
  );
  expect(moved).toEqual([]);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("one line for the current page, and an outline for the focus", { tag: "@engines" }, async ({
    page,
  }) => {
    const root = await open(page, "Few");
    const paints = await root.locator("[data-dock-lamp]").evaluateAll((all) => {
      const probe = document.createElement("i");
      probe.style.cssText = "background:Highlight;forced-color-adjust:none";
      document.body.append(probe);
      const highlight = getComputedStyle(probe).backgroundColor;
      return all.map((el) => {
        const { backgroundColor, backgroundImage } = getComputedStyle(el);
        if (backgroundImage !== "none") return "light";
        return backgroundColor === highlight ? "line" : "nothing";
      });
    });
    expect(paints).toEqual(["nothing", "line", "nothing", "nothing", "nothing"]);
    await page.keyboard.press("Tab");
    const icon = root.locator("[data-dock-icon]").first();
    await expect(icon).toHaveCSS("outline-width", "2px");
    await expect(icon).toHaveCSS("outline-style", "solid");
  });
});

test.describe("on a tablet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } });
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium plays a screen without hover",
  );

  test("every label shows, and a tap grows nothing", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Few");
    expect(await showing(root)).toHaveLength(5);
    await items(root).nth(3).tap();
    await page.waitForTimeout(400);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);
    await expect(items(root).nth(3)).not.toHaveAttribute("data-active");
  });
});
