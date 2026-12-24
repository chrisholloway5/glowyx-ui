import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

declare const tabbableIn: (root: Element) => HTMLElement[];
declare const isFocusable: (element: Element) => boolean;

const open = fixture("../items/tabbable.fixture");
const tag = "@engines";

const listed = (page: Page, root: string) =>
  page.locator(root).evaluate((root) => tabbableIn(root).map((element) => element.id));

/** Where Tab really goes, from the top of the page until it leaves it. */
async function walked(page: Page, presses: number): Promise<string[]> {
  const stops: string[] = [];
  for (let press = 0; press < presses; press++) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => {
      let at = document.activeElement;
      while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
      return at?.id ?? "";
    });
    if (id === "" || (id === stops[0] && stops.length > 1)) break;
    if (id !== stops.at(-1)) stops.push(id);
  }
  return stops;
}

test("lists what Tab reaches, in its order", { tag }, async ({ page, browserName }) => {
  await open(page);
  const list = await listed(page, "#controls");
  expect(list).toContain("last");
  // Safari's Tab passes links by, unless its user has asked for them, and a group whose chosen button
  // is disabled. WebKit on Linux goes to links.
  const links = process.platform === "linux" ? [] : ["link"];
  const passed = browserName === "webkit" ? [...links, "left"] : [];
  const reached = list.filter((id) => !passed.includes(id));
  expect(await walked(page, 45)).toEqual(reached);
});

test("puts a positive tabindex first, as Tab does", { tag }, async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    document.querySelector("#controls")?.remove();
    document.querySelector("#ordered")?.removeAttribute("hidden");
  });
  const list = await listed(page, "#ordered");
  expect(list).toEqual(["first", "second", "third"]);
  expect(await walked(page, 5)).toEqual(list);
});

test("says of every element what focus() does", { tag }, async ({ page, browserName }) => {
  await open(page);
  const wrong = await page.evaluate(() => {
    const all: Element[] = [];
    const collect = (root: ParentNode) => {
      for (const element of root.querySelectorAll<HTMLElement>("*")) {
        all.push(element);
        if (element.shadowRoot) collect(element.shadowRoot);
      }
    };
    collect(document.getElementById("controls") as HTMLElement);
    return all
      .filter((element) => {
        (document.activeElement as HTMLElement | null)?.blur();
        const before = isFocusable(element);
        (element as HTMLElement).focus();
        // Asked of its own tree: from outside, a shadow root's host seems to have the focus.
        const now = (element.getRootNode() as Document | ShadowRoot).activeElement;
        return before !== (now === element);
      })
      .map((element) => element.id || element.localName);
  });
  // Safari gives the focus to what no slot draws, where nobody sees it. We say no all the same.
  expect(wrong).toEqual(browserName === "webkit" ? ["lost"] : []);
});
