import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { compile } from "tailwindcss";
import { computedColor, fixture } from "./support.js";

const open = fixture("form");
const dist = join(import.meta.dirname, "..", "dist");
const tailwind = createRequire(import.meta.url).resolve("tailwindcss/index.css");

const errors = (form: Locator) => form.locator("[data-slot=field-error]");
const send = (form: Locator) => form.getByRole("button", { name: "Send" }).click();
const nameError = "Enter your name.";
const emailError = "Enter an email address.";

// What Field's page promises of each validationMode, in a plain form and in Form.
for (const mode of ["default", "onBlur", "onChange"]) {
  test(`in a plain form (${mode}), a required field left empty shows no error of ours`, async ({
    page,
  }) => {
    await open(page);
    const form = page.getByTestId(`plain-${mode}`);
    const name = form.getByRole("textbox", { name: "Name" });
    await name.focus();
    await page.keyboard.press("Tab");
    await send(form);
    // The browser stops the submit and puts the focus here, so it has had its say.
    await expect(name).toBeFocused();
    await expect(name).not.toHaveAttribute("aria-invalid");
    await expect(errors(form)).toHaveCount(0);
  });

  test(`in Form (${mode}), a submit shows every error and focuses the first`, async ({ page }) => {
    await open(page);
    const form = page.getByTestId(`form-${mode}`);
    const name = form.getByRole("textbox", { name: "Name" });
    await form.getByRole("textbox", { name: "Email" }).fill("nope");
    // Leave the field first: in onBlur its error comes now, and would move the button under a click.
    await page.keyboard.press("Tab");
    await send(form);
    await expect(errors(form)).toHaveText([nameError, emailError]);
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription(nameError);
    // Whatever the mode, a field is checked again at each change once it has been sent.
    await name.fill("Ada");
    await expect(errors(form)).toHaveText([emailError]);
  });

  test(`a wrong address (${mode}) shows when the mode says, in a plain form and in Form`, async ({
    page,
  }) => {
    await open(page);
    for (const kind of ["plain", "form"]) {
      const form = page.getByTestId(`${kind}-${mode}`);
      const email = form.getByRole("textbox", { name: "Email" });
      await email.pressSequentially("nope");
      await expect(errors(form), `${kind}, typed`).toHaveText(
        mode === "onChange" ? [emailError] : [],
      );
      await page.keyboard.press("Tab");
      await expect(form.getByRole("button", { name: "Send" })).toBeFocused();
      await expect(errors(form), `${kind}, left`).toHaveText(
        mode === "default" ? [] : [emailError],
      );
    }
  });
}

test("Enter in the first wrong field says its error, as the focus is there already", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("form-default");
  const spoken = form.locator("[aria-live=polite]");
  const name = form.getByRole("textbox", { name: "Name" });
  const email = form.getByRole("textbox", { name: "Email" });
  await name.press("Enter");
  await expect(name).toBeFocused();
  await expect(spoken).toHaveText(nameError);
  // From another field the focus moves, which reads the error by itself.
  await email.press("Enter");
  await expect(name).toBeFocused();
  await expect(spoken).toHaveText("");
  await page.waitForTimeout(300);
  await expect(spoken).toHaveText("");

  // The same for an error that comes back from a server.
  const action = page.getByTestId("action");
  const taken = action.getByRole("textbox", { name: "Email" });
  await taken.fill("ada@example.com");
  await taken.press("Enter");
  await expect(action.locator("[aria-live=polite]")).toHaveText("Taken already.");
  await expect(taken).toBeFocused();
});

test("space and lines between a Form's children leave out the one after the last", async ({
  page,
}) => {
  // What space-y-* and divide-y are in Tailwind 4.
  await open(page, {
    host: ".lines > :not(:last-child) { margin-block-end: 9px; border-block-end: 3px solid }",
  });
  const form = page.getByTestId("lines");
  await expect(form.locator("[data-slot=field]")).toHaveCSS("margin-bottom", "9px");
  await expect(form.getByRole("button")).toHaveCSS("margin-bottom", "0px");
  // Nor does the live region take any room: the form ends where its button does.
  const below = await form.evaluate((element) => {
    const button = element.querySelector("button") as Element;
    return element.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom;
  });
  expect(below).toBe(0);
});

