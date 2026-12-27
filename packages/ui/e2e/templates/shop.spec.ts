/** What Online Shop promises beyond what every template does. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type BrowserContext, expect, type Locator, type Page, test } from "@playwright/test";
import { repo } from "../../../../scripts/items/load.ts";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { articles } from "../../../../templates/shop/content/goods.ts";
import { listWords } from "../../../../templates/shop/content/lists.ts";
import { orderWords } from "../../../../templates/shop/content/order-words.ts";
import { site } from "../../../../templates/shop/content/pages.ts";
import {
  closedDays,
  countries,
  currencies,
  departments,
} from "../../../../templates/shop/content/shop.ts";
import {
  basketWords,
  checkoutWords,
  pretendWords,
  tillWords,
} from "../../../../templates/shop/content/till-words.ts";
import {
  answers,
  codeWords,
  countryWords,
  money,
} from "../../../../templates/shop/content/words.ts";
import { arrivalOf } from "../../../../templates/shop/lib/arrival.ts";
import { findIn } from "../../../../templates/shop/lib/find.ts";
import { entries } from "../../../../templates/shop/lib/lists.ts";
import { priceIn, pricesOf } from "../../../../templates/shop/lib/prices.ts";
import { countingOf, sumsOf } from "../../../../templates/shop/lib/sums.ts";
import { fromMinor, toMinor } from "../../src/lib/money.ts";
import { openTemplate } from "./page.ts";

const id = "shop";
const root = pathOf(id);

/** Opens a page at a moment. The clock goes on from there. A Wednesday morning in March 2027 when none is given. */
async function open(page: Page, show: string, time = "2027-03-03T10:00:00Z") {
  await page.clock.install({ time: new Date(time) });
  await openTemplate(page, { id, show });
}

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const intoBasket = (page: Page) => button(page, /^Into the basket/).first();
const read = <T>(page: Page, key: string) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), key) as Promise<T>;

interface Stored {
  value: { lines: { id: string; quantity: number }[]; later: unknown[]; codes: string[] };
}
const linesOf = async (page: Page) =>
  ((await read<Stored | null>(page, "shop-basket"))?.value.lines ?? []).map(
    ({ id, quantity }) => `${id} ${quantity}`,
  );
const ordersOf = async (page: Page) =>
  (await read<{ orders: { number: string }[] } | null>(page, "shop-pretend"))?.orders ?? [];

const kindOf = (number: string) => {
  const article = articles.find(({ kinds }) => kinds.some(({ id }) => id === number));
  const kind = article?.kinds.find(({ id }) => id === number);
  if (!article || !kind) throw new Error(`no kind ${number}`);
  return { article, kind };
};

/** Puts things into the basket before the page is there, as an earlier visit would have. */
async function fill(
  target: Page | BrowserContext,
  lines: Readonly<Record<string, number>>,
  more: { codes?: string[]; seen?: string; country?: string; trouble?: string } = {},
) {
  const kept = Object.entries(lines).map(([number, quantity]) => {
    const { article, kind } = kindOf(number);
    return {
      ...{ id: number, quantity, slug: article.slug, name: article.name, options: kind.options },
      image: `${root}/goods/${article.slug}.svg`,
      tax: article.tax,
      seen: { price: more.seen ?? kind.price, currency: "GBP" },
      own: { price: kind.price, ...(kind.prices && { prices: kind.prices }) },
    };
  });
  await target.addInitScript(
    ([kept, more]) => {
      // Only once: what the page does with it afterwards stays.
      if (localStorage.getItem("shop-basket")) return;
      const keep = (key: string, value: unknown) =>
        localStorage.setItem(key, JSON.stringify({ value, at: Date.now() }));
      keep("shop-basket", { lines: kept, later: [], codes: more.codes ?? [], done: [] });
      if (more.country) keep("shop-country", more.country);
      if (more.trouble)
        localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], trouble: more.trouble }));
    },
    [kept, more] as const,
  );
}

const who = {
  "E-mail address": "robin@example.com",
  "Full name": "Robin Weir",
  "Street and number": "3 Mill Lane",
  Town: "Marlhythe",
  Postcode: "SW1A 1AA",
};
const goOn = async (page: Page) => {
  // While one step folds up and the next unfolds, both have such a button.
  await expect(button(page, "Continue")).toHaveCount(1);
  await button(page, "Continue").click();
};

/** From an empty till to the button that orders. */
async function toTheEnd(page: Page, { pay = "Card" }: { pay?: string } = {}) {
  for (const [label, value] of Object.entries(who)) {
    await page.getByLabel(label, { exact: true }).first().fill(value);
  }
  await goOn(page);
  await page.getByRole("radio", { name: /Parcel/ }).check();
  await goOn(page);
  await page.getByRole("radio", { name: new RegExp(`^${pay}\\b`) }).check();
}
const placeOrder = (page: Page) => button(page, /^Place order/);
/** The button takes no press in the half second after its sum has changed: that was meant for the old one. */
const lookAtSum = (page: Page) => page.clock.runFor(500);
/** Presses it once it lies still: a step slides open, and a mouse let go beside a button has pressed nothing. */
const pressOrder = async (page: Page) => {
  let before: number | undefined;
  await expect
    .poll(async () => {
      const last = before;
      before = (await placeOrder(page).boundingBox())?.y;
      return before !== undefined && before === last;
    })
    .toBe(true);
  await lookAtSum(page);
  await placeOrder(page).click();
};
const bankSays = async (page: Page, says: keyof typeof pretendWords.card.answers) => {
  const answer = page.getByRole("radio", { name: pretendWords.card.answers[says], exact: true });
  // While the panel opens, a test that is quicker than any hand scrolls within it, and it slides back under the pointer.
  await expect
    .poll(() =>
      answer.evaluate((it) => {
        const panel = it.closest("[data-slot=collapsible-content]");
        return panel !== null && panel.clientHeight >= panel.scrollHeight;
      }),
    )
    .toBe(true);
  await answer.check();
};

const total = (page: Page) =>
  page.locator("[data-slot=order-summary-total]").locator("visible=true").first();

