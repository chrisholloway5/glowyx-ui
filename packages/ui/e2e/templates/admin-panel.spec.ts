/** What Admin Panel promises beyond what every template does. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { repo } from "../../../../scripts/items/load.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { orderHref, site } from "../../../../templates/admin-panel/content/site.ts";
import { openTemplate } from "./page.ts";

const id = "admin-panel";
const open = (page: Page, show: string) => openTemplate(page, { id, show });

const rows = (page: Page) => page.locator("main tbody tr:has([data-opens-row])");
const numbers = async (page: Page) => {
  await expect(rows(page).first()).toBeVisible();
  return page.locator("main tbody [data-opens-row]").allTextContents();
};
/** The line under the title: "5,000 orders, €923,410.20". */
const about = (page: Page) => page.locator("main [data-slot=page-header-description]");
/** The first number in a place, once it has come. */
const countOf = async (place: Locator) => {
  await expect(place).toContainText(/\d/);
  return Number(((await place.textContent()) ?? "").match(/[\d,]+/)?.[0].replaceAll(",", ""));
};
const said = (page: Page, text: string | RegExp) =>
  page.locator("[data-slot=toast]").filter({ hasText: text });
const viewOf = (page: Page, name: string) =>
  page.locator("[data-slot=data-table-views]").getByText(name, { exact: true });
const h1 = (page: Page) => page.locator("main h1");
const paramsOf = (page: Page) => new URL(page.url()).searchParams;
/** The number that a new order's page shows, once it is another one. */
const orderOf = async (page: Page) => (await h1(page).textContent())?.match(/\d{5}/)?.[0] ?? "";

const fill = async (page: Page, sku: string) => {
  await page.getByLabel("Name", { exact: true }).fill("Bell, brass");
  await page.getByRole("combobox", { name: "Group" }).click();
  await page.getByRole("option").first().click();
  await page.getByLabel("Number", { exact: true }).fill(sku);
  await page.getByRole("textbox", { name: "One piece" }).fill("12.90");
  await page.getByRole("textbox", { name: "Shelf" }).fill("K4");
};

/** Lets the pretend server behave otherwise, with the menu at the foot of the sidebar. */
const answers = async (page: Page, how: "Answers" | "Fails") => {
  await page.getByRole("button", { name: /^Sample/ }).click();
  await page.getByRole("menuitemradio", { name: how }).click();
  await page.keyboard.press("Escape");
};

const pack = "state=new&sort=due";

test("has its name in one file, so that a change holds everywhere", () => {
  const folder = folderOf(id);
  const files = filesIn(repo, folder)
    .filter((path) => !path.endsWith(".md"))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return new RegExp(site.name, "i").test(text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ""));
    })
    .map((path) => path.slice(folder.length + 1));
  expect(files).toEqual(["content/site.ts"]);
});

