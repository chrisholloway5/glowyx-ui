import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("kanban");
const everywhere = { tag: "@engines" };

const column = (page: Page, id: string) => page.locator(`[data-column="${id}"]`);
const item = (page: Page, id: string) => page.locator(`[data-motion-key="${id}"]`);
const handle = (page: Page, title: string) =>
  page.getByRole("button", { name: `Move ${title}`, exact: true });
const order = (within: Locator) =>
  within
    .locator("[data-slot=kanban-item]")
    .evaluateAll((items) => items.map((one) => (one as HTMLElement).dataset.motionKey).join(" "));
const told = (page: Page) => page.evaluate(() => window.told ?? []);
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
/** Waits until something has come to rest: it stands still from one frame to the next, and nothing in it moves. */
const atRest = (part: Locator) =>
  expect
    .poll(() =>
      part.evaluate(async (one) => {
        const at = () => JSON.stringify(one.getBoundingClientRect());
        const before = at();
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return before === at() && one.getAnimations({ subtree: true }).length === 0;
      }),
    )
    .toBe(true);
/** Takes hold of a card near its upper corner, and goes with the pointer to a place. */
const drag = async (page: Page, from: Locator, x: number, y: number) => {
  const box = await boxOf(from);
  await page.mouse.move(box.x + 30, box.y + 45);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 50, { steps: 2 });
  await page.mouse.move(x, y, { steps: 6 });
};

test(
  "drags a card to a column, and a press without a drag opens it",
  everywhere,
  async ({ page }) => {
    await open(page, "Basic");
    const target = await boxOf(column(page, "done"));
    await drag(page, item(page, "floor"), target.x + 60, target.y + 90);
    await expect(item(page, "floor")).toHaveAttribute("data-dragging", "");
    await expect(column(page, "done")).toHaveAttribute("data-over", "");
    // The column that it only passed has closed its gap.
    await expect
      .poll(() => item(page, "cables").evaluate((one) => getComputedStyle(one).transform))
      .toMatch(/^none$|matrix\(1, 0, 0, 1, 0, 0\)/);
    await page.mouse.up();
    expect(await told(page)).toEqual(["floor done:0"]);
    expect(await order(column(page, "done"))).toBe("floor");
    await atRest(item(page, "floor"));
    await expect(page.getByRole("menu")).toHaveCount(0);
    const card = await boxOf(item(page, "floor").locator("[data-slot=kanban-card]"));
    // Beside the title: the whole card opens it.
    await page.mouse.click(card.x + card.width / 2, card.y + card.height - 6);
    expect(await told(page)).toEqual(["floor done:0", "open floor"]);
  },
);

test(
  "moves a card from the menu, also into a folded column, and the focus goes along",
  everywhere,
  async ({ page }) => {
    await open(page, "Folding");
    await handle(page, "Level the floor").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Move to In progress" }).click();
    await expect(handle(page, "Level the floor")).toBeFocused();
    expect(await order(column(page, "doing"))).toBe("cables pipes floor");
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Move to Done" }).click();
    const unfold = page.getByRole("button", { name: "Expand Done" });
    await expect(unfold).toBeFocused();
    // The strip opens wherever it is pressed.
    const strip = await boxOf(column(page, "done"));
    expect(strip.width).toBe(48);
    await page.mouse.click(strip.x + 24, strip.y + strip.height - 10);
    expect(await order(column(page, "done"))).toBe("floor");
  },
);

test(
  "drags a card into a folded column, and a column to another place",
  everywhere,
  async ({ page }) => {
    await open(page, "Folding");
    const strip = await boxOf(column(page, "done"));
    await drag(page, item(page, "paint"), strip.x + 24, strip.y + 60);
    await expect(column(page, "done")).toHaveAttribute("data-over", "");
    await page.mouse.up();
    await expect(column(page, "done").locator("[data-slot=kanban-count]")).toContainText("1");
    const columns = () =>
      page
        .locator("[data-slot=kanban-column]")
        .evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.column).join(" "));
    const grip = await boxOf(handle(page, "In progress"));
    await page.mouse.move(grip.x + 12, grip.y + 12);
    await page.mouse.down();
    await page.mouse.move(grip.x - 220, grip.y + 14, { steps: 8 });
    await expect(column(page, "doing")).toHaveAttribute("data-dragging", "");
    await page.mouse.up();
    expect(await columns()).toBe("doing todo done");
  },
);

