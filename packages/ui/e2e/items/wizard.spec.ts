import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("wizard");
test.use({ viewport: { width: 700, height: 600 } });

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("heading", { level: 2 });
const answer = (page: Page, detail: unknown) =>
  page.evaluate((said) => {
    window.dispatchEvent(new CustomEvent("answer", { detail: said }));
  }, detail);

test("Enter in a field goes on, though the button stands outside of the step", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await page.getByLabel("Name").fill("Anna");
  await page.keyboard.press("Enter");
  // The second field is still empty.
  await expect(page.getByLabel("E-mail")).toBeFocused();
  await page.keyboard.type("anna@example.com");
  await page.getByLabel("Photo").setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: Buffer.from("x"),
  });
  await page.getByLabel("E-mail").press("Enter");
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
  await expect(title(page)).toBeFocused();
  await page.getByLabel("Street").fill("Main Street 1");
  await page.keyboard.press("Enter");
  await button(page, "Finish").click();
  await expect(page.locator("output")).toHaveText(
    '{"person":{"name":"Anna","email":"anna@example.com","photo":"me.png"},"address":{"street":"Main Street 1"},"check":{}}',
  );
});

test("a double click on Next checks only the step that people see", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await page.getByLabel("Name").fill("Anna");
  await page.getByLabel("E-mail").fill("anna@example.com");
  await button(page, "Next").dblclick();
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
  await expect(page.getByLabel("Street")).not.toHaveAttribute("aria-invalid");
});

test("a press before the scripts are there loses nothing", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain", { hydrate: "never" });
  const { href } = await page.evaluate(() => ({ href: location.href }));
  await page.getByLabel("Name").fill("Anna");
  await page.getByLabel("E-mail").fill("anna@example.com");
  await button(page, "Next").click();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Name")).toHaveValue("Anna");
  expect(page.url()).toBe(href);
});

test("what was typed before the scripts were there counts", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain", { hydrate: 1200 });
  await page.getByLabel("Name").fill("Anna");
  await page.getByLabel("E-mail").fill("anna@example.com");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  await button(page, "Next").click();
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
  await button(page, "Back").click();
  await expect(page.getByLabel("Name")).toHaveValue("Anna");
});

test("the title of the next step comes into view, clear of a header that stays", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Long");
  await page.getByLabel("Name").fill("Anna");
  await button(page, "Next").click();
  await expect(title(page)).toBeFocused();
  const top = () => title(page).evaluate((el) => el.getBoundingClientRect().top);
  await expect.poll(top).toBeGreaterThanOrEqual(60);
  expect(await top()).toBeLessThan(300);
  // In view already, it stays where it is.
  await page.evaluate(() => window.scrollTo(0, 0));
  const before = await page.evaluate(() => {
    const next = document.querySelector<HTMLElement>("[data-slot=wizard-back]");
    next?.click();
    return scrollY;
  });
  await expect(title(page)).toHaveText("Step 1 of 2: You");
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test("a choice in a list that opens elsewhere brings the step in at once", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Choices");
  await expect(button(page, "Finish")).toBeVisible();
  const list = page.getByRole("combobox", { name: "For whom?" });
  await list.click();
  await page.getByRole("option", { name: "For a company" }).click();
  await expect(title(page)).toHaveText("Step 1 of 2: Kind");
  await expect(button(page, "Next")).toBeVisible();
  await list.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "For a company" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option", { name: "For me" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Finish")).toBeVisible();
  await expect(title(page)).toHaveText("Kind");
});

test("the browser's Back goes one step back, and out of the page only from the first", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "History");
  await page.getByLabel("Name").fill("Anna");
  await page.getByLabel("E-mail").fill("anna@example.com");
  await button(page, "Next").click();
  await page.getByLabel("Street").fill("Main Street 1");
  await button(page, "Next").click();
  await expect(title(page)).toHaveText("Step 3 of 3: Check");
  await page.goBack();
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
  await expect(title(page)).toBeFocused();
  await expect(page.getByLabel("Street")).toHaveValue("Main Street 1");
  await button(page, "Back").click();
  await expect(title(page)).toHaveText("Step 1 of 3: You");
  await page.goForward();
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
});