test.describe("the list of orders", () => {
  test("holds what is searched, filtered and sorted in the address, also after a reload", async ({
    page,
  }) => {
    await open(page, "/orders/");
    await expect(rows(page)).toHaveCount(50);
    const all = await countOf(about(page));
    expect(all).toBe(5000);

    await viewOf(page, "To pack").click();
    await expect.poll(() => countOf(about(page))).toBeLessThan(500);
    expect(paramsOf(page).get("state")).toBe("new");
    const waiting = await countOf(about(page));

    await page.getByRole("searchbox", { name: "Search orders" }).fill("kitchen");
    await expect.poll(() => countOf(about(page))).toBeLessThan(waiting);
    expect(paramsOf(page).get("q")).toBe("kitchen");
    for (const text of await rows(page).allTextContents()) expect(text).toMatch(/kitchen/i);

    await page.locator("main th").getByRole("button", { name: "Total" }).click();
    await expect.poll(() => paramsOf(page).get("sort")).toMatch(/total/);
    await expect(page.locator("main table")).toHaveAttribute("aria-busy", "false");
    const before = await numbers(page);
    expect(before.length).toBeGreaterThan(1);

    await page.reload();
    await expect.poll(() => numbers(page)).toEqual(before);
    await expect(page.getByRole("searchbox", { name: "Search orders" })).toHaveValue("kitchen");

    await page.getByRole("searchbox", { name: "Search orders" }).fill("no such workshop");
    await expect(page.getByText("No order is like that").first()).toBeVisible();
    await page.getByRole("button", { name: "Show all orders" }).click();
    await expect(rows(page)).toHaveCount(50);
  });

  test("counts a single order as one", async ({ page }) => {
    await open(page, "/orders/");
    const number = (await rows(page).first().textContent())?.match(/\d{5}/)?.[0] ?? "";
    expect(number).not.toBe("");
    await page.getByRole("searchbox", { name: "Search orders" }).fill(number);
    await expect(about(page)).toHaveText(/^1 order, /);
  });

  test("goes back to the filter before with the browser's button", async ({ page }) => {
    await open(page, "/orders/");
    await expect(rows(page)).toHaveCount(50);
    await viewOf(page, "On hold").click();
    await expect(page).toHaveURL(/state=held/);
    await page.goBack();
    await expect(page).not.toHaveURL(/state=held/);
    await expect.poll(() => countOf(about(page))).toBe(5000);
  });

  test("is quick with 5,000 orders", async ({ page }) => {
    await open(page, "/orders/");
    await expect(rows(page)).toHaveCount(50);
    // The pretend server takes 120 ms of it, and a test machine is slower than a desk.
    for (const [sort, first] of [
      ["Total", "ascending"],
      ["Customer", "ascending"],
    ] as const) {
      const took = await page.evaluate(
        async ([name = "", direction]) => {
          const head = [...document.querySelectorAll("main th")].find((each) =>
            each.textContent?.includes(name),
          );
          const begin = performance.now();
          head?.querySelector("button")?.click();
          while (
            head?.getAttribute("aria-sort") !== direction ||
            document.querySelector("main table")?.getAttribute("aria-busy") === "true"
          ) {
            if (performance.now() - begin > 5000) throw new Error(`${name} takes too long`);
            await new Promise((done) => requestAnimationFrame(done));
          }
          return performance.now() - begin;
        },
        [sort, first],
      );
      expect(took, `to sort by ${sort}`).toBeLessThan(1500);
    }
  });

  test("moves, ticks and does the step by keys alone, and takes it back", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    await expect(rows(page).first()).toBeVisible();
    const before = await countOf(about(page));
    await page.keyboard.press("j");
    await page.keyboard.press("j");
    await expect(rows(page).nth(1).locator("[data-opens-row]")).toBeFocused();
    await page.keyboard.press("x");
    await page.keyboard.press("j");
    await page.keyboard.press("x");
    const bar = page.locator("[data-slot=selection-bar]");
    await expect(bar).toContainText("2 selected");
    await page.keyboard.press("e");
    await expect(said(page, "2 orders packed")).toBeVisible();
    await expect.poll(() => countOf(about(page))).toBe(before - 2);
    await expect(bar).toBeHidden();
    await page.keyboard.press("z");
    await expect.poll(() => countOf(about(page))).toBe(before);
  });

  test("does something to all that match, on every page of the list", async ({ page }) => {
    // A Wednesday has more than one page of them. On a Sunday and a Monday hardly any order is under way.
    await page.clock.install({ time: new Date("2027-03-10T10:00:00") });
    await open(page, "/orders/?state=sent&size=25");
    await expect(rows(page)).toHaveCount(25);
    const all = await countOf(about(page));
    expect(all).toBeGreaterThan(25);
    await page.getByRole("checkbox", { name: "Tick this page" }).click();
    const bar = page.locator("[data-slot=selection-bar]");
    await bar.getByRole("button", { name: `Select all ${all}` }).click();
    await bar.getByRole("button", { name: "Do the next step" }).click();
    await expect(said(page, `${all} orders marked as delivered`)).toBeVisible();
    await expect(page.getByText("No order is like that").first()).toBeVisible();
    await said(page, `${all} orders marked as delivered`)
      .getByRole("button", { name: "Undo" })
      .click();
    await expect.poll(() => countOf(about(page))).toBe(all);
  });

  test("asks before it cancels, and keeps what was ticked if somebody thinks better of it", async ({
    page,
  }) => {
    await open(page, `/orders/?${pack}`);
    const before = await countOf(about(page));
    await rows(page).first().getByRole("checkbox").click();
    const bar = page.locator("[data-slot=selection-bar]");
    await bar.getByRole("button", { name: "Cancel" }).click();
    const question = page.getByRole("alertdialog");
    await expect(question).toContainText("Cancel this order?");
    await question.getByRole("button", { name: "Keep it" }).click();
    await expect(question).toBeHidden();
    await expect(bar).toContainText("1 selected");
    await bar.getByRole("button", { name: "Cancel" }).click();
    await question.getByRole("button", { name: "Cancel the order" }).click();
    await expect(said(page, /cancelled/)).toBeVisible();
    await expect.poll(() => countOf(about(page))).toBe(before - 1);
  });
});

