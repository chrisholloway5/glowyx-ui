import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import type { run } from "axe-core";
import { addresses } from "../src/content/addresses";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

async function axeProblems(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: axe });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: typeof run } };
    const { violations } = await axe.run("main");
    return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
  });
}

test("the theme button switches and remembers dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("the wireframe button goes with either theme, and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/components/button/");
  const html = page.locator("html");
  const wireframe = page.getByRole("button", { name: "Wireframe" });
  await expect(wireframe).toHaveAttribute("aria-pressed", "false");
  await wireframe.click();
  await expect(html).toHaveClass(/\bwireframe\b/);
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.reload();
  await expect(html).toHaveClass(/\bwireframe\b/);
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(wireframe).toHaveAttribute("aria-pressed", "true");
  await wireframe.click();
  await expect(html).not.toHaveClass(/\bwireframe\b/);
  await expect(html).toHaveClass(/\bdark\b/);
});

test("a template in its frame follows the theme and the wireframe switch at once", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const inside = page.frameLocator("iframe").locator("html");
  await expect(inside).toHaveClass(/framed/);
  await expect(inside).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(inside).toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Wireframe" }).click();
  await expect(inside).toHaveClass(/\bwireframe\b/);
});

test.describe("the theme maker", () => {
  const STYLE = "#glowyx-custom-theme";
  const token = (page: Page, name: string) =>
    page.evaluate(
      (each) => getComputedStyle(document.documentElement).getPropertyValue(each).trim(),
      name,
    );
  const brand = (page: Page) => page.getByRole("textbox", { name: "Brand colour", exact: true });
  const across = (page: Page) => page.getByRole("switch", { name: "Use it across these docs" });
  const kept = (page: Page) =>
    page.evaluate(() => JSON.parse(localStorage.getItem("glowyx-custom-theme") ?? "null")?.id);
  /** Everything has been worked out by then, and pressing something does something. */
  const open = async (page: Page, query = "") => {
    await page.goto(`/theme/${query}`);
    await expect(page.locator("form[data-ready]")).toBeAttached({ timeout: 30_000 });
  };
  const LEMON = "oklch(0.489 0.1 89.1)";
  /** Our own main colour, as the site's stylesheet has it. */
  const ours = async (page: Page) => {
    await page.goto("/docs/components/button/");
    return token(page, "--primary");
  };

  test.beforeEach(({ page }) => page.emulateMedia({ colorScheme: "light" }));

  test("a shared link dresses the whole page, popups too, and asks nobody else for anything", async ({
    page,
    baseURL,
  }) => {
    const away: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      // A second address of the site is ours too: the fonts may stand there.
      const own = [baseURL ?? "", addresses.live].filter(Boolean);
      if (!own.some((address) => url.startsWith(`${address}/`)) && !/^(?:data|blob):/.test(url))
        away.push(url);
    });
    await open(page, "?c=e6ff00&r=0.5&f=font-onest");
    await expect(brand(page)).toHaveValue("#e6ff00");
    await expect(page.getByText("Your colour is too light to read as text")).toBeVisible();
    await expect.poll(() => token(page, "--radius")).toBe("0.5rem");
    await page.getByRole("button", { name: "Take a booking" }).click();
    const dialog = page.getByRole("dialog", { name: "Take a booking" });
    await expect(dialog).toHaveCSS("font-family", /^"Onest Variable"/);
    await expect(dialog.getByRole("button", { name: "Book the place" })).toHaveCSS(
      "background-color",
      LEMON,
    );
    expect(await page.evaluate(() => document.fonts.check('16px "Onest Variable"'))).toBe(true);
    expect(away).toEqual([]);
  });

  test("a link that isn't a theme shows ours", async ({ page }) => {
    await open(page, "?c=red}&r=99&f=nope&t=../x");
    await expect(page.locator(STYLE)).toHaveCount(0);
    await expect(brand(page)).toHaveValue("#2351de");
  });

  test("any CSS colour can be typed, and a mistake changes nothing", async ({ page }) => {
    const cobalt = await ours(page);
    await open(page);
    await brand(page).fill("teal");
    await expect(page).toHaveURL(/\/theme\/\?c=008080$/);
    await expect(brand(page)).toBeFocused();
    const teal = await token(page, "--primary");
    expect(teal).not.toBe(cobalt);
    await brand(page).fill("tea");
    await expect(page.getByText("That isn't a colour.")).toBeVisible();
    expect(await token(page, "--primary")).toBe(teal);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(brand(page)).toHaveValue("#2351de");
    await expect(page).toHaveURL(/\/theme\/$/);
    expect(await token(page, "--primary")).toBe(cobalt);
  });

  test("a theme goes along to other pages and into their frames when it is kept, and comes back", async ({
    page,
  }) => {
    const cobalt = await ours(page);
    await open(page, "?c=e6ff00");
    await expect.poll(() => token(page, "--primary")).toBe(LEMON);
    // Not kept yet: another page has ours.
    expect(await ours(page)).toBe(cobalt);

    await open(page, "?c=e6ff00");
    await across(page).click();
    await expect.poll(() => kept(page)).toBe("custom:c=e6ff00");
    // A change right before a reload is there after it, as your own theme.
    await page.getByRole("button", { name: "Rose" }).click();
    await expect(page).toHaveURL(/c=be185d/);
    await page.reload();
    await expect(across(page)).toBeChecked();
    await expect(brand(page)).toHaveValue("#be185d");

    // Somebody's link shows another one, and doesn't take yours.
    await open(page, "?c=166534");
    await expect(across(page)).not.toBeChecked();
    expect(await kept(page)).toBe("custom:c=be185d");
    await page.getByRole("button", { name: "Back to your theme" }).first().click();
    await expect(brand(page)).toHaveValue("#be185d");
    await expect(across(page)).toBeChecked();

    await page.addInitScript(() => {
      requestAnimationFrame(() => {
        const { documentElement: root } = document;
        root.dataset.first = getComputedStyle(root).getPropertyValue("--primary");
      });
    });
    await page.goto("/docs/blocks/analytics-dashboard/");
    const rose = await token(page, "--primary");
    expect(rose).not.toBe(cobalt);
    expect(await page.locator("html").getAttribute("data-first")).toBe(rose);
    const inside = page.frameLocator("iframe").first().locator("html");
    await expect
      .poll(() => inside.evaluate((root) => getComputedStyle(root).getPropertyValue("--primary")))
      .toBe(rose);

    await open(page);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => kept(page)).toBeUndefined();
    expect(await ours(page)).toBe(cobalt);
  });

  test("a browser that stores nothing says so, and the page goes on", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked");
        },
      });
    });
    await open(page, "?c=e6ff00");
    await across(page).click();
    await expect(page.getByText("This browser blocks storage").first()).toBeVisible();
    await expect(across(page)).not.toBeChecked();
    await expect.poll(() => token(page, "--primary")).toBe(LEMON);
  });

  test("the way out is in the first view, and nothing scrolls sideways", async ({ page }) => {
    for (const [width, height] of [
      [1280, 800],
      [1024, 700],
      [768, 1024],
      [320, 640],
    ] as const) {
      await page.setViewportSize({ width, height });
      await open(page, "?r=1.5");
      for (const name of ["Get the CSS", "Copy link"]) {
        const role = name === "Copy link" ? "button" : "link";
        const shown = page.getByRole(role, { name }).filter({ visible: true });
        await expect(shown).toHaveCount(1);
        await expect(shown).toBeInViewport({ ratio: 1 });
      }
      const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await expect.poll(over, { message: `${width}` }).toBeLessThanOrEqual(0);
      await page.addStyleTag({ content: "html{font-size:200%}" });
      await expect.poll(over, { message: `${width}, large text` }).toBeLessThanOrEqual(0);
    }
  });

  test("a toast stays clear of the bar at the window's foot", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    await page.getByRole("button", { name: "Remind the class" }).click();
    const toast = page.getByText("18 people will get it.");
    await expect(toast).toBeVisible();
    await expect
      .poll(async () => {
        const [words, bar] = await Promise.all([
          toast.boundingBox(),
          page.locator("[data-foot-bar]").boundingBox(),
        ]);
        return (bar?.y ?? 0) - (words ? words.y + words.height : 0);
      })
      .toBeGreaterThan(15);
  });

  test("on paper the preview and the whole CSS remain", async ({ page }) => {
    await open(page);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("form", { name: "Theme" })).toBeHidden();
    await expect(page.locator("[data-foot-bar]")).toBeHidden();
    await expect(page.getByRole("region", { name: "Preview" })).toBeVisible();
    const box = page.getByRole("region", { name: "Theme CSS, Package" });
    expect(await box.evaluate((it) => it.scrollHeight - it.clientHeight)).toBeLessThanOrEqual(1);
  });

  test("has nothing that axe finds, in four themes", async ({ page }) => {
    test.setTimeout(120_000);
    for (const query of ["", "?c=e6ff00", "?c=be185d", "?c=808080"]) {
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme });
        await open(page, query);
        expect(await axeProblems(page), `${query} ${colorScheme}`).toEqual([]);
      }
    }
  });
});

test("without script the maker still hands out the CSS", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/theme/");
  await expect(page.locator("noscript p").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Theme CSS, Package" })).toContainText(
    "--primary: oklch(0.5 0.22 265);",
  );
  await page.close();
});
