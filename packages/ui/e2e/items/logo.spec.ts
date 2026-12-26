import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/logo.fixture");

/** Which of its two drawings a logo shows. */
async function shown(page: Page, name: string) {
  const [light, dark] = await Promise.all([
    page.getByTestId(`${name}-light`).isVisible(),
    page.getByTestId(`${name}-dark`).isVisible(),
  ]);
  return light && dark ? "both" : light ? "light" : dark ? "dark" : "neither";
}

for (const dark of [false, true]) {
  test(`shows the version of the nearest mode, on a ${dark ? "dark" : "light"} page`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dark });
    expect(await shown(page, "page")).toBe(dark ? "dark" : "light");
    expect(await shown(page, "in-dark")).toBe("dark");
    expect(await shown(page, "in-light")).toBe("light");
    // The other one isn't in the page at all.
    await expect(page.getByTestId("set-dark")).toBeVisible();
    await expect(page.getByTestId("set-light")).toHaveCount(0);
  });

  test(`follows the class dark in an app without our tokens, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const host = "*{--glowyx-if-light:initial;--glowyx-if-dark:initial}";
    await open(page, { dark, host });
    expect(await shown(page, "page")).toBe(dark ? "dark" : "light");
    expect(await shown(page, "in-dark")).toBe("dark");
  });
}

test("has one height, and the width follows from the drawing", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const size = async (selector: string) => {
    const box = await page.locator(selector).filter({ visible: true }).boundingBox();
    return [box?.width, box?.height].map((px) => Math.round(px ?? 0));
  };
  expect(await size("[data-testid=page] svg")).toEqual([112, 28]);
  await expect.poll(() => size("[data-testid=files] img")).toEqual([112, 28]);
  await expect.poll(() => size("[data-testid=box] img")).toEqual([160, 40]);
  // No wider than its place. The drawing gets smaller and isn't squeezed.
  expect(await size("[data-testid=narrow] svg")).toEqual([60, 40]);
  // The hidden version takes no room.
  expect(await size("[data-testid=page]")).toEqual([112, 28]);
});

test("the ink of the text reaches fills and lines, but opens nothing that is empty", async ({
  page,
}) => {
  await open(page);
  const svg = page.getByTestId("ink-light");
  await expect(svg.locator("rect")).toHaveCSS("fill", "rgb(1, 2, 3)");
  await expect(svg.locator("path")).toHaveCSS("stroke", "rgb(1, 2, 3)");
  await expect(svg.locator("path")).toHaveCSS("fill", "none");
});

test("writes the name where the file is broken", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("broken")).toHaveText("Tolverby");
  await expect(page.getByRole("img", { name: "Tolverby" })).toBeVisible();
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("a coloured logo stands on the ground it was made for", async ({ page }) => {
    await open(page);
    await expect(page.getByTestId("set-dark")).toHaveCSS("background-color", "rgb(0, 0, 0)");
    const plate = (id: string) =>
      page.getByTestId(id).evaluate((svg) => {
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("no canvas");
        context.fillStyle = getComputedStyle(svg).backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return context.getImageData(0, 0, 1, 1).data[0] ?? 0;
      });
    expect(await plate("page-light")).toBeGreaterThan(200);
    expect(await plate("in-dark-dark")).toBeLessThan(60);
  });
});
