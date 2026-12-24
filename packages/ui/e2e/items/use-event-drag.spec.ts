import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-event-drag.fixture");
const everywhere = { tag: "@engines" };

const event = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const told = (page: Page) => page.locator("output").first();
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const middle = async (locator: Locator) => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};

test("moves an event to another day and hour, and opens nothing", everywhere, async ({ page }) => {
  await open(page);
  const { x, y } = await middle(event(page, "Lunch"));
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Two hours on, in the next column.
  await page.mouse.move(x + 100, y + 80, { steps: 5 });
  // It is there already, before it is let go.
  await expect(told(page)).toContainText("lunch 2026-12-22T04:00 2026-12-22T05:00");
  const target = await boxOf(page.getByTestId("2026-12-22"));
  expect((await boxOf(event(page, "Lunch"))).x).toBeCloseTo(target.x, 0);
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-22T04:00 2026-12-22T05:00");
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  // The next press is a press again.
  await page.waitForTimeout(80);
  await event(page, "Lunch").click();
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();
});

test("stretches an event by its edge, and draws a new one", everywhere, async ({ page }) => {
  await open(page);
  const edge = await middle(page.getByTestId("lunch-end"));
  await page.mouse.move(edge.x, edge.y);
  await page.mouse.down();
  await page.mouse.move(edge.x, edge.y + 44, { steps: 4 });
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-21T02:00 2026-12-21T04:00");

  const day = await boxOf(page.getByTestId("2026-12-22"));
  await page.mouse.move(day.x + 50, day.y + 42);
  await page.mouse.down();
  await page.mouse.move(day.x + 50, day.y + 98, { steps: 4 });
  await page.mouse.up();
  await expect(told(page)).toContainText("new 2026-12-22T01:00:00Z 2026-12-22T02:30:00Z");
});

test("puts an event back from a place that is refused, and on Escape", async ({ page }) => {
  await open(page);
  const { x, y } = await middle(event(page, "Lunch"));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 200, y + 80, { steps: 5 });
  await expect(event(page, "Lunch")).toHaveAttribute("data-refused", "");
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-21T02:00 2026-12-21T03:00");

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y, { steps: 5 });
  await page.keyboard.press("Escape");
  await expect(told(page)).toContainText("lunch 2026-12-21T02:00 2026-12-21T03:00");
  await page.mouse.up();
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
});

test("scrolls the box while an event is held at its edge", everywhere, async ({ page }) => {
  await open(page);
  const scroller = page.getByTestId("scroller");
  const { x, y } = await middle(event(page, "Lunch"));
  const box = await boxOf(scroller);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height - 6, { steps: 5 });
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
  await page.mouse.up();
  const at = await scroller.evaluate((el) => el.scrollTop);
  // The event is under the pointer, wherever the box has gone, and the box has come to rest.
  const lunch = await boxOf(event(page, "Lunch"));
  expect(Math.abs(lunch.y + lunch.height / 2 - (box.y + box.height - 6))).toBeLessThan(20);
  await page.waitForTimeout(100);
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(at);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("the focus goes with an event that the keys move", everywhere, async ({ page }) => {
  await open(page);
  await event(page, "Lunch").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(event(page, "Lunch")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.getByText("Tuesday 22 December, 02:15 to 03:30")).toBeAttached();
  await page.keyboard.press("Enter");
  await expect(told(page)).toContainText("lunch 2026-12-22T02:15 2026-12-22T03:30");
  await expect(event(page, "Lunch")).toBeFocused();
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  // Enter opens it again now.
  await page.keyboard.press("Enter");
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();
});

test("an event that the keys move stays in sight", async ({ page }) => {
  await open(page);
  await event(page, "Lunch").focus();
  await page.keyboard.press("Space");
  for (let i = 0; i < 28; i++) await page.keyboard.press("ArrowDown");
  const [lunch, box] = [
    await boxOf(event(page, "Lunch")),
    await boxOf(page.getByTestId("scroller")),
  ];
  expect(lunch.y + lunch.height).toBeLessThanOrEqual(box.y + box.height + 1);
  await page.keyboard.press("Escape");
  await expect(told(page)).toContainText("lunch 2026-12-21T02:00 2026-12-21T03:00");
  await expect(event(page, "Lunch")).toBeFocused();
});

test("brings something in from outside", everywhere, async ({ page }) => {
  await open(page);
  const { x, y } = await middle(event(page, "Bring Task"));
  const day = await boxOf(page.getByTestId("2026-12-22"));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(day.x + 50, day.y + 122, { steps: 6 });
  await expect(event(page, "Task")).toBeVisible();
  await page.mouse.up();
  await expect(told(page)).toContainText("task 2026-12-22T03:00:00Z 2026-12-22T04:00:00Z");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Real touches, which scroll as those of a phone do. */
  const finger = async (page: Page) => {
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: object[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints: points as never });
    return {
      down: (x: number, y: number) => touch("touchStart", [{ x, y }]),
      move: async (from: number, x: number, to: number) => {
        for (let i = 1; i <= 8; i++) {
          await touch("touchMove", [{ x, y: from + ((to - from) * i) / 8 }]);
        }
      },
      up: () => touch("touchEnd", []),
    };
  };

  test("scrolls when it moves at once, and drags after a rest", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium takes real touches from a test");
    await open(page);
    const scroller = page.getByTestId("scroller");
    const scrolled = () => scroller.evaluate((el) => el.scrollTop);
    const { x, y } = await middle(event(page, "Lunch"));
    const { down, move, up } = await finger(page);

    await down(x, y);
    await move(y, x, y - 60);
    await up();
    await expect.poll(scrolled).toBeGreaterThan(20);
    await expect(told(page)).toContainText("lunch 2026-12-21T02:00 2026-12-21T03:00");
    // The page may still roll on.
    await page.waitForTimeout(300);
    await scroller.evaluate((el) => el.scrollTo(0, 0));

    await down(x, y);
    await expect(event(page, "Lunch")).toHaveAttribute("data-dragging", "");
    await move(y, x, y + 80);
    await expect(told(page)).toContainText("lunch 2026-12-21T04:00 2026-12-21T05:00");
    await up();
    expect(await scrolled()).toBe(0);
    await expect(event(page, "Lunch")).not.toHaveAttribute("data-dragging");
    await expect(told(page)).toContainText("lunch 2026-12-21T04:00 2026-12-21T05:00");
  });
});
