import { expect, type Locator, type Page, test } from "@playwright/test";
import { onReact18 } from "./react.ts";
import { fixture } from "./support.js";

const open = fixture("choices");

/** The label of every checkbox, radio and switch in `area` that shows as on. */
const shown = (area: Locator) =>
  area
    .locator("[role=checkbox], [role=radio], [role=switch]")
    .evaluateAll((controls) =>
      controls
        .filter((control) => control.getAttribute("aria-checked") === "true")
        .map((control) => control.getAttribute("aria-label") ?? "Switch in a field"),
    );

/** What the form sends now, as "name=value" pairs. */
const submitted = (page: Page, form: string) =>
  page.evaluate(
    (id) =>
      [...new FormData(document.getElementById(id) as HTMLFormElement)]
        .map(([name, value]) => `${name}=${value}`)
        .join(" "),
    form,
  );

/** Clicks every control, so that nothing is as it started. */
async function changeAll(area: Locator) {
  const names = ["Box on", "Box off", "Box owned", "Ham", "Kale", "Mon", "Tue"];
  for (const name of names) await area.getByRole("checkbox", { name, exact: true }).click();
  for (const name of ["Large", "Blue", "Plan B"]) await area.getByRole("radio", { name }).click();
  const switches = ["Switch on", "Switch off", "Switch owned", "Switch in a field"];
  for (const name of switches) await area.getByRole("switch", { name, exact: true }).click();
}

const changed = {
  shown: ["Box off", "Kale", "Tue", "Large", "Blue", "Plan B", "Switch off"],
  submitted: "box-off=on topping=kale day=tue size=l colour=blue plan=b switch-off=on",
};
// Uncontrolled controls are back at their defaults, controlled ones where their owner has them.
const reset = {
  shown: ["Box on", "Ham", "Tue", "Small", "Plan B", "Switch on", "Switch in a field"],
  submitted: "box-on=on topping=ham day=tue size=s plan=b switch-on=on switch-field=on",
};

