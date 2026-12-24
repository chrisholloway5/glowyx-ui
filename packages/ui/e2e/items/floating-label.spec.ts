import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/floating-label.fixture");

test.use({ contextOptions: { reducedMotion: "reduce" } });

const frame = (page: Page, label: string) =>
  page
    .locator("[data-slot=floating-label]")
    .filter({ has: page.locator("[data-slot=floating-label-text]", { hasText: label }) });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return { ...box, middle: box.y + box.height / 2, end: box.y + box.height };
}
const text = (page: Page, label: string) =>
  frame(page, label).locator("[data-slot=floating-label-text]");
/** How far the middle of the label is from the middle of the frame. */
async function offset(page: Page, label: string) {
  return (await boxOf(text(page, label))).middle - (await boxOf(frame(page, label))).middle;
}

for (const variant of ["inside", "border"]) {
  test(`the label rests in the middle and is up with the focus or a value, ${variant}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    const label = `Email ${variant}`;
    const input = page.getByRole("textbox", { name: label });
    const high = await boxOf(frame(page, label));
    // In the line the frame reaches 8px above it, for the upper half of the label.
    const rest = variant === "border" ? 4 : 0;
    expect(Math.abs((await offset(page, label)) - rest)).toBeLessThanOrEqual(1);

    // A press on the label itself is one on the input under it.
    const { x, middle } = await boxOf(text(page, label));
    await page.mouse.click(x + 5, middle);
    await expect(input).toBeFocused();
    await expect.poll(() => offset(page, label)).toBeLessThan(-8);
    await input.fill("ines@example.com");
    await input.blur();
    expect(await offset(page, label)).toBeLessThan(-8);
    // Nothing around it moves.
    expect(await boxOf(frame(page, label))).toEqual(high);

    await page.getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => offset(page, label)).toBeGreaterThan(-1.5);
  });

  test(`a long label ends in dots at rest and pushes the text down when it is up, ${variant}`, async ({
    page,
  }) => {
    await open(page);
    const label = `before you come ${variant}`;
    const before = await boxOf(frame(page, label));
    const input = frame(page, label).getByRole("textbox");
    await input.focus();
    await expect
      .poll(async () => (await boxOf(frame(page, label))).height)
      .toBeGreaterThan(before.height + 12);
    const [up, box, typed] = [
      await boxOf(text(page, label)),
      await boxOf(frame(page, label)),
      await boxOf(input),
    ];
    expect(up.end).toBeLessThanOrEqual(typed.y + 1);
    expect(up.x + up.width).toBeLessThanOrEqual(box.x + box.width);
  });
}

test("the gap in the line is as wide as the label", async ({ page }) => {
  await open(page);
  const label = "Filled border";
  const gap = await boxOf(frame(page, label).locator("legend"));
  const words = await boxOf(text(page, label));
  expect(gap.x).toBeLessThan(words.x);
  expect(gap.x + gap.width).toBeGreaterThan(words.x + words.width);
  expect(gap.width - words.width).toBeLessThan(12);
});

test("a password, a list and a text area rest and rise too", async ({ page }) => {
  await open(page);
  expect(Math.abs(await offset(page, "Password"))).toBeLessThanOrEqual(1);
  await page.getByLabel("Password", { exact: true }).fill("secret");
  await expect.poll(() => offset(page, "Password")).toBeLessThan(-8);

  expect(Math.abs(await offset(page, "Nights"))).toBeLessThanOrEqual(1);
  await page.getByRole("combobox", { name: "Nights" }).selectOption("1");
  await expect.poll(() => offset(page, "Nights")).toBeLessThan(-8);

  expect(Math.abs(await offset(page, "Room"))).toBeLessThanOrEqual(1);
  await page.getByRole("combobox", { name: "Room" }).click();
  await page.getByRole("option", { name: "Attic" }).click();
  await expect.poll(() => offset(page, "Room")).toBeLessThan(-8);

  // In a text area it rests on the first line, where the text will be.
  const note = await boxOf(frame(page, "Note inside"));
  expect((await boxOf(text(page, "Note inside"))).middle).toBeLessThan(note.middle);
});