test.describe("working through a list", () => {
  test("goes from one order to the next, and back to what was taken back", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    await expect(rows(page).first()).toBeVisible();
    const list = await numbers(page);
    await page.getByRole("button", { name: "Work through" }).click();
    await expect(h1(page)).toHaveText(`Order ${list[0]}To pack`);
    const bar = page.getByRole("navigation", { name: "Work through the list" });
    await expect(bar).toContainText("To pack");
    await expect(bar).toContainText(/1 of \d+/);

    await page.keyboard.press("e");
    await expect(h1(page)).toContainText(list[1] ?? "");
    await expect(h1(page)).toBeFocused();
    await expect(bar).toContainText("1 done");
    await page.keyboard.press("e");
    await expect(h1(page)).toContainText(list[2] ?? "");
    await expect(bar).toContainText("2 done");
    await page.keyboard.press("j");
    await expect(h1(page)).toContainText(list[3] ?? "");
    await expect(bar).toContainText("2 done");
    await page.keyboard.press("k");
    await expect(h1(page)).toContainText(list[2] ?? "");

    // Several steps in a row, the last one first, each back at its order.
    await page.keyboard.press("z");
    await expect(h1(page)).toContainText(list[1] ?? "");
    await expect(bar).toContainText("1 done");
    await page.keyboard.press("z");
    await expect(h1(page)).toContainText(list[0] ?? "");
    await expect(h1(page)).toContainText("To pack");
    await expect(bar).not.toContainText("done");

    await page.keyboard.press("u");
    await expect(page).toHaveURL(/\/orders\/\?state=new/);
    await expect.poll(() => numbers(page)).toEqual(list);
  });

  test("says at the end what is done, what is left, and what waits next", async ({ page }) => {
    // Few enough to come to an end, whichever day it is.
    await open(page, "/orders/?state=held&sort=due");
    const all = await countOf(about(page));
    expect(all).toBeGreaterThan(2);
    expect(all).toBeLessThan(40);
    await page.keyboard.press("w");
    await expect(h1(page)).toContainText(/\d{5}/);
    let last = "";
    for (let at = 0; at < all; at++) {
      await expect.poll(() => orderOf(page)).not.toBe(last);
      // Its number stands there at once, and its state once it has come.
      await expect(h1(page)).toContainText("On hold");
      last = await orderOf(page);
      // The first is only looked at.
      await page.keyboard.press(at === 0 ? "j" : "e");
    }
    await expect(h1(page)).toHaveText("That was all of “On hold”");
    await expect(h1(page)).toBeFocused();
    await expect(page.locator("main")).toContainText(`${all - 1} done, and 1 left as they were.`);
    await expect(page.getByRole("link", { name: /^On to/ })).toBeVisible();
    await page.getByRole("link", { name: "Look at what is left" }).click();
    await expect(h1(page)).toContainText("On hold");
  });

  test("an order that is opened alone names no list, and stays where it is", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    const [first = ""] = await numbers(page);
    await open(page, `/orders/order/?id=${first}`);
    await expect(h1(page)).toContainText("To pack");
    await expect(page.getByRole("navigation", { name: "Work through the list" })).toHaveCount(0);
    await page.keyboard.press("e");
    await expect(h1(page)).toContainText("To send");
    await expect(h1(page)).toContainText(first);
  });

  test("leaves whoever has looked on in the meantime where they are when a step is done", async ({
    page,
  }) => {
    await open(page, `/orders/?${pack}`);
    const list = await numbers(page);
    await open(page, `/orders/order/?id=first&${pack}&pretend=slow`);
    await expect(h1(page)).toHaveText(`Order ${list[0]}To pack`, { timeout: 15_000 });
    await page.keyboard.press("e");
    for (const each of list.slice(1, 3)) {
      await page.keyboard.press("j");
      await expect(h1(page)).toContainText(each);
    }
    const bar = page.getByRole("navigation", { name: "Work through the list" });
    await expect(bar).toContainText("1 done", { timeout: 10_000 });
    await expect(h1(page)).toContainText(list[2] ?? "");
  });

  test("says of a list without an order, and of an end without a list, what they are", async ({
    page,
  }) => {
    await open(page, `/orders/order/?id=first&${pack}&q=zzzzz`);
    await expect(h1(page)).toHaveText("Nothing waits in “Your list”");
    await open(page, "/orders/order/?id=end");
    await expect(page.locator("main")).toContainText("There is no order end");
  });
});