for (const [name, form, area] of [
  ["around the controls", "inside", "inside"],
  ["linked by id", "linked", "outside"],
  ["whose reset the page keeps to itself", "stopped", "stopped"],
] as const) {
  test(`a reset button on a form ${name} leaves what shows and what is sent the same`, async ({
    page,
  }) => {
    await open(page);
    const controls = page.getByTestId(area);
    await changeAll(controls);
    expect(await shown(controls)).toEqual(changed.shown);
    expect((await submitted(page, form)).trim()).toContain(changed.submitted);

    await page.getByTestId(form).getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => shown(controls)).toEqual(reset.shown);
    expect((await submitted(page, form)).trim()).toContain(reset.submitted);
    await expect(controls.getByRole("checkbox", { name: "Box mixed" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
    await expect(controls.getByRole("checkbox", { name: "All toppings" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });
}

test("all the controls of a form start again in one step, however busy the page is", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("inside");
  await changeAll(form);
  await page.evaluate(() => {
    // Every new timer waits longer than the last, as if the page had work to do in between.
    const later = window.setTimeout.bind(window);
    let count = 0;
    window.setTimeout = ((run: () => void, delay = 0, ...rest: []) => {
      count += 1;
      return later(run, delay + count * 20, ...rest);
    }) as typeof window.setTimeout;
    window.steps = [];
    new MutationObserver(() => {
      window.steps.push(document.querySelectorAll("#inside [aria-checked=true]").length);
    }).observe(document.getElementById("inside") as HTMLElement, {
      subtree: true,
      attributeFilter: ["aria-checked"],
      childList: true,
    });
  });
  await form.getByRole("button", { name: "Reset" }).click();
  await expect.poll(() => shown(form)).toEqual(reset.shown);
  expect(await page.evaluate(() => new Set(window.steps).size)).toBe(1);
});

test("a reset that the page's onReset calls off changes nothing", async ({ page }) => {
  await open(page);
  const form = page.getByTestId("refused");
  await changeAll(form);
  await form.getByRole("button", { name: "Reset" }).click();
  // Long enough for a control that starts again to have done so.
  await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
  expect(await shown(form)).toEqual(changed.shown);
  expect(await submitted(page, "refused")).toBe(changed.submitted);
});

test("a form action sends what shows, save after save", async ({ page }) => {
  await open(page);
  const form = page.getByTestId("action");
  const save = form.getByRole("button", { name: "Save" });
  const saves = () => page.evaluate(() => window.saves);
  await changeAll(form);
  await save.click();
  await expect.poll(saves).toEqual([changed.submitted]);
  // React resets the form after the action.
  await expect.poll(() => shown(form)).toEqual(reset.shown);
  await save.click();
  await expect.poll(saves).toEqual([changed.submitted, reset.submitted]);
});

test("a setting that is turned off and saved as the new default stays off, save after save", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("settings");
  const save = form.getByRole("button", { name: "Save" });
  const saves = () => page.evaluate(() => window.saves);
  await form.getByRole("switch", { name: "Weekly" }).click();
  await form.getByRole("checkbox", { name: "News" }).click();
  await form.getByRole("checkbox", { name: "Offers" }).click();
  await form.getByRole("radio", { name: "Plan B" }).click();
  for (const count of [1, 2, 3]) {
    await save.click();
    await expect.poll(saves).toEqual(Array(count).fill("topic=offers plan=b"));
    await expect.poll(() => shown(form)).toEqual(["Offers", "Plan B"]);
  }
});

test("a reset leaves the focus where it was", async ({ page }) => {
  await open(page);
  const form = page.getByTestId("inside");
  const focused = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      return active?.getAttribute("aria-label") ?? active?.textContent;
    });
  for (const [role, name] of [
    ["checkbox", "Box off"],
    ["checkbox", "Kale"],
    ["radio", "Large"],
    ["switch", "Switch off"],
    ["textbox", "Note"],
  ] as const) {
    const control = form.getByRole(role, { name, exact: true });
    const before = await shown(form);
    await control.click();
    if (role !== "textbox") expect(await shown(form), name).not.toEqual(before);
    await page.evaluate(() => (document.getElementById("inside") as HTMLFormElement).reset());
    await expect.poll(() => shown(form), name).toEqual(before);
    expect(await focused(), name).toBe(name);
  }
  await form.getByRole("button", { name: "Reset" }).focus();
  await page.keyboard.press("Enter");
  expect(await focused()).toBe("Reset");
});

test("a save that resets the form and says so above it leaves the focus where it was", async ({
  page,
}) => {
  const focused = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      return active?.getAttribute("aria-label") ?? active?.textContent;
    });
  for (const [name, key] of [
    ["Send", "Enter"],
    ["Name", "Enter"],
    ["News", "Enter"],
  ] as const) {
    await open(page);
    const form = page.getByTestId("saved");
    await form.getByRole("checkbox", { name: "News" }).click();
    await form.getByRole("switch", { name: "Weekly" }).click();
    await form.locator(`[aria-label="${name}"], button:text-is("${name}")`).focus();
    await page.keyboard.press(key);
    await expect(form.getByRole("status")).toHaveText("Saved");
    await expect.poll(() => shown(form)).toEqual([]);
    expect(await focused(), name).toBe(name);
  }
});

/** What the page of the form "next" puts the focus on after a save. */
const nextControls = [
  "Email",
  "Which plan",
  "News",
  "Weekly",
  "Pro",
  "Seats",
  "Colour",
  "Trip",
  "Volume",
];

for (const next of nextControls) {
  test(`a page that puts the focus on ${next} after a save keeps it there`, async ({ page }) => {
    await open(page);
    const form = page.getByTestId("next");
    await form.evaluate((element, name) => element.setAttribute("data-next", name), next);
    for (const [saves, from] of [
      ["1", form.getByRole("button", { name: "Send" })],
      ["2", form.getByRole("textbox", { name: "City" })],
    ] as const) {
      await form.getByRole("switch", { name: "Weekly" }).click();
      await from.focus();
      await page.keyboard.press("Enter");
      await expect(form).toHaveAttribute("data-saves", saves);
      await expect.poll(() => shown(form)).toEqual([]);
      // Long enough for a control that starts again to have moved the focus.
      await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
      await expect(form.locator(`[aria-label="${next}"]`)).toBeFocused();
    }
  });
}

test("a page that moves the focus between the reset and React's next step keeps it there", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("next");
  for (const next of nextControls) {
    const control = form.locator(`[aria-label="${next}"]`);
    await form.getByRole("button", { name: "Send" }).focus();
    await control.evaluate(async (element) => {
      element.closest("form")?.reset();
      // The controls hear of the reset in a microtask, and React replaces them after the last one.
      for (let i = 0; i < 5; i += 1) await null;
      (element as HTMLElement).focus();
      if (!element.isConnected) throw new Error("React has replaced the control already");
    });
    // Long enough for a control that starts again to have moved the focus.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
    await expect(control, next).toBeFocused();
  }
});

