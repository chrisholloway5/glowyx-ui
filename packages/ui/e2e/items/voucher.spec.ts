import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/voucher.fixture");

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
};

test("what it is worth stands beside the rest, and above it where there is no room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await openPage(page);
  const offer = page.locator("#offer");
  const [stub, body] = [
    offer.locator("[data-slot=voucher-stub]"),
    offer.locator("[data-slot=voucher-body]"),
  ];
  const [left, right] = [await boxOf(stub), await boxOf(body)];
  expect(left.x + left.width).toBeCloseTo(right.x, 0);
  expect(left.height).toBeCloseTo(right.height, 0);

  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(async () => (await boxOf(stub)).width).toBeGreaterThan(200);
  const [above, below] = [await boxOf(stub), await boxOf(body)];
  expect(above.y + above.height).toBeCloseTo(below.y, 0);
  expect(above.width).toBeCloseTo(below.width, 0);
  // All words lie on the two surfaces.
  const title = await boxOf(offer.getByRole("heading"));
  expect(title.y).toBeGreaterThan(below.y);
});

test("with the keyboard: collects it, and goes on at the code", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Collect" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#offer")).toHaveAttribute("data-status", "collected");
  await expect(page.locator("#offer").getByRole("button", { name: "Copy the code" })).toBeFocused();
});

test("a long code breaks behind a dash and stays inside", async ({ page }) => {
  await openPage(page);
  const gift = page.locator("#gift");
  await gift.getByRole("button", { name: "Show the code" }).click();
  const text = gift.locator("[data-slot=voucher-code-text]");
  const lines = await text.evaluate((node) => {
    const found = new Map<number, string>();
    for (const child of node.childNodes) {
      if (!(child instanceof Text)) continue;
      const range = document.createRange();
      for (let at = 0; at < child.length; at++) {
        range.setStart(child, at);
        range.setEnd(child, at + 1);
        const top = Math.round(range.getBoundingClientRect().top);
        found.set(top, (found.get(top) ?? "") + child.data[at]);
      }
    }
    return [...found.values()];
  });
  expect(lines.length).toBeGreaterThan(1);
  for (const line of lines.slice(0, -1)) expect(line).toMatch(/-$/);
  const [outer, inner] = [
    await boxOf(gift),
    await boxOf(gift.locator("[data-slot=voucher-code-box]")),
  ];
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
});
