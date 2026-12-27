import { expect, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage } from "./page.js";

const { open } = itemPage("person-parts");

const part = (page: Page, card: string, slot: string) =>
  page.locator(
    `[data-testid=${card}] [data-slot=${slot}], [data-testid=${card}][data-slot=${slot}]`,
  );

const box = async (page: Page, card: string, slot: string) => {
  const found = await part(page, card, slot).first().boundingBox();
  if (!found) throw new Error(`${slot} of ${card} has no box`);
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

test("gives a flat photo, no photo and a drawing one box, and ends the cards of a row on one line", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Grid");
  const boxes = await Promise.all(
    ["photo", "none", "drawn"].map((card) => box(page, card, "person-media")),
  );
  for (const { y, width, height } of boxes) {
    expect(y).toBeCloseTo(boxes[0]?.y ?? 0, 0);
    expect(width).toBeCloseTo(224, 0);
    expect(height).toBeCloseTo(280, 0);
  }
  // What fills a box fills all of it.
  const photo = await part(page, "photo", "image-picture").boundingBox();
  expect(photo?.height).toBeCloseTo(280, 0);
  const drawn = await part(page, "drawn", "sample-portrait").boundingBox();
  expect(drawn?.height).toBeCloseTo(280, 0);
  // One role has three lines more than the others.
  const links = await Promise.all(
    ["photo", "none", "drawn"].map((card) => box(page, card, "person-links")),
  );
  expect(links[0]?.bottom).toBeCloseTo(links[1]?.bottom ?? 0, 0);
  expect(links[2]?.bottom).toBeCloseTo(links[1]?.bottom ?? 0, 0);
});

test("opens the page wherever the card is pressed, and a link where that is", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Grid");
  const media = await box(page, "photo", "person-media");
  await page.mouse.click(media.x + 20, media.y + 20);
  await expect(page).toHaveURL(/#ines$/);
  await page.getByRole("link", { name: "Write to Amara Osei" }).click();
  await expect(page).toHaveURL(/#mail-amara$/);
  await page.getByRole("link", { name: "Call Ines Farrow" }).first().click();
  await expect(page).toHaveURL(/#call-ines$/);
  const role = await box(page, "none", "person-role");
  await page.mouse.click(role.x + 5, role.y + 5);
  await expect(page).toHaveURL(/#amara$/);
});

test("goes through the name and then the links with Tab, and shows where the focus is", async ({
  page,
}) => {
  await open(page, "Grid");
  await page.keyboard.press("Tab");
  const card = page.getByTestId("photo");
  await expect(card.getByRole("link", { name: "Ines Farrow", exact: true })).toBeFocused();
  expect(await card.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Tab");
  await expect(card.getByRole("link", { name: "Write to Ines Farrow" })).toBeFocused();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Write to Ines Farrow");
});

test("keeps white words on a white photo at 4.5:1, however many there are", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Over");
  await expect(page.locator("[data-slot=image][data-status=loaded]")).toHaveCount(2);
  const words = page.locator(
    "[data-slot=person-name], [data-slot=person-role], [data-slot=person-text]",
  );
  for (const found of await contrastNextToText(page, words, [0]))
    expect(found).toBeGreaterThan(4.5);

  const [usual, media] = [
    await box(page, "usual", "person-card-text"),
    await box(page, "usual", "person-media"),
  ];
  expect(usual.bottom).toBeCloseTo(media.bottom, 0);
  expect(usual.height).toBeLessThan(media.height / 2);
  // The words that are higher than the picture's shape make the picture higher, and stay in it.
  const [long, grown] = [
    await box(page, "long", "person-card-text"),
    await box(page, "long", "person-media"),
  ];
  expect(long.height).toBeGreaterThan(200);
  expect(grown.height).toBeCloseTo(long.height, 0);
  expect(grown.y).toBeCloseTo(long.y, 0);
});

test("puts a small picture beside the words in a column, and a large one where there is room", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  const [narrow, narrowName] = [
    await box(page, "narrow", "person-media"),
    await box(page, "narrow", "person-name"),
  ];
  expect(narrow.width).toBeCloseTo(80, 0);
  expect(narrow.right).toBeLessThan(narrowName.x);
  // A name of forty letters breaks and doesn't push the card out of its column.
  expect(narrowName.right).toBeLessThanOrEqual(
    (await box(page, "narrow", "person-card")).right + 1,
  );
  expect((await box(page, "narrow", "person-card")).width).toBeCloseTo(224, 0);
  expect((await box(page, "wide", "person-media")).width).toBeCloseTo(192, 0);
  // In a row that sizes its children by what is in them, a card isn't crushed.
  expect((await box(page, "row", "person-media")).width).toBeCloseTo(40, 0);
  expect((await box(page, "row", "person-name")).height).toBeLessThan(24);
});

test("cuts a photo around its focal point", async ({ page }) => {
  await open(page, "Focal");
  await expect(page.locator("[data-slot=image][data-status=loaded]")).toHaveCount(2);
  const at = async (card: string) =>
    page.evaluate(
      async ([id]) => {
        const image = document.querySelector<HTMLImageElement>(`[data-testid=${id}] img`);
        if (!image) throw new Error("There is no photo");
        return getComputedStyle(image).objectPosition;
      },
      [card],
    );
  expect(await at("middle")).toBe("50% 50%");
  expect(await at("told")).toBe("0% 50%");
  // The red third is on the left of the photo, and only the one that asks for it shows it.
  const [told, middle] = [
    await box(page, "told", "person-media"),
    await box(page, "middle", "person-media"),
  ];
  const colours = async ({ x, y }: { x: number; y: number }) => {
    const shot = await page.screenshot({ clip: { x: x + 40, y: y + 80, width: 1, height: 1 } });
    return page.evaluate(async (bytes) => {
      const bitmap = await createImageBitmap(
        new Blob([new Uint8Array(bytes)], { type: "image/png" }),
      );
      const canvas = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
      const context = canvas.getContext("2d");
      context?.drawImage(bitmap, 0, 0);
      return Array.from(context?.getImageData(0, 0, 1, 1).data ?? []).slice(0, 3);
    }, Array.from(shot));
  };
  const [toldRed = 0, , toldBlue = 0] = await colours(told);
  expect(toldRed).toBeGreaterThan(toldBlue);
  const [middleRed = 0, , middleBlue = 0] = await colours(middle);
  expect(middleBlue).toBeGreaterThan(middleRed);
});

test("sizes the initials by their box, also in a tab that opens later", async ({ page }) => {
  await open(page, "InTab");
  await page.getByRole("tab", { name: "Team" }).click();
  const letters = page.getByText("SO", { exact: true });
  await expect(letters).toBeVisible();
  const size = await letters.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize),
  );
  expect(size).toBeGreaterThan(70);
  expect(size).toBeLessThan(97);
});

test("breaks a long address in a narrow column", async ({ page }) => {
  await open(page, "Written");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  const list = await page.getByRole("list").boundingBox();
  expect(list?.width).toBeLessThanOrEqual(180);
  for (const link of await page.getByRole("link").all())
    expect((await link.boundingBox())?.width).toBeLessThanOrEqual(180);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("has buttons of 44px, whose first icon stands under the name", async ({ page }) => {
    await open(page, "Beside");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const card = page.getByTestId("wide");
    const link = card.getByRole("link", { name: "Write to Ines Farrow" });
    const found = await link.boundingBox();
    expect(found?.width).toBe(44);
    expect(found?.height).toBe(44);
    const icon = await link.locator("svg").boundingBox();
    expect(icon?.x).toBeCloseTo((await box(page, "wide", "person-name")).x, 0);
  });
});