test("asks again for what has stood there for a while, once somebody is back at the window", async ({
  page,
}) => {
  await page.clock.install();
  await open(page, "/");
  const busy = page.locator("main [aria-busy=true]");
  await expect(page.locator("main")).toContainText("beside the 4 weeks before");
  await expect(busy).toHaveCount(0);
  await page.clock.pauseAt(Date.now() + 60_000);
  const away = async (seconds: number) => {
    await page.evaluate(() => dispatchEvent(new Event("blur")));
    await page.clock.fastForward(seconds * 1000);
    await page.evaluate(() => dispatchEvent(new Event("focus")));
  };
  await away(10);
  await expect(busy).toHaveCount(0);
  await away(40);
  await expect(busy).not.toHaveCount(0);
  // The old answer stands there until the new one has come.
  await expect(page.locator("main")).toContainText("beside the 4 weeks before");
  await page.clock.resume();
  await expect(busy).toHaveCount(0);
});

test("keeps the message about the last step clear of the bar for what is ticked", async ({
  page,
}) => {
  await open(page, `/orders/?${pack}`);
  const bar = page.locator("[data-slot=selection-bar]");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const pick = () => rows(page).first().getByRole("checkbox").click();
    const [first = ""] = await numbers(page);
    await pick();
    await bar.getByRole("button", { name: "Do the next step" }).click();
    await expect(said(page, /packed/).first()).toBeVisible();
    await expect.poll(() => numbers(page)).not.toContain(first);
    await pick();
    await expect
      .poll(async () => {
        const message = await said(page, /packed/)
          .first()
          .boundingBox();
        const top = (await bar.boundingBox())?.y ?? 0;
        return message !== null && message.y + message.height <= top;
      })
      .toBe(true);
    await bar.getByRole("button", { name: "Clear selection" }).click();
  }
});

test("shows whole figures at the edge of a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/orders/", "/reports/", "/products/"]) {
    await open(page, path);
    const table = page.locator("main table").last();
    await expect(table.locator("tbody tr").first()).toContainText(/€\d/);
    const ends = await table.evaluate((all) => all.getBoundingClientRect().right);
    expect(ends, path).toBeLessThanOrEqual(360);
  }
});

test("counts the pieces in the report's table on a phone when the picture shows them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "/reports/");
  const heads = () =>
    page.getByRole("table", { name: "Figures" }).locator("thead th:visible").allTextContents();
  await expect.poll(heads).toEqual(["Month", "Orders", "Sales"]);
  await page.getByRole("button", { name: "Pieces" }).click();
  await expect.poll(heads).toEqual(["Month", "Pieces", "Sales"]);
});

