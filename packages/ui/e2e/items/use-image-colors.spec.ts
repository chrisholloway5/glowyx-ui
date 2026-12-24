import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const show = fixture("../items/use-image-colors.fixture");

const picture =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><path fill="#1e46c8" d="M0 0h400v300H0z"/><path fill="#f0821e" d="M0 0h100v300H0z"/></svg>';

/** A page of its own site with a card for each address. `asked` fills with what the pictures' sites hear. */
async function open(page: Page, addresses: string[], dark = false) {
  const asked: string[] = [];
  const search = new URLSearchParams(addresses.map((src) => ["src", src]));
  await page.route(/glowyx\.test|other\.test/, (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: "" });
    asked.push(pathname);
    if (pathname === "/gone.svg") return route.fulfill({ status: 404 });
    // Playwright lets everybody read what doesn't say.
    const readers = pathname === "/shut.svg" ? "http://nobody.test" : "*";
    return route.fulfill({
      contentType: "image/svg+xml",
      body: picture,
      ...(hostname === "other.test" && { headers: { "Access-Control-Allow-Origin": readers } }),
    });
  });
  await page.goto(`http://glowyx.test/?${search}`);
  await show(page, { dark });
  return asked;
}
const said = async (page: Page, at = 0) =>
  JSON.parse((await page.getByRole("status").nth(at).textContent()) ?? "");

test("reads the colours of a picture, and loads it once for two cards", {
  tag: "@engines",
}, async ({ page }) => {
  const asked = await open(page, ["/cover.svg", "/cover.svg"]);
  for (const at of [0, 1]) {
    await expect.poll(async () => (await said(page, at)).status).toBe("loaded");
    const { main, shares } = await said(page, at);
    // The blue one is larger, and has more colour.
    expect(main).toMatch(/^oklch\(0\.4\d+ 0\.2\d* 26\d/);
    expect(shares).toEqual([expect.closeTo(0.75, 1), expect.closeTo(0.25, 1)]);
  }
  expect(asked).toEqual(["/cover.svg"]);
});

test("says when another site doesn't let it read", { tag: "@engines" }, async ({ page }) => {
  await open(page, [
    "http://other.test/open.svg",
    "http://other.test/shut.svg",
    "http://other.test/gone.svg",
    "/gone.svg",
  ]);
  const statuses = async () =>
    Promise.all([0, 1, 2, 3].map(async (at) => (await said(page, at)).status));
  await expect.poll(statuses).toEqual(["loaded", "blocked", "blocked", "error"]);
});

test("the card is light by day and dark in the dark", { tag: "@engines" }, async ({ page }) => {
  await open(page, ["/cover.svg"]);
  await expect.poll(async () => (await said(page)).status).toBe("loaded");
  const lightness = () =>
    page.locator("article").evaluate((card) => {
      const { backgroundColor, color } = getComputedStyle(card);
      const canvas = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      return [backgroundColor, color].map((color) => {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data as unknown as number[];
        return ((r ?? 0) + (g ?? 0) + (b ?? 0)) / 3 > 128 ? "light" : "dark";
      });
    });
  expect(await lightness()).toEqual(["light", "dark"]);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await expect.poll(lightness).toEqual(["dark", "light"]);
});
