import { expect, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const show = { id: "article-header", show: "block" };
const long =
  "How to tell in one afternoon whether an old rowing boat is worth a whole winter of your life or not";
const article = (title: string) => ({
  id: "a",
  href: "/a",
  title,
  summary: "She stood behind a hay cart with her name still on the stern.",
  topics: [{ id: "boats", name: "Boats", href: "/boats" }],
  authors: [{ id: "ines", name: "Ines Haddad" }],
  published: "2026-03-03",
  words: 2070,
});

for (const width of [390, 1280]) {
  test(`can be read on a white picture, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, show, { props: { look: "cover" } });
    await page.addStyleTag({
      content:
        "figure svg{background:#fff!important}figure > div > div:first-child svg *{fill:#fff!important}",
    });
    const cover = page.locator("figure");
    for (const text of [
      cover.getByRole("link", { name: "Boats" }),
      cover.getByRole("heading"),
      cover.getByText("She stood behind"),
      cover.getByText("Mar 3, 2026"),
    ]) {
      expect(await leastContrast(page, text)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("puts a long title below the picture on a phone, and on it on a wide page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show, { props: { look: "cover", article: article(long) } });
  const title = page.getByRole("heading");
  const picture = page.locator("figure svg").first();
  const isOnIt = async () => {
    const [words, ground] = [await title.boundingBox(), await picture.boundingBox()];
    return (words?.y ?? 0) < (ground?.y ?? 0) + (ground?.height ?? 0);
  };
  expect(await isOnIt()).toBe(false);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await isOnIt()).toBe(true);
});

test("runs to both edges of a phone with its picture, and with nothing else", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const look of ["start", "centered", "split", "cover"]) {
    await openPiece(page, show, { props: { look } });
    const picture = await page.locator("figure svg").first().boundingBox();
    expect([picture?.x, picture?.width], look).toEqual([0, 390]);
    expect((await page.getByRole("heading").boundingBox())?.x, look).toBe(16);
    expect((await page.locator("figcaption").boundingBox())?.x, look).toBe(16);
  }
});
