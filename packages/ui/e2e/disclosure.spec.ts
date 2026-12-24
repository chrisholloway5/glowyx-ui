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
        await expect(field, id).toBeInViewport({ ratio: 1 });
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

/** How far `el` is from the panel around it, which clips there, at the side where it is nearest. */
const room = (el: Locator) =>
  el.evaluate((node) => {
    const panel = node.parentElement?.closest("[data-open]:is([data-slot$=-content])");
    if (!panel) throw new Error("No open panel around it");
    const [inner, outer] = [node.getBoundingClientRect(), panel.getBoundingClientRect()];
    return Math.min(
      inner.left - outer.left,
      outer.right - inner.right,
      inner.top - outer.top,
      outer.bottom - inner.bottom,
    );
  });

/** Clicks `trigger` and gives the height of `box` before, at the start, half way, at the end and after. */
async function motion(page: Page, trigger: Locator, box: Locator) {
  const height = () => box.evaluate((el) => el.getBoundingClientRect().height);
  const running = () => page.evaluate(() => document.getAnimations().length);
  const heights = [await height()];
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
      for (const animation of document.getAnimations()) animation.currentTime = currentTime;
    }, time);
    heights.push(await height());
  }
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.finish();
  });
  await expect(async () => expect(await running()).toBe(0)).toPass();
  heights.push(await height());
  return heights;
}

test.describe("the edges of a section", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  // A ring is 3px wide, and a Checkbox's stands 2px off it.
  test("leave room for a focus ring on every side", async ({ page }) => {
    await open(page);
    const accordion = page.getByTestId("edges-accordion");
    for (const name of ["Fields", "Nested", "Inner"]) {
      await accordion.getByRole("button", { name }).click();
    }
    const fields = [accordion.getByLabel("First"), accordion.getByLabel("Last")];
    for (const kind of ["goes", "stays"]) {
      const collapsible = page.getByTestId(`edges-collapsible-${kind}`);
      await collapsible.getByRole("button", { name: "More" }).click();
      fields.push(collapsible.getByLabel("First"), collapsible.getByLabel("Last"));
    }
    for (const field of fields) {
      await expect(async () => {
        expect(await room(field), `${field}`).toBeGreaterThanOrEqual(5);
      }).toPass({ timeout: 2000 });
    }
  });

  test("leave room between a trigger's text and its ring", async ({ page }) => {
    await open(page);
    const accordion = page.getByTestId("edges-accordion");
    const trigger = accordion.getByRole("button", { name: "Fields" });
    await page.keyboard.press("Tab");
    await trigger.focus();
    // The ring is 3px wide and inside the edge, where no parent can cut it.
    expect(await trigger.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("3px inset");
    const start = (await trigger.boundingBox())?.x ?? 0;
    expect((await textLeft(trigger)) - start).toBeGreaterThanOrEqual(6);
    // So the ring of a trigger in another section is whole too.
    await accordion.getByRole("button", { name: "Nested" }).click();
    const inner = accordion.getByRole("button", { name: "Inner" });
    await expect(async () => {
      expect(await room(inner)).toBeGreaterThanOrEqual(0);
    }).toPass({ timeout: 2000 });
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

  test("give way to the caller's own padding, on a 320px screen too", async ({ page }) => {
    await open(page);
    const padded = page.getByTestId("edges-padded");
    expect(await textLeft(padded.getByRole("button", { name: "Padded" }))).toBeCloseTo(16, 0);
    expect(await textLeft(padded.getByText("Answer"))).toBeCloseTo(16, 0);
    expect(await textLeft(padded.getByText("Content"))).toBeCloseTo(16, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("open and close without a jump", async ({ page }) => {
    await open(page);
    for (const [id, name] of [
      ["edges-accordion", "Fields"],
      ["edges-collapsible-goes", "More"],
      ["edges-collapsible-stays", "More"],
    ] as const) {
      const box = page.getByTestId(id);
      const trigger = box.getByRole("button", { name });
      const [closed = 0, start, half = 0, end, opened = 0] = await motion(page, trigger, box);
      expect(start, `${id} starts to open`).toBeCloseTo(closed, 0);
      expect(half, `${id} opens`).toBeGreaterThan(closed + 5);
      expect(half, `${id} opens`).toBeLessThan(opened);
      expect(end, `${id} has opened`).toBeCloseTo(opened, 0);
      const closing = await motion(page, trigger, box);
      expect(closing[1], `${id} starts to close`).toBeCloseTo(opened, 0);
      expect(closing[3], `${id} ends closing`).toBeCloseTo(closed, 0);
      expect(closing[4], `${id} has closed`).toBeCloseTo(closed, 0);
    }
  });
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
      expect(await looks("Off too")).toMatchObject({ color: colours.gray, opacity: "1" });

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
      // Inside the edge, as the ring is.
      expect(
        await trigger.evaluate((el) => {
          const { outlineStyle, outlineOffset } = getComputedStyle(el);
          return [outlineStyle, outlineOffset];
        }),
      ).toEqual(["solid", "-2px"]);
    });
  });
}