test.describe("the sums", () => {
  const line = (price: string, quantity = 1, taxRate = 20) => ({ price, quantity, taxRate });
  const parcel = { price: "4.50", freeFrom: "60.00" };

  test("add up, with the parcel free from exactly its sum on", () => {
    const under = sumsOf([line("59.99")], { parcel, currency: "GBP" });
    expect(under).toMatchObject({ delivery: "4.50", total: "64.49", untilFree: "0.01" });
    const at = sumsOf([line("30.00", 2)], { parcel, currency: "GBP" });
    expect(at).toMatchObject({ delivery: "0.00", total: "60.00", untilFree: null });
    // Nothing is sent for nothing.
    expect(sumsOf([], { parcel, currency: "GBP" })).toMatchObject({
      delivery: "0.00",
      total: "0.00",
    });
    expect(sumsOf([line("5.00")], { parcel: null, currency: "GBP" }).delivery).toBeNull();
  });

  test("take a code off before they ask whether the parcel is free", () => {
    const savings = [{ code: "SPRING10", percent: 10 }];
    const sums = sumsOf([line("60.00")], { parcel, savings, currency: "GBP" });
    expect(sums).toMatchObject({ delivery: "4.50", total: "58.50", untilFree: "6.00" });
    expect(sums.savings).toEqual([{ code: "SPRING10", saving: "6.00" }]);
  });

  test("never take off more than there is", () => {
    const savings = [
      { code: "A", amount: "8.00" },
      { code: "B", amount: "8.00" },
    ];
    const sums = sumsOf([line("10.00")], { parcel: null, savings, currency: "GBP" });
    expect(sums.savings.map(({ saving }) => saving)).toEqual(["8.00", "2.00"]);
    expect(sums.total).toBe("0.00");
    const all = [{ code: "ALL", percent: 250 }];
    expect(sumsOf([line("10.00")], { parcel: null, savings: all, currency: "GBP" }).total).toBe(
      "0.00",
    );
  });

  test("count one code for the goods and one for the parcel, the first of each", () => {
    const [linen, spring] = [
      { code: "LINEN20", percent: 20 },
      { code: "SPRING10", percent: 10 },
    ];
    const post = { code: "FREEPOST", freeDelivery: true as const };
    expect(countingOf([linen, spring, post])).toEqual([linen, post]);
    expect(countingOf([post, spring, { ...post, code: "PORTO" }, linen])).toEqual([post, spring]);
  });

  test("split the tax by rate, and the parts come to the whole, in each currency", () => {
    for (const currency of Object.keys(currencies)) {
      const cents = (amount: string) => toMinor(amount, currency);
      const { price: whole } = { price: priceIn("13.70", currency as "GBP") };
      for (const percent of [0, 7, 10, 33]) {
        const sums = sumsOf([line(whole, 3), line(whole, 1, 0), line(whole, 7, 5.5)], {
          parcel: { price: fromMinor(cents(whole) - 1, currency) },
          savings: percent ? [{ code: "X", percent }] : [],
          currency,
        });
        const { goods, savings, delivery, total, taxes, tax } = sums;
        const off = savings.reduce((sum, { saving }) => sum + cents(saving), 0);
        expect(cents(total)).toBe(cents(goods) - off + cents(delivery ?? "0"));
        expect(taxes.reduce((sum, { gross }) => sum + cents(gross), 0)).toBe(cents(total));
        expect(taxes.reduce((sum, { tax }) => sum + cents(tax), 0)).toBe(cents(tax));
      }
    }
  });

  test("know no part of a yen", () => {
    const [japan] = countries.filter(({ code }) => code === "JP");
    const price = priceIn("26.00", "JPY");
    expect(price).toBe("5330");
    const savings = [{ code: "SPRING10", percent: 10 }];
    const sums = sumsOf([line(price, 1, 10)], {
      parcel: japan?.ways[0] ?? null,
      savings,
      currency: "JPY",
    });
    expect(sums).toMatchObject({ goods: "5330", delivery: "3800", total: "8597", tax: "782" });
  });

  test("have a price in every currency for every kind, and none of them for nothing", () => {
    for (const { kinds, slug } of articles) {
      for (const kind of kinds) {
        for (const currency of Object.keys(currencies)) {
          const { price, was } = pricesOf(kind, currency as "GBP");
          expect(Number(price), `${slug} in ${currency}`).toBeGreaterThan(0);
          if (was) expect(Number(was), `${slug} in ${currency}`).toBeGreaterThan(Number(price));
        }
      }
    }
  });
});

test.describe("the day it comes", () => {
  const days = (from: number, to: number, now: string) => {
    const { first, last, leaves } = arrivalOf([from, to], new Date(now).getTime());
    return [leaves, first, last];
  };

  test("begins today until two, and tomorrow after it, by the clock of the shop", () => {
    // In summer it is an hour later in the shop than in Greenwich.
    expect(days(1, 2, "2027-06-02T12:59:00Z")).toEqual(["2027-06-02", "2027-06-03", "2027-06-04"]);
    expect(days(1, 2, "2027-06-02T13:01:00Z")).toEqual(["2027-06-03", "2027-06-04", "2027-06-07"]);
  });

  test("leaves out weekends and days on which nothing leaves", () => {
    // The Thursday before Easter in the afternoon. Friday and Monday are closed.
    expect(closedDays).toEqual(expect.arrayContaining(["2027-03-26", "2027-03-29"]));
    expect(days(1, 1, "2027-03-25T15:00:00Z")).toEqual(["2027-03-30", "2027-03-31", "2027-03-31"]);
  });
});

test.describe("the search", () => {
  const found = (query: string) => findIn(entries(), query).map(({ slug }) => slug);

  test("finds something for every line of the menu", () => {
    const empty = departments.flatMap(({ id, jobs }) =>
      jobs
        .filter(
          ({ search }) => !findIn(entries(), search).some(({ department }) => department === id),
        )
        .map(({ label }) => `${id}: ${label}`),
    );
    expect(empty).toEqual([]);
  });

  test("wants each word to fit, forgives a slip, and drops the small words", () => {
    expect(found("blue bucket")[0]).toBe("enamel-bucket");
    expect(found("blue bucket")).not.toContain("kitchen-broom");
    expect(found("a broom for the kitchen")[0]).toBe("kitchen-broom");
    expect(found("the")).toEqual([]);
    expect(found("qwertzuiop")).toEqual([]);
  });

  test("shows while one types what fits, and asks for the assortment only then", async ({
    page,
  }) => {
    const lists: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/lists/")) lists.push(new URL(request.url()).pathname);
    });
    await open(page, "/delivery/");
    expect(lists).toEqual([]);
    const field = page.getByRole("banner").getByRole("combobox").locator("visible=true").first();
    await field.click();
    await field.pressSequentially("enamel b");
    await expect(page.getByRole("option", { name: /^Enamel bucket/ })).toBeVisible();
    await expect(page.getByRole("option", { name: /^Kitchen broom/ })).toHaveCount(0);
    expect(new Set(lists)).toEqual(new Set([`${root}/lists/find.json`]));
  });

  test("leads with Enter to all that it found, and a link to it finds the same", async ({
    page,
  }) => {
    await open(page, "/");
    const field = page.getByRole("main").getByLabel("What do you need it for?");
    await field.fill("soap");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/shelves\/?\?q=soap$/);
    const goods = page.locator("main [data-slot=goods-shelf-name]");
    await expect(goods.filter({ hasText: "Olive soap" })).toBeVisible();
    const names = await goods.allTextContents();
    expect(names.length).toBeLessThan(articles.length / 2);
    await openTemplate(page, { id, show: "/shelves/?q=soap" });
    await expect(goods).toHaveCount(names.length);
    expect(await goods.allTextContents()).toEqual(names);
  });

  test("says when nothing fits, and leads back to everything", async ({ page }) => {
    await open(page, "/shelves/?q=qwertzuiop");
    const goods = page.locator("main [data-slot=goods-shelf-name]");
    await expect(goods).toHaveCount(0);
    await page.getByRole("link", { name: "Show everything" }).first().click();
    await expect(goods).not.toHaveCount(0);
    await expect(page).not.toHaveURL(/q=/);
  });

  test("shows nothing as found while it looks, and moves nothing when it has found it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let answer = () => {};
    const asked = new Promise<void>((done) => {
      answer = done;
    });
    await open(page, "/");
    // After the site itself is served, or nobody asks this one.
    await page.route("**/lists/find.json", async (route) => {
      await asked;
      await route.fallback();
    });
    await page.goto(new URL(`${root}/shelves/?q=linen`, page.url()).href);
    const goods = page.locator("main [data-slot=goods-shelf-name]");
    await expect(page.getByText(listWords.looking)).toBeVisible();
    await expect(goods.filter({ visible: true })).toHaveCount(0);
    await expect(page.getByText(/^\d+ things$/).filter({ visible: true })).toHaveCount(0);
    await page.evaluate(() => {
      const moved = window as Window & { moved?: number };
      moved.moved = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          moved.moved = (moved.moved ?? 0) + (entry as PerformanceEntry & { value: number }).value;
        }
      }).observe({ type: "layout-shift" });
    });
    answer();
    await expect(goods.filter({ visible: true, hasText: "Linen tea towel" })).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as Window & { moved?: number }).moved)).toBeLessThan(
      0.02,
    );
  });

  test("doesn't say that all of it fits when it couldn't look, and tries again", async ({
    page,
  }) => {
    await open(page, "/");
    await page.route("**/lists/find.json", (route) => route.abort());
    await page.goto(new URL(`${root}/shelves/?q=linen`, page.url()).href);
    await expect(page.getByText(listWords.notFound)).toBeVisible();
    await expect(page.getByText(/shelves fit/)).toHaveCount(0);
    await page.unroute("**/lists/find.json");
    await button(page, listWords.again).click();
    await expect(page.getByText(listWords.foundText(1))).toBeVisible();
    await expect(page.locator("main [data-slot=goods-shelf-name]")).toHaveText(["Linen tea towel"]);
  });
});

