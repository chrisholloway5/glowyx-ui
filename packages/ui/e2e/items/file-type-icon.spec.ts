import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/file-type-icon.fixture");

test("the widest endings stay on their sheet and their tile", async ({ page }) => {
  await open(page);
  const room = await page.locator("[data-slot=file-type-icon-extension]").evaluateAll((all) =>
    all.map((letters) => {
      const svg = letters.closest("svg");
      const under =
        svg?.querySelector("[data-slot=file-type-icon-band]") ??
        svg?.querySelector("[data-slot=file-type-icon-paper]");
      const band = under?.getBoundingClientRect();
      const text = letters.getBoundingClientRect();
      return {
        text: letters.textContent,
        left: Math.round(text.left - (band?.left ?? 0)),
        right: Math.round((band?.right ?? 0) - text.right),
      };
    }),
  );
  expect(room).toHaveLength(12);
  for (const { text, left, right } of room) {
    expect(left, text ?? "").toBeGreaterThanOrEqual(1);
    expect(right, text ?? "").toBeGreaterThanOrEqual(1);
  }
});