test(
  "a long column draws what is in view, scrolls during a drag and stays there after it",
  everywhere,
  async ({ page }) => {
    await open(page, "Long");
    const list = column(page, "todo").locator("[data-slot=kanban-cards]");
    expect(await list.locator("[data-slot=kanban-item]").count()).toBeLessThan(40);
    const box = await boxOf(list);
    await drag(page, item(page, "t1"), box.x + 60, box.y + box.height - 4);
    await expect.poll(() => list.evaluate((one) => one.scrollTop)).toBeGreaterThan(800);
    await page.mouse.move(box.x + 60, box.y + box.height / 2, { steps: 4 });
    // Until the cards have made room.
    await page.waitForTimeout(400);
    const places = () =>
      list.evaluate((one) => {
        const { top, bottom } = one.getBoundingClientRect();
        const all = [...one.querySelectorAll<HTMLElement>("[data-slot=kanban-item]")];
        return Object.fromEntries(
          all.flatMap((card) => {
            const rect = card.getBoundingClientRect();
            const seen = rect.top > top && rect.bottom < bottom && card.dataset.motionKey !== "t1";
            return seen ? [[card.dataset.motionKey, Math.round(rect.top)]] : [];
          }),
        );
      });
    const before = await places();
    expect(Object.keys(before).length).toBeGreaterThan(2);
    await page.mouse.up();
    await page.waitForTimeout(400);
    expect(await places()).toEqual(before);
    await expect(item(page, "t1")).toBeInViewport();
  },
);

test(
  "the heads stay above the lanes, and a card goes to another lane",
  everywhere,
  async ({ page }) => {
    await open(page, "Lanes");
    const box = page.locator("[data-slot=kanban-box]");
    const top = (await boxOf(box)).y;
    await box.evaluate((one) => {
      one.scrollTop = 200;
    });
    const heads = await boxOf(page.locator("[data-slot=kanban-heads]"));
    expect(Math.abs(heads.y - top)).toBeLessThan(2);
    await box.evaluate((one) => {
      one.scrollTop = 0;
    });
    const lane = (name: string) => page.getByRole("group", { name, exact: true });
    const target = await boxOf(lane("Site").getByRole("group", { name: "Done" }));
    await drag(page, item(page, "Site1"), target.x + 60, target.y + 60);
    await page.mouse.up();
    expect(await order(lane("Site").getByRole("group", { name: "Done" }))).toBe("Site1");
    await handle(page, "Site, second").click();
    await page.getByRole("menuitem", { name: "Move to Garden" }).click();
    expect(await order(lane("Garden").getByRole("group", { name: "To do" }))).toBe(
      "Garden1 Garden2 Site2",
    );
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `on a phone, the names above the board lead to its columns, ${dir}`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 700 });
      await open(page, "Basic", { dir });
      const tabs = page.getByRole("group", { name: "Columns" });
      await expect(tabs.locator("[aria-current]")).toContainText("To do");
      for (const [name, id] of [
        ["Done", "done"],
        ["In progress", "doing"],
      ] as const) {
        await tabs.getByRole("button", { name }).click();
        await expect(tabs.locator("[aria-current]")).toContainText(name);
        await expect(column(page, id)).toBeInViewport({ ratio: 0.9 });
      }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(360);
    },
  );
}

test(
  "a card that a key moves to a column out of view comes into view",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "Basic");
    const card = item(page, "floor");
    const board = page.locator("[data-slot=kanban-box]");
    await handle(page, "Level the floor").focus();
    for (const key of ["Alt+ArrowRight", "Alt+ArrowLeft"]) {
      await page.keyboard.press(key);
      await atRest(card);
      const [inner, outer] = [await boxOf(card), await boxOf(board)];
      expect(inner.x).toBeGreaterThanOrEqual(outer.x - 1);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 1);
    }
  },
);

