import { rm, writeFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const piece = { id: "job-page", show: "block" };
/** One whose last day is long over. */
const over = {
  id: "gardener",
  title: "Gardener, from March",
  about: "You look after what we have planted.",
  where: "Ghent",
  hours: "30 a week",
  kind: "part-time",
  starts: "In March",
  pay: { min: 2900, max: 3300, currency: "EUR", per: "month" },
  posted: "2023-11-30",
  closes: "2024-01-31",
};
const send = (page: Page) => page.getByRole("button", { name: "Send the application" });
const applyLink = (page: Page) => page.getByRole("link", { name: "Apply", exact: true });

test("on a phone the button waits at the foot, leads to the form, and is gone there", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, piece);
  // What people came for is on the first screen.
  await expect(page.getByText("€2,900 – €3,300 a month, before tax").first()).toBeInViewport();
  await expect(applyLink(page)).toBeInViewport({ ratio: 1 });
  await page.getByRole("heading", { name: "What you get" }).scrollIntoViewIfNeeded();
  await expect(applyLink(page)).toBeInViewport({ ratio: 1 });
  // Its bar reaches from edge to edge, and the button ends where the text does.
  const bar = await page.locator("[data-slot=sticky-bar]").boundingBox();
  expect([bar?.x, bar?.width]).toEqual([0, 390]);
  const button = await applyLink(page).boundingBox();
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeCloseTo(390 - 16, 0);
  await applyLink(page).click();
  await expect(page.getByRole("heading", { name: "Apply here" })).toBeInViewport({ ratio: 1 });
  await expect(applyLink(page)).toBeHidden();
  await page.getByRole("textbox", { name: "Name" }).focus();
  await expect(applyLink(page)).toBeHidden();
});

test("on a wide page the button is on the first screen and goes along with the text", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, piece);
  await expect(applyLink(page)).toBeInViewport({ ratio: 1 });
  await page.getByRole("heading", { name: "What you get" }).scrollIntoViewIfNeeded();
  await expect(applyLink(page)).toBeInViewport({ ratio: 1 });
});

test("a draft survives a reload without the name and the address, and can be thrown away", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, piece);
  const wall = page.getByRole("textbox", { name: /still there/ });
  await page.getByRole("textbox", { name: "Name" }).fill("Ama");
  await wall.fill("A dry stone wall");
  await expect(page.getByText(/^Kept in this browser/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("You began an application here")).toBeVisible();
  await expect(wall).toHaveValue("");
  await page.getByRole("button", { name: "Go on with it" }).click();
  await expect(wall).toHaveValue("A dry stone wall");
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("");
  await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
  await page.reload();
  await page.getByRole("button", { name: "Begin anew" }).click();
  await page.reload();
  await expect(send(page)).toBeVisible();
  await expect(page.getByText("You began an application here")).toHaveCount(0);
});

test("a file that is too large is named and not taken, a fault keeps the one that was, and the answer says that nothing was sent", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, piece);
  const files = page.locator("input[type=file]");
  await files.setInputFiles([
    { name: "work.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") },
    { name: "film.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(10_500_000) },
  ]);
  await expect(page.getByText(/film\.pdf.*too large/)).toBeVisible();
  await page.getByRole("textbox", { name: "Name" }).fill("Ama");
  await page.getByRole("textbox", { name: "Email" }).fill("ama@gmial.com");
  await send(page).click();
  const faults = page.getByRole("group", { name: "Something is still missing" });
  await expect(faults).toBeInViewport();
  await expect(faults.getByRole("link")).toHaveCount(2);
  // Each says which question it is about.
  await expect(faults.getByRole("link").last()).toHaveText(
    "No answer yet: From when could you start?",
  );
  await expect(page.getByText("work.pdf", { exact: true })).toBeVisible();
  // An answer to this address would never arrive.
  await page.getByRole("button", { name: "Use ama@gmail.com" }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue("ama@gmail.com");
  await faults.getByRole("link").first().click();
  await expect(page.getByRole("textbox", { name: /still there/ })).toBeFocused();
  await page.keyboard.type("A wall");
  await page.getByRole("textbox", { name: /From when/ }).fill("March");
  await send(page).click();
  const answer = page.getByRole("heading", { name: "Nothing was sent. This is a sample" });
  await expect(answer).toBeInViewport();
  await expect(page.getByText("With it came: work.pdf")).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^You applied here on /)).toBeVisible();
});

