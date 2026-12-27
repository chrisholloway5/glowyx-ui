import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("disclosure");

/** The names of the open sections in `form`. */
const openSections = (form: Locator) =>
  form.locator('button[aria-expanded="true"]:not([role])').allTextContents();

const order = (form: Locator) => form.getByRole("button", { name: "Order" }).click();

test.describe("an invalid field in a closed section", () => {
  test("opens the first section that has one, and takes the focus", async ({ page }) => {
    await open(page);
    for (const id of ["two", "linked"]) {
      const form = page.getByTestId(id);
      await order(form);
      await expect(form.getByLabel("Postcode"), id).toBeFocused();
      await expect(form.getByLabel("Postcode"), id).toBeVisible();
      expect(await openSections(form), id).toEqual(["Shipping"]);
      await form.getByLabel("Postcode").fill("1000");
      await order(form);
      await expect(form.getByLabel("Card"), id).toBeFocused();
      expect(await openSections(form), id).toEqual(["Billing"]);
    }
  });

  test("stays closed while a field before it is invalid", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("outside-first");
    await order(form);
    await expect(form.getByLabel("Email")).toBeFocused();
    expect(await openSections(form)).toEqual([]);
  });

  test("opens for Enter, and for a script's reportValidity() and requestSubmit()", async ({
    page,
  }) => {
    const form = page.getByTestId("two");
    for (const [name, send] of Object.entries({
      Enter: () => form.getByLabel("Email").press("Enter"),
      reportValidity: () => form.evaluate((el) => void (el as HTMLFormElement).reportValidity()),
      requestSubmit: () => form.evaluate((el) => void (el as HTMLFormElement).requestSubmit()),
    })) {
      await open(page);
      await send();
      await expect(form.getByLabel("Postcode"), name).toBeFocused();
      await expect(form.getByLabel("Postcode"), name).toBeVisible();
      expect(await openSections(form), name).toEqual(["Shipping"]);
    }
  });

  test("stays closed when a script only asks with checkValidity()", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await open(page);
    const form = page.getByTestId("asking");
    // It has asked once as it appeared, and asks again at each key.
    expect(await openSections(form)).toEqual(["You"]);
    await form.getByLabel("Name").focus();
    await page.keyboard.type("Ana Maria", { delay: 20 });
    await expect(form.getByLabel("Name")).toHaveValue("Ana Maria");
    await expect(form.getByLabel("Name")).toBeFocused();
    expect(await openSections(form)).toEqual(["You"]);
    const closed = form.locator("[data-slot=accordion-content][data-closed]");
    await expect(closed).toHaveAttribute("hidden", "until-found");
    expect(errors).toEqual([]);

    const kept = page.getByTestId("own-messages");
    expect(await kept.evaluate((el) => (el as HTMLFormElement).checkValidity())).toBe(false);
    await expect(kept.locator("[data-slot=collapsible-content]")).toHaveAttribute("hidden", "");
    expect(await openSections(kept)).toEqual([]);
  });

  test("opens when the form shows its own message in place of the browser's", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("own-messages");
    await order(form);
    await expect(form.getByText("Where to?")).toBeVisible();
    expect(await openSections(form)).toEqual(["Shipping"]);
  });

  test("opens in a shadow root", async ({ page }) => {
    await open(page);
    for (const id of ["shadow", "shadow-marked"]) {
      const form = page.getByTestId(id);
      await order(form);
      await expect(form.getByLabel("Postcode"), id).toBeFocused();
      expect(await openSections(form), id).toEqual(["Shipping"]);
    }
  });

  test("opens for a Checkbox and a Select, in a controlled accordion", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("controls");
    await order(form);
    await expect(form.getByRole("checkbox", { name: "Agree" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms"]);
    await form.getByRole("checkbox", { name: "Agree" }).click();
    await order(form);
    await expect(form.getByRole("combobox", { name: "Country" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Country"]);
  });

  test("opens in a Collapsible, and the caller hears the event too", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("collapsible");
    await order(form);
    await expect(form.getByLabel("Reference")).toBeFocused();
    await expect(form.getByText("the invalid event")).toBeVisible();
    expect(await openSections(form)).toEqual(["Kept"]);
    await form.getByLabel("Reference").fill("A1");
    await order(form);
    await expect(form.getByLabel("Note")).toBeFocused();
    expect(await openSections(form)).toEqual(["Kept", "Found"]);
  });

  test("opens every section around it", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("nested");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    expect(await openSections(form)).toEqual(["Delivery", "Shipping"]);
  });
});

// Base UI's Form turns the browser's own validation off, so no field gets an `invalid` event.
test.describe("an invalid field in a closed section of a Form", () => {
  test("opens the first section that has one, each time the form is sent", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("form");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    expect(await openSections(form)).toEqual(["Shipping"]);
    await form.getByRole("button", { name: "Shipping" }).click();
    await expect(form.getByLabel("Postcode")).toBeHidden();
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    await form.getByLabel("Postcode").fill("1000");
    await order(form);
    await expect(form.getByLabel("Card")).toBeFocused();
    expect(await openSections(form)).toEqual(["Billing"]);
  });

  test("opens for a Checkbox, a Radio Group and a validate function", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("form-controls");
    await order(form);
    await expect(form.getByRole("checkbox", { name: "Agree" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms"]);
    await form.getByRole("checkbox", { name: "Agree" }).click();
    await order(form);
    await expect(form.getByRole("radio", { name: "Pro" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms", "Plan"]);
    await page.keyboard.press("Space");
    await order(form);
    await expect(form.getByRole("textbox", { name: "Code" })).toBeFocused();
    await expect(form.getByText("Wrong code.")).toBeVisible();
  });

  test("opens when the server's answer marks it", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("form-server");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    await expect(form.getByText("We don't deliver there.")).toBeVisible();
  });

  for (const goesOn of ["types on", "goes to another field", "presses on the page"]) {
    test(`leaves the focus with a person who ${goesOn}`, async ({ page }) => {
      await open(page);
      const form = page.getByTestId("late");
      const [email, postcode] = [form.getByLabel("Email"), form.getByLabel("Postcode")];
      await email.fill("ana");
      if (goesOn === "types on") {
        await email.press("Enter");
        await page.keyboard.type("@example.com", { delay: 80 });
      } else {
        await order(form);
        if (goesOn === "goes to another field") await email.focus();
        else await form.getByText("Delivery").click();
      }
      await expect(postcode).toHaveAttribute("aria-invalid", "true");
      // The section opens all the same, for its message to be seen.
      await expect(postcode).toBeVisible();
      await expect(postcode).not.toBeFocused();
      if (goesOn !== "presses on the page") await expect(email).toBeFocused();
      if (goesOn === "types on") await expect(email).toHaveValue("ana@example.com");
    });
  }

  test("doesn't close the section the person is typing in", async ({ page }) => {
    for (const [id, sections] of [
      ["late", ["You"]],
      ["late-multiple", ["You", "Shipping"]],
    ] as const) {
      await open(page);
      const form = page.getByTestId(id);
      await form.getByLabel("Name").focus();
      await page.keyboard.type("Ana");
      await page.keyboard.press("Enter");
      await page.keyboard.type(" Maria Silva", { delay: 80 });
      await expect(form.locator('[aria-invalid="true"]')).toHaveCount(1);
      await expect(form.getByLabel("Name"), id).toHaveValue("Ana Maria Silva");
      await expect(form.getByLabel("Name"), id).toBeFocused();
      await expect(async () => {
        expect(await openSections(form), id).toEqual(sections);
      }).toPass({ timeout: 2000 });
    }
  });
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`below a long section that closes, motion: ${reducedMotion}`, () => {
    test.use({ viewport: { width: 375, height: 667 }, contextOptions: { reducedMotion } });

    test("the field that takes the focus is on the screen", async ({ page }) => {
      for (const id of ["tall", "tall-form"]) {
        await open(page);
        const form = page.getByTestId(id);
        await order(form);
        const field = form.getByLabel("Postcode");
        await expect(field, id).toBeFocused();
        await expect(form.getByText("Long"), id).toBeHidden();
        await page.waitForTimeout(100);
        // Pages scroll by whole pixels, and a field above which text stands begins between two of them.
        await expect(field, id).toBeInViewport({ ratio: 0.99 });
      }
    });
  });
}

/** The left edge of an element's text. */
const textLeft = (el: Locator) =>
  el.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().left;
  });

/** Whether the section around `el` has settled, and lets a focus ring out on every side. */
const unclipped = (el: Locator) =>
  el.evaluate((node) => {
    const panel = node.closest("[data-open]:is([data-slot$=-content])");
    if (!panel) throw new Error("No open panel around it");
    return panel.getAnimations().length === 0 && getComputedStyle(panel).overflow === "visible";
  });

/** The edges of the focus ring that a trigger draws round its text, inside and outside its line. */
const ring = (trigger: Locator) =>
  trigger.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el, "::before");
    if (style.outlineStyle !== "solid") throw new Error("No ring");
    const px = Number.parseFloat;
    const width = px(style.outlineWidth);
    const inner = {
      left: box.left + px(style.left) - px(style.outlineOffset),
      right: box.right - px(style.right) + px(style.outlineOffset),
      top: box.top + px(style.top) - px(style.outlineOffset),
      bottom: box.bottom - px(style.bottom) + px(style.outlineOffset),
    };
    return {
      width,
      inner,
      outer: {
        left: inner.left - width,
        right: inner.right + width,
        top: inner.top - width,
        bottom: inner.bottom + width,
      },
    };
  });

