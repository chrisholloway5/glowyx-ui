import { expect, type Locator, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { itemPage } from "./page.js";

const { open } = itemPage("rich-text-editor");
const everywhere = { tag: "@engines" };

const textIn = (page: Page) => page.getByRole("textbox", { name: "Article" });
const value = (page: Page) => page.locator("output");
type Data = Record<string, string>;
type Sent = "paste" | "drop" | "beforeinput";
/**
 * An event that brings something along: a paste, a drop, or what a browser sends before it puts something in,
 * as with a word of its spell checker. Not every browser takes that from a script, so it is laid into the event.
 */
const send = (page: Page, type: Sent, data: Data, how: Data = {}, picture?: string) =>
  textIn(page).evaluate(
    (element, { type, data, how, picture }) => {
      const brought = new DataTransfer();
      for (const [kind, text] of Object.entries(data)) brought.setData(kind, text);
      if (picture) brought.items.add(new File(["x"], picture, { type: "image/gif" }));
      const { left, top } = element.getBoundingClientRect();
      const at = { clientX: left + 20, clientY: top + 20, bubbles: true, cancelable: true };
      const Kind = { paste: ClipboardEvent, drop: DragEvent, beforeinput: InputEvent }[type];
      const event = new Kind(type, { ...at, ...how });
      const name = type === "paste" ? "clipboardData" : "dataTransfer";
      Object.defineProperty(event, name, { value: brought });
      element.dispatchEvent(event);
    },
    { type, data, how, picture },
  );
const paste = (page: Page, data: Data, picture?: string) => send(page, "paste", data, {}, picture);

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
const lock = (page: Page, locked: boolean) =>
  page.evaluate((detail) => window.dispatchEvent(new CustomEvent("locked", { detail })), locked);
const beforeInput = (page: Page, inputType: string, data: Data) =>
  send(page, "beforeinput", data, { inputType });
const isChromium = (page: Page) => page.context().browser()?.browserType().name() === "chromium";
/** Lets a test cut, copy and paste with the clipboard itself. */
const allowClipboard = async (page: Page) => {
  test.skip(!isChromium(page), "Only Chromium lets a test read the clipboard.");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
};
/** Writes as an input method does: a word that changes until it is chosen. */
const inputMethod = async (page: Page) => {
  test.skip(!isChromium(page), "Only its protocol can compose a word.");
  const session = await page.context().newCDPSession(page);
  const compose = (text: string) =>
    session.send("Input.imeSetComposition", {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  return {
    compose,
    /** Changes the first letters of a line, as a phone does with the word at the caret. */
    replace: (text: string, letters: number) =>
      session.send("Input.imeSetComposition", {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
        replacementStart: 0,
        replacementEnd: letters,
      }),
    /** Deletes a letter without saying which key it was. */
    async remove() {
      const key = { key: "Unidentified", windowsVirtualKeyCode: 229 };
      const commands = ["DeleteBackward"];
      await session.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...key, commands });
      await session.send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
    },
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

test("letters that are pasted over bold ones are bold", everywhere, async ({ page }) => {
  await open(page, "Misspelt");
  await putCaret(page, "teh", 4);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+ArrowRight");
  await paste(page, { "text/plain": "the" });
  await expect(value(page)).toHaveText("<p>Dig <strong>the</strong> roots</p>");
});

withClipboard("copies and pastes itself", async ({ page }) => {
  await allowClipboard(page);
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

test("a script may move the focus from one editor to another", everywhere, async ({ page }) => {
  await open(page, "Two");
  const copy = page.getByRole("textbox", { name: "Copy" });
  await copy.click();
  await page.keyboard.type("Mine");
  await putCaret(page, "Spade", 2);
  // All in one go, as a form does that looks for its first field with a mistake.
  await page.evaluate(() => {
    const [one, other] = document.querySelectorAll<HTMLElement>("[contenteditable=true]");
    for (const editor of [other, one, other, one, other]) editor?.focus();
  });
  await expect(copy).toBeFocused();
  await page.keyboard.type("!");
  await expect(value(page).last()).toHaveText("<p>Mine!</p>");
  await expect(value(page).first()).toContainText("Spade");
});

test("a picture stays through Undo and Redo", async ({ page }) => {
  await open(page, "Pictures");
  await textIn(page).click();
  await page.keyboard.type("Rose");
  await paste(page, {}, "rose.gif");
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

test("a word of an input method ends when the text can only be read", async ({ page }) => {
  await open(page, "Words");
  await putCaret(page, "Dig out", 3);
  const { compose } = await inputMethod(page);
  await compose("に");
  await lock(page, true);
  await expect(textIn(page)).toHaveAttribute("aria-readonly", "true");
  await lock(page, false);
  await expect(textIn(page)).not.toHaveAttribute("aria-readonly");
  await page.keyboard.type("!");
  await expect(value(page)).toHaveText("<p>Digに! out the roots</p>");
  await give(page, "<p>New</p>");
  await expect(textIn(page)).toHaveText("New");
});

test("a phone's keyboard changes the word at the caret, and deletes", async ({ page }) => {
  await open(page, "Words");
  await putCaret(page, "Dig out", 3);
  const phone = await inputMethod(page);
  await phone.replace("Dig", 3);
  await phone.write(["Digs", "Dig", "Di", "D", "Dr", "Dra"], "Drag");
  await page.keyboard.type("!");
  await expect(value(page)).toHaveText("<p>Drag! out the roots</p>");
  for (let i = 0; i < 2; i += 1) await phone.remove();
  await expect(value(page)).toHaveText("<p>Dra out the roots</p>");
  await page.keyboard.press("Enter");
  await phone.remove();
  await phone.write(["に", "日"], "日");
  await expect(value(page)).toHaveText("<p>Dra日 out the roots</p>");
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
  // As one that is typed over it, whichever way it was selected.
  for (const back of [false, true]) {
    await putCaret(page, "Dig", back ? 7 : 4);
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press(back ? "Shift+ArrowLeft" : "Shift+ArrowRight");
    }
    await expect(page.getByRole("button", { name: "Bold" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.keyboard.type("all");
    await expect(value(page)).toHaveText("<p>Dig <strong>all</strong> roots</p>");
  }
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
  await send(page, "drop", {
    "application/x-lexical-drag": JSON.stringify({ editorKey: "x" }),
    "application/x-lexical-editor": JSON.stringify({
      namespace: "glowyx-rich-text",
      nodes: [{ type: "picture", version: 1, src: "https://example.com/seen.png", alt: "" }],
    }),
  });
  await page.keyboard.type("!");
  await expect(value(page)).toContainText("!");
  await expect(value(page)).not.toContainText("img");
});

/** Drags the word that is selected by a double click to the start of another. */
const drag = async (page: Page, word: Locator, to: Locator) => {
  await word.dblclick({ position: { x: 10, y: 8 } });
  const [from, target] = [await word.boundingBox(), await to.boundingBox()];
  if (!from || !target) throw new Error("Not on the page");
  await page.mouse.move(from.x + 10, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 12, { steps: 4 });
  await page.mouse.move(target.x + 2, target.y + 8, { steps: 8 });
  await page.mouse.up();
};

test("what is dragged in lands where it is dropped", everywhere, async ({ page }) => {
  for (const before of ["nothing", "a caret", "a selection"]) {
    await open(page, "Drags");
    const first = textIn(page).getByText("First");
    if (before === "a caret") await first.click();
    if (before === "a selection") await first.dblclick();
    await drag(page, page.getByText("words"), textIn(page).getByText("Second"));
    await expect(textIn(page), before).toHaveText(/^First line here\s*wordsSecond line$/);
  }
});

test("words go from one editor to another", everywhere, async ({ page }) => {
  await open(page, "Drags");
  const copy = page.getByRole("textbox", { name: "Copy" });
  await drag(page, textIn(page).getByText("Second"), copy.getByText("Here"));
  await expect(copy).toHaveText(/^(Second|line) ?Here/);
});

test("what is dropped on a divider comes after it", async ({ page, browserName }) => {
  await open(page, "Drags");
  const copy = page.getByRole("textbox", { name: "Copy" });
  for (const i of [1, 0])
    await drag(page, page.getByText("words").first(), copy.locator("hr").nth(i));
  // WebKit names the place before it, and the words come there: on Windows without their look.
  await expect(value(page).last()).toHaveText(
    browserName === "webkit"
      ? /^<p>Here<\/p><p>(<strong>)?words(<\/strong>)?<\/p><hr><p>Below<\/p><p>End<\/p><p>(<strong>)?words(<\/strong>)?<\/p><hr>$/
      : "<p>Here</p><hr><p><strong>words</strong>Below</p><p>End</p><hr><p><strong>words</strong></p>",
  );
});

withClipboard("a picture can be cut and put elsewhere", async ({ page }) => {
  await allowClipboard(page);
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
  await paste(page, {}, "rose.gif");
  await page.keyboard.type("cd");
  await expect(value(page)).toHaveText("<p>AB</p><p>CD</p>");
  await expect(page.locator("[data-pending]")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("picture")));
  await expect(value(page)).toHaveText(/^<p>AB<\/p><img [^>]*alt="A rose"><p>CD<\/p>$/);
});

test("one writes on after a picture that was put into a list", everywhere, async ({ page }) => {
  await open(page, "Pictures");
  await textIn(page).click();
  await page.keyboard.type("- One");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Two");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("End");
  await paste(page, {}, "rose.gif");
  await expect(page.getByRole("img", { name: "A rose" })).toHaveCount(1);
  await page.keyboard.type("It smells.");
  await expect(value(page)).toHaveText(
    /^<ul><li>One<\/li><\/ul><img [^>]*><(p|ul)>(<li>)?It smells\..*Two<\/li><\/ul>$/,
  );
});

test("forced colours show the focus once, at the frame", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Words");
  await textIn(page).focus();
  const outline = (slot: string) =>
    page.locator(`[data-slot=${slot}]`).evaluate((element) => {
      const { outlineStyle, outlineWidth } = getComputedStyle(element);
      return outlineStyle === "none" || outlineWidth === "0px" ? "none" : outlineStyle;
    });
  expect(await outline("rich-text-editor")).toBe("solid");
  expect(await outline("rich-text-content")).toBe("none");
});

test("a dialog for a link gives the caret back", everywhere, async ({ page }) => {
  await open(page, "Asks");
  await putCaret(page, "Dig out", 4);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("ControlOrMeta+k");
  const address = page.getByRole("textbox", { name: "Address" });
  await address.fill("example.com/dig");
  await page.keyboard.press("Enter");
  await expect(value(page)).toHaveText(
    '<p>Dig <a href="https://example.com/dig">out</a> the roots</p><p>End</p>',
  );
  await expect(address).toHaveCount(0);
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("!");
  await expect(value(page)).toContainText(/out(!<\/a>|<\/a>!) the roots/);

  // Cancelled, nothing has changed. What isn't an address is said.
  await page.keyboard.press("ControlOrMeta+k");
  await address.press("Escape");
  await expect(address).toHaveCount(0);
  await expect(textIn(page)).toBeFocused();
  await page.keyboard.type("?");
  await expect(value(page)).toContainText(/out.{0,4}!.{0,4}\?/);
  await page.keyboard.press("ControlOrMeta+k");
  await address.fill("javascript:alert(1)");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=rich-text-notice]")).toHaveText(
    "That isn't an address for a link.",
  );
  await expect(value(page)).not.toContainText("javascript");
});

test(
  "a link goes to the words that were chosen, also when the text has changed",
  everywhere,
  async ({ page }) => {
    await open(page, "Asks");
    await putCaret(page, "Dig out", 4);
    for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("textbox", { name: "Address" }).fill("example.com");
    await give(page, "<h2>News</h2><p>Please dig out the roots</p>");
    await page.keyboard.press("Enter");
    await expect(value(page)).toHaveText(
      '<h2>News</h2><p>Please dig <a href="https://example.com">out</a> the roots</p>',
    );
  },
);

test("a Mac has its own keys", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "platform", { get: () => "MacIntel" });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
  });
  await open(page, "Asks");
  await textIn(page).getByText("Dig out").click();
  await page.keyboard.press("Meta+a");
  await page.keyboard.press("Meta+b");
  await expect(value(page)).toContainText("<strong>Dig out the roots</strong>");
  await page.keyboard.press("Meta+z");
  await expect(value(page)).not.toContainText("<strong>");
  await page.keyboard.press("Meta+Shift+z");
  await expect(value(page)).toContainText("<strong>");
  // It cuts the rest of a line there.
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("textbox", { name: "Address" })).toHaveCount(0);
  await page.keyboard.press("Meta+k");
  await expect(page.getByRole("textbox", { name: "Address" })).toHaveCount(1);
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

test("the names of fields hide no text", everywhere, async ({ page }) => {
  await open(page, "Words");
  for (const name of ["childNodes", "getAttribute", "style", "closest", "localName", "nodeType"]) {
    await give(page, `<form><input name="${name}"><p>${name}</p></form><p>after</p>`);
    await expect(textIn(page)).toHaveText(new RegExp(`^${name}\\s*after$`));
  }
});

test(
  "a field in a node of its owner has its keys and what is pasted",
  everywhere,
  async ({ page }) => {
    await open(page, "Additions");
    const text = await value(page).innerText();
    const field = page.getByLabel("Place");
    await textIn(page).getByText("now").click();
    await field.click();
    await page.keyboard.type("Abc");
    const pasted = await field.evaluate((element) => {
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: new DataTransfer() });
      return element.dispatchEvent(event);
    });
    expect(pasted, "is left to the browser").toBe(true);
    for (const key of ["Enter", "Backspace", "ControlOrMeta+b"]) await page.keyboard.press(key);
    await expect(field).toHaveValue("Ab");
    await expect(value(page)).toHaveText(text);
  },
);

