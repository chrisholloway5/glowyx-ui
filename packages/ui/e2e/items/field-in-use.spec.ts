import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("field-in-use");

test("theirs keeps the focus and the caret, and can be copied but not changed", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Theirs");
  const title = page.getByRole("textbox", { name: "Title" });
  await title.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.getByTestId("arrive").hover();
  await expect(title).toHaveAttribute("aria-readonly", "true");
  await expect(title).toBeFocused();
  await page.keyboard.type("zz");
  await expect(title).toHaveValue("Summer");
  await page.getByTestId("type").hover();
  await expect(title).toHaveValue("Summer plan for everybody");
  expect(await title.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(2);
  await expect(title).toHaveAccessibleDescription("Ben is editing this");
  // In a Form it still has its value, also while it is theirs.
  await title.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-sent", "Summer plan for everybody");
});

const keys =
  "z 3 Backspace Delete ArrowUp ArrowDown ArrowRight Alt+ArrowDown Home End PageUp PageDown Space Enter".split(
    " ",
  );
// A Select keeps its list in the page, hidden, once it has been open.
const popups = ":is([role=listbox],[role=dialog]):visible";

for (const scene of ["Kinds", "KindsTold"]) {
  test(`nothing changes theirs, whatever the kind of control: ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, scene);
    await page.getByTestId("arrive").hover();
    await expect(page.getByTestId("Text").getByRole("textbox")).toHaveAttribute("readonly");
    const stops = page.locator(
      "[data-slot=field-in-use] :is(input:not([type=hidden],[aria-hidden=true]),textarea,button,[tabindex='0'],[role=spinbutton])",
    );
    const isInText = () =>
      page.evaluate(() =>
        document.activeElement?.matches("textarea,input:not([type=range],[type=checkbox])"),
      );
    const opened: string[] = [];
    for (let at = 0; at < (await stops.count()); at += 1) {
      const stop = stops.nth(at);
      await stop.dispatchEvent("click");
      await stop.click({ force: true, timeout: 500 }).catch(() => {});
      await stop.evaluate((element: HTMLElement) => element.focus());
      for (const key of keys) {
        // Outside a text this goes back a page in this WebKit, on any page.
        if (key === "Backspace" && scene === "KindsTold" && !(await isInText())) continue;
        await page.keyboard.press(key);
      }
      await stop.evaluate((element) => {
        const data = new DataTransfer();
        data.setData("text/plain", "7");
        const how = { bubbles: true, cancelable: true };
        element.dispatchEvent(new ClipboardEvent("paste", { ...how, clipboardData: data }));
        element.dispatchEvent(new DragEvent("drop", { ...how, dataTransfer: data }));
      });
      await page.mouse.wheel(0, 40);
      if ((await page.locator(popups).count()) > 0) {
        opened.push(
          await stop.evaluate(
            (element) => element.closest("[data-testid]")?.getAttribute("data-testid") ?? "",
          ),
        );
        await page.keyboard.press("Escape");
        await expect(page.locator(popups)).toHaveCount(0);
      }
    }
    // Told by its own readOnly, a list may be opened to be read, as everywhere else.
    if (scene === "Kinds") expect(opened).toEqual([]);
    expect(await page.evaluate(() => document.body.dataset.changed)).toBeUndefined();
  });
}

test("claims with the first change of every kind, and not for a look", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Kinds");
  const claims = () =>
    page.evaluate(() => (document.body.dataset.changed ?? "").match(/claim-\w+/g) ?? []);
  const first = (name: string) =>
    page
      .getByTestId(name)
      .locator(
        ":is(input:not([aria-hidden=true]),textarea,[role=combobox],[role=checkbox],[role=switch])",
      )
      .first();
  const ways: [string, string, string][] = [
    ["Text", "ArrowRight", "x"],
    ["Number", "ArrowLeft", "ArrowUp"],
    ["Tags", "ArrowRight", "Backspace"],
    ["Fruit", "ArrowDown", "Enter"],
    ["Size", "ArrowDown", "Enter"],
    ["Sent", "Shift", "Space"],
    ["On", "Shift", "Space"],
    ["Volume", "Shift", "ArrowRight"],
    ["Range", "Shift", "ArrowRight"],
  ];
  const expected: string[] = [];
  for (const [name, look, change] of ways) {
    await first(name).focus();
    await page.keyboard.press(look);
    // Longer than a press counts as the cause of a new value.
    await page.waitForTimeout(600);
    expect(await claims(), `${name}: a look`).toEqual(expected);
    if (name === "Fruit" || name === "Size") await page.keyboard.press("ArrowDown");
    await page.keyboard.press(change);
    if (name === "Tags") await page.keyboard.press(change);
    expected.push(`claim-${name}`);
    await expect.poll(claims, `${name}: a change`).toEqual(expected);
  }
  // By the mouse, and out of a popup.
  await page.getByTestId("Day").getByRole("button").first().click();
  await page.getByRole("button", { name: /25 December 2026/ }).click();
  await expect.poll(claims).toEqual([...expected, "claim-Day"]);
});

test("a list that is open when they come changes nothing any more", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Kinds");
  const size = page.getByTestId("Size");
  await size.getByRole("combobox").click();
  await expect(page.getByRole("option", { name: "Large" })).toBeVisible();
  // The mouse can't get there past the open list.
  await page.getByTestId("arrive").dispatchEvent("pointerover");
  await expect(size).toHaveAttribute("data-state", "theirs");
  await expect(size.locator("[data-slot=announcer]")).toHaveText("Ben is editing this");
  await page.getByRole("option", { name: "Large" }).click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(size.getByRole("combobox")).toBeFocused();
  await expect(size.getByRole("combobox")).toHaveText("s");
  expect(await page.evaluate(() => document.body.dataset.changed)).toBeUndefined();
});

test("a word that is half written when they come is kept, and undo changes nothing", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Theirs");
  const title = page.getByRole("textbox", { name: "Title" });
  await title.click();
  await page.keyboard.press("End");
  await page.keyboard.type(" for");
  const come = async () => {
    await page.getByTestId("arrive").dispatchEvent("pointerover");
    await page.getByTestId("type").dispatchEvent("pointerover");
  };
  let written = "Summer for";
  if (browserName === "chromium") {
    const session = await page.context().newCDPSession(page);
    const word = { text: " にほ", selectionStart: 3, selectionEnd: 3 };
    await session.send("Input.imeSetComposition", word);
    written += word.text;
    await come();
    await session.send("Input.insertText", { text: " 日本" });
  } else await come();
  await expect(title).toHaveValue("Summer plan for everybody");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(title).toHaveValue("Summer plan for everybody");
  await expect(title).toBeFocused();
  await expect(page.locator("[data-slot=field-in-use-typed]").first()).toHaveText(
    `What you typed: ${written}`,
  );
});