test(
  "a file that is gone by the time it is sent is named, and nothing is sent without it",
  {
    tag: "@engines",
  },
  async ({ page }, info) => {
    const path = info.outputPath("work.pdf");
    await writeFile(path, "%PDF-1.4");
    await openPiece(page, piece);
    await page.locator("input[type=file]").setInputFiles(path);
    for (const [name, text] of [
      ["Name", "Ama"],
      ["Email", "ama@example.com"],
      [/still there/, "A wall"],
      [/From when/, "March"],
    ] as const)
      await page.getByRole("textbox", { name }).fill(text);
    await rm(path);
    await send(page).click();
    await expect(page.getByText(/One of your files can't be read any more/)).toBeVisible();
    await expect(page.getByText(/moved or changed since you chose it/).first()).toBeVisible();
    await page.getByRole("button", { name: "Remove work.pdf" }).click();
    await send(page).click();
    await expect(page.getByRole("heading", { name: /^Nothing was sent/ })).toBeVisible();
  },
);

test("without a connection nothing is lost, and the text can go by mail", {
  tag: "@engines",
}, async ({ page, context }) => {
  await openPiece(page, piece);
  await page.getByRole("textbox", { name: "Name" }).fill("Ama");
  await page.getByRole("textbox", { name: "Email" }).fill("ama@example.com");
  await page.getByRole("textbox", { name: /still there/ }).fill("A wall");
  await page.getByRole("textbox", { name: /From when/ }).fill("March");
  await context.setOffline(true);
  await expect(page.getByText(/^You're offline/).first()).toBeVisible();
  await send(page).click();
  await expect(page.getByText(/Your application wasn't sent/)).toBeVisible();
  await expect(page.getByRole("textbox", { name: /still there/ })).toHaveValue("A wall");
  await expect(page.locator("a[href*='A%20wall']")).toBeVisible();
  await context.setOffline(false);
});

test("a closed job has its text and no form, and the page is never wider than the window", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, piece, { props: { job: over } });
  await expect(page.getByRole("heading", { name: "This job is no longer free" })).toBeInViewport();
  await expect(page.getByRole("form")).toHaveCount(0);
  await expect(applyLink(page)).toHaveCount(0);
  await openPiece(page, piece);
  const wide: number[] = [];
  for (const width of [220, 320, 390, 600, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      wide.push(width);
  }
  expect(wide).toEqual([]);
});

// The address in its place stands in the server's HTML alone, where the unit test reads it.
test("without scripts there is no form that can't be sent, and all facts", {
  tag: "@engines",
}, async ({ page, browser }) => {
  await openPiece(page, piece);
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("heading", { name: "Apply here" })).toBeVisible();
  await expect(still.getByRole("textbox")).toHaveCount(0);
  await expect(still.getByText("€2,900 – €3,300 a month, before tax").first()).toBeVisible();
  await still.context().close();
});

test("prints on two sheets with the pay, the last day and the address, and without the form", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium makes a PDF");
  await openPiece(page, piece);
  const last = page.getByText("sillmoor.example/jobs/gardener");
  await last.evaluate((line) => line.style.setProperty("color", "#1001a0", "important"));
  const margin = { top: "15mm", right: "15mm", bottom: "15mm", left: "15mm" };
  for (const format of ["A4", "Letter"])
    expect(Math.max(...pagesWith(await page.pdf({ format, margin }), "#1001a0"))).toBeLessThan(3);
  await page.emulateMedia({ media: "print" });
  await expect(last).toBeVisible();
  await expect(page.getByText("€2,900 – €3,300 a month, before tax").first()).toBeVisible();
  await expect(page.getByText("maud@sillmoor.example").first()).toBeVisible();
  await expect(send(page)).toBeHidden();
  await expect(applyLink(page)).toBeHidden();
});
