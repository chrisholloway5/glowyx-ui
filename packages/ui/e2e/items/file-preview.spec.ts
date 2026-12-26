import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("file-preview");

test("a page of HTML is read and not run, and scrolls by key in both directions", async ({
  page,
}) => {
  await open(page, "LongText");
  const text = page.getByRole("group", { name: "page.html" }).getByRole("group");
  await expect(text).toContainText('<script>window.ran = "html"</script>');
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Download page.html" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(text).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => text.evaluate((box) => box.scrollTop)).toBeGreaterThan(50);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => text.evaluate((box) => box.scrollLeft)).toBeGreaterThan(10);
  // What was left out is said below the text, in sight without scrolling.
  await expect(page.getByText("Only the first 20 kB are shown.").first()).toBeInViewport();
  expect(await page.evaluate(() => "ran" in window)).toBe(false);
});

test("a page that a stranger named report.pdf reaches the viewer as a PDF, though the server sends it as a page", {
  tag: "@engines",
}, async ({ page }) => {
  // Some browsers have no viewer when nobody sees them, and then the preview would ask for nothing.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "pdfViewerEnabled", { get: () => true });
  });
  let asked = 0;
  await page.route("**/files/report.pdf", (route) => {
    asked += 1;
    return route.fulfill({ contentType: "text/html", body: "<script>window.ran = true</script>" });
  });
  await open(page, "FalsePdf");
  // With its own address, or as a page, the browser would run it.
  const viewer = page.locator("object");
  await expect(viewer).toHaveAttribute("data", /^blob:/);
  expect(
    await viewer.evaluate(
      async (it: HTMLObjectElement) => (await (await fetch(it.data)).blob()).type,
    ),
  ).toBe("application/pdf");
  expect(asked).toBeGreaterThan(0);
});

test("nothing moves when the address comes, and a small picture stays small", async ({ page }) => {
  await open(page, "Late");
  const top = async () => (await page.getByTestId("after").boundingBox())?.y;
  const before = await top();
  await page.getByRole("button", { name: "Next" }).click();
  const picture = page.getByRole("img", { name: "bay.svg" });
  await expect(picture).toBeVisible();
  expect(await top()).toBe(before);
  expect(await picture.evaluate((img) => getComputedStyle(img).objectFit)).toBe("scale-down");
});

test("a long name in a narrow place keeps its ending in sight", async ({ page }) => {
  await open(page, "LongName");
  const root = page.getByRole("group", { name: /final\.pages$/ }).first();
  const box = await root.boundingBox();
  expect(box?.width).toBe(260);
  const halves = root.locator("[data-slot=truncate-halves]");
  expect(await halves.getAttribute("data-tail")).toContain(".pages");
  const download = await root.getByRole("link").first().boundingBox();
  expect((download?.x ?? 0) + (download?.width ?? 0)).toBeLessThan((box?.x ?? 0) + 260);
});

test("a file is saved under its name, and the focus goes back to the list from the dialog", async ({
  page,
}) => {
  await open(page, "InADialog");
  await page.getByRole("button", { name: "Drawings.zip" }).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Drawings.zip" });
  const saved = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download Drawings.zip" }).last().click();
  expect((await saved).suggestedFilename()).toBe("Drawings.zip");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Drawings.zip" })).toBeFocused();
});
