import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/payment-method-picker.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't there.");
  return found;
};

/** The words that a break cuts in two. */
const brokenWords = (text: Locator) =>
  text.evaluate((element) => {
    const broken: string[] = [];
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode as Text;
      for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        const tops = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
        if (tops.size > 1) broken.push(word);
      }
    }
    return broken;
  });

test("a provider's frame keeps what was typed while another method is chosen", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const number = page.frameLocator("iframe").getByLabel("Card number");
  await number.fill("4242 4242");
  await page.getByRole("textbox", { name: "Name on the card" }).fill("Ana");

  await page.getByRole("radio", { name: "Direct debit" }).click();
  await expect(page.getByRole("textbox", { name: "IBAN" })).toBeVisible();
  await expect(page.locator("iframe")).toBeHidden();
  await expect(page.getByLabel("Name on the card")).toBeDisabled();

  await page.getByRole("radio", { name: "Card", exact: true }).click();
  await expect(number).toBeVisible();
  await expect(number).toHaveValue("4242 4242");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toHaveText("way=card&holder=Ana");
});

test("only what is open is checked and sent", async ({ page }) => {
  await openPage(page);
  await page.getByRole("radio", { name: "Invoice" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toHaveText("way=invoice");
});

test("the arrow keys choose, and Tab goes on into what has opened", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const [card, bank] = [
    page.getByRole("radio", { name: "Card", exact: true }),
    page.getByRole("radio", { name: "Direct debit" }),
  ];
  await card.focus();
  await page.keyboard.press("ArrowDown");
  await expect(bank).toBeChecked();
  await expect(bank).toBeFocused();
  const field = page.getByRole("textbox", { name: "IBAN" });
  await expect(field).toBeEnabled();
  // Whether the panel above is still closing or not, no key gets there.
  await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Shift+Tab");
  await expect(bank).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(card).toBeChecked();
});

test("the pressed row stays in sight while the panel above it closes", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 420 });
  await openPage(page);
  const bank = page.getByRole("radio", { name: "Direct debit" });
  // The row stands at the top, and all that is above it is going to be gone.
  await bank.evaluate((radio) => {
    window.scrollBy(0, radio.getBoundingClientRect().top - 40);
  });
  await bank.click();
  await expect(page.locator("iframe")).toBeHidden();
  await expect(bank).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("textbox", { name: "IBAN" })).toBeInViewport({ ratio: 1 });
});

test("a press in an open panel leaves the focus alone", async ({ page }) => {
  await openPage(page);
  await page.getByRole("textbox", { name: "Name on the card" }).focus();
  await page.getByText("We take all cards.").click();
  await expect(page.getByRole("radio", { name: "Card", exact: true })).not.toBeFocused();
});

test("the menu of a method chooses nothing, and hands the focus on when it removes it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const saved = page.locator("#saved");
  await saved.getByRole("button", { name: "Options for Debit card, Ends in 4242" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Rename" }).waitFor();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Remove" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(saved.getByText("Ends in 4242")).toHaveCount(0);
  await expect(saved.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(saved.getByRole("radio").first()).toBeFocused();
});

test("the ground of a panel reaches the frame, and the frame lies over it", async ({ page }) => {
  await openPage(page);
  const row = page.locator("#pay [data-slot=choice-card]").first();
  const panel = page.locator("#pay [data-slot=payment-method-panel]").first();
  const [outer, inner] = [await box(row), await box(panel)];
  expect(inner.x).toBeCloseTo(outer.x + 1, 0);
  expect(inner.x + inner.width).toBeCloseTo(outer.x + outer.width - 1, 0);
  expect(inner.y + inner.height).toBeCloseTo(outer.y + outer.height - 1, 0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, { dir });
    for (const card of await page.locator("#narrow [data-slot=choice-card]").all()) {
      const outer = await box(card);
      expect(outer.width).toBeLessThanOrEqual(220);
      for (const part of await card.locator("bdi, span, div, button, fieldset").all()) {
        const inner = await part.boundingBox();
        // What only a screen reader reads is one pixel wide.
        if (!inner || inner.width <= 1) continue;
        expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
        expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
      }
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      }),
    ).toBe(0);
  });
}

test("in large text the name goes below its mark, and keeps its words whole", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 800 });
  await openPage(page);
  const marked = page.locator("#marked");
  const [mark, name] = [
    marked.locator("[data-slot=payment-method-mark]").first(),
    marked.getByText("Buy now, pay later"),
  ];
  const isBeside = async () => (await box(name)).x > (await box(mark)).x + 10;
  expect(await isBeside()).toBe(true);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  expect(await isBeside()).toBe(false);
  expect(await brokenWords(marked)).toEqual([]);
});