test.describe("a wall", () => {
  const names = (page: Page) => page.locator("main [data-slot=goods-shelf-name]");

  test("keeps what is chosen in its address, for Back and for a link that is sent", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, "/shelves/");
    const all = await names(page).count();
    await page.getByRole("checkbox", { name: /^Blue/ }).first().click();
    await expect(page).toHaveURL(/\?.*blue/i);
    await expect(names(page)).not.toHaveCount(all);
    const blue = await names(page).allTextContents();
    const address = new URL(page.url());
    await page.goBack();
    await expect(names(page)).toHaveCount(all);
    await expect(page).not.toHaveURL(/blue/i);
    await page.goForward();
    await expect(names(page)).toHaveCount(blue.length);
    await openTemplate(page, { id, show: `/shelves/${address.search}` });
    await expect(names(page)).toHaveCount(blue.length);
    await expect(page.getByRole("checkbox", { name: /^Blue/ }).first()).toBeChecked();
  });

  test("keeps a filter by price in the money of another country", async ({ page }) => {
    await open(page, "/shelves/?price=20-80");
    const all = await names(page).allTextContents();
    expect(all.length).toBeGreaterThan(5);
    const [select] = await page.getByLabel(countryWords.label).filter({ visible: true }).all();
    await select?.selectOption("JP");
    await expect(page).toHaveURL(/price=4100-16400/);
    await expect(names(page)).toHaveText(all);
    // Read again, it is meant in yen already.
    await page.reload();
    await expect(names(page)).toHaveText(all);
    await expect(page).toHaveURL(/price=4100-16400/);
  });

  test("shows prices of the country, without cents where there are none", async ({ page }) => {
    await fill(page, {}, { country: "JP" });
    await open(page, "/shelves/sweep/");
    const { price } = pricesOf(kindOf("SW-102").kind, "JPY");
    const broom = page
      .locator("main [data-slot=goods-shelf-item]")
      .filter({ hasText: "Yard broom" });
    await expect(broom).toContainText(money(price, "JPY"));
    await expect(broom).not.toContainText("£");
  });
});

test.describe("an article", () => {
  test("has an address for each choice, and the price of it", async ({ page }) => {
    await open(page, "/goods/kitchen-broom/");
    const main = page.locator("main");
    await expect(main.getByText("£26.00").first()).toBeVisible();
    await page.getByRole("radio", { name: /^Blue/ }).first().click();
    await expect(page).toHaveURL(/\?colour=blue$/i);
    await expect(main.getByText("£28.00").first()).toBeVisible();
    await openTemplate(page, { id, show: "/goods/kitchen-broom/?colour=Red" });
    await expect(page.getByRole("radio", { name: /^Red/ }).first()).toBeChecked();
    await expect(main.getByText("£28.00").first()).toBeVisible();
  });

  test("tells search engines the same price as its page", () => {
    for (const { slug, kinds } of articles) {
      const html = readFileSync(join(SITE, root, "goods", slug, "index.html"), "utf8");
      const sheets = [
        ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      ]
        .flatMap(([, text = ""]) => JSON.parse(text))
        .flatMap((sheet) => sheet["@graph"] ?? sheet);
      const product = sheets.find((sheet) => /^Product/.test(sheet["@type"]));
      expect(product, slug).toBeTruthy();
      const offers = [product, ...(product.hasVariant ?? [])].flatMap(({ offers }) => offers ?? []);
      const told = offers.map(({ price }) => String(price)).sort();
      expect(told, slug).toEqual(kinds.map(({ price }) => price).sort());
      for (const { priceCurrency } of offers) expect(priceCurrency).toBe("GBP");
    }
  });

  test("goes into the basket, no more of it than there are", async ({ page }) => {
    // Three red ones are there.
    await open(page, "/goods/kitchen-broom/?colour=Red");
    for (let turn = 1; turn <= 3; turn++) {
      await intoBasket(page).click();
      await expect.poll(() => linesOf(page)).toEqual([`SW-101-RE ${turn}`]);
      await page.keyboard.press("Escape");
    }
    await intoBasket(page).click();
    await expect(page.getByText(/All 3 that we have are in your basket/).first()).toBeVisible();
    expect(await linesOf(page)).toEqual(["SW-101-RE 3"]);
  });
});

