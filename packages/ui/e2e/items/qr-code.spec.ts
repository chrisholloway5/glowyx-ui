import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./qr-code.fixture.js";

const open = fixture("../items/qr-code.fixture");
const text = "https://example.com/menu";

const read = (page: Page, picture: Buffer, type: string, level: "M" | "H") =>
  page.evaluate(([data, value, its]) => window.readCode(data, value, its), [
    `data:${type};base64,${picture.toString("base64")}`,
    text,
    level,
  ] as const);

for (const mode of ["light", "dark"]) {
  test(`shows every square in every shape at 160px, on a ${mode} page`, async ({ page }) => {
    await open(page);
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle("dark", dark),
      mode === "dark",
    );
    for (const shape of ["square", "rounded", "dots"]) {
      const plate = (kind: string) =>
        page.getByTestId(`${shape} ${kind}`).locator("[data-slot=qr-code-plate]");
      const plain = await read(page, await plate("plain").screenshot(), "image/png", "M");
      expect(plain, shape).toMatchObject({ wrong: 0, behind: 0, edge: 0 });
      const logo = await read(page, await plate("logo").screenshot(), "image/png", "H");
      expect(logo, shape).toMatchObject({ wrong: 0, edge: 0 });
      // Of the 7 by 7 squares behind the logo about half are read as something else.
      expect(logo.behind).toBeGreaterThan(5);
      expect(logo.behind).toBeLessThan(40);
    }
  });
}

test("saves a PNG and an SVG that show every square", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const [name, file, type] of [
    ["Save the PNG", "qr-code.png", "image/png"],
    ["Save the SVG", "qr-code.svg", "image/svg+xml"],
  ] as const) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(file);
    const content = await readFile(await download.path());
    expect(await read(page, content, type, "M")).toMatchObject({ wrong: 0, edge: 0 });
    if (type === "image/png") expect(content.readUInt32BE(16)).toBe(1024);
  }
});

test("gives the focus to the new code, and shows it there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const button = page
    .locator("[data-slot=qr-code-plate]:has([aria-label='Sign in'])")
    .getByRole("button", { name: "New code" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveCount(0);
  const code = page.getByRole("img", { name: "Sign in" });
  await expect(code).toBeFocused();
  await expect(code).not.toHaveCSS("box-shadow", "none");
});

test("cuts nothing off that stands on a small plate", async ({ page }) => {
  await open(page);
  const cut = await page.locator("[data-slot=qr-code-plate]").evaluateAll((plates) =>
    plates.flatMap((plate) => {
      const room = plate.getBoundingClientRect();
      return [...plate.querySelectorAll("p, button")]
        .filter((part) => {
          const range = document.createRange();
          range.selectNodeContents(part);
          return [part.getBoundingClientRect(), range.getBoundingClientRect()].some(
            (box) =>
              box.left < room.left - 0.5 ||
              box.right > room.right + 0.5 ||
              box.top < room.top - 0.5 ||
              box.bottom > room.bottom + 0.5,
          );
        })
        .map((part) => part.textContent);
    }),
  );
  expect(cut).toEqual([]);
  // As long as the words fit, it is a square.
  const box = await page
    .locator("[data-slot=qr-code-plate]:has([aria-label='Sign in'])")
    .boundingBox();
  expect(box?.height).toBe(box?.width);
});
