import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("ask-selection");

const bar = (page: Page) => page.getByRole("toolbar", { name: "Selected text" });
const asked = async (page: Page) => {
  const text = await page.getByTestId("asked").textContent();
  return text ? JSON.parse(text) : null;
};
const selected = (page: Page) => page.evaluate(() => String(getSelection()));

/** Where a letter of an element's first text stands: its left edge, and the middle of its line. */
const letter = (page: Page, id: string, at: number) =>
  page.evaluate(
    ([id, at]) => {
      const range = document.createRange();
      const text = document.getElementById(id)?.firstChild as Text;
      range.setStart(text, at);
      range.setEnd(text, Math.min(at + 1, text.data.length));
      const box = range.getBoundingClientRect();
      return { x: at < text.data.length ? box.left + 1 : box.right, y: box.top + box.height / 2 };
    },
    [id, at] as const,
  );

/** Marks from one letter up to another, as with a mouse. `held` runs before it is let go. */
async function mark(
  page: Page,
  [id, from]: [string, number],
  [toId, to]: [string, number],
  held?: () => Promise<void>,
) {
  const start = await letter(page, id, from);
  const end = await letter(page, toId, to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move((start.x + end.x) / 2, (start.y + end.y) / 2);
  await page.mouse.move(end.x, end.y);
  await held?.();
  await page.mouse.up();
}

/** The boxes of the marked lines, and that of the bar. */
const boxes = async (page: Page) => {
  const lines = await page.evaluate(() =>
    [...(getSelection()?.getRangeAt(0).getClientRects() ?? [])].map(({ x, y, width, height }) => ({
      x,
      y,
      width,
      height,
    })),
  );
  const top = Math.min(...lines.map(({ y }) => y));
  const bottom = Math.max(...lines.map(({ y, height }) => y + height));
  return { top, bottom, bar: await boxOf(bar(page)) };
};
/** Where it stands once it has come in. */
async function boxOf(locator: Locator) {
  await locator.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

/** To the pixel, whichever way a browser rounds a half. */
const expectNear = (value: number, wanted: number) =>
  expect(Math.abs(value - wanted), `${value} is ${wanted}`).toBeLessThanOrEqual(1);

test("comes when the mouse is let go, clear of the words, and a press has them @engines", async ({
  page,
}) => {
  await open(page, "Chat");
  await mark(page, ["answer", 3], ["answer", 17], async () => {
    // Longer than keys have to be quiet.
    await page.waitForTimeout(350);
    await expect(bar(page)).toHaveCount(0);
  });
  await expect(bar(page)).toBeVisible();
  expect(await selected(page)).toBe("half past nine");
  const { top, bar: box } = await boxes(page);
  expectNear(box.y + box.height, top - 8);
  expect(box.height).toBe(36);
  // Nobody hears of it: it stands where the mouse is.
  await expect(page.locator("[data-slot=announcer]")).toHaveText("");

  await bar(page).getByRole("button", { name: "Quote" }).click();
  await expect(bar(page)).toHaveCount(0);
  expect(await asked(page)).toEqual(["quote", "half past nine", "m2"]);
  expect(await selected(page)).toBe("half past nine");
  // It doesn't come back for the same words.
  await page.waitForTimeout(350);
  await expect(bar(page)).toHaveCount(0);
});

test("goes with the selection, and comes for the next one @engines", async ({ page }) => {
  await open(page, "Chat");
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  const { x, y } = await letter(page, "question", 12);
  await page.mouse.click(x, y);
  await expect(bar(page)).toHaveCount(0);
  await page.mouse.dblclick(x, y);
  await expect(bar(page)).toBeVisible();
  await bar(page).getByRole("button", { name: "Explain" }).click();
  expect(await asked(page)).toEqual(["explain", "the", "m1"]);
});

test("keys mark, open it, run it and close it, and the words stay marked @engines", async ({
  page,
}) => {
  await open(page, "Chat");
  const { x, y } = await letter(page, "answer", 4);
  // Without a caret in the page, keys only make a selection longer.
  await page.mouse.dblclick(x, y);
  while ((await selected(page)).length < 9) await page.keyboard.press("Shift+ArrowRight");
  const words = await selected(page);
  expect(words).toBe("half past");
  await expect(bar(page)).toBeVisible();
  await expect(page.locator("[data-slot=announcer]")).toHaveText(
    /^Actions for the selected text: press (Control|Command) J$/,
  );

  await page.keyboard.press("ControlOrMeta+j");
  const [first, second] = [
    bar(page).getByRole("button", { name: "Quote" }),
    bar(page).getByRole("button", { name: "Explain" }),
  ];
  await expect(first).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(second).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator("body")).toBeFocused();
  expect(await selected(page)).toBe(words);

  // The keys bring it back, and it comes no other way.
  await page.waitForTimeout(350);
  await expect(bar(page)).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+j");
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(bar(page)).toHaveCount(0);
  expect(await asked(page)).toEqual(["quote", "half past", "m2"]);
  expect(await selected(page)).toBe(words);
});

// Safari takes the selection away as the button gets the focus, and the bar with it.
test("follows the area in the tab order", async ({ page }) => {
  await open(page, "Chat");
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  await page.getByRole("button", { name: "After" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(bar(page).getByRole("button", { name: "Quote" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("gives the words of one message, without the numbers in them @engines", async ({ page }) => {
  await open(page, "Chat");
  await mark(page, ["question", 14], ["answer", 12]);
  await bar(page).getByRole("button", { name: "Quote" }).click();
  expect(await asked(page)).toEqual(["quote", "boat to the island leave?", "m1"]);

  await page.evaluate(() => {
    const words = document.getElementById("noted");
    if (words) getSelection()?.selectAllChildren(words);
  });
  await bar(page).getByRole("button", { name: "Quote" }).click();
  expect(await asked(page)).toEqual(["quote", "It takes 40 minutes. Bring a coat.", "m2"]);
});

test("leaves alone what is marked in a field, and too little @engines", async ({ page }) => {
  await open(page, "Chat");
  await page.getByLabel("In the area").dblclick();
  await page.waitForTimeout(350);
  await expect(bar(page)).toHaveCount(0);
  await mark(page, ["answer", 3], ["answer", 4]);
  await page.waitForTimeout(350);
  await expect(bar(page)).toHaveCount(0);
});

test("puts the words into a prompt, and the focus goes with them @engines", async ({ page }) => {
  await open(page, "Quoted");
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press("ControlOrMeta+j");
  await expect(bar(page).getByRole("button", { name: "Quote" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByRole("blockquote")).toHaveText("half past nine");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Remove quote" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("blockquote")).toHaveCount(0);
  await expect(page.getByRole("textbox")).toBeFocused();
});

test("goes when somebody presses into a field to write @engines", async ({ page }) => {
  await open(page, "Quoted");
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  await page.getByRole("textbox").click();
  await expect(bar(page)).toHaveCount(0);
  await page.keyboard.type("When?");
  await expect(page.getByRole("textbox")).toHaveValue("When?");
  await expect(bar(page)).toHaveCount(0);
});

test("follows its words as they scroll, stays in sight, and goes with them @engines", async ({
  page,
}) => {
  await open(page, "Scrolling");
  const box = await boxOf(page.getByTestId("box"));
  const scroll = (top: number) =>
    page.getByTestId("box").evaluate((element, top) => element.scrollTo(0, top), top);
  // The first line has no room above it.
  await mark(page, ["line-1", 0], ["line-1", 6]);
  await expect(bar(page)).toHaveAttribute("data-side", "bottom");
  const first = await boxes(page);
  expectNear(first.bar.y, first.bottom + 8);
  expect(first.bar.x).toBeGreaterThanOrEqual(box.x);

  await mark(page, ["line-7", 0], ["line-7", 6]);
  await expect(bar(page)).toHaveAttribute("data-side", "top");
  await scroll(60);
  await expect
    .poll(async () => {
      const now = await boxes(page);
      return Math.abs(now.top - now.bar.y - now.bar.height - 8);
    })
    .toBeLessThanOrEqual(1);
  await scroll(700);
  await expect(bar(page)).toBeHidden();
  await scroll(0);
  await expect(bar(page)).toBeVisible();

  // Not while the focus is in it: that would fall to the page.
  await page.keyboard.press("ControlOrMeta+j");
  await scroll(700);
  await page.waitForTimeout(100);
  await expect(bar(page).getByRole("button", { name: "Quote" })).toBeFocused();
});

test("stands by its words on a page from right to left @engines", async ({ page }) => {
  await open(page, "Chat", { dir: "rtl" });
  // Dragged from left to right: the letters of an English word still go that way.
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  const words = await page.evaluate(() => {
    const { left, right } = getSelection()?.getRangeAt(0).getBoundingClientRect() as DOMRect;
    return (left + right) / 2;
  });
  const { x, width } = await boxOf(bar(page));
  expectNear(x + width / 2, words);
});

test("takes all the room there is, and none while its words are out of sight @engines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 220, height: 500 });
  await open(page, "Scrolling");
  await page.addStyleTag({ content: "[data-slot=ask-selection-action]{font-size:64px}" });
  const scroll = (top: number) =>
    page.getByTestId("box").evaluate((element, top) => element.scrollTo(0, top), top);
  const widthOfText = () =>
    page.getByTestId("box").evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth);
  expect(await widthOfText()).toBe(0);
  // Marked by a script, far from what shows: the bar has no place yet.
  await scroll(700);
  await page.evaluate(() => {
    getSelection()?.selectAllChildren(document.getElementById("line-7") as Element);
  });
  // By its slot: what is hidden has no role.
  await expect(page.locator("[data-slot=ask-selection-bar]")).toHaveCount(1);
  await expect(bar(page)).toBeHidden();
  expect(await widthOfText()).toBe(0);
  await scroll(0);
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toBeVisible();
  const narrow = await boxOf(bar(page));
  // As after a phone was turned.
  await page.setViewportSize({ width: 800, height: 500 });
  await expect.poll(async () => (await boxOf(bar(page))).width).toBeGreaterThan(narrow.width + 40);
});

test("stands below the words after a finger, clear of its handles @engines", async ({ page }) => {
  await open(page, "Chat");
  const press = (type: string) =>
    page.evaluate((type) => {
      const words = document.getElementById("answer") as HTMLElement;
      words.dispatchEvent(new PointerEvent(type, { pointerType: "touch", bubbles: true }));
      if (type === "pointerdown")
        getSelection()?.setBaseAndExtent(words.firstChild as Text, 3, words.firstChild as Text, 17);
    }, type);
  await press("pointerdown");
  // The system takes over with its handles.
  await press("pointercancel");
  await expect(bar(page)).toBeVisible();
  const { bottom, bar: box } = await boxes(page);
  expectNear(box.y, bottom + 12);

  // A press on it may take the selection away first, as on an iPhone.
  await bar(page).evaluate((element) => {
    const button = element.querySelector("button") as HTMLElement;
    button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
    getSelection()?.removeAllRanges();
  });
  await page.waitForTimeout(350);
  await expect(bar(page)).toBeVisible();
  await bar(page)
    .getByRole("button", { name: "Quote" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(bar(page)).toHaveCount(0);
  expect(await asked(page)).toEqual(["quote", "half past nine", "m2"]);
});

test("goes when its words are replaced, and not for others that come @engines", async ({
  page,
}) => {
  await open(page, "Streaming");
  const press = (name: string) =>
    page.getByRole("button", { name }).evaluate((button: HTMLElement) => button.click());
  await mark(page, ["answer", 4], ["answer", 15]);
  await expect(bar(page)).toBeVisible();
  await press("More");
  await press("More");
  await page.waitForTimeout(100);
  await expect(bar(page)).toBeVisible();
  await press("Replace");
  await expect(bar(page)).toHaveCount(0);
});

test("Escape closes it, and only then the dialog around it @engines", async ({ page }) => {
  await open(page, "InADialog");
  await mark(page, ["answer", 3], ["answer", 17]);
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+j");
  await expect(bar(page).getByRole("button", { name: "Quote" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("holds a menu, stays for a tick, and waits for a promise @engines", async ({ page }) => {
  await open(page, "OwnTools");
  await mark(page, ["answer", 3], ["answer", 17]);
  await bar(page).getByRole("button", { name: "Copy" }).click();
  await expect(bar(page).getByRole("button", { name: "Copied" })).toBeVisible();

  const more = bar(page).getByRole("button", { name: "More" });
  await more.click();
  await expect(page.getByRole("menuitem", { name: "Shorten" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await expect(bar(page)).toBeVisible();
  await expect(more).toBeFocused();
  expect(await selected(page)).toBe("half past nine");

  const translate = bar(page).getByRole("button", { name: "Translate" });
  await translate.click();
  await expect(translate).toHaveAttribute("aria-busy", "true");
  await expect(page.locator("#icon")).toHaveCount(0);
  await expect(bar(page).getByRole("button", { name: "Copied" })).toBeDisabled();
  await page
    .getByRole("button", { name: "Done" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(bar(page)).toHaveCount(0);

  await page.keyboard.press("ControlOrMeta+j");
  await more.click();
  await page.getByRole("menuitem", { name: "Shorten" }).click();
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByTestId("shortened")).toHaveText("half past nine");
});

test("a quote shows two lines, and its button leads to the words beside the cross @engines", async ({
  page,
}) => {
  await open(page, "Quotes");
  const quote = page.getByTestId("long");
  const text = quote.locator("[data-slot=prompt-quote-text]");
  expect((await boxOf(text)).height).toBe(36);
  expect((await boxOf(quote)).height).toBe(54);
  expect(await text.textContent()).toHaveLength(220);
  const cross = await boxOf(page.getByRole("button", { name: "Remove quote" }));
  expect(Math.min(cross.width, cross.height)).toBe(24);
  await text.click({ force: true });
  await expect(page).toHaveTitle("jumped");
  await page.getByRole("button", { name: "Remove quote" }).click();
  await expect(page).toHaveTitle("removed");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Go to the quoted words" })).toBeFocused();
});