test("a page that moves the focus in the same step as the reset keeps it there", async ({
  page,
}) => {
  for (const next of ["Name", "News", "Weekly"]) {
    await open(page);
    const form = page.getByTestId("saved");
    await form.evaluate((element, name) => element.setAttribute("data-next", name), next);
    await form.getByRole("textbox", { name: "Email" }).press("Enter");
    await expect(form.getByRole("status")).toHaveText("Saved");
    // Long enough for a control that starts again to have moved the focus.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
    await expect(form.locator(`[aria-label="${next}"]`)).toBeFocused();
  }
});

/** Answers everything `form` asks, and leaves the focus in the last answer. */
async function answerAll(form: Locator) {
  await form.getByRole("textbox").fill("ada@example.com");
  await form.getByRole("switch").click();
  for (const box of await form.getByRole("checkbox").all()) await box.click();
  for (const radio of await form.getByRole("radio").all()) await radio.click();
}

const errorsOf = (form: Locator) => form.locator("[data-slot=field-error]").allTextContents();
/** Long enough for a control that starts again to have done so. */
const settle = (page: Page) => page.evaluate(() => new Promise((done) => setTimeout(done, 200)));

for (const answered of [true, false]) {
  test(`a server's errors stay on controls that ${answered ? "had an answer" : "nobody touched"} when the action's reset follows them`, async ({
    page,
  }) => {
    test.skip(onReact18, "only React 19 starts a form again that the server has refused");
    await open(page);
    const form = page.getByTestId("rejected");
    if (answered) await answerAll(form);
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByText("Email is taken")).toBeVisible();
    await settle(page);
    const all = ["Plan is sold out", "Topics are closed", "Weekly is over", "Email is taken"];
    expect(await errorsOf(form)).toEqual(all);
    expect(await shown(form)).toEqual([]);
    await expect(form.getByRole("radio")).toBeFocused();

    // An answer takes the error with it, and a reset that brings none doesn't bring it back.
    await form.getByRole("radio").click();
    await form.getByRole("checkbox").click();
    await expect.poll(() => errorsOf(form)).toEqual(all.slice(2));
    await form.evaluate((element) => (element as HTMLFormElement).reset());
    await settle(page);
    expect(await shown(form)).toEqual([]);
    expect(await errorsOf(form)).toEqual(all.slice(2));
  });
}

test("a form that is saved and starts again shows no error until it is sent empty", async ({
  page,
}) => {
  await open(page);
  const form = page.getByTestId("accepted");
  for (const saves of ["1", "2"]) {
    await answerAll(form);
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form).toHaveAttribute("data-saves", saves);
    await settle(page);
    expect(await shown(form)).toEqual([]);
    expect(await errorsOf(form)).toEqual([]);
  }
  await answerAll(form);
  await form.getByRole("button", { name: "Reset" }).click();
  await settle(page);
  expect(await shown(form)).toEqual([]);
  expect(await errorsOf(form)).toEqual([]);

  await form.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => errorsOf(form)).toHaveLength(7);
  await expect(form).toHaveAttribute("data-saves", "2");
});

/** The control in one of the fixture's states, such as "checkbox-on-disabled". */
const control = (page: Page, state: string) =>
  page.getByTestId(state).locator("[role=checkbox], [role=radio], [role=switch]");

