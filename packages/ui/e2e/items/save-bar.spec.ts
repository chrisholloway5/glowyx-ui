import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("save-bar");

const bar = (page: Page) => page.getByRole("region", { name: "Unsaved changes" });
const button = (page: Page, name: string) => bar(page).getByRole("button", { name });
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

/** An empty page at the address that a test goes to. */
const answer = (page: Page, url: string) =>
  page.route(url, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>Here" }),
  );

async function changeAll(page: Page) {
  await page.getByRole("switch").click();
  await page.getByRole("combobox", { name: "Plan" }).click();
  await page.getByRole("option", { name: "Large" }).click();
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("combobox", { name: "City" }).fill("Bas");
  await page.getByRole("option", { name: "Basel" }).click();
  await field(page, "Field 1").fill("x");
}

async function expectStart(page: Page) {
  await expect(page.getByRole("switch")).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Plan" })).toHaveText("Small");
  await expect(page.getByRole("slider")).toHaveValue("40");
  await expect(page.getByRole("combobox", { name: "City" })).toHaveValue("Bern");
  await expect(field(page, "Field 1")).toHaveValue("");
}

test("it counts every kind of control, and discards them all", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Sticky");
  await expect(bar(page)).toHaveCount(0);
  await changeAll(page);
  await expect(bar(page)).toContainText("5 unsaved changes");
  await button(page, "Discard").click();
  const question = page.getByRole("alertdialog", { name: "Discard your changes?" });
  await question.getByRole("button", { name: "Discard" }).click();
  await expect(bar(page)).toHaveCount(0);
  await expectStart(page);
});

test("discards to what was saved last, not to where the page began", async ({ page }) => {
  await open(page, "Sticky");
  await changeAll(page);
  await expect(bar(page)).toContainText("5 unsaved changes");
  await page.keyboard.press("Control+s");
  await expect(bar(page)).toContainText("Saved");
  await expect(bar(page)).toHaveCount(0);
  await page.getByRole("switch").click();
  await page.getByRole("combobox", { name: "Plan" }).click();
  await page.getByRole("option", { name: "Small" }).click();
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await field(page, "Field 1").fill("y");
  await expect(bar(page)).toContainText("4 unsaved changes");
  await button(page, "Discard").click();
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByRole("switch")).not.toBeChecked();
  await expect(page.getByRole("combobox", { name: "Plan" })).toHaveText("Large");
  await expect(page.getByRole("slider")).toHaveValue("41");
  await expect(page.getByRole("combobox", { name: "City" })).toHaveValue("Basel");
  await expect(field(page, "Field 1")).toHaveValue("x");
});

test("typing a value back takes it away, and it never takes the focus", async ({ page }) => {
  await open(page, "Sticky");
  await field(page, "Field 2").pressSequentially("ab");
  await expect(bar(page)).toContainText("1 unsaved change");
  await expect(field(page, "Field 2")).toBeFocused();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(bar(page)).toHaveCount(0);
});

test("Tab reaches it after the last field, and the focus goes back there", async ({ page }) => {
  await open(page, "Sticky");
  const last = field(page, "Field 14");
  await last.focus();
  await page.keyboard.type("x");
  await expect(bar(page)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await expect(button(page, "Discard")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Save")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Save")).toHaveAttribute("aria-busy", "true");
  await expect(last).toBeFocused();
  await expect(page.locator("output")).toHaveText("1");
});

for (const name of ["Sticky", "Edge", "Fixed"]) {
  test(`${name}: it stays in view, and doesn't cover the field in use`, async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 500 });
    await open(page, name);
    await field(page, "Field 1").fill("x");
    await expect(bar(page)).toBeInViewport({ ratio: 1 });
    for (let i = 2; i <= 14; i++) {
      await page.keyboard.press("Tab");
      const own = field(page, `Field ${i}`);
      await expect(own).toBeFocused();
      await expect
        .poll(async () => {
          const over = await bar(page).boundingBox();
          const at = await own.boundingBox();
          return (at?.y ?? 0) + (at?.height ?? 0) <= (over?.y ?? 0);
        })
        .toBe(true);
    }
  });
}

test("at the top it doesn't cover the field in use either", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 });
  await open(page, "Top");
  await field(page, "Field 14").fill("x");
  await expect(bar(page)).toBeInViewport({ ratio: 1 });
  const own = field(page, "Field 3");
  // Within the window, so that the browser sees no need to scroll, but behind the bar.
  await own.evaluate((element: HTMLElement) => {
    window.scrollBy(0, element.getBoundingClientRect().top - 24);
    element.focus();
  });
  await expect
    .poll(async () => {
      const over = await bar(page).boundingBox();
      const at = await own.boundingBox();
      return (at?.y ?? 0) >= (over?.y ?? 0) + (over?.height ?? 0);
    })
    .toBe(true);
});

test("with more buttons than fit side by side, all can be reached", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Crowded");
  for (const each of await bar(page).getByRole("button").all()) {
    await expect(each).toBeInViewport({ ratio: 1 });
  }
});

test("a link waits for an answer", async ({ page }) => {
  await open(page, "Sticky");
  await answer(page, "**/elsewhere");
  let asked = false;
  page.on("dialog", (dialog) => {
    asked = true;
    void dialog.accept();
  });
  await page.getByRole("combobox", { name: "Plan" }).click();
  await page.getByRole("option", { name: "Large" }).click();
  await field(page, "Field 1").fill("x");
  await expect(bar(page)).toBeVisible();
  const here = page.url();
  await page.getByRole("link", { name: "Elsewhere" }).click();
  const question = page.getByRole("alertdialog", { name: "Save before you leave?" });
  await question.getByRole("button", { name: "Keep editing" }).click();
  await expect(question).toHaveCount(0);
  expect(page.url()).toBe(here);
  await expect(field(page, "Field 1")).toHaveValue("x");
  await page.getByRole("link", { name: "Elsewhere" }).click();
  await question.getByRole("button", { name: "Discard" }).click();
  await page.waitForURL("**/elsewhere");
  // Once is enough: the browser doesn't ask as well.
  expect(asked).toBe(false);
});

test("a form that the browser sends isn't asked about", async ({ page }) => {
  await open(page, "Native");
  await answer(page, "**/sent?name=x");
  let asked = false;
  page.on("dialog", (dialog) => {
    asked = true;
    void dialog.accept();
  });
  await field(page, "Name").fill("x");
  await button(page, "Save").click();
  await page.waitForURL("**/sent?name=x");
  expect(asked).toBe(false);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 } });

  test("it fits, with buttons for a finger, and leaves the keyboard down", async ({ page }) => {
    await open(page, "Sticky");
    await page.getByRole("switch").tap();
    const at = await bar(page).boundingBox();
    expect(at?.x).toBeGreaterThanOrEqual(0);
    expect((at?.x ?? 0) + (at?.width ?? 0)).toBeLessThanOrEqual(320);
    for (const name of ["Discard", "Save"]) {
      expect((await button(page, name).boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await button(page, "Save").tap();
    await expect(page.locator("form")).toBeFocused();
    await expect(bar(page)).toHaveCount(0);
  });
});
