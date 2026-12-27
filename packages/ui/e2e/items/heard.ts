import type { Page } from "@playwright/test";

/**
 * Writes down what the page's live regions say from now on, one text for each change, as a screen reader
 * would read it out. Call the answer to get the list: to see that something is said, and only once.
 */
export async function listen(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const live = "[role=alert], [role=status], [aria-live=polite], [aria-live=assertive]";
    const heard: string[] = [];
    Object.assign(window, { heard });
    const last = new Map<Element, string>();
    const words = (region: Element) => region.textContent?.replace(/\s+/g, " ").trim() ?? "";
    for (const region of document.querySelectorAll(live)) last.set(region, words(region));
    new MutationObserver(() => {
      for (const region of document.querySelectorAll(live)) {
        const text = words(region);
        // One that comes together with its text isn't read, so it doesn't count.
        if (last.has(region) && text && text !== last.get(region)) heard.push(text);
        last.set(region, text);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  return () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
}
