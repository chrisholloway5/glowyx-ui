import { expect, type Page, test } from "@playwright/test";
import { fixture, withTailwind } from "./support.js";

/** Lets the page draw what it has been told so far. */
const draw = (page: Page) =>
  page.evaluate(
    () => new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next))),
  );

/** How many elements the browser looks at again at most, in one go, while `act` runs. */
async function lookedAt(page: Page, act: () => Promise<unknown>): Promise<number> {
  await draw(page);
  const client = await page.context().newCDPSession(page);
  const looked: number[] = [];
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const { name, args } of value as { name: string; args: { elementCount?: number } }[])
      if (name === "UpdateLayoutTree") looked.push(args.elementCount ?? 0);
  });
  const done = new Promise((resolve) => client.once("Tracing.tracingComplete", resolve));
  await client.send("Tracing.start", {
    traceConfig: { includedCategories: ["devtools.timeline"] },
    transferMode: "ReportEvents",
  });
  await act();
  await draw(page);
  await client.send("Tracing.end");
  await done;
  expect(looked.length).toBeGreaterThan(0);
  return Math.max(...looked);
}

test.describe("on a page of parts", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  const open = fixture("display");
  const button = (page: Page) => page.getByTestId("buttons").getByRole("button").first();

  // What is dragged, counted up or drawn by script changes an inline style in every frame. A `[style]`
  // inside a `:has()` of ours made Chrome look at the whole page again each time, 90 ms on a phone.
  test("an inline style that changes leaves the rest of the page as it is", async ({ page }) => {
    await open(page);
    const looked = await lookedAt(page, () =>
      button(page).evaluate((button) => {
        button.style.opacity = "0.9";
      }),
    );
    expect(looked).toBeLessThan(20);
  });

  // The value beside a slider, a clock, an answer that is being written. An `:empty` inside a `:has()`
  // of ours did the same for these.
  test("a text that changes leaves the rest of the page as it is", async ({ page }) => {
    await open(page);
    const looked = await lookedAt(page, () =>
      button(page).evaluate((button) => {
        const words = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode();
        if (words) words.nodeValue = "Another word";
      }),
    );
    expect(looked).toBeLessThan(20);
  });
});

// 1,100 elements in all that holds a whole page: an AppShell, a Container, Tabs and a Table. One rule in
// the stylesheet can have Chrome look at every one of them for each of these.
// scripts/package/restyle.ts has the shapes of such rules.
const openApp = fixture("app-page");

for (const route of ["styles.css", "Tailwind"])
  test.describe(`on a page of an app with a long table and ${route}`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    // An app with Tailwind compiles our classes itself, as Tailwind writes them.
    let library: string | undefined;
    test.beforeAll(async () => {
      if (route === "Tailwind") library = await withTailwind();
    });
    const open = (page: Page) => openApp(page, { library });

    test("a letter that is typed leaves the table as it is", async ({ page }) => {
      await open(page);
      await page.getByRole("textbox", { name: "Name" }).fill("Ada");
      expect(await lookedAt(page, () => page.keyboard.type("m"))).toBeLessThan(60);
    });

    test("a menu that opens leaves the page as it is", async ({ page }) => {
      await open(page);
      const options = page.getByRole("button", { name: "Options" });
      await options.hover();
      const looked = await lookedAt(page, async () => {
        await options.click();
        await page.getByRole("menuitem", { name: "Archive" }).waitFor();
      });
      expect(looked).toBeLessThan(60);
    });

    // The page's own menu stands in a bar of its own. This one puts something beside what holds the table.
    test("a menu right before the table leaves the buttons in its rows as they are", async ({
      page,
    }) => {
      await open(page);
      const columns = page.getByRole("button", { name: "Columns" });
      await columns.hover();
      const looked = await lookedAt(page, async () => {
        await columns.click();
        await page.getByRole("menuitem", { name: "Status" }).waitFor();
      });
      expect(looked).toBeLessThan(60);
    });

    // As a dialog does, which holds the page still while it is open.
    test("a style of the whole page leaves what is in it as it is", async ({ page }) => {
      await open(page);
      const looked = await lookedAt(page, () =>
        page.evaluate(() => {
          document.body.style.overscrollBehavior = "none";
        }),
      );
      expect(looked).toBeLessThan(20);
    });

    // The other rows take another stripe, and what is in them stays as it is.
    test("a row at the top of a table leaves what is in the others as it is", async ({ page }) => {
      await open(page);
      const add = page.getByRole("button", { name: "Add an order" });
      await add.hover();
      expect(await lookedAt(page, () => add.click())).toBeLessThan(250);
      await expect(page.getByRole("cell", { name: "1001", exact: true })).toBeVisible();
    });
  });
