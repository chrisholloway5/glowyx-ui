import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tabs-sync");
test.use({ viewport: { width: 800, height: 600 } });

const list = (page: Page, name: string) => page.getByRole("tablist", { name });
const tab = (page: Page, name: string, value: string) =>
  list(page, name).getByRole("tab", { name: value });
const topOf = async (page: Page, name: string) => (await list(page, name).boundingBox())?.y ?? NaN;

/** Brings a list to the middle of the window. */
const toMiddle = (page: Page, name: string) =>
  list(page, name).evaluate((el) => el.scrollIntoView({ block: "center" }));

/** Presses a tab, and says where its list was seen from then on, in whole pixels. */
const pressAndWatch = (page: Page, name: string, value: string) =>
  tab(page, name, value).evaluate(async (el) => {
    const top = () => Math.round(el.closest("[role=tablist]")?.getBoundingClientRect().y ?? -1);
    const seen = new Set([top()]);
    (el as HTMLElement).click();
    for (let frame = 0; frame < 10; frame++) {
      // After the frame has been painted, and before anything else happens.
      await new Promise((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = resolve;
        requestAnimationFrame(() => port2.postMessage(0));
      });
      seen.add(top());
    }
    return [...seen];
  });

for (const scene of ["Page", "Wrapped", "Pane", "Islands"]) {
  test(`the pressed tabs stay at their place while those above grow and shrink, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await expect(list(page, "Write")).toBeVisible();
    await toMiddle(page, "Test");
    for (const value of ["Vue", "Svelte", "React"]) {
      expect(await pressAndWatch(page, "Test", value), value).toHaveLength(1);
      for (const name of ["Install", "Write", "Test"]) {
        await expect(tab(page, name, value)).toHaveAttribute("aria-selected", "true");
      }
    }
  });
}

test("with the mouse and with the arrow keys too, and the tab keeps the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Page");
  await toMiddle(page, "Test");
  const top = await topOf(page, "Test");
  await tab(page, "Test", "Vue").click();
  await expect(tab(page, "Install", "Vue")).toHaveAttribute("aria-selected", "true");
  expect(Math.abs((await topOf(page, "Test")) - top)).toBeLessThan(1);
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Test", "Svelte")).toBeFocused();
  await expect(tab(page, "Install", "Svelte")).toHaveAttribute("aria-selected", "true");
  expect(Math.abs((await topOf(page, "Test")) - top)).toBeLessThan(1);
});

test("the page glides nowhere, also when it scrolls smoothly", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Page");
  await toMiddle(page, "Test");
  await page.addStyleTag({ content: "html{scroll-behavior:smooth}" });
  expect(await pressAndWatch(page, "Test", "Vue")).toHaveLength(1);
});

test("the choice is there at the next visit, and reaches the other window", {
  tag: "@engines",
}, async ({ page, context }) => {
  await open(page, "Page");
  const other = await context.newPage();
  await open(other, "Page");
  await toMiddle(page, "Test");
  await tab(page, "Test", "Svelte").click();
  await expect(tab(other, "Write", "Svelte")).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(tab(page, "Write", "Svelte")).toHaveAttribute("aria-selected", "true");
});