test.describe("the basket", () => {
  test("lives over a reload, and is the same in two tabs", async ({ context, page }) => {
    await open(page, "/goods/yard-broom/");
    await intoBasket(page).click();
    await expect.poll(() => linesOf(page)).toEqual(["SW-102 1"]);
    await openTemplate(page, { id, show: "/cart/" });
    const main = page.locator("main");
    await expect(main.getByText("Yard broom").first()).toBeVisible();

    const other = await context.newPage();
    await open(other, "/goods/kitchen-broom/");
    await intoBasket(other).click();
    // Without a reload here.
    await expect(main.getByText("Kitchen broom").first()).toBeVisible();
    expect(await linesOf(page)).toEqual(["SW-102 1", "SW-101-BE 1"]);
  });

  test("has another sum for another country", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/cart/");
    await expect(total(page)).toContainText("£29.00");
    await page.locator("main").getByRole("combobox", { name: "We send to" }).selectOption("DE");
    const price = priceIn("24.50", "EUR");
    const sum = sumsOf([{ price, quantity: 1, taxRate: 19 }], {
      parcel: { price: "11.90", freeFrom: "140.00" },
      currency: "EUR",
    });
    await expect(total(page)).toContainText(money(sum.total, "EUR"));
  });

  test("says what costs something else than when it went in", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { seen: "22.00" });
    await open(page, "/cart/");
    const line = page.locator("main").getByRole("listitem").filter({ hasText: "Yard broom" });
    await expect(line).toContainText("£24.50");
    await expect(line).toContainText("£2.50 more than when you put it in");
  });

  test("leaves out of the sum what is sold out meanwhile", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { trouble: "gone" });
    await open(page, "/cart/");
    await expect(page.locator("main")).toContainText(tillWords.soldOut);
    await expect(page.locator("main").getByText("£29.00")).toHaveCount(0);
  });

  test("counts only as many as there are left", async ({ page }) => {
    await fill(page, { "SW-101-RE": 5 });
    await open(page, "/cart/");
    await expect(page.locator("main")).toContainText(tillWords.fewer(3));
    // Three at 28.00, and the parcel is free.
    await expect(total(page)).toContainText("£84.00");
  });

  test("works without the server, and says that it may be old", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { trouble: "offline" });
    await open(page, "/cart/");
    await expect(page.getByText(/The shop doesn't answer/).first()).toBeVisible();
    await expect(page.locator("main")).toContainText("£24.50");
  });

  test("takes codes, and says why one doesn't count", async ({ page }) => {
    await fill(page, { "SW-102": 2 });
    await open(page, "/cart/");
    const enter = async (code: string) => {
      const field = page.locator("main").getByRole("textbox", { name: /code/i });
      if (!(await field.isVisible())) await button(page, /code/i).first().click();
      await field.fill(code);
      await field.press("Enter");
    };
    await expect(total(page)).toContainText("£53.50");
    await enter("nonsense");
    await expect(page.getByText(codeWords.unknown)).toBeVisible();
    await enter("SUMMER26");
    await expect(page.getByText(codeWords.over("2026-08-31"))).toBeVisible();
    await enter("LINEN20");
    await expect(page.getByText(codeWords.least("100.00", "GBP"))).toBeVisible();
    // As people type it.
    await enter(" spring10 ");
    await expect(total(page)).toContainText("£48.60");
    await enter("FREEPOST");
    await expect(total(page)).toContainText("£44.10");
    expect((await read<Stored>(page, "shop-basket")).value.codes).toEqual(["SPRING10", "FREEPOST"]);
    await enter("SPRING10X");
    await expect(page.getByText(codeWords.unknown)).toBeVisible();
    await openTemplate(page, { id, show: "/cart/" });
    await expect(total(page)).toContainText("£44.10");
  });

  test("counts one code for the goods, also when an older one has waited for a larger sum", async ({
    page,
  }) => {
    // LINEN20 counts from 100.00 on. While there was less, somebody has put in the other one.
    await fill(page, { "SW-102": 5 }, { codes: ["LINEN20", "SPRING10"] });
    await open(page, "/cart/");
    // Five at 24.50, a fifth less, and the parcel is free.
    await expect(total(page)).toContainText("£98.00");
    await expect(page.locator("main")).toContainText(basketWords.oneCode);
    await openTemplate(page, { id, show: "/checkout/" });
    await toTheEnd(page);
    await goOn(page);
    await expect(placeOrder(page)).toContainText("£98.00");
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    await expect(page.locator("main")).toContainText("£98.00");
  });

  test("asks for no more goods when a code sends the parcel for nothing", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { codes: ["FREEPOST"] });
    await open(page, "/cart/");
    await expect(total(page)).toContainText("£24.50");
    await expect(page.locator("main")).not.toContainText("£35.50");
  });

  test("says on its slip what it comes to, and keeps the focus while it is unfolded", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await fill(page, { "SW-102": 1 });
    await open(page, "/shelves/sweep/");
    const slip = page.getByRole("complementary", { name: tillWords.slip.title });
    await expect(slip).toContainText("£29.00");
    await expect(slip.getByRole("link", { name: tillWords.slip.pay })).toBeVisible();
    await slip.getByRole("button", { name: tillWords.slip.unfold }).press("Enter");
    await expect(slip.getByRole("button", { name: tillWords.slip.fold })).toBeFocused();
    // How much is missing until the parcel is free.
    await expect(slip).toContainText("£35.50");
    // On a phone the button in the header has the number.
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(slip).toHaveCount(0);
  });

  test("bears whatever stands in the browser's memory", async ({ page }) => {
    const broken = ["{", "null", '{"value":{"lines":[{"id":1}]},"at":1}', '{"value":7,"at":1e15}'];
    for (const text of broken) {
      await page.addInitScript((text) => localStorage.setItem("shop-basket", text), text);
      await openTemplate(page, { id, show: "/cart/" });
      await expect(page.getByRole("heading", { name: "There is nothing in it yet" })).toBeVisible();
    }
  });
});

