import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("signup-form");
const everywhere = { tag: "@engines" };

const input = (page: Page) => page.getByRole("textbox");
const button = (page: Page) => page.getByRole("button", { name: "Subscribe" });
const frame = (page: Page) => page.locator("[data-slot=input-group]");
const box = async (locator: ReturnType<Page["locator"]>) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};
const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((node, width) => {
    node.style.width = `${width}px`;
  }, width);

for (const [scene, height] of [
  ["Joined", 40],
  ["Large", 44],
] as const) {
  test(
    `${scene}: the button sits in the frame, 4px from its edge`,
    everywhere,
    async ({ page }) => {
      await open(page, scene);
      const outer = await box(frame(page));
      const inner = await box(button(page));
      expect(outer.height).toBeCloseTo(height, 0);
      expect(inner.y - outer.y).toBeCloseTo(4, 0);
      expect(outer.bottom - inner.bottom).toBeCloseTo(4, 0);
      expect(outer.right - inner.right).toBeCloseTo(4, 0);
      // What is typed ends before the button, however long it is.
      expect((await box(input(page))).right).toBeLessThanOrEqual(inner.x);
      // The frame lies under the button and doesn't take its presses.
      await button(page).click();
      await expect(input(page)).toHaveAccessibleDescription(/Enter your email address\./);
    },
  );
}

test("the ring goes round both while the field has the focus", async ({ page }) => {
  await open(page, "Joined");
  const ring = () => frame(page).evaluate((node) => getComputedStyle(node).boxShadow);
  const calm = await ring();
  await page.keyboard.press("Tab");
  await expect(input(page)).toBeFocused();
  await expect.poll(ring).not.toBe(calm);
  expect(await input(page).evaluate((node) => getComputedStyle(node).boxShadow)).toBe("none");
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  await expect.poll(ring).toBe(calm);
});

test("comes apart by the width of its own box, not of the window", everywhere, async ({ page }) => {
  await open(page, "Joined");
  await setWidth(page, 480);
  expect((await box(button(page))).y).toBeLessThan((await box(frame(page))).bottom);
  await setWidth(page, 300);
  const outer = await box(frame(page));
  const inner = await box(button(page));
  expect(inner.y).toBeGreaterThan(outer.bottom);
  expect(inner.width).toBeCloseTo(outer.width, 0);
  expect(inner.height).toBeCloseTo(40, 0);
  expect(outer.width).toBeCloseTo(300, 0);
});

test("nothing below it moves, whatever it has to say", everywhere, async ({ page }) => {
  await open(page, "Joined");
  const below = async () => (await box(page.getByTestId("below"))).y;
  const calm = await below();
  await button(page).click();
  await expect(page.getByText("Enter your email address.").first()).toBeVisible();
  expect(await below()).toBe(calm);
  await input(page).fill("no@example.com");
  await button(page).click();
  await expect(page.locator("[data-slot=field-error]")).toHaveText("This address can't get mail.");
  await expect(input(page)).toBeFocused();
  expect(await below()).toBe(calm);
  // Hidden while something is wrong, and there again after it.
  await expect(page.getByText("One letter a month.")).toBeHidden();
  await input(page).fill("off@example.com");
  await expect(page.getByText("One letter a month.")).toBeVisible();
  // So it is when no answer came, which isn't said of the address.
  await button(page).click();
  await expect(page.getByText("That didn't work.")).toBeVisible();
  await expect(page.getByText("One letter a month.")).toBeHidden();
  expect(await below()).toBe(calm);
  await input(page).fill("ines@example.com");
  await button(page).click();
  await expect(page.getByText("We've sent a link to")).toBeFocused();
  expect(await below()).toBe(calm);
  await expect(button(page)).toBeHidden();
});