test(
  "a board that can only be read is scrolled with the keyboard",
  everywhere,
  async ({ page }) => {
    await open(page, "Still");
    const list = page.getByRole("group", { name: "To do" }).last();
    await expect(list).toHaveAttribute("tabindex", "0");
    await list.focus();
    await page.keyboard.press("PageDown");
    await expect.poll(() => list.evaluate((one) => one.scrollTop)).toBeGreaterThan(50);
    // The columns that fit are no stops.
    await expect(page.locator("[data-slot=kanban-box] [tabindex='0']")).toHaveCount(1);
  },
);

test(
  "Escape ends the drag and closes the field, and not the dialog around them",
  everywhere,
  async ({ page }) => {
    await open(page, "InDialog");
    await page.getByRole("button", { name: "Open" }).click();
    const dialog = page.getByRole("dialog");
    await expect(item(page, "floor")).toBeVisible();
    await expect(dialog).not.toHaveAttribute("data-starting-style");
    await atRest(dialog);
    const target = await boxOf(column(page, "done"));
    await drag(page, item(page, "floor"), target.x + 60, target.y + 90);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(item(page, "floor")).not.toHaveAttribute("data-dragging", "");
    expect(await order(column(page, "todo"))).toBe("floor paint");
    await page.getByRole("button", { name: "Add a card to Done" }).click();
    await page.keyboard.type("Sweep");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Add a card to Done" })).toBeFocused();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    expect(await order(column(page, "done"))).toBe("Sweep");
  },
);

for (const width of [320, 1000]) {
  test(`nothing jumps when React wakes the page late, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const look = () =>
      page.locator("[data-slot=kanban-column], [data-slot=kanban-card]").evaluateAll((all) =>
        all.map((one) => {
          const { x, y, width, height } = one.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    await open(page, "Basic", { hydrate: "never" });
    const before = await look();
    expect(before).toHaveLength(7);
    await open(page, "Basic");
    expect(await look()).toEqual(before);
  });
}

test("on paper all cards are there", async ({ page }) => {
  await open(page, "Still");
  await page.emulateMedia({ media: "print" });
  await expect
    .poll(async () => {
      const board = await boxOf(page.locator("[data-slot=kanban]"));
      const last = await boxOf(item(page, "t39"));
      return last.y + last.height <= board.y + board.height;
    })
    .toBe(true);
});

test.describe("with a finger", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Only Chromium has touch by CDP");
  test.use({ hasTouch: true });

  test("a card is taken by a rest on it, and a swipe scrolls", async ({ page }) => {
    await open(page, "Long");
    const client = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    const list = column(page, "todo").locator("[data-slot=kanban-cards]");
    const from = await boxOf(item(page, "t3"));
    await finger("touchStart", from.x + 30, from.y + 40);
    for (let by = 10; by <= 100; by += 10) {
      await finger("touchMove", from.x + 30, from.y + 40 - by);
    }
    await finger("touchEnd");
    await expect.poll(() => list.evaluate((one) => one.scrollTop)).toBeGreaterThan(30);
    expect(await told(page)).toEqual([]);

    // The swipe has run out.
    await expect
      .poll(() =>
        list.evaluate(async (one) => {
          const before = one.scrollTop;
          await new Promise((done) => setTimeout(done, 100));
          return one.scrollTop === before;
        }),
      )
      .toBe(true);
    const card = await boxOf(item(page, "cables"));
    const target = await boxOf(column(page, "done"));
    await finger("touchStart", card.x + 30, card.y + 40);
    await expect(item(page, "cables")).toHaveAttribute("data-dragging", "");
    for (let step = 1; step <= 8; step += 1) {
      const at = card.x + 30 + ((target.x + 60 - card.x - 30) * step) / 8;
      await finger("touchMove", at, card.y + 40);
    }
    await finger("touchEnd");
    expect(await told(page)).toEqual(["cables done:0"]);
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("a column has an edge, also without cards", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    await open(page, "Basic");
    await expect(column(page, "done")).toHaveCSS("border-top-width", "1px");
    await expect(column(page, "done")).toHaveCSS("border-top-style", "solid");
  });
});