test.describe("the till", () => {
  test("takes an order of a guest once, and thanks for it", async ({ page }) => {
    await fill(page, { "SW-102": 1, "ME-507": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks\/?\?number=PW-\d{5}$/);
    const [order, ...more] = await ordersOf(page);
    expect(more).toEqual([]);
    await expect(page.locator("main")).toContainText(order?.number ?? "none");
    // The basket is written a moment after it is shown.
    await expect.poll(() => linesOf(page)).toEqual([]);
    expect(await read(page, "shop-sent")).toBeNull();

    // It stands there from now on, also after a reload.
    await openTemplate(page, { id, show: "/orders/" });
    await expect(page.locator("main")).toContainText(order?.number ?? "none");
  });

  test("lets an order go again when the bank says no", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "no");
    await goOn(page);
    await pressOrder(page);
    await expect(page.getByText(answers.refused).locator("visible=true").first()).toBeVisible();
    expect(await ordersOf(page)).toEqual([]);
    expect(await linesOf(page)).toEqual(["SW-102 1"]);
    await button(page, "Change How you pay").click();
    await bankSays(page, "yes");
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    expect(await ordersOf(page)).toHaveLength(1);
  });

  test("says at Back after an order that its goods went with it", async ({ page }) => {
    // Lower than the page, which the browser opens at Back where it was left.
    await page.setViewportSize({ width: 320, height: 568 });
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    const [order] = await ordersOf(page);
    const number = order?.number ?? "none";
    await page.goBack();
    await expect(page).toHaveURL(/\/checkout/);
    const main = page.locator("main");
    await expect(main.getByText(checkoutWords.arrived(number))).toBeInViewport({ ratio: 1 });
    await expect(main.getByText(checkoutWords.ordered)).toBeVisible();
    await expect(main.getByText(/sold out by now/)).toHaveCount(0);
    await main.getByRole("link", { name: checkoutWords.see }).click();
    await expect(page).toHaveURL(new RegExp(`/orders/thanks/?\\?number=${number}$`));
    await expect(main).toContainText(number);
  });

  test("places one order when two windows send the same at almost the same time", async ({
    context,
  }) => {
    await fill(context, { "SW-102": 1 });
    const [one, other] = [await context.newPage(), await context.newPage()];
    for (const page of [one, other]) {
      await open(page, "/checkout/");
      await toTheEnd(page);
      await goOn(page);
      await expect(placeOrder(page)).toBeVisible();
      await lookAtSum(page);
    }
    const press = (page: Page) => placeOrder(page).evaluate((it: HTMLElement) => it.click());
    await press(one);
    await press(other);
    for (const page of [one, other]) await expect(page).toHaveURL(/\/orders\/thanks/);
    const orders = await ordersOf(one);
    expect(orders).toHaveLength(1);
    for (const page of [one, other]) {
      await expect(page.locator("main")).toContainText(orders[0]?.number ?? "none");
    }
  });

  test("places one order when two windows send the same in the same moment", async ({
    context,
  }) => {
    await fill(context, { "SW-102": 1 });
    const [one, other] = [await context.newPage(), await context.newPage()];
    for (const page of [one, other]) {
      await open(page, "/checkout/");
      await toTheEnd(page);
      await goOn(page);
      await expect(placeOrder(page)).toBeVisible();
      await lookAtSum(page);
    }
    await placeOrder(one).evaluate((it: HTMLElement) => it.click());
    // What one window stores takes a moment until the other sees it. This one has seen nothing yet.
    await placeOrder(other).evaluate((it: HTMLElement) => {
      localStorage.removeItem("shop-sent");
      it.click();
    });
    for (const page of [one, other]) await expect(page).toHaveURL(/\/orders\/thanks/);
    const orders = await ordersOf(one);
    expect(orders).toHaveLength(1);
    for (const page of [one, other]) {
      await expect(page.locator("main")).toContainText(orders[0]?.number ?? "none");
    }
  });

  test("says in a second window that the goods went with an order in the first", async ({
    context,
  }) => {
    await fill(context, { "SW-102": 1 });
    const [one, other] = [await context.newPage(), await context.newPage()];
    for (const page of [one, other]) await open(page, "/checkout/");
    await toTheEnd(one);
    await goOn(one);
    await pressOrder(one);
    await expect(one).toHaveURL(/\/orders\/thanks/);
    const [order] = await ordersOf(one);
    const main = other.locator("main");
    await expect(main.getByText(checkoutWords.arrived(order?.number ?? "none"))).toBeVisible();
    await expect(main.getByText(checkoutWords.ordered)).toBeVisible();
    // Something new is a new order, and nothing is said of the last one.
    await openTemplate(other, { id, show: "/goods/dish-brush/" });
    await intoBasket(other).click();
    await expect.poll(() => linesOf(other)).toEqual(["WA-205 1"]);
    await openTemplate(other, { id, show: "/checkout/" });
    await expect(other.getByLabel("E-mail address", { exact: true })).toBeVisible();
    await expect(main.getByText(checkoutWords.arrived(order?.number ?? "none"))).toHaveCount(0);
  });

  test("still knows after a reload that the goods went with an order", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    const [order] = await ordersOf(page);
    await page.reload();
    await expect(page.locator("main")).toContainText(order?.number ?? "none");
    await page.goBack();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(
      page.locator("main").getByText(checkoutWords.arrived(order?.number ?? "none")),
    ).toBeVisible();
    // Whoever has the orders forgotten finds none here either.
    await openTemplate(page, { id, show: "/orders/" });
    await button(page, orderWords.forget).click();
    await openTemplate(page, { id, show: "/checkout/" });
    await expect(page.locator("main")).toContainText("Your basket is empty");
    await expect(page.locator("main")).not.toContainText(order?.number ?? "none");
  });

  test("never says that nothing was ordered when what is sold out has stayed behind", async ({
    page,
  }) => {
    // Three red brooms are there, and somebody wants five.
    await fill(page, { "SW-101-RE": 5, "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await page.evaluate(() =>
      localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], sold: { "SW-102": 99 } })),
    );
    await pressOrder(page);
    await expect(
      page.getByText(answers.short("Yard broom", 0)).locator("visible=true").first(),
    ).toBeVisible();
    // Three at 28.00, and the parcel is free.
    await expect(placeOrder(page)).toContainText("£84.00");
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    const [order] = await ordersOf(page);
    // The page has said that three are counted: two don't wait in the basket for a day that never comes.
    await expect.poll(() => linesOf(page)).toEqual(["SW-102 1"]);
    await page.goBack();
    const main = page.locator("main");
    await expect(main.getByText(checkoutWords.arrived(order?.number ?? "none"))).toBeVisible();
    await expect(main.getByText(checkoutWords.allGone)).toHaveCount(0);
  });

  test("lets somebody buy with the keyboard alone", async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, "/goods/yard-broom/");
    /** Goes on with Tab until it is there. What one can't see the focus on doesn't count. */
    const tabTo = async (target: Locator, key = "Tab") => {
      for (let times = 0; times < 60; times++) {
        if (await target.evaluateAll((all) => all.some((it) => it === document.activeElement))) {
          return;
        }
        await page.keyboard.press(key);
      }
      throw new Error(`Tab never comes to ${target}`);
    };
    const { keyboard } = page;
    await tabTo(intoBasket(page));
    await keyboard.press("Enter");
    // On the slip in the corner, that has come with the first thing. It stands before the article.
    const pay = page.getByRole("link", { name: tillWords.slip.pay });
    // Safari passes links by, until its owner has set it otherwise.
    if (browserName === "webkit") await pay.focus();
    await tabTo(pay, "Shift+Tab");
    await keyboard.press("Enter");
    await expect(page).toHaveURL(/\/checkout/);
    for (const [label, value] of Object.entries(who)) {
      await tabTo(page.getByLabel(label, { exact: true }).first());
      await keyboard.type(value);
    }
    await tabTo(button(page, "Continue"));
    await keyboard.press("Enter");
    // One stop for all of them, and the arrows choose.
    await tabTo(page.getByRole("radio", { name: /Parcel/ }));
    await keyboard.press("Space");
    await tabTo(button(page, "Continue"));
    await keyboard.press("Enter");
    await tabTo(page.getByRole("radio", { name: /^Card/ }));
    await keyboard.press("Space");
    await tabTo(page.getByRole("radio", { name: pretendWords.card.answers.yes, exact: true }));
    await tabTo(button(page, "Continue"));
    await keyboard.press("Enter");
    await tabTo(placeOrder(page));
    // Choosing the parcel has changed the sum, and the keys here are quicker than any hand.
    await lookAtSum(page);
    await keyboard.press("Enter");
    await expect(page).toHaveURL(/\/orders\/thanks/);
    expect(await ordersOf(page)).toHaveLength(1);
  });

  test("has each answer of the pretended bank beside its circle", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    for (const answer of Object.values(pretendWords.card.answers)) {
      const circle = await page.getByRole("radio", { name: answer, exact: true }).boundingBox();
      const words = await page.getByText(answer, { exact: true }).evaluate((it) => {
        const range = document.createRange();
        range.selectNodeContents(it);
        const text = [...range.getClientRects()].reverse().find(({ height }) => height > 0);
        return text && { top: range.getClientRects()[0]?.top ?? 0, bottom: text.bottom };
      });
      if (!circle || !words) throw new Error(`${answer} isn't there`);
      expect(words.top, answer).toBeLessThan(circle.y + circle.height);
      expect(words.bottom, answer).toBeGreaterThan(circle.y);
    }
  });

  test("waits while the bank asks the buyer", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "ask");
    await goOn(page);
    await pressOrder(page);
    await expect(page.getByText("Please say yes in your bank's app.")).toBeVisible();
    // Nobody can order a second time meanwhile.
    await expect(placeOrder(page)).toHaveCount(0);
    await button(page, "See whether it is placed").first().click();
    await expect(page).toHaveURL(/\/orders\/thanks/);
    expect(await ordersOf(page)).toHaveLength(1);
  });

  test("keeps at the counter what somebody fetches, without a parcel to pay", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    for (const [label, value] of Object.entries(who)) {
      await page.getByLabel(label, { exact: true }).first().fill(value);
    }
    await goOn(page);
    await page.getByRole("radio", { name: "I collect it" }).check();
    await page.getByRole("radio", { name: /At our counter/ }).check();
    await goOn(page);
    await page.getByRole("radio", { name: /^Invoice/ }).check();
    await goOn(page);
    await expect(placeOrder(page)).toContainText("£24.50");
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    await expect(page.locator("main")).toContainText("Say this at the counter");
  });

  test("asks how an order ended whose answer got lost, and takes no money twice", async ({
    page,
  }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "lost");
    await goOn(page);
    await pressOrder(page);
    await button(page, "See whether it is placed").first().click();
    await expect(page).toHaveURL(/\/orders\/thanks/);
    expect(await ordersOf(page)).toHaveLength(1);
    // The basket is written a moment after it is shown.
    await expect.poll(() => linesOf(page)).toEqual([]);
  });

  test("tells on another page that an order has arrived after all", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "lost");
    await goOn(page);
    await pressOrder(page);
    await expect.poll(() => ordersOf(page)).toHaveLength(1);
    await openTemplate(page, { id, show: "/delivery/" });
    const [order] = await ordersOf(page);
    await page.clock.runFor(70_000);
    await expect(page.getByText(checkoutWords.arrived(order?.number ?? "none"))).toBeVisible();
    // The basket is written a moment after it is shown.
    await expect.poll(() => linesOf(page)).toEqual([]);
  });

  test("opens for something new after an answer that came late", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "lost");
    await goOn(page);
    await pressOrder(page);
    await expect.poll(() => ordersOf(page)).toHaveLength(1);
    const [order] = await ordersOf(page);
    await openTemplate(page, { id, show: "/goods/dish-brush/" });
    await page.clock.runFor(70_000);
    await expect(page.getByText(checkoutWords.arrived(order?.number ?? "none"))).toBeVisible();
    await intoBasket(page).click();
    await expect.poll(() => linesOf(page)).toEqual(["WA-205 1"]);
    await openTemplate(page, { id, show: "/checkout/" });
    // The steps remember in this window that they had asked for an order. That was the other one.
    const main = page.locator("main");
    await expect(main.getByText(checkoutWords.another(order?.number ?? "none"))).toBeVisible();
    await expect(button(page, "See whether it is placed")).toHaveCount(0);
    await expect(page).toHaveURL(/\/checkout/);
    await expect(main).toContainText("Dish brush");
    await openTemplate(page, { id, show: `/orders/thanks/?number=${order?.number}` });
    await expect(page.locator("main")).toContainText(who["E-mail address"]);
  });

  test("tells on another page that an order never came, and leads back to it", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    const server = (trouble: string) =>
      page.evaluate(
        (trouble) => localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], trouble })),
        trouble,
      );
    await server("offline");
    await pressOrder(page);
    await expect(button(page, "See whether it is placed").first()).toBeVisible();
    await server("none");
    await openTemplate(page, { id, show: "/delivery/" });
    await page.clock.runFor(70_000);
    await expect(page.getByText(answers.neverCame)).toBeVisible();
    await page.getByRole("link", { name: checkoutWords.toTill }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.locator("main")).toContainText("Yard broom");
    expect(await linesOf(page)).toEqual(["SW-102 1"]);
  });

  test("tells on another page that the bank has refused an order", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "no");
    await goOn(page);
    // Whoever is in a hurry goes on before the bank has answered.
    await placeOrder(page).evaluate((it: HTMLElement) => {
      it.click();
      document.querySelector<HTMLElement>("header a")?.click();
    });
    await expect(page).not.toHaveURL(/\/checkout/);
    await expect(page.getByText(answers.refused)).toBeVisible();
    expect(await ordersOf(page)).toEqual([]);
    expect(await linesOf(page)).toEqual(["SW-102 1"]);
  });

  test("sends no second order while nobody knows how the first one ended", async ({
    context,
    page,
  }) => {
    await fill(context, { "SW-102": 1 });
    // Opened now, for WebKit: there the clock can't be set in a window that comes after it.
    const other = await context.newPage();
    await open(page, "/checkout/");
    await toTheEnd(page);
    await bankSays(page, "lost");
    await goOn(page);
    await pressOrder(page);
    await expect.poll(() => ordersOf(page)).toHaveLength(1);
    // Another tab knows nothing of the form, and the basket is still full.
    await open(other, "/checkout/", "2027-03-03T10:00:30Z");
    await toTheEnd(other, { pay: "Invoice" });
    await goOn(other);
    await pressOrder(other);
    await expect(other).toHaveURL(/\/orders\/thanks/);
    const orders = await ordersOf(other);
    expect(orders).toHaveLength(1);
    await expect(other.getByText(checkoutWords.earlier(orders[0]?.number ?? "none"))).toBeVisible();
  });

  test("takes nothing when a price has changed since the page was opened", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await expect(placeOrder(page)).toContainText("£29.00");
    await page.evaluate(() =>
      localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], trouble: "dearer" })),
    );
    await pressOrder(page);
    await expect(page.getByText(answers.changed).locator("visible=true").first()).toBeVisible();
    expect(await ordersOf(page)).toEqual([]);
    // 24.50 and a tenth more, and the parcel.
    await expect(placeOrder(page)).toContainText("£31.45");
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    expect(await ordersOf(page)).toHaveLength(1);
  });

  test("takes nothing when somebody else has bought the last one", async ({ page }) => {
    await fill(page, { "SW-102": 1, "ME-507": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await page.evaluate(() =>
      localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], sold: { "SW-102": 99 } })),
    );
    await pressOrder(page);
    await expect(
      page.getByText(answers.short("Yard broom", 0)).locator("visible=true").first(),
    ).toBeVisible();
    expect(await ordersOf(page)).toEqual([]);
    // The rest can go, once the sum without it has been seen.
    await expect(placeOrder(page)).toContainText("£12.50");
  });

  test("says so when all of it is sold while somebody pays", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await page.evaluate(() =>
      localStorage.setItem("shop-pretend", JSON.stringify({ orders: [], sold: { "SW-102": 99 } })),
    );
    await placeOrder(page).press("Enter");
    const news = page.locator("[role=status]").filter({ hasText: checkoutWords.allGone });
    await expect(news).toBeVisible();
    // The button is gone, and the focus with it: it would fall to the top of the page.
    await expect(news).toBeFocused();
    expect(await ordersOf(page)).toEqual([]);
  });

  test("takes the prices of the country that the address is in", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await page
      .getByRole("combobox", { name: /Country/ })
      .first()
      .click();
    await page.getByRole("option", { name: "Germany" }).click();
    await page.getByLabel("E-mail address", { exact: true }).fill("robin@example.com");
    await page.getByLabel("Full name", { exact: true }).fill("Robin Weir");
    await page.getByLabel("Street and number", { exact: true }).fill("Mühlgasse 3");
    await page.getByLabel(/^(Postcode|Postal code)/).fill("80331");
    await page.getByLabel(/^(Town|City)/).fill("München");
    await goOn(page);
    const price = priceIn("24.50", "EUR");
    await expect(page.getByText(checkoutWords.moved("Germany", money(price, "EUR")))).toBeVisible();
    // There is one way to Germany, so there is nothing to choose.
    const ways = page.getByRole("group", { name: "Ways to get it" });
    await expect(ways).toContainText(money("11.90", "EUR"));
    await expect(ways).not.toContainText("Before noon");
  });

  test("calls the parts of an address what its country calls them", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { country: "JP" });
    await open(page, "/checkout/");
    // The part of a city that is called a town there needn't be filled in, the city has to.
    await expect(page.getByLabel("City or ward")).toHaveAttribute("required");
    await expect(page.getByLabel("Prefecture")).toBeVisible();
    await expect(page.getByLabel("Town", { exact: true })).toHaveCount(0);
    const country = page.getByRole("combobox", { name: /Country/ }).first();
    await country.click();
    // Often chosen, so it stands on top as well.
    await page.getByRole("option", { name: "Ireland" }).first().click();
    await expect(page.getByLabel(/^Eircode/)).toBeVisible();
    await expect(page.getByLabel("Town", { exact: true })).toHaveAttribute("required");
  });

  test("can wait for a transfer, and says where the money goes", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page, { pay: "Bank transfer" });
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    const [order] = await ordersOf(page);
    await expect(page.locator("main")).toContainText("GB00 XXXX 0000 0000 0000 00");
    await expect(page.locator("main")).toContainText(order?.number ?? "none");
  });
});