for (const [dir, where] of [
  ["ltr", "a left-to-right page"],
  ["rtl", "a right-to-left page"],
  ["ltr", "a left-to-right part of a right-to-left page"],
  ["rtl", "a right-to-left part of a left-to-right page"],
] as const) {
  test(`a switch keeps its thumb inside its track in ${where}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const part = where.includes("part");
    await open(page, { dir: part ? (dir === "ltr" ? "rtl" : "ltr") : dir });
    if (part) {
      for (const state of ["switch-off-plain", "switch-on-plain"]) {
        await page.getByTestId(state).evaluate((el, own) => el.setAttribute("dir", own), dir);
      }
    }
    const gaps = (state: string) =>
      control(page, state).evaluate((track) => {
        const outer = track.getBoundingClientRect();
        const thumb = (track.firstElementChild as HTMLElement).getBoundingClientRect();
        return [thumb.left - outer.left, outer.right - thumb.right];
      });
    // The thumb starts on the side where the line starts, and ends on the other.
    const [off, on] = [await gaps("switch-off-plain"), await gaps("switch-on-plain")];
    expect(dir === "ltr" ? off : off.reverse()).toEqual([2, 18]);
    expect(dir === "ltr" ? on : on.reverse()).toEqual([18, 2]);
  });
}

test("a checkbox stays square when the theme's corners are very round", async ({ page }) => {
  const corner = () =>
    control(page, "checkbox-off-plain").evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).borderTopLeftRadius),
    );
  await open(page);
  expect(await corner()).toBeCloseTo(16 / 3, 1);
  await open(page, { host: ":root { --radius: 2rem; }" });
  expect(await corner()).toBe(6);
});

/** Every control the fixture draws in each of its modes. */
const kinds = [
  "checkbox-off",
  "checkbox-on",
  "checkbox-mixed",
  "radio-off",
  "radio-on",
  "switch-off",
  "switch-on",
];

/** A picture of one of the fixture's states, to compare with another. */
const picture = async (page: Page, state: string) =>
  (await page.getByTestId(state).screenshot()).toString("base64");

/** The system colours that a page of this theme draws with, as computed styles give them. */
const systemColours = (page: Page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const colour = (name: string) => {
      probe.style.color = name;
      return getComputedStyle(probe).color;
    };
    const names = ["Canvas", "CanvasText", "ButtonText", "GrayText", "Highlight", "HighlightText"];
    const found = Object.fromEntries(names.map((name) => [name, colour(name)]));
    probe.remove();
    return found;
  });

/** What a control draws in: its fill, its border and what is inside it. */
const drawn = (page: Page, state: string) =>
  control(page, state).evaluate((el) => {
    const {
      backgroundColor: fill,
      borderTopColor,
      borderTopStyle,
      borderTopWidth,
    } = getComputedStyle(el);
    const inside = el.querySelector("svg, [data-slot=radio-group-dot], [data-slot=switch-thumb]");
    const mark = inside && getComputedStyle(inside);
    return {
      fill,
      border: `${borderTopWidth} ${borderTopStyle} ${borderTopColor}`,
      mark: inside?.localName === "svg" ? mark?.stroke : mark?.backgroundColor,
      opacity: getComputedStyle(el).opacity,
    };
  });

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in forced colours, ${colorScheme}`, () => {
    test.use({
      forcedColors: "active",
      colorScheme,
      reducedMotion: "reduce",
      viewport: { width: 1000, height: 700 },
    });

    test("no two states of a control look the same", async ({ page }) => {
      await open(page);
      const pictures = new Map<string, string>();
      for (const mode of ["plain", "disabled", "invalid"]) {
        for (const kind of kinds) {
          pictures.set(`${kind}-${mode}`, await picture(page, `${kind}-${mode}`));
        }
      }
      // Of one control: its own states, and the same state disabled or invalid.
      const states = [...pictures.keys()];
      for (const [i, a] of states.entries()) {
        for (const b of states.slice(i + 1)) {
          if (a.split("-")[0] !== b.split("-")[0]) continue;
          expect(pictures.get(a) === pictures.get(b), `${a} and ${b}`).toBe(false);
        }
      }
    });

    test("a control draws in the system's colours, filled only when it is on", async ({ page }) => {
      await open(page);
      const c = await systemColours(page);
      for (const kind of ["checkbox", "radio", "switch"]) {
        const thumb = kind === "switch";
        expect(await drawn(page, `${kind}-off-plain`), kind).toEqual({
          fill: c.Canvas,
          border: `1px solid ${c.CanvasText}`,
          mark: thumb ? c.ButtonText : undefined,
          opacity: "1",
        });
        expect(await drawn(page, `${kind}-on-plain`), kind).toEqual({
          fill: c.Highlight,
          border: `1px solid ${c.CanvasText}`,
          mark: c.HighlightText,
          opacity: "1",
        });
        expect(await drawn(page, `${kind}-off-disabled`), kind).toEqual({
          fill: c.Canvas,
          border: `1px solid ${c.GrayText}`,
          mark: thumb ? c.GrayText : undefined,
          opacity: "1",
        });
        expect(await drawn(page, `${kind}-on-disabled`), kind).toEqual({
          fill: c.GrayText,
          border: `1px solid ${c.GrayText}`,
          mark: c.Canvas,
          opacity: "1",
        });
        for (const state of ["off", "on"]) {
          expect((await drawn(page, `${kind}-${state}-invalid`)).border, kind).toBe(
            `2px dashed ${c.CanvasText}`,
          );
        }
      }
      expect(await drawn(page, "checkbox-mixed-plain")).toEqual(
        await drawn(page, "checkbox-on-plain"),
      );
      expect(await drawn(page, "checkbox-mixed-disabled")).toEqual(
        await drawn(page, "checkbox-on-disabled"),
      );
    });

    test("a control that is on still shows the focus", async ({ page }) => {
      await open(page);
      const { Highlight, CanvasText } = await systemColours(page);
      // Browsers differ in which of the two they outline with. The ring is a shadow: not drawn here.
      for (const kind of ["checkbox-off", "checkbox-on", "radio-on", "switch-off", "switch-on"]) {
        const target = control(page, `${kind}-plain`);
        const before = await picture(page, `${kind}-plain`);
        await page.keyboard.press("Shift");
        await target.focus();
        const outline = await target.evaluate((el) => {
          const s = getComputedStyle(el);
          return { width: s.outlineWidth, style: s.outlineStyle, colour: s.outlineColor };
        });
        expect(outline, kind).toMatchObject({ width: "2px", style: "solid" });
        expect([Highlight, CanvasText], kind).toContain(outline.colour);
        expect((await picture(page, `${kind}-plain`)) === before, kind).toBe(false);
      }
    });

    test("a bordered switch keeps its size, and its thumb in the middle", async ({ page }) => {
      await open(page);
      for (const [state, offset] of [
        ["switch-off-plain", 2],
        ["switch-on-plain", 18],
        ["switch-off-invalid", 2],
        ["switch-on-invalid", 18],
      ] as const) {
        const box = await control(page, state).evaluate((track) => {
          const outer = track.getBoundingClientRect();
          const thumb = (track.firstElementChild as HTMLElement).getBoundingClientRect();
          return [outer.width, outer.height, thumb.left - outer.left, thumb.top - outer.top];
        });
        expect(box, state).toEqual([40, 24, offset, 2]);
      }
    });
  });
}