test.describe("one order", () => {
  test("puts it on hold for a reason, and says so in its history", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    const [first = ""] = await numbers(page);
    await open(page, `/orders/order/?id=${first}`);
    await expect(h1(page)).toContainText("To pack");
    await page.keyboard.press("h");
    await page.getByRole("menuitem", { name: "The payment is missing" }).click();
    await expect(h1(page)).toContainText("On hold");
    await expect(page.locator("main header, main").first()).toContainText("The payment is missing");
    const history = page.getByRole("region", { name: "What has happened" });
    await expect(history).toContainText("Maren Quillfeld");
    await history.getByRole("button", { name: "Take back" }).first().click();
    await expect(h1(page)).toContainText("To pack");
    await expect(history).toContainText("Taken back");
  });

  test("changes its address, asks before that is lost, and takes it back", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    const [first = ""] = await numbers(page);
    await open(page, `/orders/order/?id=${first}`);
    const where = page.getByRole("region", { name: "Where it goes" });
    await expect(where).toBeVisible();
    await page.keyboard.press("c");
    const drawer = page.locator("[data-slot=drawer-content]");
    await drawer.getByLabel("Address").fill("3 Ropewalk, Kelpworth");
    await page.keyboard.press("Escape");
    const question = page.getByRole("alertdialog");
    await expect(question).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(question).toBeHidden();
    await expect(drawer.getByLabel("Address")).toHaveValue("3 Ropewalk, Kelpworth");
    await drawer.getByRole("button", { name: "Save" }).click();
    await expect(drawer).toBeHidden();
    await expect(where).toContainText("3 Ropewalk, Kelpworth");
    // It holds in this tab, and nowhere else.
    await page.reload();
    await expect(where).toContainText("3 Ropewalk, Kelpworth");
    await page
      .getByRole("region", { name: "What has happened" })
      .getByRole("button", { name: "Take back" })
      .click();
    await expect(where).not.toContainText("3 Ropewalk, Kelpworth");
  });

  test("says that a number leads nowhere", async ({ page }) => {
    await open(page, "/orders/order/?id=99999");
    await expect(page.getByText("There is no order 99999")).toBeVisible();
    await open(page, "/orders/order/");
    await expect(page.getByText("Which order?")).toBeVisible();
  });
});

test("the start, the list and the report say the same of the same weeks", async ({ page }) => {
  await open(page, "/");
  const figures = page.getByRole("region", { name: "How it went" });
  const link = figures.getByRole("link", { name: /these orders/i });
  await expect(link).toBeVisible();
  const statOf = (name: string) =>
    figures.locator("[data-slot=stat]").filter({ hasText: name }).locator("[data-slot=stat-value]");
  // It says the same twice, in full and cut short, for a narrow place.
  const orders = await countOf(
    statOf("Orders").locator("[data-slot=stat-figure-full], :scope").last(),
  );
  const sales = await countOf(
    statOf("Sales").locator("[data-slot=stat-figure-full], :scope").last(),
  );
  await link.click();
  await expect.poll(() => countOf(about(page))).toBe(orders);
  const text = (await about(page).textContent()) ?? "";
  expect(Math.round(Number(text.split("€")[1]?.replaceAll(",", "")))).toBe(sales);

  await open(page, "/reports/?days=28&by=week");
  const total = page.locator("main tfoot");
  await expect(total).toContainText(orders.toLocaleString(site.locale));
  await expect(total).toContainText(`€${text.split("€")[1]}`);
});

