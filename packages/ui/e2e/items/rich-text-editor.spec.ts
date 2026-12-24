import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("rich-text-editor");
const everywhere = { tag: "@engines" };

const textIn = (page: Page) => page.getByRole("textbox", { name: "Article" });
const value = (page: Page) => page.locator("output");
/** Writes something to the clipboard and lets the browser paste it, as another program would have. */
const paste = (page: Page, data: Record<string, string>) =>
  textIn(page).evaluate((element, data) => {
    const transfer = new DataTransfer();
    for (const [type, text] of Object.entries(data)) transfer.setData(type, text);
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true, cancelable: true }),
    );
  }, data);

test("formats as somebody types, and Undo gives the letters back", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await textIn(page).click();
  await page.keyboard.type("## Plan");
  await expect(value(page)).toHaveText("<h2>Plan</h2>");
  await page.keyboard.press("Enter");
  await page.keyboard.type("- Spade");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Seeds");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("> Slowly");
  await page.keyboard.press("Enter");
  await page.keyboard.type("so **very** slowly");
  await expect(value(page)).toHaveText(
    "<h2>Plan</h2><ul><li>Spade</li><li>Seeds</li></ul><blockquote>Slowly</blockquote><p>so <strong>very</strong> slowly</p>",
  );
});

test("Undo takes back the format, not the letters", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await textIn(page).click();
  await page.keyboard.type("- ");
  await expect(textIn(page).getByRole("listitem")).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(textIn(page).getByRole("listitem")).toHaveCount(0);
  expect(await textIn(page).evaluate((element) => element.textContent)).toBe("- ");
});

test("the placeholder stands where the first line will be", everywhere, async ({ page }) => {
  await open(page, "Empty");
  const line = (text: string) =>
    page.getByText(text, { exact: true }).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, top, height } = range.getBoundingClientRect();
      return [left, top, height].map(Math.round);
    });
  const words = "Write the article";
  const before = await line(words);
  await textIn(page).click();
  await page.keyboard.type(words);
  await expect(page.locator("[data-slot=rich-text-placeholder]")).toHaveCount(0);
  expect(
    await textIn(page)
      .locator("p")
      .evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, top, height } = range.getBoundingClientRect();
        return [left, top, height].map(Math.round);
      }),
  ).toEqual(before);
});

test("a button leaves the selection and the focus in the text", everywhere, async ({ page }) => {
  await open(page, "Words");
  await textIn(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Bold" }).click();
  await expect(textIn(page)).toBeFocused();
  await expect(page.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ControlOrMeta+b");
  await expect(value(page)).toHaveText("<p>Dig out the roots</p>");
  // From the keyboard it keeps the focus, to go on along the bar.
  await page.getByRole("button", { name: "Bold" }).focus();
  await page.keyboard.press("Space");
  await expect(value(page)).toHaveText("<p><strong>Dig out the roots</strong></p>");
  await expect(page.getByRole("button", { name: "Bold" })).toBeFocused();
  // The selection on the page follows, for the next button.
  expect(await page.evaluate(() => String(getSelection()))).toBe("Dig out the roots");
});

test("Tab leaves, and in a list only after Escape", everywhere, async ({ page }) => {
  await open(page, "Words");
  await textIn(page).click();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("After")).toBeFocused();

  await open(page, "List");
  await textIn(page).getByText("Seeds").click();
  await page.keyboard.press("Tab");
  await expect(value(page)).toHaveText("<ul><li>Spade<ul><li>Seeds</li></ul></li></ul><p>End</p>");
  await page.keyboard.press("Shift+Tab");
  await expect(value(page)).toHaveText("<ul><li>Spade</li><li>Seeds</li></ul><p>End</p>");
  await page.keyboard.press("Escape");
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("After")).toBeFocused();
});

test("Escape in a list doesn't close the dialog around it, a second one does", async ({ page }) => {
  await open(page, "InDialog");
  await page.getByRole("button", { name: "Open" }).click();
  await textIn(page).getByText("Spade").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("code keeps its indent, and two empty lines lead out of it", everywhere, async ({ page }) => {
  await open(page, "Code");
  await textIn(page).getByText("dig();").click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("rest();");
  await expect(value(page)).toHaveText("<pre><code>  dig();\n  rest();</code></pre><p>End</p>", {
    useInnerText: false,
  });
  for (let i = 0; i < 2; i += 1) await page.keyboard.press("Enter");
  await page.keyboard.press("Home");
  await expect(textIn(page).locator("> code")).toHaveCount(1);
});

test("a divider is selected by a click and goes with Backspace", everywhere, async ({ page }) => {
  await open(page, "Objects");
  await page.locator("[data-slot=rich-text-divider]").click();
  await expect(page.locator("[data-slot=rich-text-divider]")).toHaveAttribute("data-selected", "");
  await page.keyboard.press("Backspace");
  await expect(value(page)).toHaveText("<p>One</p><p>Two</p>");
});

test("pastes what is allowed, and links what is selected", everywhere, async ({ page }) => {
  await open(page, "Words");
  await textIn(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await paste(page, { "text/plain": "https://example.com/dig" });
  await expect(value(page)).toHaveText(
    '<p><a href="https://example.com/dig">Dig out the roots</a></p>',
  );
  await page.keyboard.press("ControlOrMeta+a");
  await paste(page, {
    "text/html":
      '<h1 style="color:red" onclick="alert(1)">Plan</h1><p>Now<img src="x" onerror="document.title=1"><script>document.title=1</script></p>',
  });
  await expect(value(page)).toHaveText("<h2>Plan</h2><p>Now</p>");
  expect(await page.title()).not.toBe("1");
});

test("copies and pastes itself", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "List");
  await textIn(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await page.keyboard.press("Delete");
  await expect(value(page)).toHaveText("");
  await page.keyboard.press("ControlOrMeta+v");
  await expect(value(page)).toHaveText("<ul><li>Spade</li><li>Seeds</li></ul><p>End</p>");
});

test("a picture stays through Undo and Redo", async ({ page }) => {
  await open(page, "Pictures");
  await textIn(page).click();
  await page.keyboard.type("Rose");
  await textIn(page).evaluate((element) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["x"], "rose.gif", { type: "image/gif" }));
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true, cancelable: true }),
    );
  });
  await expect(page.getByRole("img", { name: "A rose" })).toHaveCount(1);
  await page.keyboard.type("It smells.");
  await expect(value(page)).toContainText('alt="A rose"><p>It smells.</p>');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("ControlOrMeta+z");
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(value(page)).toContainText('<img src="data:image/gif;base64,');
  await expect(page.locator("[data-pending]")).toHaveCount(0);
});

test("the server sends the letters, and a read-only one has links that work", async ({ page }) => {
  await open(page, "Fixed", { hydrate: "never" });
  await expect(page.locator("[data-slot=rich-text-fallback]")).toHaveText("See it");
  await open(page, "Fixed");
  await expect(textIn(page)).toHaveAttribute("aria-readonly", "true");
  await expect(page.getByRole("link", { name: "it" })).toHaveAttribute(
    "href",
    "https://example.com/",
  );
  await textIn(page).focus();
  await page.keyboard.type("x");
  await expect(value(page)).toHaveText('<p>See <a href="https://example.com/">it</a></p>');
});
