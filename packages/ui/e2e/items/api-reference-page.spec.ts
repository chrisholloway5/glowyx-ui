import { expect, type Locator, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "api-reference-page", show: "block" };
const country = "create-payment.body.customer.address.country";
const call = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const goTo = (page: Page, id: string) =>
  page.evaluate((hash) => {
    location.hash = hash;
  }, id);
const topOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  return box.y;
};
/** Where the header and the bar of a phone end. */
const barsEnd = (page: Page) =>
  page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
  );

for (const width of [390, 1440]) {
  test(`an address opens what is round its field and ends below the bars, at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    const field = page.locator(`[id="${country}"]`);
    await expect(field).toBeHidden();
    await goTo(page, country);
    await expect(field).toBeInViewport();
    await expect.poll(() => topOf(field)).toBeGreaterThanOrEqual((await barsEnd(page)) - 1);
    // A call too, and close below them.
    await goTo(page, "create-refund");
    const heading = page.getByRole("heading", { name: "Give money back" });
    await expect
      .poll(async () => (await topOf(heading)) - (await barsEnd(page)))
      .toBeGreaterThanOrEqual(0);
    expect((await topOf(heading)) - (await barsEnd(page))).toBeLessThan(60);
  });
}

test("a language is chosen for every call, and is there on the next visit", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPiece(page, show);
  await goTo(page, "create-refund");
  const tab = call(page, "Give money back").getByRole("tab", { name: "Python" });
  await expect(tab).toBeInViewport();
  const before = await topOf(tab);
  await tab.click();
  for (const name of ["Take a payment", "Add a listener"])
    await expect(call(page, name).getByText("import requests")).toBeVisible();
  // The calls above it have grown or shrunk, and what was pressed is still under the pointer.
  await expect.poll(async () => Math.abs((await topOf(tab)) - before)).toBeLessThan(2);
  await openPiece(page, show);
  await expect(call(page, "Read a refund").getByText("import requests")).toBeVisible();
});

test("the code stays beside a call that is higher, and scrolls by keys where it is higher itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPiece(page, show);
  await goTo(page, "create-payment.body.reference");
  const request = call(page, "Take a payment").getByText("Request", { exact: true });
  await expect(page.locator("[id='create-payment.body.reference']")).toBeInViewport();
  await expect(request).toBeInViewport();

  await page.setViewportSize({ width: 1440, height: 500 });
  const box = page.getByRole("group", { name: "Code: Take a payment" });
  await box.focus();
  await page.keyboard.press("End");
  await expect.poll(() => box.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
});

test("on a phone the bar says which call is in sight, and its list leads to another", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await goTo(page, "list-payments");
  const bar = page.getByRole("button", { name: "Calls: List payments" });
  await expect(bar).toBeVisible();
  // Going into the bar moves nothing.
  const before = await page.evaluate(() => scrollY);
  await bar.focus();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Calls" });
  await expect(sheet.getByRole("link", { name: /^List payments/ })).toBeFocused();
  await sheet.getByRole("link", { name: /^Read a refund/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("heading", { name: "Read a refund" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Calls: Read a refund" })).toBeVisible();
});

for (const dir of [undefined, "rtl"] as const) {
  test(`no name is too long for a phone, ${dir ?? "ltr"}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const long = "a_name_that_goes_on_and_on_until_nobody_reads_it_any_more";
    const deep = (level: number): object => ({
      name: `${long}_${level}`,
      type: "object",
      isRequired: true,
      ...(level < 3 && { fields: [deep(level + 1)] }),
    });
    const calls = [
      {
        id: "one",
        title: "Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenamt",
        method: "DELETE",
        path: `/${long}/{${long}}`,
        body: [deep(1)],
        answers: [{ status: 200, text: "Good." }],
      },
    ];
    await openPiece(page, show, {
      ...(dir && { dir }),
      props: { resources: [{ id: "all", title: "All", calls }] },
    });
    await goTo(page, `one.body.${long}_1.${long}_2.${long}_3`);
    await expect(page.locator("li:target")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("paths, names and values go from left to right in every language", async ({ page }) => {
  await openPiece(page, show, { dir: "rtl" });
  const payment = call(page, "Take a payment");
  const code = page.locator("code").or(payment.getByRole("link", { name: "amount", exact: true }));
  await expect(payment.getByText("/payments", { exact: true })).toBeVisible();
  const turned = await code.evaluateAll((all) =>
    all
      .filter((one) => getComputedStyle(one).direction !== "ltr")
      .map((one) => one.textContent?.slice(0, 40)),
  );
  expect(turned).toEqual([]);
});

test("on paper there is no list of calls, and every answer in black", async ({ page }) => {
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation", { name: "Calls" })).toBeHidden();
  const code = call(page, "Take a payment").getByText('"too_many_calls"');
  await expect(code).toBeVisible();
  await expect(code).toHaveCSS("color", "rgb(0, 0, 0)");
});

test("without scripts all calls are there, their fields unfold, and so are all answers", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  const payment = call(still, "Take a payment");
  await payment.getByText("3 fields of customer").click();
  await expect(payment.getByText("Gets the receipt.")).toBeVisible();
  await expect(payment.getByText("curl", { exact: true })).toBeVisible();
  await expect(payment.getByText('"too_many_calls"')).toBeVisible();
  await expect(payment.getByRole("tab")).toHaveCount(0);
  await expect(still.getByRole("link", { name: /^Take a listener away/ }).first()).toBeVisible();
  await still.context().close();
});
