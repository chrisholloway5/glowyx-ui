import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sample-goods.fixture");

test("a photograph, a scene and a good take the same room", async ({ page }) => {
  await open(page);
  for (const box of ["free", "wide", "square", "tall"]) {
    for (const fit of ["cover", "contain"]) {
      const sizes = await Promise.all(
        ["photo", "scene", "good"].map((kind) =>
          page.getByTestId(`${kind}-${fit}-${box}`).evaluate((element) => {
            const { width, height } = (
              element.firstElementChild as Element
            ).getBoundingClientRect();
            return `${Math.round(width)} by ${Math.round(height)}`;
          }),
        ),
      );
      expect(new Set(sizes).size, `${fit} ${box}: ${sizes}`).toBe(1);
      if (box === "free") expect(sizes[0]).toBe("160 by 200");
    }
  }
});

test("a square crop keeps the whole good, and contain keeps it in any box", async ({ page }) => {
  await open(page);
  for (const name of ["good-cover-square", "good-contain-wide", "good-contain-tall"]) {
    // The drawing comes after the page.
    await expect(page.getByTestId(name).locator("path").first()).toBeAttached();
    const inside = await page.getByTestId(name).evaluate((box) => {
      const outer = box.getBoundingClientRect();
      const good = box.querySelector("[viewBox] > g:last-of-type")?.parentElement;
      const drawn = Array.from(good?.querySelectorAll("path") ?? [], (path) =>
        path.getBoundingClientRect(),
      );
      return (
        drawn.length > 0 &&
        drawn.every(
          ({ left, right, top, bottom }) =>
            left >= outer.left &&
            right <= outer.right &&
            top >= outer.top &&
            bottom <= outer.bottom,
        )
      );
    });
    expect(inside, name).toBe(true);
  }
});

test("still has its colours when the first of its kind is hidden", async ({ page }) => {
  await open(page);
  const fill = await page
    .getByTestId("good-cover-free")
    .locator("[fill^='url(']")
    .first()
    .evaluate((element) => {
      const id = /#([^)]+)\)/.exec(element.getAttribute("fill") ?? "")?.[1] ?? "";
      return element.closest("[data-good]")?.contains(document.getElementById(id));
    });
  expect(fill).toBe(true);
});

test("is a field with a diagonal in the wireframe mode", async ({ page }) => {
  await open(page);
  const good = page.locator(".wireframe [data-good=coat]");
  await expect(good.locator("[data-slot=sample-good-drawing]")).toBeHidden();
  await expect(good.locator("text")).toBeVisible();
  const usual = page.getByTestId("good-cover-free");
  await expect(usual.locator("[data-slot=sample-good-drawing]")).toBeVisible();
  await expect(usual.locator("text")).toBeHidden();
});