test("a choice in a line of text moves nothing in it when it is made", async ({ page }) => {
  await open(page);
  const lines = page.getByTestId("lines");
  const tops = () =>
    lines
      .locator("[aria-checked], b")
      .evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().top));
  const before = await tops();
  expect(before).toHaveLength(6);
  for (const control of await lines.locator("[aria-checked]").all()) {
    await control.click();
    await expect(control).toHaveAttribute("aria-checked", "true");
  }
  expect(await tops()).toEqual(before);
});

test("what is on prints without background graphics too", async ({ page }) => {
  await open(page);
  for (const kind of kinds) {
    // The box and what is in it: a mark that prints on a fill that doesn't is white on white.
    const kept = await control(page, `${kind}-plain`).evaluate((el) =>
      [el, ...el.querySelectorAll("*")].map((part) =>
        getComputedStyle(part).getPropertyValue("-webkit-print-color-adjust"),
      ),
    );
    // An empty box prints as its outline: its fill, near black in the dark theme, would look filled in.
    const empty = kind === "checkbox-off" || kind === "radio-off";
    expect(new Set(kept), kind).toEqual(new Set([empty ? "economy" : "exact"]));
  }
});

test("an invalid control has the same edge on and off", async ({ page }) => {
  await open(page);
  const edge = (state: string) =>
    control(page, state).evaluate((el) => getComputedStyle(el).borderTopColor);
  const red = await edge("checkbox-off-invalid");
  expect(red).not.toBe(await edge("checkbox-off-plain"));
  for (const kind of kinds.slice(0, 5)) {
    expect(await edge(`${kind}-invalid`), kind).toBe(red);
  }
});

test("a read-only control offers nothing to press", async ({ page }) => {
  await open(page, { host: "main { cursor: pointer; }" });
  const cursor = (state: string) =>
    control(page, state).evaluate((el) => getComputedStyle(el).cursor);
  for (const kind of kinds) {
    expect(await cursor(`${kind}-plain`), kind).toBe("pointer");
    expect(await cursor(`${kind}-readonly`), kind).toBe("default");
    expect(await cursor(`${kind}-disabled`), kind).toBe("not-allowed");
    const target = control(page, `${kind}-readonly`);
    const look = () =>
      target.evaluate((el) => {
        const { backgroundColor, borderColor, boxShadow, opacity } = getComputedStyle(el);
        return { backgroundColor, borderColor, boxShadow, opacity };
      });
    const before = await look();
    expect(before.opacity, kind).toBe("1");
    await target.hover();
    expect(await look(), kind).toEqual(before);
  }
});
