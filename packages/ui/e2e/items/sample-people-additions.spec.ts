import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sample-people-additions");

/** The pieces of a text in the order in which one sees them, from left to right. */
const seen = (page: Page, name: string, pieces: string[]) =>
  page.locator(`[data-name="${name}"]`).evaluate((sentence, pieces) => {
    const leftOf = (piece: string) => {
      const texts = document.createTreeWalker(sentence, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        const at = text.textContent?.indexOf(piece) ?? -1;
        if (at < 0 || text.parentElement?.closest("[aria-hidden=true]")) continue;
        range.setStart(text, at);
        range.setEnd(text, at + piece.length);
        return range.getBoundingClientRect().left;
      }
      throw new Error(`"${piece}" isn't there`);
    };
    return [...pieces].sort((a, b) => leftOf(a) - leftOf(b));
  }, pieces);

test("an Arabic name leaves the words round it in their order", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Sentences");
  const pieces = ["حدادين", "3", "others"];
  expect(await seen(page, "line", pieces)).toEqual(pieces);
  expect(await seen(page, "set off", pieces)).toEqual(pieces);
  // Without that, the number goes to the other side of the name.
  expect(await seen(page, "bare", pieces)).toEqual(["3", "حدادين", "others"]);
  // And in a page from right to left, a handle keeps its sign in front.
  expect(await seen(page, "handle", ["@", "layla"])).toEqual(["@", "layla"]);
});
