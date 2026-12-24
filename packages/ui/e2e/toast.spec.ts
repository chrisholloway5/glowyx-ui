import { expect, type Locator, type Page, test } from "@playwright/test";
import type { ToastPosition } from "glowyx-ui";
import { fixture } from "./support.js";

// Reduced motion, so a toast is measured where it settles rather than in mid-slide.
test.use({ viewport: { width: 667, height: 375 }, contextOptions: { reducedMotion: "reduce" } });

const open = fixture("toast");

const positions: ToastPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];

const toasts = (page: Page) => page.locator("[data-slot=toast]");

async function place(page: Page, position: ToastPosition) {
  await page.evaluate((position) => window.setToaster({ position }), position);
  await expect(page.locator("[data-slot=toast-viewport]")).toBeAttached();
}

/** Shows `count` errors, "Upload 1 failed" first. Each is 100px tall or more in any font. */
async function showErrors(page: Page, count: number) {
  await page.evaluate((count) => {
    for (let n = 1; n <= count; n++) {
      window.show.error(`Upload ${n} failed`, {
        description: "The file is larger than 25 MB. Compress it or split it into parts.",
        action: { label: "Retry", onClick() {} },
      });
    }
  }, count);
  await expect(toasts(page)).toHaveCount(count);
}

/** Shows toasts with an Undo, "Archived 1" first. Which ones were undone is in `undone(page)`. */
async function showUndos(page: Page, count: number) {
  await page.evaluate((count) => {
    const undone: number[] = [];
    Object.assign(window, { undone });
    for (let n = 1; n <= count; n++) {
      window.show(`Archived ${n}`, { action: { label: "Undo", onClick: () => undone.push(n) } });
    }
  }, count);
  await expect(toasts(page)).toHaveCount(count);
}
const undone = (page: Page) => page.evaluate(() => (window as { undone?: number[] }).undone);

