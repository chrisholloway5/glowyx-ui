import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectGoesOnFromPause, itemPage, picture } from "./page.js";

const { open } = itemPage("beam-connector");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("No box");
  return found;
};
/** The first and the last point of a line, on the page. */
const ends = (page: Page, line: number) =>
  page
    .locator("[data-beam-connector-line]")
    .nth(line)
    .locator("path")
    .first()
    .evaluate((el) => {
      const path = el as unknown as SVGPathElement;
      const at = (length: number) => {
        const { x, y } = path
          .getPointAtLength(length)
          .matrixTransform(path.getScreenCTM() as DOMMatrix);
        return { x, y };
      };
      return [at(0), at(path.getTotalLength())] as const;
    });

/** Waits until the first line runs from the right side of Mail to the left side of Hub. */
const expectJoined = (page: Page) =>
  expect
    .poll(async () => {
      const [mail, hub] = [
        await box(page.getByText("Mail", { exact: true })),
        await box(page.getByRole("link")),
      ];
      const [from, to] = await ends(page, 0);
      return Math.max(
        Math.abs(from.x - mail.x - mail.width),
        Math.abs(from.y - mail.y - mail.height / 2),
        Math.abs(to.x - hub.x),
        Math.abs(to.y - hub.y - hub.height / 2),
      );
    })
    .toBeLessThan(1.1);

test("joins the edges of its nodes, and follows them", async ({ page }) => {
  await open(page, "Tools");
  await expectJoined(page);
  await page.getByRole("button", { name: "Grow" }).click();
  await expect
    .poll(async () => (await box(page.getByText("Mail", { exact: true }))).width)
    .toBeGreaterThan(200);
  await expectJoined(page);
  await page.setViewportSize({ width: 420, height: 700 });
  // Now they stand below each other.
  await expect
    .poll(async () => {
      const mail = await box(page.getByText("Mail", { exact: true }));
      const [from] = await ends(page, 0);
      return Math.abs(from.y - mail.y - mail.height);
    })
    .toBeLessThan(1.1);
});

test("calls a node by what can be read in it", async ({ page }) => {
  await open(page, "Tools");
  await expect(page.getByRole("listitem")).toHaveText(["Mail to Hub", "Files to Hub"]);
});

test("goes on from its pause", async ({ page }) => {
  const root = await open(page, "Tools");
  await expectGoesOnFromPause(page, root);
});

test("runs its light on the line and nowhere else", async ({ page }) => {
  const root = await open(page, "Tools");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await root.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.currentTime = Number(animation.effect?.getComputedTiming().duration) / 2;
    }
  });
  const lane = await box(page.locator("[data-pulse-lane]").first());
  const middle = Math.round(lane.y + lane.height / 2);
  const shot = await picture(page, {
    x: Math.round(lane.x),
    y: middle - 12,
    width: Math.round(lane.width),
    height: 24,
  });
  const colour = (y: number) =>
    Math.max(
      ...Array.from({ length: shot.width - 12 }, (_, x) => {
        const [r = 0, g = 0, b = 0] = shot.at(x + 6, y);
        return Math.max(r, g, b) - Math.min(r, g, b);
      }),
    );
  expect(Math.max(colour(11), colour(12), colour(13))).toBeGreaterThan(80);
  expect(colour(5)).toBeLessThan(15);
  expect(colour(19)).toBeLessThan(15);
});

test("leaves links in nodes where they are", async ({ page }) => {
  await open(page, "Tools");
  await page.getByRole("button", { name: "Grow" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Hub" })).toBeFocused();
  await page.getByRole("link", { name: "Hub" }).click();
  await expect(page).toHaveURL(/#hub$/);
});