withClipboard("a node of its owner is copied with what it knows", async ({ page }) => {
  await allowClipboard(page);
  await open(page, "Additions");
  await textIn(page).getByText("now").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return (await item?.getType("text/html"))?.text();
  });
  expect(copied).toContain('<span data-person="7">@Ines</span>');
  await page.keyboard.press("ControlOrMeta+v");
  await expect(value(page)).toContainText('<span data-person="7">@Ines</span>');
  await expect(value(page)).toContainText('<span data-place=""></span>');
});

test(
  "there is less room behind a heading, and none before the first block",
  everywhere,
  async ({ page }) => {
    await open(page, "Words");
    await give(page, "<hr><p>a</p><p>b</p><h2>C</h2><p>d</p><h3>E</h3><hr><ul><li>f</li></ul>");
    /** The room before each block, for a letter of its size, and "|" for the caret beside a divider. */
    const rooms = () =>
      textIn(page).evaluate((root) =>
        [...root.querySelectorAll(":scope > :not(img)")].map((block) => {
          if (block.hasAttribute("data-lexical-cursor")) return "|";
          const { marginTop, fontSize } = getComputedStyle(block);
          return Math.round((Number.parseFloat(marginTop) / Number.parseFloat(fontSize)) * 100);
        }),
      );
    await expect.poll(rooms).toEqual([0, 75, 75, 110, 40, 110, 40, 75]);
    await putCaret(page, "a", 0);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(rooms).toEqual(["|", 0, 75, 75, 110, 40, 110, 40, 75]);
  },
);
