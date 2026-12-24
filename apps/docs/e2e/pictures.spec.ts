import { expect, test } from "@playwright/test";

// Pictures are taken when the site goes online. Here there may be all of them, some or none.
test("a list shows the pictures that there are, and holds the place of the others", async ({
  page,
}) => {
  const lost: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes("/pictures/") && !response.ok()) lost.push(response.url());
  });
  await page.goto("/docs/components/button/");
  const plates = page.locator('[style*="--picture"]:visible');
  await expect(plates.first()).toBeVisible();
  for (const plate of await plates.all()) {
    await plate.scrollIntoViewIfNeeded();
    const box = await plate.boundingBox();
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(640 / 400, 1);
  }
  await page.waitForLoadState("networkidle");
  expect(lost).toEqual([]);
});

test("one picture is fetched for each piece, that of the page's mode", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/pictures/")) asked.push(request.url());
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/docs/components/button/");
  await page.locator('[style*="--picture"]:visible').last().scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(asked.filter((address) => address.endsWith("-light.webp"))).toEqual([]);
});