test.describe("an order", () => {
  test("can be looked up on a device that has none, and the page rests until then", async ({
    page,
    browserName,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await openTemplate(page, { id, show: "/orders/" });
    const field = page.getByLabel(orderWords.find.number);
    await expect(field).toBeVisible();
    // Only this one tells how long its scripts have worked.
    const client = browserName === "chromium" && (await page.context().newCDPSession(page));
    if (client) await client.send("Performance.enable");
    const worked = async () => {
      if (!client) return 0;
      const { metrics } = await client.send("Performance.getMetrics");
      return metrics.find(({ name }) => name === "ScriptDuration")?.value ?? Number.NaN;
    };
    // A page that asks itself the same again and again shows nothing of it, and empties the battery.
    await page.waitForTimeout(1000);
    const before = await worked();
    await page.waitForTimeout(1000);
    expect((await worked()) - before).toBeLessThan(0.2);
    await field.pressSequentially("PW-20418");
    await expect(field).toHaveValue("PW-20418");
    expect(errors).toEqual([]);
  });

  const { number, email } = pretendWords.guest;

  test("is found by its number and address, and by nothing less", async ({ page }) => {
    await open(page, "/orders/");
    const find = async (number: string, email: string) => {
      await page.getByLabel("Number of the order").fill(number);
      await page.getByLabel(/E-mail address/).fill(email);
      await button(page, "Find it").click();
    };
    await find(number, "somebody@example.com");
    await expect(page.getByText(/don't belong together|no order with/).first()).toBeVisible();
    // Small letters and blanks around are no other order.
    await find(` ${number.toLowerCase()} `, email.toUpperCase());
    await expect(page.locator("main")).toContainText("17 Heron Rise");
  });

  /** This device knows the order, as after its page was looked at. */
  const knows = (target: Page | BrowserContext) =>
    target.addInitScript(
      ([number, email]) => {
        // Once in a window: what is forgotten afterwards stays forgotten.
        if (localStorage.getItem("shop-orders") || window.name === "known") return;
        window.name = "known";
        const value = [{ number, email }];
        localStorage.setItem("shop-orders", JSON.stringify({ value, at: Date.now() }));
      },
      [number, email] as const,
    );
  /** Up to the button that tells the shop. */
  const pickPegs = async (page: Page) => {
    await page.getByRole("checkbox", { name: /Beech clothes pegs/ }).check();
    await goOn(page);
    await page.getByRole("radio", { name: /The money back/ }).check();
    await goOn(page);
    await page.getByRole("radio", { name: /At any post office/ }).check();
    await goOn(page);
  };

  test("goes back in part, for the money of that part", async ({ page }) => {
    await knows(page);
    await open(page, `/orders/return/?number=${number}`);
    await pickPegs(page);
    // Two packs at 12.50. The parcel was free, so nothing of it comes back.
    await expect(page.locator("main")).toContainText("£25.00");
    await button(page, "Tell the shop").click();
    await expect(page.locator("main")).toContainText(`RE-${number.slice(3)}-1`);
    await openTemplate(page, { id, show: `/orders/return/?number=${number}` });
    await expect(page.getByRole("checkbox", { name: /Beech clothes pegs/ })).toBeDisabled();
    await expect(page.getByRole("checkbox", { name: /Laundry basket/ })).toBeEnabled();
  });

  test("goes back once, also from two windows", async ({ context }) => {
    await knows(context);
    const [one, other] = [await context.newPage(), await context.newPage()];
    for (const page of [one, other]) {
      await open(page, `/orders/return/?number=${number}`);
      await pickPegs(page);
    }
    await button(one, "Tell the shop").click();
    await expect(one.locator("main")).toContainText(`RE-${number.slice(3)}-1`);
    await button(other, "Tell the shop").click();
    await expect(other.getByText(answers.backAlready).first()).toBeVisible();
  });

  test("can be bought again, at the prices of today", async ({ page }) => {
    await knows(page);
    await open(page, "/orders/");
    await button(page, /^The same again/)
      .first()
      .click();
    await expect.poll(() => linesOf(page)).toEqual(["CA-401-L 1", "DR-302-48 2", "ME-507 1"]);
  });

  test("goes to another address, and is found by that one from then on", async ({ page }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page, { pay: "Invoice" });
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    await button(page, "Not right? Change it").click();
    await page.getByLabel("Your e-mail address").fill("weir@example.com");
    await button(page, "Send it there").click();
    await expect(page.locator("main")).toContainText("weir@example.com");
    const [order] = await ordersOf(page);
    expect(order).toMatchObject({ email: "weir@example.com" });
    await page.reload();
    await expect(page.locator("main")).toContainText("weir@example.com");
  });

  test("keeps its address once it is packed", async ({ page }) => {
    await knows(page);
    const change = button(page, "Not right? Change it");
    await open(page, `/orders/thanks/?number=${number}`);
    await expect(page.locator("main")).toContainText(email);
    await expect(change).toHaveCount(0);
  });

  test("isn't sent elsewhere by a page that is open since before it was packed", async ({
    page,
  }) => {
    await fill(page, { "SW-102": 1 });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    await button(page, "Not right? Change it").click();
    await page.getByLabel("Your e-mail address").fill("weir@example.com");
    // The server knows what time it is, also when the page has slept.
    await page.evaluate((key) => {
      const kept = JSON.parse(localStorage.getItem(key) ?? "{}");
      kept.orders[0].changeUntil = "2027-03-03T09:00:00Z";
      localStorage.setItem(key, JSON.stringify(kept));
    }, "shop-pretend");
    await button(page, "Send it there").click();
    await expect(page.getByText(answers.noChange)).toBeVisible();
    expect((await ordersOf(page))[0]).toMatchObject({ email: who["E-mail address"] });
  });

  test("fits a phone at 200 % text, and so does the till", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fill(page, { "SW-102": 1 });
    await knows(page);
    const wider: string[] = [];
    for (const show of [
      "/checkout/",
      `/orders/order/?number=${number}`,
      `/orders/thanks/?number=${number}`,
      `/orders/return/?number=${number}`,
    ]) {
      await openTemplate(page, { id, show });
      await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("main [data-slot=spinner-icon]")).toHaveCount(0);
      await page.addStyleTag({ content: "html { font-size: 200%; }" });
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      if (width > 390) wider.push(`${show}: ${width} px`);
    }
    expect(wider).toEqual([]);
  });

  test("is forgotten when somebody asks for that", async ({ page }) => {
    await knows(page);
    await open(page, "/orders/");
    await expect(page.locator("main")).toContainText(number);
    await button(page, orderWords.forget).click();
    await expect(page.getByText(orderWords.none)).toBeVisible();
    await page.reload();
    await expect(page.getByText(orderWords.none)).toBeVisible();
  });
});

