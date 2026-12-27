import { expect, type Page, test } from "@playwright/test";
import { fingersOn } from "./fingers.js";
import { itemPage } from "./page.js";

const { open } = itemPage("swipe-actions");

const done = (page: Page) => page.evaluate(() => document.documentElement.dataset.done ?? "");
const letter = (page: Page, name: string) =>
  page.getByRole("button", { name: `Letter from ${name}` });
const item = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ has: letter(page, name) });
/** How far the letter is from its place, in px to the right. */
const shift = async (page: Page, name: string) =>
  Math.round((await letter(page, name).boundingBox())?.x ?? -9999);
const middle = async (page: Page, name: string) => {
  const box = await letter(page, name).boundingBox();
  if (!box) throw new Error("It isn't drawn");
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};

/** Drags a row sideways with the mouse, never out of the window, and lets go after a rest. */
async function drag(page: Page, name: string, by: number) {
  const { y } = await middle(page, name);
  const x = 200 - by / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: 10 });
  // Longer than what the speed is taken from.
  await page.waitForTimeout(150);
  await page.mouse.move(x + by, y + 1);
  await page.mouse.up();
}

/** Drags it and lets go while it moves, until it is there: a slow computer makes a slow hand of it now and then. */
async function toss(page: Page, name: string, by: number, to: number) {
  await expect(async () => {
    const { y } = await middle(page, name);
    await page.mouse.move(200 - by / 2, y);
    await Promise.all([page.mouse.down(), page.mouse.move(200 + by / 2, y)]);
    await page.mouse.up();
    await expect.poll(() => shift(page, name), { timeout: 3000 }).toBe(to);
  }).toPass();
}

test.use({ viewport: { width: 400, height: 600 } });

test("a drag opens the actions, a press on the row closes it, and an action runs once", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mail");
  // Nothing hidden makes the page wider.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(400);
  await drag(page, "Ben", -70);
  await expect(item(page, "Ben")).toHaveAttribute("data-open", "end");
  await expect.poll(() => shift(page, "Ben")).toBe(-144);
  await expect(page.getByRole("button", { name: "Flag" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Delete" })).toBeInViewport({ ratio: 1 });

  await page.mouse.click(60, (await middle(page, "Ben")).y);
  await expect.poll(() => shift(page, "Ben")).toBe(0);
  await expect(page.getByRole("button", { name: "Flag" })).toHaveCount(0);
  // Neither the drag nor the press that closed it opened the mail.
  expect(await done(page)).toBe("");

  await drag(page, "Ben", -70);
  await expect.poll(() => shift(page, "Ben")).toBe(-144);
  await page.getByRole("button", { name: "Flag" }).click();
  await expect.poll(() => shift(page, "Ben")).toBe(0);
  expect(await done(page)).toBe("flag Ben;");
  await letter(page, "Ben").click();
  expect(await done(page)).toBe("flag Ben;open Ben;");
});

test("too short a drag goes back, a throw opens, and one the other way closes", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Stiff");
  await drag(page, "Ana", -110);
  await expect.poll(() => shift(page, "Ana")).toBe(0);
  await expect(item(page, "Ana")).not.toHaveAttribute("data-open");
  await toss(page, "Ana", -110, -144);
  await drag(page, "Ana", 110);
  await expect.poll(() => shift(page, "Ana")).toBe(-144);
  await toss(page, "Ana", 110, 0);
  await toss(page, "Ana", 70, 72);
  await expect(item(page, "Ana")).toHaveAttribute("data-open", "start");
  // One open at a time: a press elsewhere has closed it before the other opens.
  await drag(page, "Dev", -150);
  await expect.poll(() => shift(page, "Dev")).toBe(-144);
  await expect.poll(() => shift(page, "Ana")).toBe(0);
  expect(await done(page)).toBe("");
});

test("a drag over most of the row runs the action, and the row folds before it goes", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mail");
  const { y } = await middle(page, "Ben");
  await drag(page, "Ben", 280);
  await expect.poll(() => done(page)).toBe("read Ben;");
  await expect.poll(() => shift(page, "Ben")).toBe(0);
  await drag(page, "Ben", -280);
  // At once it is still there, on its way out.
  expect(await done(page)).toBe("read Ben;");
  await expect(letter(page, "Ben")).toHaveCount(0);
  expect(await done(page)).toBe("read Ben;delete Ben;");
  // The next one has its place, without a gap.
  expect((await middle(page, "Chloé")).y).toBe(y);
});

test("back from the mark, nothing runs", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Mail");
  const { x, y } = await middle(page, "Ben");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 180, y, { steps: 5 });
  await page.mouse.move(5, y, { steps: 5 });
  await page.mouse.move(x - 100, y, { steps: 5 });
  await page.waitForTimeout(150);
  await page.mouse.move(x - 100, y + 1);
  await page.mouse.up();
  await expect.poll(() => shift(page, "Ben")).toBe(-144);
  expect(await done(page)).toBe("");
});

test("without fullSwipe the row gives way only a little", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Without");
  const { x, y } = await middle(page, "Ana");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 180, y, { steps: 10 });
  await expect.poll(() => shift(page, "Ana")).toBeLessThan(-144);
  expect(await shift(page, "Ana")).toBeGreaterThan(-160);
  await page.mouse.up();
  await expect.poll(() => shift(page, "Ana")).toBe(-144);
  expect(await done(page)).toBe("");
});