test(
  "Change it brings the field back, and the next letter begins a new address",
  everywhere,
  async ({ page }) => {
    await open(page, "Joined");
    await input(page).fill("ines@example.com");
    await page.keyboard.press("Enter");
    await expect(page.getByText("We've sent a link to")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Change it" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveValue("ines@example.com");
    await page.keyboard.type("i");
    await expect(input(page)).toHaveValue("i");
  },
);

test("one line says what is wrong: first with the address, then with the box", async ({ page }) => {
  await open(page, "Consent");
  const errors = page.locator("[data-slot=field-error]");
  await button(page).click();
  await expect(errors).toHaveText(["Enter your email address.", "Tick the box to go on."]);
  await expect(errors.nth(0)).toBeVisible();
  await expect(errors.nth(1)).toBeHidden();
  const line = (await box(errors.nth(0))).y;
  await input(page).fill("ines@example.com");
  await expect(errors).toHaveText(["Tick the box to go on."]);
  await expect(errors).toBeVisible();
  expect((await box(errors)).y).toBeCloseTo(line, 0);
});

test(
  "a press on the link in the sentence leaves the box alone, one on the sentence ticks it",
  everywhere,
  async ({ page }) => {
    await open(page, "Consent");
    const tick = page.getByRole("checkbox");
    await page.getByRole("link", { name: "What we keep" }).click();
    expect(new URL(page.url()).hash).toBe("#privacy");
    await expect(tick).not.toBeChecked();
    await page.getByText("Write to me about new things.").click({ position: { x: 5, y: 5 } });
    await expect(tick).toBeChecked();
    await input(page).fill("ines@example.com");
    await input(page).press("Enter");
    await expect(page.locator("output")).toHaveText('{"email":"ines@example.com","consent":true}');
  },
);

test("posts without a script, with the field's own name", everywhere, async ({ page }) => {
  let body = "";
  await page.route("**/newsletter-post", (route) => {
    body = route.request().postData() ?? "";
    return route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Thanks</title>Thanks",
    });
  });
  await open(page, "Posting", { hydrate: "never" });
  // The browser itself holds back an empty form then.
  await button(page).click();
  await expect(input(page).first()).toBeFocused();
  expect(body).toBe("");
  await page.getByRole("textbox", { name: "Email address" }).fill("ines@example.com");
  await button(page).click();
  await expect(page).toHaveTitle("Thanks");
  expect(new URL(page.url()).search).toBe("");
  expect(new URLSearchParams(body).get("EMAIL")).toBe("ines@example.com");
});

test("keeps what was typed before React took over", everywhere, async ({ page }) => {
  await open(page, "Joined", { hydrate: 600 });
  await input(page).pressSequentially("ines@exam");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(input(page)).toHaveValue("ines@exam");
  await expect(input(page)).toBeFocused();
  await page.keyboard.type("ple.com");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText('{"email":"ines@example.com"}');
});

test("long words break, and nothing sticks out of a narrow box", async ({ page }) => {
  await open(page, "LongWords");
  for (const width of [600, 480, 380, 320, 280, 220]) {
    await setWidth(page, width);
    const room = await box(page.getByTestId("box"));
    const out = await page.getByTestId("box").evaluate((node, right) => {
      const parts = [...node.querySelectorAll("[data-slot]:not([data-slot=form-live-error])")];
      return parts
        .filter((part) => part.getBoundingClientRect().right > right + 0.5)
        .map((part) => part.getAttribute("data-slot"));
    }, room.right);
    expect(out, `${width}px`).toEqual([]);
    // There is always room for an address.
    expect((await box(input(page))).width, `${width}px`).toBeGreaterThan(100);
  }
});

test("isn't squeezed to nothing beside a title", async ({ page }) => {
  await open(page, "InARow");
  await page.getByTestId("row").evaluate((node) => {
    node.style.width = "max-content";
  });
  expect((await box(frame(page))).width).toBeGreaterThan(200);
});

test.describe("right to left", () => {
  test("the button is at the other end, and the address still reads from the left", async ({
    page,
  }) => {
    await open(page, "Joined", { dir: "rtl" });
    const outer = await box(frame(page));
    const inner = await box(button(page));
    expect(inner.x - outer.x).toBeCloseTo(4, 0);
    expect((await box(input(page))).x).toBeGreaterThanOrEqual(inner.right);
    await expect(input(page)).toHaveCSS("direction", "ltr");
    await expect(input(page)).toHaveCSS("text-align", "right");
  });
});

test(
  "a link in the note takes a press, though the place for answers lies over it",
  everywhere,
  async ({ page }) => {
    await open(page, "Links");
    await page.getByRole("link", { name: "What we keep" }).click({ timeout: 5000 });
    await expect(page).toHaveURL(/#kept$/);
    await page.getByRole("link", { name: "what you may ask" }).click({ timeout: 5000 });
    await expect(page).toHaveURL(/#asked$/);
  },
);

test.describe("with forced colours", () => {
  test.use({ forcedColors: "active" });

  test("frame and button each show their edge", async ({ page }) => {
    await open(page, "Joined");
    await expect(frame(page)).toHaveCSS("border-top-width", "1px");
    await expect(frame(page)).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(button(page)).toHaveCSS("border-top-width", "1px");
  });

  test("a link in the text shows its focus, also one of the library's", async ({ page }) => {
    await open(page, "Links");
    for (const name of ["What we keep", "what you may ask"]) {
      const link = page.getByRole("link", { name });
      await expect(link).toHaveCSS("outline-style", "none");
      await link.focus();
      await expect(link).toBeFocused();
      await expect(link).not.toHaveCSS("outline-style", "none");
      await expect(link).not.toHaveCSS("outline-width", "0px");
      await expect(link).not.toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
    }
  });
});