test.describe("a change", () => {
  test("of stock is saved by Enter, stands in Changes, and is taken back there", async ({
    page,
  }) => {
    await open(page, "/products/");
    const first = page.locator("main tbody tr").first();
    await expect(first.locator("[data-slot=inline-edit-trigger]")).toBeVisible();
    const name = (await first.locator("th").innerText()).split("\n")[0]?.trim() ?? "";
    const before = await first.locator("[data-slot=inline-edit-preview]").innerText();
    await page.keyboard.press("j");
    await page.keyboard.press("Enter");
    await page.keyboard.type("4321");
    await page.keyboard.press("Enter");
    await expect(said(page, name)).toBeVisible();
    await expect(first).toContainText("4321");

    await page.getByRole("link", { name: "Changes", exact: true }).click();
    const line = page.locator("main li").filter({ hasText: name }).first();
    await expect(line).toContainText("4321");
    await line.getByRole("button", { name: "Take back" }).click();
    await expect(line).toContainText("Taken back");
    await page.getByRole("link", { name: "Products", exact: true }).click();
    await expect(first.locator("[data-slot=inline-edit-preview]")).toHaveText(before);
  });

  test("of a customer's note holds in the tab, and Z takes it back", async ({ page }) => {
    await open(page, "/customers/");
    await page.locator("[data-slot=list-detail-list] li a").first().click();
    const detail = page.locator("[data-slot=list-detail-content]").last();
    await detail.locator("[data-slot=inline-edit-trigger]").first().click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Rings twice.");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(said(page, /note/)).toBeVisible();
    await expect(detail).toContainText("Rings twice.");
    await page.locator("[data-slot=list-detail-list] li a").first().focus();
    await page.keyboard.press("z");
    await expect(detail).not.toContainText("Rings twice.");
  });

  test("that the server refuses is said, and changes nothing until it is tried again", async ({
    page,
  }) => {
    await open(page, "/products/new/");
    await fill(page, "ZZ-998");
    await answers(page, "Fails");
    await page.getByRole("button", { name: "Add the product" }).click();
    await expect(said(page, "Nothing was changed")).toContainText("The server didn't answer.");
    await expect(page).toHaveURL(/\/products\/new\/$/);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Bell, brass");
    await answers(page, "Answers");
    await page.getByRole("button", { name: "Add the product" }).click();
    await expect(page).toHaveURL(/\/products\/\?q=ZZ-998/);
    await expect(page.locator("main tbody")).toContainText("Bell, brass");
  });

  test("of one order is made once, however quickly E is pressed twice", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    const [first = ""] = await numbers(page);
    await open(page, `/orders/order/?id=${first}`);
    await expect(h1(page)).toContainText("To pack");
    // Both presses in one go, before the page is drawn again.
    await page.evaluate(() => {
      for (let at = 0; at < 2; at++) {
        const press = { key: "e", code: "KeyE", bubbles: true };
        document.body.dispatchEvent(new KeyboardEvent("keydown", press));
        document.body.dispatchEvent(new KeyboardEvent("keyup", press));
      }
    });
    await expect(h1(page)).toContainText("To send");
    await page.keyboard.press("z");
    await expect(h1(page)).toContainText("To pack");
  });

  test("of the settings counts once it is saved: no letter works any more", async ({ page }) => {
    await open(page, "/settings/");
    const letters = page.getByRole("switch", { name: "Letters as shortcuts" });
    await expect(letters).toBeEnabled();
    await letters.click();
    const bar = page.locator("[data-slot=save-bar]");
    await expect(bar).toContainText("1");
    await bar.getByRole("button", { name: /^Save/ }).click();
    await expect(said(page, /settings/i)).toBeVisible();
    await expect(bar).toBeHidden();
    await expect(letters).not.toBeChecked();
    await page.keyboard.press("g");
    await page.keyboard.press("o");
    await page.keyboard.press("z");
    await expect(page).toHaveURL(/\/settings\//);
    await expect(letters).not.toBeChecked();
    await page.reload();
    await expect(letters).not.toBeChecked();
    await page.getByRole("link", { name: "Changes", exact: true }).click();
    await page.getByRole("button", { name: "Take back" }).first().click();
    await expect(said(page, /^Taken back: The settings/)).toBeVisible();
    await expect(async () => {
      await page.keyboard.press("g");
      await page.keyboard.press("o");
      await expect(h1(page)).toHaveText("Orders", { timeout: 1000 });
    }).toPass();
  });
});

test.describe("a new product", () => {
  test("says what is missing or taken, and is there once it is added", async ({ page }) => {
    await open(page, "/products/");
    await expect(page.locator("main tbody")).toContainText(/[A-Z]{2}-\d{3}/);
    const taken =
      (await page.locator("main tbody").textContent())?.match(/[A-Z]{2}-\d{3}/)?.[0] ?? "";
    await open(page, "/products/new/");
    await page.getByRole("button", { name: "Add the product" }).click();
    await expect(page.locator("[data-slot=error-summary]")).toContainText("Give it a name.");
    await expect(page.locator("main")).not.toContainText("Please");

    await fill(page, taken);
    await expect(page.locator("main")).toContainText(`${taken} is the number of another product.`);
    await page.getByLabel("Number", { exact: true }).fill("zz-999");
    await expect(page.locator("main")).toContainText("ZZ-999 is free.");
    await page.getByRole("button", { name: "Add the product" }).click();
    await expect(page).toHaveURL(/\/products\/\?q=ZZ-999/);
    await expect(page.locator("main tbody tr")).toHaveCount(1);
    await expect(page.locator("main tbody")).toContainText("Bell, brass");
    await expect(page.locator("main tbody")).toContainText("€12.90");
    await page.keyboard.press("z");
    await expect(page.getByText("No product is like that").first()).toBeVisible();
  });

  test("asks before it is left half filled, and keeps it until somebody comes back", async ({
    page,
  }) => {
    await open(page, "/products/new/");
    await page.getByLabel("Name", { exact: true }).fill("Bell, brass");
    await page.getByRole("link", { name: "Cancel" }).click();
    const question = page.getByRole("alertdialog");
    await expect(question).toContainText("Leave before it is added?");
    await question.getByRole("button", { name: "Go on filling in" }).click();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Bell, brass");
    await page.getByRole("link", { name: "Cancel" }).click();
    await question.getByRole("button", { name: "Leave" }).click();
    await expect(page).toHaveURL(/\/products\/$/);
    await page.getByRole("link", { name: "New product" }).click();
    await page.getByRole("button", { name: "Go on with it" }).click();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Bell, brass");
  });
});