test("in right-to-left the sides change", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Mail", { dir: "rtl" });
  const rest = await shift(page, "Ana");
  await drag(page, "Ana", 70);
  await expect(item(page, "Ana")).toHaveAttribute("data-open", "end");
  await expect.poll(async () => (await shift(page, "Ana")) - rest).toBe(144);
  await expect(page.getByRole("button", { name: "Delete" })).toBeInViewport({ ratio: 1 });
  await drag(page, "Ana", 260);
  await expect.poll(() => done(page)).toBe("delete Ana;");
});

test("a row that stays after all comes back whole", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Refused");
  const row = page.locator("[data-slot=swipe-actions]");
  await page.getByRole("button", { name: "Actions for Ana" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect.poll(() => done(page)).toBe("asked;");
  await expect.poll(async () => (await row.boundingBox())?.height).toBe(80);
  await expect(page.getByRole("button", { name: "Actions for Ana" })).toBeFocused();
});

test("with the keyboard an action is chosen in the menu, and the focus goes to the next row", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mail");
  const more = page.getByRole("button", { name: "Actions for Ben" });
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Read" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(letter(page, "Ben")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Actions for Chloé" })).toBeFocused();
  expect(await done(page)).toBe("delete Ben;");
});

test("while the row is out at the start, nobody comes to the button past the other end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mail");
  const more = page.getByRole("button", { name: "Actions for Ben" });
  await drag(page, "Ben", 70);
  await expect.poll(() => shift(page, "Ben")).toBe(72);
  await expect(more).toBeHidden();
  const read = item(page, "Ben").getByRole("button", { name: "Read" });
  await read.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => shift(page, "Ben")).toBe(0);
  expect(await done(page)).toBe("read Ben;");
  // Back in the window, it takes the focus of the action that has gone.
  await expect(more).toBeFocused();
  await expect(more).toBeInViewport({ ratio: 1 });
});

test("the focus goes to the next row, too, when the menu and the row are gone in one moment", {
  tag: "@engines",
}, async ({ page }) => {
  // On a slow device they are: here the row has folded as soon as the menu has.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const motion = animate.call(this, frames, options);
      if (!frames || !("height" in frames)) return motion;
      const menuGone = async () => {
        const menu = document.querySelector("[role=menu]");
        while (menu && !menu.matches("[data-ending-style]")) {
          await new Promise(requestAnimationFrame);
        }
        await Promise.allSettled(menu?.getAnimations().map(({ finished }) => finished) ?? []);
        return motion;
      };
      Object.defineProperty(motion, "finished", { value: menuGone() });
      return motion;
    };
  });
  await open(page, "Mail");
  await page.getByRole("button", { name: "Actions for Ben" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Read" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(letter(page, "Ben")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Actions for Chloé" })).toBeFocused();
});

test("with reduced motion it is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Mail");
  await drag(page, "Ben", -280);
  expect(await done(page)).toBe("delete Ben;");
  await expect(letter(page, "Ben")).toHaveCount(0);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  /** Slides a finger from one place to another, and lifts it after a rest. */
  async function slide(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
    const glass = await fingersOn(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", share?: number) =>
      glass(type, share === undefined ? [] : [{ x: from.x + dx * share, y: from.y + dy * share }]);
    await finger("touchStart", 0);
    for (let step = 1; step <= 10; step++) await finger("touchMove", step / 10);
    await page.waitForTimeout(150);
    await finger("touchMove", 1);
    await finger("touchEnd");
  }

  test("it opens the row, and one that goes more down than sideways scrolls the page", async ({
    page,
  }) => {
    await open(page, "Mail");
    await slide(page, await middle(page, "Eva"), -70, 20);
    await expect.poll(() => shift(page, "Eva")).toBe(-144);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await slide(page, await middle(page, "Dev"), -60, -120);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    await expect.poll(() => shift(page, "Dev")).toBe(0);
    // And that has closed the other.
    await expect.poll(() => shift(page, "Eva")).toBe(0);
    expect(await done(page)).toBe("");
  });

  test("the edge of the screen is left alone", async ({ page }) => {
    await open(page, "Mail");
    const { y } = await middle(page, "Ben");
    await slide(page, { x: 12, y }, 90, 0);
    await expect(item(page, "Ben")).not.toHaveAttribute("data-open");
    expect(await shift(page, "Ben")).toBe(0);
    await slide(page, { x: 40, y }, 90, 0);
    await expect.poll(() => shift(page, "Ben")).toBe(72);
  });

  test("a full one runs, and says so in the hand", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.vibrate = (pattern) => {
        document.documentElement.dataset.shaken = String(pattern);
        return true;
      };
    });
    await open(page, "Mail");
    const { y } = await middle(page, "Ben");
    await slide(page, { x: 370, y }, -290, 0);
    await expect.poll(() => done(page)).toBe("delete Ben;");
    expect(await page.evaluate(() => document.documentElement.dataset.shaken)).toBe("10");
  });

  test("a long press opens the menu, whose button only shows with a keyboard", async ({ page }) => {
    await open(page, "Mail");
    const more = page.getByRole("button", { name: "Actions for Ben" });
    expect((await more.boundingBox())?.width).toBe(1);
    const glass = await fingersOn(page);
    const at = await middle(page, "Ben");
    await glass("touchStart", [at]);
    await expect(page.getByRole("menuitem")).toHaveCount(3);
    await glass("touchEnd", []);
    await page.getByRole("menuitem", { name: "Flag" }).tap();
    expect(await done(page)).toBe("flag Ben;");
    // With the keys, as somebody does it: Firefox tells a focus that a script gives by what was used last.
    await expect(page.getByRole("menu")).toHaveCount(0);
    await more.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(more).toBeFocused();
    await expect.poll(async () => (await more.boundingBox())?.width).toBeGreaterThan(24);
  });
});
