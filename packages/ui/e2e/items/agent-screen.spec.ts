import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/agent-screen.fixture");

type Sent = { type: string; x?: number; y?: number; key?: string; text?: string };
const sent = async (page: Page) =>
  JSON.parse((await page.locator("output").textContent()) ?? "[]") as Sent[];

test("keeps its place and never shows an empty frame between two pictures", async ({ page }) => {
  await render(page);
  const stage = page.getByTestId("ltr").locator("[data-slot=agent-screen-stage]");
  await expect(stage.getByRole("img", { name: "One colour" })).toBeVisible();
  const before = await stage.boundingBox();
  expect(before?.width).toBeCloseTo((before?.height ?? 0) * 2, 0);
  await stage.evaluate((element) => {
    const seen = { empty: 0, frames: 0 };
    Object.assign(window, { seen });
    const look = () => {
      seen.frames += 1;
      const drawn = [...element.querySelectorAll("img")].some(
        (image) => image.complete && image.naturalWidth > 0,
      );
      if (!drawn) seen.empty += 1;
      requestAnimationFrame(look);
    };
    look();
  });
  for (const color of ["green", "blue", "teal"]) {
    await page.getByRole("button", { name: "Next picture" }).click();
    await expect(stage.getByRole("img", { name: "One colour" })).toHaveAttribute(
      "src",
      new RegExp(color),
    );
  }
  const seen = await page.evaluate(
    () => (window as unknown as { seen: { empty: number; frames: number } }).seen,
  );
  expect(seen.frames).toBeGreaterThan(3);
  expect(seen.empty).toBe(0);
  expect(await stage.boundingBox()).toEqual(before);
});

test("has the pointer's tip on its pixel at any scale, also from right to left", async ({
  page,
}) => {
  await render(page);
  for (const id of ["ltr", "rtl"]) {
    const stage = page.getByTestId(id).locator("[data-slot=agent-screen-stage]");
    const box = await stage.boundingBox();
    const tip = await stage.locator("[data-slot=agent-screen-arrow]").boundingBox();
    if (!box || !tip) throw new Error("nothing is drawn");
    expect(tip.x - box.x).toBeCloseTo(box.width * 0.25, 0);
    expect(tip.y - box.y).toBeCloseTo(box.height * 0.8, 0);
  }
});

test("has a width in a box that shrinks to fit", async ({ page }) => {
  await render(page);
  const box = await page.getByRole("group", { name: "In a box that shrinks to fit" }).boundingBox();
  expect(box?.width).toBeGreaterThan(250);
});

test("keeps its round corners in the colour of a person's control", async ({ page }) => {
  await render(page);
  const view = page.getByRole("group", { name: "Nothing below it" });
  const radius = (of: typeof view) =>
    of.evaluate((element) => Number.parseFloat(getComputedStyle(element).borderBottomLeftRadius));
  expect(await radius(view)).toBeGreaterThan(4);
  expect(await radius(view.locator("[data-slot=agent-screen-view]"))).toBe(await radius(view));
});

test("takes keys, presses and the wheel once control has come, and gives them back", {
  tag: "@engines",
}, async ({ page }) => {
  await render(page);
  const screen = page.getByTestId("ltr");
  const field = screen.getByRole("textbox", { name: "Remote screen" });
  await screen.getByRole("button", { name: "Take over" }).press("Enter");
  await expect(field).toBeFocused();
  // The Enter that asked for it is held no longer over there.
  expect(await sent(page)).toEqual([]);
  await page.keyboard.type("a@");
  await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  expect((await sent(page)).map(({ type, key }) => `${type} ${key}`)).toEqual([
    "keydown a",
    "keyup a",
    "keydown @",
    "keyup @",
    "keydown Tab",
    "keyup Tab",
  ]);
  await expect(field).toHaveValue("");

  const box = await field.boundingBox();
  if (!box) throw new Error("nothing is drawn");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // Out of the picture and still held.
  await page.mouse.move(box.x + box.width + 300, box.y + box.height / 2);
  const drag = (await sent(page)).at(-1);
  expect(drag).toMatchObject({ type: "pointermove", x: 999, button: 0 });
  // One pixel of the page is two over there, and Firefox tells whole ones only.
  expect(Math.abs((drag?.y ?? 0) - 250)).toBeLessThanOrEqual(2);
  await page.mouse.up();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.wheel(0, 100);
  await expect
    .poll(async () => (await sent(page)).at(-1))
    .toMatchObject({ type: "wheel", deltaX: 0 });
  // The page itself stays where it is.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.keyboard.down("Shift");
  await page.keyboard.press("Control+Alt+Escape");
  const back = screen.getByRole("button", { name: "Hand back" });
  await expect(back).toBeFocused();
  const count = (await sent(page)).length;
  await page.keyboard.up("Shift");
  await back.press("Enter");
  await expect(screen.getByRole("button", { name: "Take over" })).toBeFocused();
  expect(await sent(page)).toHaveLength(count);
});