test("fits the narrowest phone at 200 % text, with the name and the basket in its header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fill(page, { "SW-102": 12 });
  for (const show of ["/", "/shelves/sweep/", "/goods/enamel-bucket/", "/cart/"]) {
    for (const dir of ["ltr", "rtl"]) {
      await openTemplate(page, { id, show });
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      await page.addStyleTag({ content: "html { font-size: 200%; }" });
      const header = page.getByRole("banner");
      const country = header.getByLabel(countryWords.label);
      await expect(country).toBeVisible();
      const [name, place] = [
        await header.getByText(site.name, { exact: true }).first().boundingBox(),
        await country.boundingBox(),
      ];
      if (!name || !place) throw new Error("The header has no name or no country");
      const gap =
        dir === "ltr" ? place.x - (name.x + name.width) : name.x - (place.x + place.width);
      expect(gap, `${show} ${dir}`).toBeGreaterThanOrEqual(0);
      // As large as a thumb wants it, all the same.
      expect(place.width, `${show} ${dir}`).toBeGreaterThanOrEqual(44);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width, `${show} ${dir}`).toBeLessThanOrEqual(320);
    }
  }
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the shelves and their goods are there, with prices", async ({ page }) => {
    await openTemplate(page, { id, show: "/shelves/sweep/" }, { scripts: false });
    await expect(page.locator("main").getByText("Yard broom").first()).toBeVisible();
    await expect(page.locator("main").getByText("£24.50").first()).toBeVisible();
    await openTemplate(page, { id, show: "/goods/yard-broom/" }, { scripts: false });
    await expect(page.locator("main").getByText("£24.50").first()).toBeVisible();
  });

  test("what needs them says how else it goes", async ({ page }) => {
    for (const path of ["cart", "checkout", "orders", "orders/order", "orders/return"]) {
      await openTemplate(page, { id, show: `/${path}/` }, { scripts: false });
      await expect(page.locator("main").getByText(site.phone).first(), path).toBeVisible();
    }
  });
});