/** Records what enters each live region from now on, as "polite: text", for `announced(page)`. */
async function listen(page: Page) {
  await page.evaluate(() => {
    const announced: string[] = [];
    Object.assign(window, { announced });
    new MutationObserver((changes) => {
      const read = changes.flatMap(({ addedNodes, target, type }) =>
        type === "characterData" ? [target] : [...addedNodes],
      );
      for (const node of read) {
        const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        for (let text: Node | null = texts.currentNode; text; text = texts.nextNode()) {
          if (text.nodeType !== Node.TEXT_NODE || text.parentElement?.closest("button")) continue;
          const region = text.parentElement?.closest("[aria-live], [role=alert]");
          const live = region?.getAttribute("aria-live") ?? (region ? "assertive" : "off");
          if (live !== "off") announced.push(`${live}: ${text.textContent}`);
        }
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
}
const announced = (page: Page) =>
  page.evaluate(() => (window as { announced?: string[] }).announced);

const long = Array.from({ length: 60 }, (_, n) => `Row ${n + 1} has no email address.`).join(" ");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

async function expectOnScreen(page: Page, locator: Locator, what: string) {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const at = await box(locator);
  expect(at.x, `${what}: left`).toBeGreaterThanOrEqual(0);
  expect(at.y, `${what}: top`).toBeGreaterThanOrEqual(0);
  expect(at.right, `${what}: right`).toBeLessThanOrEqual(width);
  expect(at.bottom, `${what}: bottom`).toBeLessThanOrEqual(height);
}

for (const position of positions) {
  test(`Tab brings every button of three toasts on screen: ${position}`, async ({ page }) => {
    await open(page);
    await place(page, position);
    await showErrors(page, 3);
    await page.keyboard.press("F6");
    for (const n of [3, 2, 1]) {
      const toast = toasts(page).filter({ hasText: `Upload ${n} failed` });
      await page.keyboard.press("Tab");
      await expect(toast).toBeFocused();
      for (const name of ["Retry", "Close"]) {
        await page.keyboard.press("Tab");
        const button = toast.getByRole("button", { name });
        await expect(button).toBeFocused();
        await expectOnScreen(page, button, `${name} of toast ${n}`);
      }
    }
  });

  test(`a click beside, between or below the toasts reaches the page: ${position}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await open(page);
    await place(page, position);
    await showErrors(page, 2);
    const [newest, older] = [await box(toasts(page).nth(0)), await box(toasts(page).nth(1))];
    const top = Math.min(newest.y, older.y);
    const bottom = Math.max(newest.bottom, older.bottom);
    const middle = newest.x + newest.width / 2;
    const gap = (Math.min(newest.bottom, older.bottom) + Math.max(newest.y, older.y)) / 2;
    const presses = [
      [newest.x - 4, newest.y + 20],
      [newest.right + 4, newest.y + 20],
      [middle, gap],
      [middle, top - 4],
      [middle, bottom + 4],
    ] as const;
    for (const [i, [x, y]] of presses.entries()) {
      await page.mouse.click(x, y);
      await expect(
        page.getByText(`Pressed ${i + 1} times`),
        `press ${i + 1} at ${x}, ${y}`,
      ).toBeAttached();
    }
  });

  test(`the box that scrolls the toasts leaves their shadow room: ${position}`, async ({
    page,
  }) => {
    for (const size of [
      { width: 375, height: 667 },
      { width: 667, height: 375 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await open(page);
      await place(page, position);
      await showErrors(page, 1);
      const toast = await box(toasts(page));
      const viewport = await box(page.locator("[data-slot=toast-viewport]"));
      // The shadow is 32px of blur, 12px down: that far, or to the edge of the screen.
      const room = `at ${size.width}`;
      // No further, or the viewport's scrollbar is out of sight.
      expect(viewport.x, `on screen ${room}`).toBeGreaterThanOrEqual(0);
      expect(viewport.right, `on screen ${room}`).toBeLessThanOrEqual(size.width);
      expect(viewport.x, `left ${room}`).toBeLessThanOrEqual(Math.max(0, toast.x - 32));
      expect(viewport.right, `right ${room}`).toBeGreaterThanOrEqual(
        Math.min(size.width, toast.right + 32),
      );
      expect(viewport.y, `top ${room}`).toBeLessThanOrEqual(Math.max(0, toast.y - 20));
      expect(viewport.bottom, `bottom ${room}`).toBeGreaterThanOrEqual(
        Math.min(size.height, toast.bottom + 44),
      );
    }
  });
}

test("a caller's offset and width stand, and the oldest toast stays in reach", async ({ page }) => {
  await open(page, { host: ".above-nav { bottom: 80px; right: 40px; width: 300px }" });
  await page.evaluate(() => window.setToaster({ className: "above-nav" }));
  await showErrors(page, 3);
  const newest = await box(toasts(page).nth(0));
  expect(newest.bottom).toBeCloseTo(375 - 80, 0);
  expect(newest.right).toBeCloseTo(667 - 40, 0);
  expect(newest.width).toBeCloseTo(300, 0);
  await toasts(page).nth(2).getByRole("button", { name: "Close" }).focus();
  await expectOnScreen(page, toasts(page).nth(2).getByRole("button", { name: "Close" }), "Close");
});

test("an error is read once, wherever focus is and wherever it goes", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.show("Other", { timeout: 0 });
    window.show.error("Upload failed", {
      action: { label: "Retry", onClick: () => window.show.error("Still failing", { timeout: 0 }) },
    });
  });
  await expect(toasts(page)).toHaveCount(2);
  await listen(page);
  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(toasts(page).getByRole("button", { name: "Retry" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toasts(page).filter({ hasText: "Still failing" })).toBeVisible();
  // Focus went to the toast that is left, so it is still in the region.
  await expect(toasts(page).filter({ hasText: "Other" })).toBeFocused();
  expect(await announced(page)).toEqual(["assertive: Still failing"]);
  await page.keyboard.press("F6");
  await expect(page.locator("[data-slot=toast-viewport] :focus")).toHaveCount(0);
  await page.evaluate(() => window.show.error("Disk full", { timeout: 0 }));
  await expect(toasts(page).filter({ hasText: "Disk full" })).toBeVisible();
  await page.keyboard.press("F6");
  await page.keyboard.press("F6");
  expect(await announced(page)).toEqual(["assertive: Still failing", "assertive: Disk full"]);
});

test("a link in an error is in the page once, and is one Tab stop", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.showLinkedError());
  // Its lines stay apart, or they are read as one word.
  await expect(page.getByRole("alert")).toHaveText(/^Upload failedToo large\s+See the limits$/);
  await expect(page.locator("#limits")).toHaveCount(1);
  await page.keyboard.press("F6");
  const stops: string[] = [];
  for (let n = 0; n < 4; n++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const { dataset, id, tagName } = document.activeElement as HTMLElement;
        return dataset.slot ?? (id || tagName);
      }),
    );
  }
  expect(stops.slice(0, 3)).toEqual(["toast", "limits", "toast-close"]);
  expect(stops[3]).not.toBe("limits");
});

test("an error is not read again when the limit hides it or shows it", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.showLinkedError());
  await expect(page.getByRole("alert")).toHaveText(/See the limits$/);
  await listen(page);
  await page.evaluate(() => {
    for (const title of ["One", "Two", "Three"]) window.show(title, { id: title, timeout: 0 });
  });
  const error = toasts(page).filter({ hasText: "Upload failed" });
  await expect(error).toBeHidden();
  await page.evaluate(() => window.show.dismiss("Two"));
  await expect(error).toBeVisible();
  expect(await announced(page)).toEqual(["polite: Three", "polite: Two", "polite: One"]);
});

for (const by of ["its own action", "the app"] as const) {
  test(`a toast replaced by ${by} keeps the focus its button had`, async ({ page }) => {
    await open(page);
    const trigger = page.getByRole("button", { name: /Pressed/ });
    await trigger.focus();
    await page.evaluate(() => {
      const restore = () => window.show("Restored", { id: "mail", timeout: 500 });
      window.show("Archived", { id: "mail", action: { label: "Undo", onClick: restore } });
    });
    await expect(toasts(page)).toHaveCount(1);
    await page.keyboard.press("F6");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(toasts(page).getByRole("button", { name: "Undo" })).toBeFocused();
    if (by === "the app") {
      await page.evaluate(() => window.show("Restored", { id: "mail", timeout: 500 }));
    } else {
      await page.keyboard.press("Enter");
    }
    const restored = toasts(page).filter({ hasText: "Restored" });
    await expect(restored).toBeFocused();
    expect(await restored.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    // It waits while focus is in it, and goes once focus has left.
    await page.waitForTimeout(800);
    await expect(restored).toBeVisible();
    await page.keyboard.press("F6");
    await expect(trigger).toBeFocused();
    await expect(toasts(page)).toHaveCount(0);
  });
}

for (const [name, left] of [
  ["Undo", [3]],
  ["Close", []],
] as const) {
  test(`a double click on ${name} leaves the next toast alone`, async ({ page }) => {
    await open(page);
    await showUndos(page, 3);
    const button = await box(toasts(page).nth(0).getByRole("button", { name }));
    const at = [button.x + button.width / 2, button.y + button.height / 2] as const;
    await page.mouse.click(...at);
    await expect(toasts(page)).toHaveCount(2);
    // The next toast has moved to where the first one was.
    const next = await box(toasts(page).nth(0).getByRole("button", { name }));
    expect(next.y).toBeCloseTo(button.y, 0);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await page.waitForTimeout(300);
    await expect(toasts(page)).toHaveCount(2);
    expect(await undone(page)).toEqual(left);
    await page.mouse.click(...at);
    await expect(toasts(page)).toHaveCount(1);
  });
}

test("holding Enter on a toast's button presses nothing else", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: /Pressed/ });
  await trigger.focus();
  for (const name of ["Undo", "Close"]) {
    await showUndos(page, 1);
    await page.keyboard.press("F6");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    if (name === "Close") await page.keyboard.press("Tab");
    await expect(toasts(page).getByRole("button", { name })).toBeFocused();
    await page.keyboard.down("Enter");
    await expect(toasts(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
    // Playwright sends the presses after the first as repeats, as a held key does.
    for (let n = 0; n < 3; n++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    expect(await trigger.textContent()).toBe("Pressed 0 times");
  }
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("Pressed 1 times");
});

test("a held key repeats again once Enter on a toast's button is over", async ({ page }) => {
  await open(page);
  const field = page.getByRole("textbox");
  await page.evaluate(() => document.body.append(document.createElement("input")));
  await field.focus();
  await showUndos(page, 1);
  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(toasts(page).getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toasts(page)).toHaveCount(0);
  await expect(field).toBeFocused();
  // Playwright sends the presses after the first as repeats, as a held key does.
  for (let n = 0; n < 5; n++) await page.keyboard.down("a");
  await page.keyboard.up("a");
  await expect(field).toHaveValue("aaaaa");
});

test("an action that throws runs once and still closes its toast", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await page.evaluate(() => {
    window.show("Archived", {
      action: {
        label: "Undo",
        onClick() {
          throw new Error("boom");
        },
      },
    });
  });
  await toasts(page).getByRole("button", { name: "Undo" }).click();
  await expect(toasts(page)).toHaveCount(0);
  // The app still hears of it.
  expect(errors).toEqual(["boom"]);
});

test("toast.promise settles when the function that makes its message throws", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  const start = (outcome: "resolve" | "reject") =>
    page.evaluate((outcome) => {
      const message = () => {
        throw new Error(`no ${outcome} message`);
      };
      const save = new Promise((resolve, reject) => {
        Object.assign(window, { settle: outcome === "resolve" ? resolve : reject });
      });
      const messages = { loading: "Saving", success: message, error: message };
      window.show.promise(save, messages).catch(() => {});
    }, outcome);
  // The test settles the promise itself: the loading toast has to be seen first, however slow the page is.
  const settle = () => page.evaluate(() => (window as unknown as { settle: () => void }).settle());
  await start("reject");
  await expect(toasts(page)).toHaveText("Saving");
  await settle();
  await expect(toasts(page)).toHaveText("Error");
  await page.evaluate(() => window.show.dismiss());
  await expect(toasts(page)).toHaveCount(0);
  await start("resolve");
  await expect(toasts(page)).toHaveText("Saving");
  await settle();
  await expect(toasts(page)).toHaveCount(0);
  expect(errors).toEqual(["no reject message", "no resolve message"]);
});

test("the wheel over a toast scrolls the page", async ({ page }) => {
  await open(page);
  await showErrors(page, 1);
  await toasts(page).hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});

test("a long action label wraps inside its toast", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  const label =
    "Try the whole import again from the very beginning of the file, without its first row";
  await page.evaluate((label) => {
    window.show.error("Import failed", { action: { label, onClick() {} } });
  }, label);
  const button = toasts(page).getByRole("button", { name: label });
  const [inner, outer] = [await box(button), await box(toasts(page))];
  expect(inner.right).toBeLessThanOrEqual(outer.right - 16);
  expect(inner.bottom).toBeLessThanOrEqual(outer.bottom - 16);
  // Its text stays inside it.
  expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  expect(await button.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
});

test("the title is level with its icon and the close button", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.show.success("Saved", { timeout: 0 }));
  const middle = async (slot: string) => {
    const at = await box(toasts(page).locator(`[data-slot=${slot}]`));
    return at.y + at.height / 2;
  };
  const icon = await middle("toast-icon");
  expect(await middle("toast-title")).toBeCloseTo(icon, 1);
  expect(await middle("toast-close")).toBeCloseTo(icon, 1);
});

test("a loading toast's icon stands still for someone who asked for less motion", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    window.show.promise(new Promise(() => {}), { loading: "Uploading", success: "", error: "" });
  });
  const icon = page.locator("[data-slot=toast-spinner]");
  await expect(icon).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(icon).not.toHaveCSS("animation-name", "none");
});

test("a toast that takes focus shows the library's ring", async ({ page }) => {
  await open(page);
  await showErrors(page, 1);
  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await expect(toasts(page)).toBeFocused();
  const [ring, shadow] = await toasts(page).evaluate((el) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "var(--ring)";
    const color = getComputedStyle(probe).color;
    probe.remove();
    return [color, getComputedStyle(el).boxShadow];
  });
  expect(shadow).toContain(`${ring} 0px 0px 0px 3px`);
});

// F6 puts focus on the box round the toasts, which is as high as the screen and not drawn itself.
for (const forcedColors of ["none", "active"] as const) {
  test.describe(`forced colours: ${forcedColors}`, () => {
    test.use({ forcedColors });

    test("F6 marks every toast, and Tab only the one it moves to", async ({ page }) => {
      await open(page);
      await showErrors(page, 2);
      /** Whether each toast has a mark that can be seen, newest first. */
      const marked = () =>
        toasts(page).evaluateAll((found) =>
          found.map((el) => {
            const { boxShadow, outlineStyle, outlineColor } = getComputedStyle(el);
            return matchMedia("(forced-colors: active)").matches
              ? outlineStyle === "solid" && !/^rgba\(.*, 0\)$/.test(outlineColor)
              : / 0px 0px 0px 3px/.test(boxShadow);
          }),
        );
      expect(await marked()).toEqual([false, false]);
      await page.keyboard.press("F6");
      await expect(page.locator("[data-slot=toast-viewport]")).toBeFocused();
      expect(await marked()).toEqual([true, true]);
      await page.keyboard.press("Tab");
      await expect(toasts(page).first()).toBeFocused();
      expect(await marked()).toEqual([true, false]);
    });
  });
}

for (const position of ["top-right", "bottom-right"] as const) {
  test(`a toast's shadow falls under the one below it: ${position}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await open(page);
    await place(page, position);
    await showErrors(page, 3);
    for (let n = 0; n < 3; n++) {
      const face = await box(toasts(page).nth(n));
      // Beside the text, above and below the close button.
      const patch = (y: number) =>
        page.screenshot({ clip: { x: Math.round(face.right) - 30, y, width: 20, height: 4 } });
      const top = await patch(Math.ceil(face.y) + 3);
      const middle = await patch(Math.round(face.y + face.height / 2));
      expect(top.equals(middle), `toast ${n}`).toBe(true);
    }
  });
}

test.describe("a long message", () => {
  test.use({ viewport: { width: 375, height: 700 } });

  for (const [what, content] of [
    ["description", { title: "Import failed", description: long }],
    ["title", { title: long }],
  ] as const) {
    test(`scrolls inside its toast, beside its buttons: ${what}`, async ({ page }) => {
      await open(page);
      await page.evaluate(({ title, ...options }: { title: string; description?: string }) => {
        window.show.error(title, { ...options, action: { label: "Retry", onClick() {} } });
      }, content);
      const toast = toasts(page);
      await expectOnScreen(page, toast, "the toast");
      const text = toast.locator("[data-slot=toast-text]");
      const rest = () => text.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
      expect(await rest()).toBeGreaterThan(100);
      // Its scrollbar stands clear of the close button.
      const close = await box(toast.getByRole("button", { name: "Close" }));
      expect((await box(text)).right).toBeLessThan(close.x);
      // Its last line fades while there is more, but for its focus ring.
      const mask = () => text.evaluate((el) => getComputedStyle(el).maskImage);
      expect(await mask()).toContain("linear-gradient");
      // It joins the Tab order, so that the keyboard can scroll it.
      await page.keyboard.press("F6");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(text).toBeFocused();
      expect(await mask()).toBe("none");
      await page.keyboard.press("End");
      await expect.poll(rest).toBeLessThanOrEqual(1);
      // At its end, the last line is above the fade. End scrolls smoothly, and a pixel before the end
      // is still on the way there, so this waits for the line itself.
      const last = () =>
        text.evaluate((el) => {
          const line = document.createRange();
          line.selectNodeContents(el);
          return el.getBoundingClientRect().bottom - line.getBoundingClientRect().bottom;
        });
      await expect.poll(last).toBeGreaterThanOrEqual(32);
      for (const name of ["Retry", "Close"]) {
        await page.keyboard.press("Tab");
        await expect(toast.getByRole("button", { name })).toBeFocused();
        await expectOnScreen(page, toast.getByRole("button", { name }), name);
      }
    });
  }

  test("adds no stop to the Tab order when it fits", async ({ page }) => {
    await open(page);
    await showErrors(page, 1);
    await expect(toasts(page).locator("[data-slot=toast-text]")).toHaveAttribute("data-slot");
    await expect(toasts(page).locator("[data-slot=toast-text]")).not.toHaveAttribute("tabindex");
  });
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  /** One finger from `from`, by `by`, in steps of a frame each, as a person drags. */
  async function drag(page: Page, from: { x: number; y: number }, by: { x: number; y: number }) {
    const touch = await page.context().newCDPSession(page);
    const steps = 12;
    const at = (step: number) => [
      { x: from.x + (by.x * step) / steps, y: from.y + (by.y * step) / steps },
    ];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
    for (let step = 1; step <= steps; step++) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(step) });
      await page.waitForTimeout(16);
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    // No finger is back sooner. Chrome is still ending a scroll, and keeps a touch that comes now to itself.
    await page.waitForTimeout(100);
  }

  async function centre(locator: Locator) {
    const at = await box(locator);
    return { x: at.x + at.width / 2, y: at.y + at.height / 2 };
  }

  test("a toast is swiped away to its own side of the screen and no other", async ({ page }) => {
    await open(page);
    for (const [position, away] of [
      ["top-left", -120],
      ["top-right", 120],
      ["bottom-left", -120],
      ["bottom-right", 120],
    ] as const) {
      await place(page, position);
      await showErrors(page, 1);
      const middle = await centre(toasts(page).locator("[data-slot=toast-title]"));
      await drag(page, middle, { x: -away, y: 0 });
      // Let go, it comes back to its place.
      await expect(toasts(page), position).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
      await drag(page, middle, { x: away, y: 0 });
      await expect(toasts(page), position).toHaveCount(0);
    }
  });

  test("a drag up or down scrolls a stack that is taller than the screen", async ({ page }) => {
    await open(page);
    await showErrors(page, 3);
    const oldest = toasts(page).filter({ hasText: "Upload 1 failed" });
    expect((await box(oldest)).y).toBeLessThan(0);
    for (let turn = 0; turn < 3; turn++) {
      await drag(page, { x: 480, y: 120 }, { x: 0, y: 200 });
    }
    await expect.poll(async () => (await box(oldest)).y).toBeGreaterThanOrEqual(0);
    await expect(toasts(page)).toHaveCount(3);
  });

  test("a sideways swipe closes a toast in a stack that scrolls", async ({ page }) => {
    await open(page);
    await showErrors(page, 3);
    const newest = toasts(page).filter({ hasText: "Upload 3 failed" });
    await drag(page, await centre(newest.locator("[data-slot=toast-title]")), { x: 120, y: 0 });
    await expect(newest).toHaveCount(0);
    await expect(toasts(page)).toHaveCount(2);
  });

  test("a toast whose text scrolls is scrolled up and down, and swiped away", async ({ page }) => {
    await open(page);
    await page.evaluate((description) => {
      window.show("Import failed", { description, timeout: 0 });
    }, long);
    const text = toasts(page).locator("[data-slot=toast-text]");
    const middle = await centre(text);
    await drag(page, middle, { x: 0, y: -80 });
    await expect.poll(() => text.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
    // Down past its start: the toast must not go with the last of the drags.
    for (let turn = 0; turn < 4; turn++) await drag(page, middle, { x: 0, y: 60 });
    await expect.poll(() => text.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(toasts(page)).toHaveCount(1);
    await drag(page, middle, { x: 120, y: 0 });
    await expect(toasts(page)).toHaveCount(0);
  });

  test("a centred toast whose text scrolls is swiped away from the text's start", async ({
    page,
  }) => {
    await open(page);
    await place(page, "bottom-center");
    await page.evaluate((description) => {
      window.show("Import failed", { description, timeout: 0 });
    }, long);
    const text = toasts(page).locator("[data-slot=toast-text]");
    const middle = await centre(text);
    await drag(page, middle, { x: 0, y: -30 });
    await expect.poll(() => text.evaluate((el) => el.scrollTop)).toBeGreaterThan(5);
    await drag(page, middle, { x: 0, y: 60 });
    await expect.poll(() => text.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(toasts(page)).toHaveCount(1);
    await drag(page, middle, { x: 0, y: 90 });
    await expect(toasts(page)).toHaveCount(0);
  });

  test("a swipe down closes a toast with nothing to scroll", async ({ page }) => {
    await open(page);
    await place(page, "bottom-center");
    await showErrors(page, 1);
    await drag(page, await centre(toasts(page).locator("[data-slot=toast-title]")), {
      x: 0,
      y: 120,
    });
    await expect(toasts(page)).toHaveCount(0);
  });
});
