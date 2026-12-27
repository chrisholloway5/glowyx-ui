import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("app-screen");
test.use({ viewport: { width: 1280, height: 700 } });

const frame = (page: Page) => page.locator("[data-slot=app-screen]");
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const line = (page: Page, number: number) =>
  page.locator("[data-slot=app-screen] a[href]").filter({ hasText: new RegExp(`^${number}\\. `) });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const scrolled = (part: Locator) => part.evaluate((element) => Math.round(element.scrollTop));
const skipLinks = (page: Page) => page.getByRole("navigation", { name: "Skip links" });
const linkNames = (page: Page) => skipLinks(page).getByRole("link").allTextContents();

for (const width of [320, 768, 1280]) {
  test(`${width} px: the body scrolls and the page does not`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await open(page, "Notes");
    const main = page.getByRole("main");
    expect((await boxOf(frame(page))).height).toBe(640);
    expect((await boxOf(page.getByRole("banner"))).y).toBe(0);
    expect((await boxOf(page.getByRole("contentinfo"))).bottom).toBe(640);
    await main.focus();
    await page.keyboard.press("PageDown");
    await expect.poll(() => scrolled(main)).toBeGreaterThan(100);
    expect((await boxOf(page.getByRole("banner"))).y).toBe(0);
    expect(
      await page.evaluate(() => {
        const { scrollHeight, scrollWidth } = document.documentElement;
        return [scrollHeight, scrollWidth, scrollY];
      }),
    ).toEqual([640, width, 0]);
  });
}

test("it is as large before the page comes to life as after it", async ({ page }) => {
  const places = async () => [
    await boxOf(page.getByRole("banner")),
    await boxOf(page.getByRole("main")),
    await boxOf(page.getByRole("contentinfo")),
  ];
  await open(page, "Notes", { hydrate: "never" });
  const before = await places();
  await open(page, "Notes");
  expect(await places()).toEqual(before);
});

test("in an app it fills the main part, and is no second one", async ({ page }) => {
  await open(page, "InAnApp");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  const [outer, inner] = [await boxOf(main), await boxOf(frame(page))];
  expect(inner).toEqual(outer);
  expect(outer.x).toBe(200);
  expect(await main.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
  await expect(page.getByRole("heading", { level: 2, name: "Boathouse notes" })).toBeVisible();
  // One banner and no footer: those in the main part are its own.
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
});

test("with a height of its own it stands in a page that scrolls", async ({ page }) => {
  await open(page, "Preview");
  const box = await boxOf(frame(page));
  expect([box.y, box.height]).toEqual([300, 320]);
  await page.evaluate(() => scrollTo(0, 200));
  await expect.poll(async () => (await boxOf(frame(page))).y).toBe(100);
});

test("a link to each pane shows when it has the focus, and leads there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Panes");
  await expect(skipLinks(page).getByRole("link")).toHaveCount(3);
  expect(await linkNames(page)).toEqual([
    "Skip to Folders",
    "Skip to Chats",
    "Skip to Conversation",
  ]);
  const link = skipLinks(page).getByRole("link", { name: "Skip to Conversation" });
  /** Whether what is seen at its middle is the link. */
  const isSeen = () =>
    link.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  expect(await isSeen()).toBe(false);
  await link.focus();
  await expect.poll(isSeen).toBe(true);
  await page.keyboard.press("Enter");
  await expect(region(page, "Conversation")).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrolled(region(page, "Conversation"))).toBeGreaterThan(100);
  expect(await scrolled(region(page, "Chats"))).toBe(0);
});

test("a pane that has no room has no link, and is found where it was left", async ({ page }) => {
  await open(page, "Panes");
  const chats = region(page, "Chats");
  await chats.evaluate((element) => {
    element.scrollTop = 150;
  });
  await page.setViewportSize({ width: 700, height: 700 });
  await expect.poll(() => linkNames(page)).toEqual(["Skip to Chats", "Skip to Conversation"]);
  await page.setViewportSize({ width: 400, height: 700 });
  await expect.poll(() => linkNames(page)).toEqual(["Skip to Conversation"]);
  await expect(chats).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 700 });
  await expect.poll(() => linkNames(page)).toHaveLength(3);
  expect(await scrolled(chats)).toBe(150);
});

test("a List Detail has links to what it shows", async ({ page }) => {
  await open(page, "Letters");
  await expect.poll(() => linkNames(page)).toEqual(["Skip to All letters", "Skip to Letter"]);
  await page.setViewportSize({ width: 400, height: 700 });
  await expect.poll(() => linkNames(page)).toEqual(["Skip to All letters"]);
  await skipLinks(page).getByRole("link").focus();
  await page.keyboard.press("Enter");
  await expect(region(page, "All letters")).toBeFocused();
  await page.getByRole("button", { name: "Harbour office" }).click();
  await expect.poll(() => linkNames(page)).toEqual(["Skip to Letter"]);
  await page.getByRole("button", { name: "Letters" }).click();
  await expect.poll(() => linkNames(page)).toEqual(["Skip to All letters"]);
});