test("while a check is under way Back still works, and a late answer changes nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Slow");
  await button(page, "Next").click();
  await page.getByLabel("Street").fill("Main Street 1");
  await button(page, "Next").click();
  await expect(button(page, "Next")).toHaveAttribute("aria-busy", "true");
  await button(page, "Back").click();
  await expect(title(page)).toHaveText("Step 1 of 3: You");
  await answer(page, undefined);
  await button(page, "Next").click();
  await expect(title(page)).toHaveText("Step 2 of 3: Address");
  await button(page, "Next").click();
  await answer(page, { street: "We don't know this street." });
  await expect(page.getByText("We don't know this street.")).toBeVisible();
  await expect(page.getByLabel("Street")).toBeFocused();
});

for (const width of [320, 1000]) {
  test(`nothing jumps when React wakes the page, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const scene of ["Plain", "Side"]) {
      const height = async (hydrate: "never" | "now") => {
        const wizard = await open(page, scene, { hydrate });
        return wizard.evaluate((el) => el.getBoundingClientRect().height);
      };
      expect(await height("now"), scene).toBe(await height("never"));
    }
  });
}

test("the progress at the side stays in view, and where there is no room it is a short one above", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  const wizard = await open(page, "Side");
  const progress = page.getByRole("navigation", { name: "Progress" });
  await expect(progress).toHaveCount(1);
  const field = page.getByLabel("Street");
  const at = async (part: typeof field) => (await part.boundingBox()) ?? { x: 0, y: 0, width: 0 };
  expect((await at(progress)).x + (await at(progress)).width).toBeLessThan((await at(field)).x);
  await page.setViewportSize({ width: 320, height: 600 });
  await expect(progress).toHaveCount(0);
  await expect(wizard.getByText("Step 2 of 3", { exact: false }).first()).toBeVisible();
  expect((await at(field)).x).toBeLessThan(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [320, 1000]) {
  test(`the buttons stand right below the step and its message, ${width} px wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "Tall");
    const next = page.getByRole("button", { name: "Next" });
    /** From the line above the buttons to them, or to the message. */
    const below = async (part: typeof next) => {
      const line = await page.locator("[data-slot=wizard-actions]").boundingBox();
      const box = await part.boundingBox();
      return (box?.y ?? 0) - (line?.y ?? 0);
    };
    expect(await below(next)).toBeLessThan(30);
    await next.click();
    const message = page.getByRole("alert");
    await expect(message).toBeVisible();
    expect(await below(message)).toBeLessThan(30);
    const { height = 0 } = (await message.boundingBox()) ?? {};
    expect((await below(next)) - (await below(message)) - height).toBeLessThan(20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("a step comes from the side people go to, and with reduced motion it doesn't move", async ({
  page,
}) => {
  const comes = async () => {
    // It takes 150 ms, and two frames can take longer than that on a busy computer.
    await page.addStyleTag({
      content: "[data-slot=wizard-step] { transition-duration: 60s !important }",
    });
    return page.evaluate(async () => {
      const [first] = document.querySelectorAll<HTMLElement>("[data-slot=wizard-step]");
      const next = document.querySelector<HTMLElement>("[data-slot=wizard-next]");
      if (!first || !next) throw new Error("It isn't there");
      next.click();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const step = document.querySelector("[data-slot=wizard-step][data-current]");
      return (step?.getAnimations() ?? []).map(
        (each) => (each.effect as KeyframeEffect).getKeyframes()[0]?.translate,
      );
    });
  };
  await open(page, "Slow");
  expect(await comes()).toContain("8px");
  await open(page, "Slow", { dir: "rtl" });
  expect(await comes()).toContain("-8px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Slow");
  expect(await comes()).toEqual([]);
});