test.describe("the pretend server", () => {
  const shows = ["/", "/orders/", "/customers/", "/products/", "/reports/", "/changes/"];

  test("fails, and every page says so and tries again", async ({ page }) => {
    for (const show of shows) {
      await open(page, `${show}?pretend=fails`);
      await expect(page.getByText("That didn’t load").first(), show).toBeVisible();
      await expect(page.getByRole("button", { name: "Try again" }).first(), show).toBeVisible();
    }
    await page.getByRole("button", { name: /^Sample: fails/ }).click();
    await page.getByRole("menuitemradio", { name: "Answers" }).click();
    await expect(page.getByText("That didn’t load")).toHaveCount(0);
  });

  test("has nothing yet, and every page says what would stand there", async ({ page }) => {
    for (const [show, words] of [
      ["/orders/", "No order yet"],
      ["/customers/", "No customer yet"],
      ["/products/", "No product yet"],
      ["/reports/", "No order in this time"],
    ] as const) {
      await open(page, `${show}?pretend=nothing`);
      await expect(page.getByText(words), show).toBeVisible();
    }
  });

  test("lets a reader look and change nothing", async ({ page }) => {
    await open(page, `/orders/?${pack}&pretend=reader`);
    await expect(rows(page).first()).toBeVisible();
    await expect(page.locator("main").getByRole("checkbox")).toHaveCount(0);
    const before = await countOf(about(page));
    const [first = ""] = await numbers(page);
    await page.keyboard.press("j");
    await page.keyboard.press("e");
    await open(page, `/orders/order/?id=${first}`);
    await expect(h1(page)).toContainText("To pack");
    await expect(page.getByRole("button", { name: /Mark packed|Hold/ })).toHaveCount(0);
    await page.keyboard.press("e");
    await open(page, `/orders/?${pack}`);
    await expect.poll(() => countOf(about(page))).toBe(before);
  });

  test("keeps figures and settings from whoever packs", async ({ page }) => {
    await open(page, "/reports/?pretend=packing");
    await expect(page.getByText("This isn’t open to you")).toBeVisible();
    const menu = page.getByRole("navigation", { name: "Pages" });
    await expect(menu.getByRole("link", { name: "Orders" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Report" })).toHaveCount(0);
    await open(page, "/");
    await expect(page.getByRole("region", { name: "What waits" })).toBeVisible();
    await expect(page.getByRole("region", { name: "How it went" })).toHaveCount(0);
  });

  test("puts the sample back after a question", async ({ page }) => {
    await open(page, `/orders/?${pack}`);
    const before = await countOf(about(page));
    await page.keyboard.press("j");
    await page.keyboard.press("e");
    await expect.poll(() => countOf(about(page))).toBe(before - 1);
    await page.getByRole("button", { name: /^Sample data/ }).click();
    await page.getByRole("menuitem", { name: "Put the sample back" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Put it back" }).click();
    await expect.poll(() => countOf(about(page))).toBe(before);
  });
});

test("finds an order, a customer and a page with the keys of the search", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("ControlOrMeta+k");
  const search = page.getByRole("dialog").getByRole("combobox");
  // A whole number and the name of a page are typed blind: Enter doesn't wait for the server.
  await expect(search).toBeFocused();
  await page.keyboard.type("58213");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toContainText("58213");
  await expect(search).toBeHidden();
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await page.keyboard.type("rep");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toHaveText("Report");
  await expect(search).toBeHidden();
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await page.keyboard.type("kitchen");
  const customer = page.getByRole("option", { name: /^[A-Z].*Kitchen/ }).first();
  await expect(customer).toBeVisible();
  await customer.click();
  await expect(page).toHaveURL(/\/customers\/\?id=/);
});

test("shows its keys, and each of them that leads to a page does", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("?");
  const help = page.getByRole("dialog");
  await expect(help).toContainText("Do the step that is due");
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
  for (const [key, title] of [
    ["o", "Orders"],
    ["c", "Customers"],
    ["p", "Products"],
    ["r", "Report"],
    ["h", "Changes"],
    ["s", "Start"],
  ] as const) {
    await page.keyboard.press("g");
    await page.keyboard.press(key);
    await expect(h1(page)).toHaveText(title);
  }
});

test("runs from right to left without anything sticking out", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const show of ["/", "/orders/", "/customers/", "/products/", "/reports/", "/settings/"]) {
      await open(page, show);
      await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          { message: `${show} at ${width}` },
        )
        .toBeLessThanOrEqual(0);
    }
  }
});

