import { expect, type Locator, type Page, test } from "@playwright/test";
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
    await control.click();
    await page.evaluate(() => (document.getElementById("inside") as HTMLFormElement).reset());
    await expect.poll(() => shown(form)).toContain("Box on");
    expect(await focused(), name).toBe(name);
  }
  await form.getByRole("button", { name: "Reset" }).focus();
  await page.keyboard.press("Enter");
  expect(await focused()).toBe("Reset");
});

/** The control in one of the fixture's states, such as "checkbox-on-disabled". */
const control = (page: Page, state: string) =>
  page.getByTestId(state).locator("[role=checkbox], [role=radio], [role=switch]");

for (const dir of ["ltr", "rtl"] as const) {
  test(`a switch keeps its thumb inside its track in ${dir}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, { dir });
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
