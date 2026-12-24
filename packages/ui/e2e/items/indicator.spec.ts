import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/indicator.fixture");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return box;
};

test("a second digit moves nothing on the page", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Inbox" });
  const more = page.getByTestId("more");
  const before = [await boxOf(button), await boxOf(more)];
  await more.click();
  await expect(page.locator("[data-slot=indicator-mark]").first()).toHaveText("10");
  expect([await boxOf(button), await boxOf(more)]).toEqual(before);
});

test("a press on the mark reaches the button below", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const mark = await boxOf(page.getByTestId("inbox").locator("[data-slot=indicator-mark]"));
  const button = await boxOf(page.getByRole("button", { name: "Inbox" }));
  // A point of the mark that is over the button.
  await page.mouse.click(mark.x + 3, Math.max(button.y + 4, mark.y + mark.height - 4));
  await expect(page.locator("output")).toHaveText("1");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the mark is centred on the round edge at the end, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const face = await boxOf(page.getByTestId("face").locator("> span").first());
    const mark = await boxOf(page.getByTestId("face").locator("[data-slot=indicator-mark]"));
    const at = face.width * 0.14645;
    const x = mark.x + mark.width / 2;
    expect(dir === "ltr" ? face.x + face.width - x : x - face.x).toBeCloseTo(at, 0);
    expect(mark.y + mark.height / 2 - face.y).toBeCloseTo(at, 0);
  });
}

test("its label is a word of its own in the name of a link", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("link", { name: /^AS\s+online$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Inbox" })).toHaveAccessibleDescription(/9 unread/);
});
