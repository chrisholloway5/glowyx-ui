import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/spam-trap.fixture");
const everywhere = { tag: "@engines" };

test("takes no room in any layout, and nobody sees it", everywhere, async ({ page }) => {
  await open(page);
  for (const layout of ["grid", "column", "row", "scrolling"]) {
    const sizes = await Promise.all(
      ["with", "without"].map((name) =>
        page.getByTestId(`${layout}-${name}`).evaluate((form) => {
          const { width, height, top, left } = form.getBoundingClientRect();
          const input = form.querySelector("input[aria-label]")?.getBoundingClientRect();
          return {
            width,
            height,
            scrolls: form.scrollHeight,
            input: [(input?.left ?? 0) - left, (input?.top ?? 0) - top],
          };
        }),
      ),
    );
    expect(sizes[0], layout).toEqual(sizes[1]);
  }
  // Not even with a click at the corner it is in.
  const hit = await page.evaluate(
    () => !!document.elementFromPoint(0, 0)?.closest("[data-slot=spam-trap]"),
  );
  expect(hit).toBe(false);
});

test("Tab goes past it both ways", everywhere, async ({ page }) => {
  await open(page);
  const email = page.getByRole("textbox", { name: "Email" });
  await email.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(email).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("[data-slot=spam-trap]"))).toBe(
    null,
  );
});

test(
  "tells the time from the first key, however the form is sent",
  everywhere,
  async ({ page }) => {
    await open(page);
    const form = page.getByRole("form", { name: "Sending" });
    // Long enough on the page, and still too fast.
    await page.waitForTimeout(350);
    await form.evaluate((form: HTMLFormElement) => {
      (form.elements.namedItem("email") as HTMLInputElement).value = "a@example.com";
      form.querySelector("button")?.click();
    });
    await expect(form.locator("output")).toHaveText("suspect too-fast");

    await page.waitForTimeout(350);
    // A FormData alone, without the form being submitted.
    await form.getByRole("button", { name: "Send without submitting" }).click();
    await expect(form.locator("output")).toHaveText("human");

    await form.evaluate((form: HTMLFormElement) => {
      (form.elements.namedItem("more_details_2") as HTMLInputElement).value = "Buy now";
    });
    await form.getByRole("textbox", { name: "Email" }).press("Enter");
    await expect(form.locator("output")).toHaveText("suspect filled");
  },
);