test("Form shows the error of every kind of control and focuses the first", async ({ page }) => {
  await open(page);
  const form = page.getByTestId("every");
  await send(form);
  await expect(errors(form)).toHaveText([
    "Pick a fruit.",
    "Pick a city.",
    "Say how many.",
    "Choose a plan.",
    "Agree to the terms.",
  ]);
  const fruit = form.getByRole("combobox", { name: "Fruit" });
  await expect(fruit).toBeFocused();
  await expect(fruit).toHaveAccessibleDescription("Pick a fruit.");
  await expect(form).toHaveAttribute("data-values", "");

  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Fig" }).click();
  await form.getByRole("combobox", { name: "City" }).fill("Lis");
  await page.getByRole("option", { name: "Lisbon" }).click();
  await form.getByRole("textbox", { name: "Guests" }).fill("2");
  await form.getByRole("radio", { name: "Team" }).click();
  await form.getByRole("checkbox", { name: "I agree" }).click();
  await send(form);
  await expect(errors(form)).toHaveCount(0);
  expect(JSON.parse((await form.getAttribute("data-values")) ?? "")).toEqual({
    fruit: "fig",
    city: "Lisbon",
    guests: 2,
    plan: "team",
    terms: true,
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`FieldItem's description and error start under its label's text (${dir})`, async ({
    page,
  }) => {
    await open(page, { dir, host: ".flush { padding-inline-start: 0 }" });
    // How far the description's text starts from the label's text and from the item's own edge.
    const starts = (name: string) =>
      page.getByTestId(name).evaluate((item, rtl) => {
        const start = (rect: DOMRect) => (rtl ? -rect.right : rect.left);
        const textStart = (slot: string) => {
          const range = document.createRange();
          range.selectNodeContents(item.querySelector(`[data-slot=${slot}]`) as Element);
          return start(range.getBoundingClientRect());
        };
        const text = textStart("field-description");
        const label = item.querySelector("[data-slot=field-label] > span:last-child") as Element;
        return {
          fromLabel: Math.round(text - start(label.getBoundingClientRect())),
          fromItem: Math.round(text - start(item.getBoundingClientRect())),
          error: Math.round(textStart("field-error") - text),
        };
      }, dir === "rtl");
    expect(await starts("checkbox")).toEqual({ fromLabel: 0, fromItem: 24, error: 0 });
    expect(await starts("radio")).toEqual({ fromLabel: 0, fromItem: 24, error: 0 });
    expect(await starts("switch")).toEqual({ fromLabel: 0, fromItem: 48, error: 0 });
    // A class on the description or the error still wins.
    expect(await starts("caller")).toMatchObject({ fromItem: 0, error: 0 });
  });
}

test("a group's title is heavier than its options", async ({ page }) => {
  await open(page);
  const legend = page.locator("[data-slot=fieldset-legend]", { hasText: "Storage" });
  await expect(legend).toHaveCSS("font-weight", "600");
  await expect(page.getByTestId("radio").locator("label")).toHaveCSS("font-weight", "500");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("a word wider than the page breaks in every text part of a Field", async ({ page }) => {
    await open(page);
    const wide = await page.getByTestId("long").evaluate((group) => {
      const edge = group.getBoundingClientRect().right + 0.5;
      return [...group.querySelectorAll("[data-slot]")]
        .filter((part) => {
          const range = document.createRange();
          range.selectNodeContents(part);
          return range.getBoundingClientRect().right > edge;
        })
        .map((part) => part.getAttribute("data-slot"));
    });
    expect(wide).toEqual([]);
  });

  test("a label or legend beside its control keeps its word on one line", async ({ page }) => {
    // The first three have a class of Tailwind's, the others one of the page's own or a style.
    await open(page, { host: "[class*=flex-row], .settings { flex-direction: row }" });
    for (const word of ["Width", "Height", "Dimensions", "Depth", "Weight", "Volume"]) {
      const lines = await page.getByText(word, { exact: true }).evaluate((label) => {
        const range = document.createRange();
        range.selectNodeContents(label);
        return range.getClientRects().length;
      });
      expect(lines, word).toBe(1);
    }
    // A sentence still wraps between its words, and leaves the control its place.
    const past = await page.getByTestId("sentence").evaluate((field) => {
      const control = field.querySelector("[data-slot=switch]") as Element;
      return control.getBoundingClientRect().right - field.getBoundingClientRect().right;
    });
    expect(past).toBeLessThanOrEqual(0);
  });

  test("a checkbox and a radio stand on the first line of a long label", async ({ page }) => {
    await open(page);
    const offsets = await page.getByTestId("long-options").evaluate((field) =>
      [...field.querySelectorAll("label")].map((label) => {
        const box = (label.querySelector("[data-slot]") as Element).getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(label.querySelector("span:last-child") as Element);
        const [first, second] = range.getClientRects();
        const middle = (rect: DOMRect | undefined) => (rect ? rect.top + rect.height / 2 : 0);
        return { lines: second !== undefined, off: Math.abs(middle(box) - middle(first)) };
      }),
    );
    expect(offsets).toHaveLength(2);
    for (const { lines, off } of offsets) {
      expect(lines).toBe(true);
      expect(off).toBeLessThan(2);
    }
  });
});

/** Puts what Tailwind makes of the page's classes in the place of our prebuilt stylesheet. */
async function switchToTailwind(page: Page) {
  const { build } = await compile('@import "tailwindcss"; @import "glowyx-ui/theme.css";', {
    loadStylesheet: async (id, base) => {
      const file = id === "tailwindcss" ? tailwind : join(dist, id.replace("glowyx-ui/", ""));
      return { path: id, base, content: readFileSync(file, "utf8") };
    },
  });
  const classes = await page.evaluate(() =>
    [...document.querySelectorAll("[class]")].flatMap((element) => [...element.classList]),
  );
  await page.evaluate((css) => {
    const ours = document.querySelector("style");
    if (ours) ours.textContent = css;
  }, build(classes));
}

for (const route of ["styles.css", "Tailwind"]) {
  test(`with ${route}, a checkbox and a radio stand in the middle of a tall line, unless their own class moves them`, async ({
    page,
  }) => {
    await open(page, { host: route === "styles.css" ? ".lower { margin-top: 3px }" : "" });
    if (route === "Tailwind") await switchToTailwind(page);
    const controls = await page.getByTestId("tall-options").evaluate((options) =>
      [...options.querySelectorAll("label")].map((label) => {
        const box = (label.querySelector("[data-slot]") as Element).getBoundingClientRect();
        const line = (label.lastElementChild as Element).getBoundingClientRect();
        return { line: line.height, top: Math.round((box.top - line.top) * 10) / 10 };
      }),
    );
    // A 16px control in a line of 28px has 6px above it.
    expect(controls).toEqual([
      { line: 28, top: 6 },
      { line: 28, top: 6 },
      { line: 28, top: 3 },
    ]);
  });
}

test("an error is red, and the description above it is not", async ({ page }) => {
  await open(page);
  const item = page.getByTestId("checkbox");
  const red = await computedColor(page, "var(--destructive)");
  await expect(item.locator("[data-slot=field-error]")).toHaveCSS("color", red);
  await expect(item.locator("[data-slot=field-description]")).not.toHaveCSS("color", red);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("an error is heavier than the description above it", async ({ page }) => {
    await open(page);
    const item = page.getByTestId("checkbox");
    await expect(item.locator("[data-slot=field-error]")).toHaveCSS("font-weight", "600");
    await expect(item.locator("[data-slot=field-description]")).toHaveCSS("font-weight", "400");
  });
});

test("after a React action, the server's error has the focus and nothing typed is lost", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("action");
  const name = form.getByRole("textbox", { name: "Name" });
  const email = form.getByRole("textbox", { name: "Email" });
  await name.fill("Ada");
  await email.fill("ada@example.com");
  await send(form);
  await expect(errors(form)).toHaveText(["Taken already."]);
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription("Taken already.");
  await expect(email).toHaveValue("ada@example.com");
  await expect(name).toHaveValue("Ada");

  await email.fill("bob@example.com");
  await expect(errors(form)).toHaveCount(0);
  await send(form);
  await expect(form).toHaveAttribute("data-saved", "bob@example.com");
  await expect(name).toHaveValue("Ada");
  await expect(email).toHaveValue("bob@example.com");
});