/**
 * Clicks `trigger` and gives a computed style of `box`, such as its height, before, at the start,
 * half way, at the end and after. A box that isn't in the page has none.
 */
async function motion(page: Page, trigger: Locator, box: Locator, property = "height") {
  const read = async () =>
    (await box.count())
      ? box.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property)
      : "";
  const running = () => page.evaluate(() => document.getAnimations().length);
  const values = [await read()];
  await page.evaluate(() => {
    document.addEventListener(
      "transitionrun",
      () => {
        for (const animation of document.getAnimations()) animation.pause();
      },
      true,
    );
  });
  await trigger.click();
  await expect(async () => expect(await running()).toBeGreaterThan(0)).toPass();
  for (const time of [0, 75, 149.9]) {
    await page.evaluate((currentTime) => {
      for (const animation of document.getAnimations()) {
        // The event that pauses them can come after this.
        animation.pause();
        animation.currentTime = currentTime;
      }
    }, time);
    values.push(await read());
  }
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.finish();
  });
  await expect(async () => expect(await running()).toBe(0)).toPass();
  values.push(await read());
  return values;
}

test.describe("the edges of a section", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test("cut no focus ring off, but clip while they move", async ({ page }) => {
    await open(page);
    const accordion = page.getByTestId("edges-accordion");
    for (const name of ["Fields", "Nested", "Inner"]) {
      await accordion.getByRole("button", { name }).click();
    }
    for (const control of [
      accordion.getByLabel("First"),
      accordion.getByRole("button", { name: "Inner" }),
    ]) {
      await expect(async () => expect(await unclipped(control)).toBe(true)).toPass({
        timeout: 2000,
      });
    }
    for (const kind of ["goes", "stays"]) {
      const collapsible = page.getByTestId(`edges-collapsible-${kind}`);
      const trigger = collapsible.getByRole("button", { name: "More" });
      const panel = collapsible.locator("[data-slot=collapsible-content]");
      const overflows = await motion(page, trigger, panel, "overflow");
      expect(overflows.slice(1), `${kind} opens`).toEqual([
        "hidden",
        "hidden",
        "hidden",
        "visible",
      ]);
      const closing = await motion(page, trigger, panel, "overflow");
      expect(closing.slice(0, 4), `${kind} closes`).toEqual([
        "visible",
        "hidden",
        "hidden",
        "hidden",
      ]);
    }
  });

  test("leave room between a trigger's ring and what is in it and below it", async ({ page }) => {
    await open(page);
    const accordion = page.getByTestId("edges-accordion");
    const trigger = accordion.getByRole("button", { name: "Fields" });
    await page.keyboard.press("Tab");
    await trigger.press("Enter");
    const first = accordion.getByLabel("First");
    await expect(async () => expect(await unclipped(first)).toBe(true)).toPass({ timeout: 2000 });
    const { width, inner, outer } = await ring(trigger);
    expect(width).toBe(3);
    expect((await textLeft(trigger)) - inner.left).toBeGreaterThanOrEqual(4);
    expect(((await first.boundingBox())?.y ?? 0) - outer.bottom).toBeGreaterThanOrEqual(3);
    const box = await trigger.boundingBox();
    expect(outer.top).toBeGreaterThanOrEqual(box?.y ?? 0);
  });

  test("don't move what is in it, on a page with a reset of its own", async ({ page }) => {
    await open(page, { host: "* { margin: 0; padding: 0; box-sizing: border-box }" });
    for (const [id, name] of [
      ["edges-accordion", "Fields"],
      ["edges-collapsible-goes", "More"],
      ["edges-collapsible-stays", "More"],
    ] as const) {
      const box = page.getByTestId(id);
      const trigger = box.getByRole("button", { name });
      await trigger.click();
      await expect(async () => {
        const [outer, button, first, last, line] = await Promise.all(
          [box, trigger, box.getByLabel("First"), box.getByLabel("Last"), box.locator("hr")].map(
            async (el) => (await el.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 },
          ),
        );
        if (!outer || !button || !first || !last || !line) throw new Error("Not drawn");
        expect(await textLeft(trigger), id).toBeCloseTo(outer.x, 0);
        expect([first.x, first.width], id).toEqual([outer.x, outer.width]);
        expect(first.y, id).toBeCloseTo(button.y + button.height, 0);
        // The accordion has 16px and a line under its text, and another section after it.
        if (id !== "edges-accordion") expect(line.y, id).toBeCloseTo(last.y + last.height, 0);
      }).toPass({ timeout: 2000 });
    }
  });

  test("add nothing to the caller's own spacing", async ({ page }) => {
    // What Tailwind makes of the caller's classes: styles.css has only those we use.
    const own = {
      "ps-4": "padding-inline-start: 16px",
      "pl-4": "padding-left: 16px",
      "px-4": "padding-inline: 16px",
      "p-4": "padding: 16px",
      "mx-4": "margin-inline: 16px",
      "mt-2": "margin-top: 8px",
      "my-2": "margin-block: 8px",
      "w-full": "width: 100%",
      "md\\:px-6": "padding-inline: 24px",
      border: "border: 1px solid",
    };
    const host = Object.entries(own).map(([name, rule]) => `.${name} { ${rule} }`);
    await open(page, { host: host.join("\n") });
    // Where the text starts and ends, from the edges of the box around it, and its gap from above.
    const room = async (box: Locator, name: string, from: string) => {
      const [outer, text, above] = await Promise.all([
        box.boundingBox(),
        box.getByText(name, { exact: true }).boundingBox(),
        box.getByRole("button", { name: from }).boundingBox(),
      ]);
      if (!outer || !text || !above) throw new Error("Not drawn");
      const end = outer.x + outer.width - text.x - text.width;
      return [text.x - outer.x, end, text.y - above.y - above.height].map(Math.round);
    };
    for (const [className, expected] of [
      ["", [0, 0, 0]],
      ["ps-4", [16, 0, 0]],
      ["pl-4", [16, 0, 0]],
      ["px-4", [16, 16, 0]],
      ["p-4", [16, 16, 16]],
      ["mx-4", [16, 16, 0]],
      ["mt-2", [0, 0, 8]],
      ["my-2", [0, 0, 8]],
      ["w-full", [0, 0, 0]],
      ["md:px-6", [24, 24, 0]],
      ["rounded-md border p-4", [17, 17, 17]],
    ] as const) {
      const box = page.getByTestId(`spacing ${className}`);
      const trigger = box.getByRole("button", { name: "Question" });
      expect(await room(box, "Content", "More"), `Collapsible, ${className}`).toEqual(expected);
      if (!className.startsWith("m") || className === "md:px-6") {
        expect(await room(box, "Answer", "Question"), `Accordion, ${className}`).toEqual(expected);
        const start = (await textLeft(trigger)) - ((await box.boundingBox())?.x ?? 0);
        expect(start, `trigger, ${className}`).toBeCloseTo(expected[0], 0);
      }
      // What comes after the panel starts where the panel ends.
      const panel = await box.locator("[data-slot=collapsible-content]").boundingBox();
      const line = await box.locator("hr").boundingBox();
      const gap = (line?.y ?? 0) - (panel?.y ?? 0) - (panel?.height ?? 0);
      expect(gap, `after, ${className}`).toBeCloseTo(className === "my-2" ? 8 : 0, 0);
    }
  });

  test("keep the ring inside a trigger with padding of its own, on a 320px screen too", async ({
    page,
  }) => {
    await open(page);
    const padded = page.getByTestId("edges-padded");
    const trigger = padded.getByRole("button", { name: "Padded" });
    await page.keyboard.press("Tab");
    await trigger.focus();
    const { inner, outer } = await ring(trigger);
    expect([outer.left, outer.right]).toEqual([0, 320]);
    expect((await textLeft(trigger)) - inner.left).toBeGreaterThanOrEqual(4);
    // With less room above and below, the ring still misses the text.
    for (const padding of ["0px", "4px", "8px"]) {
      await trigger.evaluate((el, value) => {
        el.style.paddingBlock = value;
      }, padding);
      const box = await trigger.boundingBox();
      const { inner: line } = await ring(trigger);
      expect(line.top, padding).toBeLessThanOrEqual((box?.y ?? 0) + Number.parseFloat(padding));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("don't make a box around them scroll sideways", async ({ page }) => {
    await open(page);
    await page.keyboard.press("Tab");
    for (const id of ["accordion", "collapsible"]) {
      const box = page.getByTestId(`scroller-${id}`);
      await box.getByRole("button").first().focus();
      const { client, scroll } = await box.evaluate((el) => ({
        client: el.clientWidth,
        scroll: el.scrollWidth,
      }));
      expect(scroll, id).toBe(client);
    }
  });

  test("leave a Collapsible's whole trigger to click on", async ({ page }) => {
    await open(page);
    const box = page.getByTestId("spacing ");
    const trigger = box.getByRole("button", { name: "More" });
    await trigger.click({ position: { x: 40, y: 31 } });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("open and close without a jump", async ({ page }) => {
    await open(page);
    const heights = async (trigger: Locator, box: Locator) =>
      (await motion(page, trigger, box)).map(Number.parseFloat);
    for (const [id, name] of [
      ["edges-accordion", "Fields"],
      ["edges-collapsible-goes", "More"],
      ["edges-collapsible-stays", "More"],
    ] as const) {
      const box = page.getByTestId(id);
      const trigger = box.getByRole("button", { name });
      const [closed = 0, start, half = 0, end, opened = 0] = await heights(trigger, box);
      expect(start, `${id} starts to open`).toBeCloseTo(closed, 0);
      expect(half, `${id} opens`).toBeGreaterThan(closed + 5);
      expect(half, `${id} opens`).toBeLessThan(opened);
      expect(end, `${id} has opened`).toBeCloseTo(opened, 0);
      const closing = await heights(trigger, box);
      expect(closing[1], `${id} starts to close`).toBeCloseTo(opened, 0);
      expect(closing[3], `${id} ends closing`).toBeCloseTo(closed, 0);
      expect(closing[4], `${id} has closed`).toBeCloseTo(closed, 0);
    }
  });
});

test("a disabled fieldset dims the triggers in it", async ({ page }) => {
  await open(page);
  const states = page.getByTestId("states");
  for (const name of ["Off", "Off too", "Off by fieldset", "Off by fieldset too"]) {
    const trigger = states.getByRole("button", { name, exact: true });
    await expect(trigger, name).toHaveCSS("opacity", "0.5");
    await expect(trigger, name).toHaveCSS("cursor", "not-allowed");
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in forced colours, ${colorScheme}`, () => {
    test.use({ forcedColors: "active", colorScheme, viewport: { width: 800, height: 600 } });

    test("an open section, a closed one and a disabled one look different", async ({ page }) => {
      await open(page);
      const states = page.getByTestId("states");
      const colours = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement("i"));
        const read = (name: string) => {
          probe.style.color = name;
          return getComputedStyle(probe).color;
        };
        return { gray: read("GrayText"), line: read("CanvasText") };
      });
      const looks = (name: string) =>
        states.getByRole("button", { name, exact: true }).evaluate((el) => {
          const icon = el.querySelector("svg") ?? el;
          const { color, opacity } = getComputedStyle(el);
          return {
            color,
            opacity,
            icon: getComputedStyle(icon).color,
            turn: getComputedStyle(icon).rotate,
          };
        });
      const [opened, closed] = [await looks("Open"), await looks("Closed")];
      expect(opened).toEqual({ ...closed, turn: "180deg" });
      expect(closed.turn).toBe("none");
      expect(closed.icon).toBe(closed.color);
      await states.getByRole("button", { name: "Closed" }).hover();
      expect(await looks("Closed")).toEqual(closed);
      expect(await looks("Off")).toEqual({
        color: colours.gray,
        opacity: "1",
        icon: colours.gray,
        turn: "none",
      });
      for (const name of ["Off too", "Off by fieldset", "Off by fieldset too"]) {
        expect(await looks(name), name).toMatchObject({ color: colours.gray, opacity: "1" });
      }

      const divider = await states
        .locator("[data-slot=accordion-item]")
        .first()
        .evaluate((el) => {
          const { borderBottomColor, borderBottomWidth } = getComputedStyle(el);
          return [borderBottomColor, borderBottomWidth];
        });
      expect(divider).toEqual([colours.line, "1px"]);

      const trigger = states.getByRole("button", { name: "Closed" });
      await page.keyboard.press("Tab");
      await trigger.focus();
      // The ring itself, off the text, and no second outline round it.
      const { width, inner } = await ring(trigger);
      expect(width).toBe(3);
      expect((await textLeft(trigger)) - inner.left).toBeGreaterThanOrEqual(4);
      expect(await trigger.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
    });
  });
}
