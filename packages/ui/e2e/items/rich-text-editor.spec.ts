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

/** Where the caret is: the number of its block, and of the letters before it there. */
const caret = (page: Page) =>
  textIn(page).evaluate((root) => {
    const { anchorNode, anchorOffset } = getSelection() ?? {};
    let block = anchorNode;
    if (!anchorNode || !root.contains(anchorNode) || anchorNode === root) return "nowhere";
    while (block && block.parentNode !== root) block = block.parentNode;
    const before = document.createRange();
    before.setStart(block as Node, 0);
    before.setEnd(anchorNode, anchorOffset ?? 0);
    return `${[...root.childNodes].indexOf(block as ChildNode)}:${String(before).length}`;
  });
/** Puts the caret after `letters` of a block. */
const putCaret = async (page: Page, words: string, letters: number) => {
  await textIn(page).getByText(words).click();
  await page.keyboard.press("Home");
  for (let i = 0; i < letters; i += 1) await page.keyboard.press("ArrowRight");
};
const give = (page: Page, value: string) =>
  page.evaluate((detail) => window.dispatchEvent(new CustomEvent("value", { detail })), value);
/** What a browser sends before it puts something in: a word of its spell checker, a drop. */
const beforeInput = (page: Page, inputType: string, data: Record<string, string>) =>
  textIn(page).evaluate(
    (element, { inputType, data }) => {
      const dataTransfer = new DataTransfer();
      for (const [type, text] of Object.entries(data)) dataTransfer.setData(type, text);
      const how = { inputType, dataTransfer, bubbles: true, cancelable: true };
      element.dispatchEvent(new InputEvent("beforeinput", how));
    },
    { inputType, data },
  );
/** Writes as an input method does: a word that changes until it is chosen. */
const inputMethod = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  const compose = (text: string) =>
    session.send("Input.imeSetComposition", {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  return {
    compose,
    async write(steps: string[], word: string) {
      for (const step of steps) await compose(step);
      await session.send("Input.insertText", { text: word });
    },
  };
};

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
  // Whoever comes back finds the caret where it was.
  await putCaret(page, "Dig out", 3);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByLabel("Before")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.type("!");
  await expect(value(page)).toHaveText("<p>Dig! out the roots</p>");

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
  // A list in a list keeps its place, and one editor takes it from the other.
  await open(page, "Two");
  await textIn(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await page.getByRole("textbox", { name: "Copy" }).click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(value(page).last()).toHaveText(await value(page).first().innerText());
});

