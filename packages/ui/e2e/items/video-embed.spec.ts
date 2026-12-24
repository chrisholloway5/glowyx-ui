import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/video-embed.fixture");

/** Answers for the other site, and notes what is asked of it. */
async function answer(page: Page) {
  const asked: string[] = [];
  await page.route("https://films.test/**", async (route) => {
    asked.push(route.request().url());
    await route.fulfill({ contentType: "text/html", body: "<button>Pause</button>" });
  });
  return asked;
}

test("a press loads the frame in the same box and moves the focus into it", {
  tag: "@engines",
}, async ({ page }) => {
  const asked = await answer(page);
  await open(page);
  const film = page.getByTestId("film");
  const before = await film.boundingBox();
  expect(before?.height).toBeCloseTo(270, 0);
  expect(asked).toEqual([]);
  await film.getByRole("button", { name: "Play video: A lock" }).click();
  await expect(film).toHaveAttribute("data-loaded", "");
  expect(asked).toEqual(["https://films.test/embed/1?autoplay=1"]);
  expect(await film.boundingBox()).toEqual(before);
  await expect(film.locator("iframe")).toBeFocused();
  // On to the site's own button, and not to a link that lies under the frame.
  await page.keyboard.press("Tab");
  await expect(film.frameLocator("iframe").getByRole("button", { name: "Pause" })).toBeFocused();
  await expect(film.getByRole("link", { name: "Privacy" })).toBeHidden();
});

test("a link in the notice is pressed by itself, the rest of the notice plays", async ({
  page,
}) => {
  await answer(page);
  await open(page);
  const film = page.getByTestId("film");
  await film.getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/#privacy$/);
  await expect(film.locator("iframe")).toHaveCount(0);
  const notice = await film.locator("[data-slot=video-embed-notice]").boundingBox();
  await page.mouse.click((notice?.x ?? 0) + 30, (notice?.y ?? 0) + 12);
  await expect(film.locator("iframe")).toHaveCount(1);
});

test("a small box grows with its words, and none lies on another", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const crowded = page.getByTestId("crowded");
  const bottomAndTop = async (slot: string) => {
    const box = await crowded.locator(`[data-slot=video-embed-${slot}]`).boundingBox();
    if (!box) throw new Error(`${slot} has no box`);
    return { top: box.y, bottom: box.y + box.height };
  };
  const [title, mark, notice] = [
    await bottomAndTop("title-text"),
    await bottomAndTop("mark"),
    await bottomAndTop("notice"),
  ];
  expect(mark.top).toBeGreaterThanOrEqual(title.bottom);
  expect(notice.top).toBeGreaterThanOrEqual(mark.bottom);
  const box = await crowded.boundingBox();
  expect(notice.bottom).toBeLessThanOrEqual((box?.y ?? 0) + (box?.height ?? 0) + 1);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("the focus is seen, outside of the box that cuts off the rest", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    await open(page);
    const film = page.getByTestId("film");
    await expect(film).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Tab");
    await expect(film.getByRole("button")).toBeFocused();
    await expect(film).toHaveCSS("outline-style", "solid");
    await expect(film).toHaveCSS("outline-width", "2px");
  });
});