test("lets go of a press when control is taken away under it", async ({ page }) => {
  await render(page);
  const screen = page.getByTestId("ltr");
  await screen.getByRole("button", { name: "Take over" }).click();
  await screen.getByRole("textbox").hover();
  await page.mouse.down();
  await page.keyboard.down("a");
  // By the app, and not by the mouse, which is held.
  await page
    .getByRole("button", { name: "Take it away" })
    .evaluate((button) => (button as HTMLButtonElement).click());
  await expect(screen.getByRole("textbox")).toHaveCount(0);
  await expect
    .poll(async () => (await sent(page)).slice(-2).map(({ type }) => type))
    .toEqual(["pointerup", "keyup"]);
  // The focus was in the field, which is gone.
  await expect(screen.getByRole("button", { name: "Take over" })).toBeFocused();
});

test("opens the large one from the small one, and Escape on the screen doesn't close it", async ({
  page,
}) => {
  await render(page);
  await page.getByRole("button", { name: "Small one Working" }).click();
  const dialog = page.getByRole("dialog", { name: "Large one" });
  await dialog.getByRole("button", { name: "Take over" }).click();
  await expect(dialog.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await sent(page)).at(-1)).toMatchObject({ key: "Escape" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Control+Alt+Escape");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 } });
  test("a tap presses, and the keyboard comes when it is asked for", {
    tag: "@engines",
  }, async ({ page }) => {
    await render(page);
    // Without this, a phone lays the page out 980 pixels wide and makes it small.
    await page.evaluate(() => {
      const viewport = document.createElement("meta");
      viewport.name = "viewport";
      viewport.content = "width=device-width, initial-scale=1";
      document.head.append(viewport);
    });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320);
    const screen = page.getByTestId("ltr");
    // The host of the page can be read beside the buttons.
    const host = await screen.locator("[data-slot=browser-frame-address]").boundingBox();
    expect(host?.width).toBeGreaterThan(80);
    await screen.getByRole("button", { name: "Take over" }).tap();
    const field = screen.getByRole("textbox");
    await expect(field).toHaveAttribute("inputmode", "none");
    await field.tap();
    const [down, up] = (await sent(page)).filter(({ type }) => type !== "pointermove");
    expect(down).toMatchObject({ type: "pointerdown", pointerType: "touch" });
    expect(up).toMatchObject({ type: "pointerup" });
    await screen.getByRole("button", { name: "Keyboard" }).tap();
    await expect(field).toHaveAttribute("inputmode", "text");
    await expect(field).toBeFocused();
    // What a phone's keyboard does on Android: it writes and deletes, and names no key.
    const count = (await sent(page)).length;
    await page.keyboard.insertText("mira");
    await page.evaluate(() => {
      document.execCommand("delete");
      document.execCommand("delete");
    });
    const typed = (await sent(page)).slice(count);
    expect(typed.map(({ type, key, text }) => `${type} ${key ?? text}`)).toEqual([
      "text mira",
      "keydown Backspace",
      "keyup Backspace",
      "keydown Backspace",
      "keyup Backspace",
    ]);
  });
});