test.describe("what the browser gets", () => {
  test("keeps to itself only what the page about privacy names", async ({ page }) => {
    await fill(page, { "SW-102": 1 }, { country: "GB" });
    await open(page, "/checkout/");
    await toTheEnd(page);
    await goOn(page);
    await pressOrder(page);
    await expect(page).toHaveURL(/\/orders\/thanks/);
    const keys = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ]);
    const known = /^(shop-(basket|country|orders|sent|pretend|line)|theme)/;
    expect(keys.filter((key) => !known.test(key) && !key.startsWith("glowyx"))).toEqual([]);
  });

  test("has no assortment in the scripts of a page", () => {
    const { story } = kindOf("SW-102").article;
    const html = readFileSync(join(SITE, root, "delivery", "index.html"), "utf8");
    const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(([, file = ""]) =>
      readFileSync(join(SITE, decodeURIComponent(file)), "utf8"),
    );
    expect(scripts.length).toBeGreaterThan(5);
    for (const text of scripts) expect(text).not.toContain(story[0]);
  });
});

for (const width of [390, 1280]) {
  test(`stops below its sign at ${width} px when an address names a place`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const show of ["/terms/#withdrawal", "/#makers"]) {
      await openTemplate(page, { id, show });
      const place = page.locator(show.slice(show.indexOf("#")));
      await expect(place, show).toBeInViewport();
      // Two pictures later, when the browser has jumped and the sign has measured itself.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const below = () =>
        place.evaluate((element) => {
          const sign = document.querySelector(".site-header")?.getBoundingClientRect().bottom;
          return element.getBoundingClientRect().top - (sign ?? Number.NaN);
        });
      expect(await below(), show).toBeGreaterThanOrEqual(0);
      expect(await below(), show).toBeLessThan(40);
    }
  });
}

test.describe("a page whose scripts are still on their way", () => {
  /** Opens a page with its scripts held back. What it gives lets them come, and waits until the page is awake. */
  async function openAsleep(page: Page, show: string) {
    await open(page, "/terms/");
    let wake = () => {};
    const isTime = new Promise<void>((done) => {
      wake = done;
    });
    await page.route("**/*.js", async (route) => {
      await isTime;
      await route.fallback();
    });
    await page.goto(new URL(`${root}${show}`, page.url()).href, { waitUntil: "commit" });
    return async () => {
      wake();
      await page.waitForFunction(() => {
        const main = document.querySelector("main");
        return main && Object.keys(main).some((key) => key.startsWith("__reactFiber$"));
      });
    };
  }

  test("keeps the search that somebody has begun, and goes on with it", async ({ page }) => {
    const wake = await openAsleep(page, "/");
    const field = page.locator("main input[name=q]");
    await field.click();
    await page.keyboard.type("soa");
    await wake();
    await expect(field).toHaveValue("soa");
    await page.keyboard.type("p");
    await expect(page.getByRole("option", { name: /Olive soap/ })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/shelves\/\?q=soap$/);
  });

  test("keeps the search in its sign", async ({ page }) => {
    const wake = await openAsleep(page, "/goods/yard-broom/");
    const field = page.locator("header input[name=q]").filter({ visible: true });
    await field.click();
    await page.keyboard.type("soap");
    await wake();
    await expect(page.getByRole("option", { name: /Olive soap/ })).toHaveCount(0);
    await expect(field).toHaveValue("soap");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: /Olive soap/ })).toBeVisible();
  });

  test("keeps the country that somebody has chosen, with its prices", async ({ page }) => {
    const wake = await openAsleep(page, "/goods/yard-broom/");
    const field = page.getByRole("banner").getByLabel(countryWords.label);
    await field.selectOption("JP");
    await wake();
    await expect(page.locator("main")).toContainText(money(priceIn("24.50", "JPY"), "JPY"));
    await expect(field).toHaveValue("JP");
    // A country from an earlier visit isn't taken back by a page that wakes up with the shop's own.
    await page.unroute("**/*.js");
    await openTemplate(page, { id, show: "/goods/yard-broom/" });
    await expect(field).toHaveValue("JP");
  });

  test("keeps how many somebody wants, and puts so many into the basket", async ({ page }) => {
    const wake = await openAsleep(page, "/goods/yard-broom/");
    const field = page.locator("main [data-slot=quantity-stepper-input]").first();
    await field.fill("3");
    await wake();
    await expect(field).toHaveValue("3");
    await intoBasket(page).click();
    await expect.poll(() => linesOf(page)).toEqual([expect.stringMatching(/ 3$/)]);
  });
});

test("stays where it is while somebody types in its sign", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openTemplate(page, { id, show: "/terms/" });
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
  const field = page.locator('.site-header input[name="q"]').filter({ visible: true });
  // With the mouse itself: `click` brings the field into view first, and in WebKit that moves the page.
  const box = await field.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 40, (box?.y ?? 0) + 10);
  await expect(field).toBeFocused();
  await page.keyboard.type("broom", { delay: 50 });
  await expect(page.getByRole("option").first()).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(1500);
});

test("has its name, address and currency in one place each", () => {
  const filesWith = (word: string) =>
    filesIn(repo, folderOf(id))
      .filter((path) => /\.(tsx?|css)$/.test(path))
      .filter((path) =>
        readFileSync(join(repo, path), "utf8")
          .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "")
          .includes(word),
      )
      .map((path) => path.slice(folderOf(id).length + 1));
  expect(filesWith(site.name)).toEqual(["content/pages.ts"]);
  expect(filesWith(site.phone)).toEqual(["content/pages.ts"]);
  expect(filesWith(site.email)).toEqual(["content/pages.ts"]);
  expect(filesWith(new URL(site.url).host)).toEqual(["content/pages.ts"]);
  for (const { name, slug } of articles) {
    expect(filesWith(`"${slug}",\n    name: "${name}"`), slug).toHaveLength(1);
  }
});

test("has every picture that an article names, and no other", () => {
  const goods = join(repo, folderOf(id), "public/goods");
  const files = new Set(readdirSync(goods));
  for (const { slug, kinds } of articles) {
    for (const { options } of kinds) {
      const colour = options.Colour ? `-${options.Colour.toLowerCase()}` : "";
      for (const view of ["", "-near", "-wall"]) {
        const file = `${slug}${colour}${view}.svg`;
        expect(existsSync(join(goods, file)), file).toBe(true);
        files.delete(file);
      }
    }
    files.delete(`${slug}-measures.svg`);
  }
  expect([...files]).toEqual([]);
});