test("the address of an order names its list, so that a link leads into the same work", () => {
  expect(orderHref("58213", pack)).toContain(`id=58213&${pack}`);
});

test("keeps the bar at the side folded for whoever has folded it", async ({ page }) => {
  await open(page, "/orders/");
  const bar = page.locator("[data-slot=sidebar]").first();
  const wide = (await bar.boundingBox())?.width ?? 0;
  await page.keyboard.press("ControlOrMeta+b");
  await expect.poll(async () => (await bar.boundingBox())?.width ?? wide).toBeLessThan(wide / 2);
  await page.reload();
  await expect(rows(page)).toHaveCount(50);
  await expect.poll(async () => (await bar.boundingBox())?.width ?? wide).toBeLessThan(wide / 2);
  // Its links are signs alone now, and still have their names.
  await expect(page.getByRole("link", { name: "Customers" })).toBeVisible();
});

test("prints an order without what stands round it", async ({ page }) => {
  await open(page, "/orders/order/?id=58201");
  await expect(h1(page)).toContainText("58201");
  await expect(page.getByRole("table", { name: "What is in it" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("table", { name: "What is in it" })).toBeVisible();
  await expect(page.getByText(`${site.name}, order`)).toBeVisible();
  for (const name of ["Mark packed", "Hold", "Change"]) {
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  }
  await expect(page.getByRole("navigation", { name: "Pages" })).toBeHidden();
});

test.describe("what was typed before the page woke up", () => {
  for (const [path, name, words, more] of [
    ["/orders/", "Search orders", "Rad", "haus"],
    ["/products/", "Search products", "be", "ll"],
    ["/customers/", "Search customers", "ra", "d"],
  ] as const) {
    test(`stays in ${name}, with the cursor in it, and is looked for`, async ({ page }) => {
      await open(page, "/changes/");
      let wake = () => {};
      const awake = new Promise<void>((done) => {
        wake = done;
      });
      await page.route("**/*.js", async (route) => {
        await awake;
        await route.fallback();
      });
      await page.goto(new URL(`..${path}`, page.url()).href, { waitUntil: "commit" });
      const field = page.getByRole("searchbox", { name });
      await field.pressSequentially(words);
      wake();
      await expect.poll(() => paramsOf(page).get("q")).toBe(words);
      await expect(field).toBeFocused();
      await page.keyboard.type(more);
      await expect.poll(() => paramsOf(page).get("q")).toBe(words + more);
      await expect(field).toHaveValue(words + more);
      await page.reload();
      await expect(field).toHaveValue(words + more);
    });
  }
});

test.describe("the tools of a list", () => {
  for (const [path, width] of [
    ["/orders/", 1280],
    ["/orders/", 390],
    ["/products/", 834],
  ] as const) {
    test(`come after ${path} at ${width} px without moving it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      // Where the table begins, from the first time that it is drawn.
      await page.addInitScript(() => {
        const seen = new Set<number>();
        Object.assign(window, { seen });
        const look = () => {
          const table = document.querySelector("main table");
          if (table) seen.add(Math.round(table.getBoundingClientRect().top));
          requestAnimationFrame(look);
        };
        look();
      });
      await open(page, path);
      await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
      await expect(page.locator("[data-slot=data-table-filters]")).toBeVisible();
      await expect(page.locator("main tbody tr").nth(20)).toBeAttached();
      const tops = await page.evaluate(() => [
        ...(window as unknown as { seen: Set<number> }).seen,
      ]);
      expect(tops).toHaveLength(1);
    });
  }
});