for (const [scene, pane] of [
  ["Panes", "Conversation"],
  ["Letters", "Letter"],
] as const) {
  test(`${scene}: what gets the focus is clear of the bars of its pane`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    if (scene === "Letters") await page.getByRole("button", { name: "Rowing club" }).click();
    const inside = region(page, pane);
    const head = inside.locator("[data-slot=app-screen-header]");
    const foot = inside.locator("[data-slot=app-screen-footer]");
    const isClear = async (number: number) => {
      const row = inside.getByRole("link", { name: new RegExp(`^${number}\\. `) });
      await row.focus();
      const { y, bottom } = await boxOf(row);
      expect(y).toBeGreaterThanOrEqual((await boxOf(head)).bottom);
      expect(bottom).toBeLessThanOrEqual((await boxOf(foot)).y);
    };
    await expect(inside).toHaveCSS("scroll-padding-top", /px/);
    await isClear(30);
    await isClear(5);
    // Both stay where they are.
    const { y, bottom } = await boxOf(inside);
    expect((await boxOf(head)).y).toBe(y);
    expect((await boxOf(foot)).bottom).toBe(bottom);
  });
}

test("a pane with little in it has its footer at the lower edge", async ({ page }) => {
  await open(page, "Panes");
  await page.getByRole("button", { name: "Print shop" }).click();
  const conversation = region(page, "Conversation");
  await expect(conversation.getByRole("link")).toHaveCount(2);
  expect((await boxOf(conversation.locator("[data-slot=app-screen-footer]"))).bottom).toBe(700);
});

test("each content of a pane is found again where it was left", async ({ page }) => {
  await open(page, "Panes");
  const conversation = region(page, "Conversation");
  const go = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await conversation.evaluate((element) => {
    element.scrollTop = 420;
  });
  await go("Harbour office");
  await expect.poll(() => scrolled(conversation)).toBe(0);
  await go("Rowing club");
  await expect.poll(() => scrolled(conversation)).toBe(420);
});

test("in a low window the header scrolls away and the footer stays", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await open(page, "Notes");
  const main = page.getByRole("main");
  // The frame scrolls now, and so it needs a stop for the keys.
  await expect(main).toHaveAttribute("tabindex", "0");
  await main.focus();
  await page.keyboard.press("PageDown");
  await expect
    .poll(async () => (await boxOf(page.getByRole("banner"))).bottom)
    .toBeLessThanOrEqual(0);
  const foot = await boxOf(page.getByRole("contentinfo"));
  expect(foot.bottom).toBe(320);
  await line(page, 30).focus();
  expect((await boxOf(line(page, 30))).bottom).toBeLessThanOrEqual(foot.y);
  // Its last line isn't behind the footer.
  await frame(page).evaluate((element) => element.scrollTo(0, element.scrollHeight));
  expect((await boxOf(line(page, 40))).bottom).toBeLessThanOrEqual(foot.y);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(320);
});

test("the header grows with its text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "LongTitle");
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const title = page.getByRole("heading", { level: 1 });
  await expect.poll(async () => (await boxOf(title)).height).toBeGreaterThan(90);
  const [text, bar] = [await boxOf(title), await boxOf(page.getByRole("banner"))];
  expect(text.y).toBeGreaterThanOrEqual(bar.y);
  expect(text.bottom).toBeLessThanOrEqual(bar.bottom);
  expect(await title.evaluate((h1) => h1.scrollWidth - h1.clientWidth)).toBe(0);
  expect(await frame(page).evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
});

test("a phone's keyboard makes it shorter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "Notes");
  await page.evaluate(() => {
    const view = window.visualViewport as VisualViewport;
    Object.defineProperty(view, "height", { configurable: true, value: 400 });
    view.dispatchEvent(new Event("resize"));
  });
  await expect.poll(async () => (await boxOf(frame(page))).height).toBe(400);
  expect((await boxOf(page.getByRole("contentinfo"))).bottom).toBe(400);
});

test("what is at the lower edge keeps clear of the bar that a phone has there", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only its tools can say that there is one");
  const session = await page.context().newCDPSession(page);
  await session.send(
    "Emulation.setSafeAreaInsetsOverride" as "Emulation.setEmulatedMedia",
    { insets: { top: 47, bottom: 34, left: 0, right: 0 } } as object,
  );
  await page.setViewportSize({ width: 390, height: 700 });
  const foot = page.locator("[data-slot=app-screen-footer]");
  for (const scene of ["Notes", "Panes"]) {
    await open(page, scene);
    await expect(foot).toHaveCSS("padding-bottom", "34px");
    expect((await boxOf(foot)).bottom).toBe(700);
    expect((await boxOf(page.getByRole("banner"))).y).toBe(47);
  }
  await open(page, "Bare");
  const main = page.getByRole("main");
  await main.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  expect((await boxOf(line(page, 40))).bottom).toBeLessThanOrEqual(700 - 34);
});

test("on paper all of it is there", async ({ page }) => {
  await open(page, "Notes");
  await page.emulateMedia({ media: "print" });
  const { bottom } = await boxOf(line(page, 40));
  expect((await boxOf(frame(page))).bottom).toBeGreaterThan(bottom);
  expect(bottom).toBeGreaterThan(1000);
});