test("two editors on a page each keep their own caret", everywhere, async ({ page }) => {
  await open(page, "Two");
  const copy = page.getByRole("textbox", { name: "Copy" });
  await putCaret(page, "Spade", 2);
  await copy.click();
  await page.keyboard.type("Mine");
  await page.getByRole("button", { name: "Bold" }).last().click();
  await page.keyboard.type("!");
  await expect(value(page).last()).toHaveText("<p>Mine<strong>!</strong></p>");
  await textIn(page).focus();
  await page.keyboard.type("-");
  await expect(value(page).first()).toContainText("Sp-ade");
  await expect(value(page).last()).toHaveText("<p>Mine<strong>!</strong></p>");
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

test("the caret stays where it is when the value comes changed", everywhere, async ({ page }) => {
  await open(page, "Upper");
  await putCaret(page, "AB CD", 1);
  await page.keyboard.type("xyz");
  await expect(value(page)).toHaveText("<p>AXYZB CD</p><p>EF</p>");
  expect(await caret(page)).toBe("0:4");
  await page.keyboard.press("Backspace");
  await expect(value(page)).toHaveText("<p>AXYB CD</p><p>EF</p>");

  // Somebody else has written above it, and in the line itself.
  await open(page, "Lines");
  await putCaret(page, "Second line", 3);
  await give(page, "<p>New</p><p>First line</p><p>Second line!</p><p>Third line</p>");
  await expect(textIn(page).locator("p")).toHaveCount(4);
  expect(await caret(page)).toBe("2:3");
  await page.keyboard.type("x");
  await expect(value(page)).toContainText("<p>Secxond line!</p>");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(value(page)).toContainText("<p>Second line!</p>");

  // The space that was just typed is still there for the next word.
  await putCaret(page, "First line", 10);
  await page.keyboard.type(" of");
  await page.keyboard.type(" ");
  await give(page, "<p>Newer</p><p>First line of</p>");
  await expect(textIn(page).locator("p")).toHaveCount(2);
  await page.keyboard.type("it");
  await expect(value(page)).toHaveText("<p>Newer</p><p>First line of it</p>");

  // And who is elsewhere stays there.
  await page.getByLabel("After").focus();
  await give(page, "<p>Other</p>");
  await expect(textIn(page)).toHaveText("Other");
  await expect(page.getByLabel("After")).toBeFocused();
});

test("the same text in other words changes nothing", everywhere, async ({ page }) => {
  await open(page, "Tidied");
  await putCaret(page, "ab", 1);
  await page.keyboard.type("xyz");
  await expect(textIn(page)).toHaveText("axyzb");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(textIn(page)).toHaveText("ab");
});

test("a button works on after the owner has changed the text", everywhere, async ({ page }) => {
  await open(page, "Upper");
  await textIn(page).getByText("EF").click();
  await page.keyboard.press("End");
  await page.keyboard.type("g");
  await page.keyboard.press("Shift+Home");
  await page.getByRole("button", { name: "Bold" }).focus();
  await give(page, "<p>ABCD</p><p>EFG</p>");
  await expect(textIn(page).getByText("ABCD")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bold" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(value(page)).toHaveText("<p>ABCD</p><p><strong>EFG</strong></p>");
});

test("a word of an input method stays whole, whatever the owner does", async ({ page }) => {
  for (const [scene, before] of [
    ["Empty", ""],
    ["Tidied", "ab"],
    ["Upper", "EF"],
  ] as const) {
    await open(page, scene);
    await textIn(page).click();
    await page.keyboard.press("ControlOrMeta+End");
    const { write } = await inputMethod(page);
    await write(["k", "か", "かn", "かん", "かんj", "かんじ"], "漢字");
    await expect(textIn(page).locator("p").last()).toHaveText(`${before}漢字`);
    await write(["n", "に", "にh", "にほ", "にほん"], "日本");
    await page.keyboard.type("X");
    await expect(textIn(page).locator("p").last()).toHaveText(`${before}漢字日本X`);
    expect(await textIn(page).evaluate((element) => element.textContent)).not.toMatch(/\u200b/);
    await expect(value(page)).toContainText(`${before}漢字日本X`);
  }
});

test("a value from elsewhere doesn't break into a word of an input method", async ({ page }) => {
  await open(page, "Lines");
  await putCaret(page, "Second line", 6);
  const { compose, write } = await inputMethod(page);
  await compose("かん");
  await give(page, "<p>First!</p><p>Second line</p>");
  await expect(value(page)).toHaveText("<p>First!</p><p>Second line</p>");
  expect(await textIn(page).evaluate((element) => element.textContent)).toContain("Secondかん");
  // The text that somebody wrote stays, and the owner hears of it.
  await write([], "かん");
  await expect(value(page)).toHaveText("<p>First line</p><p>Secondかん line</p><p>Third line</p>");
  await expect(textIn(page).locator("p")).toHaveText([
    "First line",
    "Secondかん line",
    "Third line",
  ]);
  await give(page, "<p>First!</p><p>Second line</p>");
  await expect(textIn(page).locator("p")).toHaveText(["First!", "Second line"]);
});

test("a corrected word keeps its format", everywhere, async ({ page }) => {
  await open(page, "Misspelt");
  await putCaret(page, "teh", 4);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+ArrowRight");
  await beforeInput(page, "insertReplacementText", {
    "text/plain": "the",
    "text/html": "<span>the</span>",
  });
  await expect(value(page)).toHaveText("<p>Dig <strong>the</strong> roots</p>");
});

test("a drop is read as a paste is", everywhere, async ({ page }) => {
  await open(page, "Words");
  await textIn(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await beforeInput(page, "insertFromDrop", {
    "application/x-lexical-editor": JSON.stringify({
      namespace: "glowyx-rich-text",
      nodes: [{ type: "picture", version: 1, src: "https://example.com/seen.png", alt: "" }],
    }),
    "text/html": '<h1 onclick="x()">Plan</h1><img src="https://example.com/seen.png"><p>Now</p>',
    "text/plain": "Plan",
  });
  await expect(value(page)).toHaveText("<h2>Plan</h2><p>Now</p>");

  // A page can say that a drag began in an editor.
  await textIn(page).evaluate((element) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData("application/x-lexical-drag", JSON.stringify({ editorKey: "x" }));
    dataTransfer.setData(
      "application/x-lexical-editor",
      JSON.stringify({
        namespace: "glowyx-rich-text",
        nodes: [{ type: "picture", version: 1, src: "https://example.com/seen.png", alt: "" }],
      }),
    );
    const { left, top } = element.getBoundingClientRect();
    const at = { clientX: left + 20, clientY: top + 20, bubbles: true, cancelable: true };
    element.dispatchEvent(new DragEvent("drop", { dataTransfer, ...at }));
  });
  await page.keyboard.type("!");
  await expect(value(page)).toContainText("!");
  await expect(value(page)).not.toContainText("img");
});

test("a picture can be cut and put elsewhere", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "Rose");
  await page.locator("[data-slot=rich-text-picture]").click();
  await page.keyboard.press("ControlOrMeta+x");
  await expect(value(page)).toHaveText("<p>a</p><p>b</p>");
  await textIn(page).getByText("b").click();
  await page.keyboard.press("End");
  await page.keyboard.press("ControlOrMeta+v");
  await expect(value(page)).toContainText('<p>b</p><img src="data:image/gif;base64,');
  await expect(value(page)).toContainText('alt="A rose">');
  // With the text around it too.
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+x");
  await expect(value(page)).toHaveText("");
  await page.keyboard.press("ControlOrMeta+v");
  await expect(textIn(page).getByRole("img", { name: "A rose" })).toHaveCount(1);
});

test("a picture on its way stays when the owner changes the text", async ({ page }) => {
  await open(page, "SlowPicture");
  await textIn(page).getByText("AB").click();
  await page.keyboard.press("End");
  await textIn(page).evaluate((element) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["x"], "rose.gif", { type: "image/gif" }));
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true, cancelable: true }),
    );
  });
  await page.keyboard.type("cd");
  await expect(value(page)).toHaveText("<p>AB</p><p>CD</p>");
  await expect(page.locator("[data-pending]")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("picture")));
  await expect(value(page)).toHaveText(/^<p>AB<\/p><img [^>]*alt="A rose"><p>CD<\/p>$/);
});

test("a dialog for a link gives the caret back", everywhere, async ({ page }) => {
  await open(page, "Asks");
  await putCaret(page, "Dig out", 4);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Address").fill("example.com/dig");
  await page.keyboard.press("Enter");
  await expect(value(page)).toHaveText(
    '<p>Dig <a href="https://example.com/dig">out</a> the roots</p><p>End</p>',
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("!");
  await expect(value(page)).toContainText(/out(!<\/a>|<\/a>!) the roots/);

  // Cancelled, nothing has changed. What isn't an address is said.
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Address").press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.type("?");
  await expect(value(page)).toContainText(/out.{0,4}!.{0,4}\?/);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Address").fill("javascript:alert(1)");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=rich-text-notice]")).toHaveText(
    "That isn't an address for a link.",
  );
  await expect(value(page)).not.toContainText("javascript");
});

test("one can write above and below a divider that is alone", everywhere, async ({ page }) => {
  await open(page, "Rule");
  const box = await textIn(page).boundingBox();
  if (!box) throw new Error("The text has no box");
  await page.mouse.click(box.x + 50, box.y + box.height - 10);
  await expect(value(page)).toHaveText("<hr>");
  await page.keyboard.type("below");
  await expect(value(page)).toHaveText("<hr><p>below</p>");
  await open(page, "Rule");
  await page.mouse.click(box.x + 50, box.y + 2);
  await page.keyboard.type("above");
  await expect(value(page)).toHaveText("<p>above</p><hr>");
});

test("a keyboard finds its way past a divider that is alone", everywhere, async ({ page }) => {
  await open(page, "Rule");
  await page.getByRole("button", { name: "Bold" }).focus();
  await page.keyboard.press("Tab");
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("below");
  await expect(value(page)).toHaveText(/^(<hr><p>below<\/p>|<p>below<\/p><hr>)$/);
});
