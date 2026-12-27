/** What Software Product promises beyond what every template does. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../../../scripts/items/load.ts";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { features } from "../../../../templates/software-site/content/features.ts";
import { pictures } from "../../../../templates/software-site/content/pictures.ts";
import {
  contents,
  eventsAYear,
  isFree,
  prices,
  priceText,
} from "../../../../templates/software-site/content/prices.ts";
import {
  allPages,
  newsFeed,
  pages,
  site,
  storyPages,
} from "../../../../templates/software-site/content/site.ts";
import { stories } from "../../../../templates/software-site/content/stories.ts";
import { serve } from "../pieces/page.ts";
import { needsBuild, openTemplate } from "./page.ts";

const id = "software-site";
const open = (page: Page, show: string) => openTemplate(page, { id, show });
const form = (page: Page) => page.locator("#start form");

/** The files of the template in which a word stands, but for its readme and what comments say. */
const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => !path.endsWith(".md"))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      const code = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
      return new RegExp(`\\b${word}\\b`).test(code);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

test("has its name in one file, and when it answers, so that a change holds everywhere", () => {
  expect(filesWith(site.name)).toEqual(["content/site.ts"]);
  expect(filesWith(new URL(site.url).host)).toEqual(["content/site.ts"]);
  expect(filesWith("working day")).toEqual(["content/site.ts"]);
});

test("names its plans in one file, so that another name or another plan holds everywhere", () => {
  for (const { name } of Object.values(prices)) {
    expect(filesWith(name)).toEqual(["content/prices.ts"]);
  }
});

test("names its features in one file, and every menu has them all", async ({ page }) => {
  for (const { name, title } of Object.values(features)) {
    expect(filesWith(title)).toEqual(["content/features.ts"]);
    expect(filesWith(name)).toEqual(["content/features.ts"]);
  }
  // A page without links to them of its own.
  await open(page, "/contact/");
  await page.getByRole("button", { name: "What it does" }).click();
  for (const { id, name } of Object.values(features)) {
    const link = `a[href$="/features/${id}"]`;
    await expect(page.locator(`footer ${link}`)).toHaveText(name);
    await expect(page.locator(`${link}:visible:not(footer a)`)).toContainText(name);
  }
});

test("a card holds what the table says that its plan has more of", async ({ page }) => {
  await open(page, "/pricing/");
  const card = page.locator("main li", { has: page.locator('a[href*="plan=town"]') });
  await expect(card).toContainText(`Everything in ${prices.house.name}, and`);
  const added = contents
    .flatMap(({ lines }) => lines)
    .filter(({ values }) => values.town && values.town !== values.house);
  expect(added.length).toBeGreaterThan(3);
  await expect(card.locator("[data-slot=plan-feature]")).toHaveCount(added.length);
  for (const { name } of added) await expect(card).toContainText(name);
});

test("writes a price in one place: cards, table and form say the same", async ({ page }) => {
  await open(page, "/pricing/");
  for (const plan of [prices.house, prices.town]) {
    const month = `$${plan.prices.month}`;
    await expect(page.locator("main").getByText(month, { exact: true }).first()).toBeVisible();
    await expect(page.locator("table").getByText(month).first()).toBeVisible();
  }
});

test("writes a price in a sentence by the rules of the cards", () => {
  const { house, room } = prices;
  expect(priceText(room, "year")).toBe("free");
  expect(priceText(house)).toBe("$48 a month");
  expect(priceText(house, "year")).toBe("$480 a year");
  expect(priceText({ prices: { month: 9.99, year: 99.5 } })).toBe("$9.99 a month");
  expect(priceText({ prices: { month: 9.99, year: 99.5 } }, "year")).toBe("$99.50 a year");
  // It has no price for the period that was chosen, so it says the one that it has.
  expect(priceText({ prices: { year: 540 } })).toBe("$540 a year");
  expect(priceText({ prices: { month: 0 } })).toBe("free");
  expect(priceText({ price: "custom" })).toBe("price on request");
});

test("knows a free plan by its price, and not by the word for it, which may change", () => {
  expect(Object.values(prices).filter((plan) => isFree(plan))).toEqual([prices.room]);
  expect(isFree({ prices: { month: 0 } })).toBe(true);
  expect(isFree({ price: "custom" })).toBe(false);
});

test("counts the events of the free plan as people say it, also if there is only one", () => {
  expect(eventsAYear(1)).toBe("1 event a year");
  expect(eventsAYear(2)).toBe("2 events a year");
  expect(filesWith("events a year")).toEqual([]);
});

test("goes from the news to the page of one of them, and on to the next", async ({ page }) => {
  await open(page, "/changelog/");
  const main = page.locator("main");
  await main.getByRole("link", { name: "How a new number gets around" }).click();
  await expect(page).toHaveURL(/\/changelog\/one-number\/?$/);
  await expect(page.locator("h1")).toHaveText(stories["one-number"].title);
  // Every change of its release, which stand once in the list of releases.
  await expect(main.getByText("The calendar opens on the day of your next event")).toBeVisible();
  await expect(page.locator("header [aria-current]")).toHaveText(pages.news.title);
  await main.getByRole("link", { name: stories.print.title }).click();
  await expect(page.locator("h1")).toHaveText(stories.print.title);
  await expect(main.getByText("Needs a change on your side.")).toBeVisible();
  await expect(main.getByText("Version 3.2, July 15, 2026")).toBeVisible();
  await main.getByRole("link", { name: pages.news.title }).click();
  await expect(page).toHaveURL(/\/changelog\/?$/);
});

test("opens an address with a place in it below the header, with scripts and without", async ({
  page,
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const quiet = await context.newPage();
  /** How far the place stands below the header. */
  const below = (on: Page, place: string) =>
    on.evaluate((of) => {
      const top = (what: string) => document.querySelector(what)?.getBoundingClientRect();
      return (top(of)?.top ?? 0) - (top("[data-slot=navbar]")?.bottom ?? 0);
    }, place);
  for (const [path, place] of [
    ["/changelog/", "#print"],
    ["/changelog/", "#by-mail"],
    ["/terms/", "#paying"],
    ["/", "#start"],
  ] as const) {
    for (const width of [1280, 390]) {
      const where = `${path}${place} at ${width}`;
      await page.setViewportSize({ width, height: 800 });
      await open(page, `${path}${place}`);
      await expect.poll(() => below(page, place), where).toBeGreaterThanOrEqual(0);
      await expect(page.locator(place)).toBeInViewport();
      await quiet.setViewportSize({ width, height: 800 });
      await openTemplate(quiet, { id, show: `${path}${place}` }, { scripts: false });
      expect(await below(quiet, place), `${where}, without scripts`).toBeGreaterThanOrEqual(0);
      await expect(quiet.locator(place)).toBeInViewport();
    }
  }
  await context.close();
});

test("shows a page from its top again by the link to it in its own footer", async ({ page }) => {
  await open(page, "/terms/");
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  const link = page.locator("footer").getByRole("link", { name: "Terms", exact: true });
  await link.scrollIntoViewIfNeeded();
  expect(await top()).toBeGreaterThan(1000);
  await link.click();
  await expect.poll(top).toBe(0);
  await expect(page).toHaveURL(/\/terms\/?$/);
});

test("asks for an address for the news by mail, and says that the sample sends nothing", async ({
  page,
}) => {
  await open(page, "/changelog/");
  await page.getByRole("link", { name: "Get it by mail" }).click();
  const letter = page.locator("#by-mail");
  await expect(letter.locator("form")).toBeInViewport();
  await letter.getByRole("button", { name: "Send it to me" }).click();
  await expect(letter).toContainText("Enter your email address.");
  const field = letter.getByLabel("Your email address");
  await expect(field).toBeFocused();
  await field.fill("ines@example.com");
  await page.keyboard.press("Enter");
  await expect(letter).toContainText("This is a sample: nothing was sent.");
});

test("goes from the button of a plan to the form, which knows the plan", async ({ page }) => {
  await open(page, "/pricing/");
  await page.locator('main a[href*="plan=town"]').first().click();
  await expect(page).toHaveURL(/\?plan=town&period=month#start$/);
  await expect(page.locator("#start")).toContainText(`Town, ${priceText(prices.town)}.`);
  await expect(form(page)).toBeInViewport();
});

test("takes the yearly price along to the form", async ({ page }) => {
  await open(page, "/pricing/");
  await page.getByText("Yearly", { exact: true }).first().click();
  await page.locator('main a[href*="plan=town"]').first().click();
  await expect(page.locator("#start")).toContainText(`Town, ${priceText(prices.town, "year")}.`);
});

test("shares the choice of monthly or yearly between the cards and the table", async ({ page }) => {
  await open(page, "/pricing/");
  const yearly = page.getByRole("radio", { name: "Yearly" });
  await expect(yearly).toHaveCount(2);
  await page.getByText("Yearly", { exact: true }).first().click();
  await expect(yearly.first()).toBeChecked();
  await expect(yearly.last()).toBeChecked();
  // The button of the table, which stands below the choice that was made at the cards.
  await page.locator('table a[href*="plan=house"]').first().click();
  await expect(page).toHaveURL(/\?plan=house&period=year#start$/);
  await expect(page.locator("#start")).toContainText(`House, ${priceText(prices.house, "year")}.`);
});

test("begins with the free plan, also for a plan that nobody has heard of", async ({ page }) => {
  await open(page, "/?plan=castle#start");
  await expect(page.locator("#start")).toContainText("Room, free.");
});

test("keeps an address that was typed before the scripts were there", async ({ page }) => {
  needsBuild(id);
  const origin = await serve(page, SITE, undefined);
  let arrive = () => {};
  const arrived = new Promise<void>((done) => {
    arrive = done;
  });
  await page.route(/\.js$/, async (route) => {
    await arrived;
    await route.fallback();
  });
  await page.goto(`${origin}${pathOf(id)}/?plan=house#start`, { waitUntil: "commit" });
  const field = form(page).getByLabel("Your email address");
  await field.fill("ines@example.com");
  arrive();
  await expect(page.locator("#start")).toContainText(`House, ${priceText(prices.house)}.`);
  // Until then the browser itself says what is missing.
  await expect(form(page)).toHaveAttribute("novalidate");
  await expect(field).toHaveValue("ines@example.com");
  await expect(field).toBeFocused();
});

test("the form checks an address, says what is wrong, and what happens next", async ({ page }) => {
  await open(page, "/");
  const field = form(page).getByLabel("Your email address");
  const send = form(page).getByRole("button", { name: "Start a plan" });
  await send.click();
  await expect(form(page)).toContainText("Enter your email address.");
  await field.fill("ines@");
  await send.click();
  await expect(form(page)).toContainText("Check the address.");
  await field.fill("taken@example.com");
  await send.click();
  await expect(form(page)).toContainText("There is an account for this address already.");
  await field.fill("ines@example.com");
  await send.click();
  // Nobody is behind the form as it comes, and it says so.
  await expect(form(page)).toContainText(
    "This is a sample, so nothing was sent to ines@example.com.",
  );
});

test("says beside its customers that they are samples, as they don't exist", async ({ page }) => {
  await open(page, "/");
  const beside = page.getByText("Houses that plan their evenings with us").locator("..");
  await expect(beside.getByText("Sample", { exact: true })).toBeVisible();
});

test("marks the page that is open in the menu", async ({ page }) => {
  await open(page, "/pricing/");
  const current = page.locator("header [aria-current=page]");
  await expect(current).toHaveText("Prices");
  await expect(current).toHaveAttribute("href", `${pathOf(id)}/pricing`);
});

test("keeps to one address for mail, and says that the message of a sample goes nowhere", async ({
  page,
}) => {
  await open(page, "/contact/");
  const mails = await page
    .locator('a[href^="mailto:"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(mails.length).toBeGreaterThan(1);
  expect(new Set(mails)).toEqual(new Set([`mailto:${site.email}`]));
  const message = page.locator("main form");
  await message.getByLabel("Name").fill("Ines Moreau");
  await message.getByLabel("Email").fill("ines@example.com");
  const words = message.getByLabel("Message");
  await words.fill("a".repeat(3999));
  await expect(message.getByText("1 character left").first()).toBeVisible();
  await words.fill("Can we bring our own chairs?");
  await message.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("main")).toContainText("This is a sample, and nothing was sent.");
});

test("finds a change by the keyboard alone, and says how many it found", async ({ page }) => {
  await open(page, "/changelog/");
  const releases = page.locator("main ol > li");
  await expect(releases.first()).toBeVisible();
  const before = await releases.count();
  const search = page.getByRole("searchbox", { name: "Search the changes" });
  await search.focus();
  await page.keyboard.type("quotation");
  await expect(page.getByRole("status").filter({ hasText: "1 of" })).toBeVisible();
  await expect(releases).toHaveCount(1);
  await expect(page).toHaveURL(/[?&]q=quotation/);
  const reset = page.getByRole("button", { name: "Show everything" });
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(releases).toHaveCount(before);
  await expect(search).toHaveValue("");
});

for (const width of [1280, 390]) {
  test(`offers nothing that does nothing where no scripts run, and hides no words, at ${width} px`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    const main = page.locator("main");
    // Where a form would send nothing, the address to write to stands in its place.
    const writesInstead = async (place: string) => {
      const mail = `${place} a[href="mailto:${site.email}"]`;
      await expect(page.locator(`${place} form`)).toBeHidden();
      await expect(page.locator(mail).filter({ visible: true }).first()).toBeVisible();
    };
    // A question is a button too, and its answer stands below it already.
    const does = main
      .locator("button:not([data-slot=question-trigger]), input, select, [role=radio]")
      .filter({ visible: true });
    const allSeen = async (what: string) => {
      const all = await main.locator(what).all();
      expect(all.length, what).toBeGreaterThan(2);
      for (const each of all) await expect(each).toBeVisible();
    };
    const show = (path: string) => openTemplate(page, { id, show: path }, { scripts: false });
    await show("/changelog/");
    await expect(does).toHaveCount(0);
    // Every release, also those that a button would bring.
    await allSeen("ol > li[id]");
    await writesInstead("#by-mail");
    for (const path of ["/changelog/one-number/", "/contact/"]) {
      await show(path);
      await expect(does).toHaveCount(0);
    }
    await writesInstead("main");
    await show("/pricing/");
    await expect(does).toHaveCount(0);
    await allSeen("[data-slot=question-answer]");
    for (const path of ["/terms/", "/privacy/"]) {
      await show(path);
      await expect(does).toHaveCount(0);
      await allSeen("[data-slot=table-of-contents-list] a");
    }
    await show("/");
    await allSeen("figure blockquote");
    await writesInstead("#start");
    await context.close();
  });
}

test("tells feed readers the news, each at its own page or at its place in the list", async ({
  page,
}) => {
  await open(page, "/changelog/");
  const feed = `${pathOf(id)}/changelog/feed.xml`;
  await expect(page.locator('main a[href$="/feed.xml"]')).toHaveAttribute("href", feed);
  // Without the path that this build stands below, as `newsFeed` is read here outside of it.
  await expect(page.locator('head link[type="application/atom+xml"]')).toHaveAttribute(
    "href",
    `${site.url}${pathOf(id)}${newsFeed}`,
  );
  const text = readFileSync(join(SITE, feed), "utf8");
  const entries = await page.evaluate((xml) => {
    const read = new DOMParser().parseFromString(xml, "application/xml");
    if (read.querySelector("parsererror")) throw new Error("The feed is no XML.");
    return [...read.querySelectorAll("entry")].map((entry) => ({
      title: entry.querySelector("title")?.textContent,
      href: entry.querySelector("link")?.getAttribute("href"),
      content: entry.querySelector("content")?.textContent,
    }));
  }, text);
  expect(entries.length).toBeGreaterThan(4);
  const places = await page
    .locator("main ol > li")
    .evaluateAll((all) => all.map((each) => [each.id, each.querySelector("h2")?.textContent]));
  const own = new Map(Object.entries(storyPages));
  const list = pages.news.href;
  expect(entries.map(({ title, href }) => [href, title])).toEqual(
    places.map(([place = "", title]) => [
      `${site.url}${pathOf(id)}${own.get(place ?? "")?.href ?? `${list}#${place}`}`,
      title,
    ]),
  );
  for (const { content } of entries) expect(content).toMatch(/^<p>.*<li>/s);
  // A reader that is given the address of one piece finds the feed as well.
  await open(page, "/changelog/print/");
  await expect(page.locator('head link[type="application/atom+xml"]')).toHaveCount(1);
});

test("says above its terms and its privacy notice that they are samples and no legal advice", async ({
  page,
}) => {
  await open(page, "/pricing/");
  for (const [label, { href, title }] of [
    ["Terms", pages.terms],
    ["Privacy", pages.privacy],
  ] as const) {
    await page.locator("footer").getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${href}/?$`));
    await expect(page.locator("h1")).toHaveText(title);
    const notice = page.locator("main").getByText("This is a sample text for a company that");
    await expect(notice).toContainText("It is no legal advice");
    await expect(notice).toContainText("have a lawyer read it");
    // Before the text itself, where nobody can miss it.
    const below = await page.locator("main h2, main h3").first().boundingBox();
    expect((await notice.boundingBox())?.y).toBeLessThan(below?.y ?? 0);
  }
});

test("keeps to what its privacy notice says of the site: no cookies, and nothing stored", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  const keepsNothing = async () => {
    const kept = await page.evaluate(async () => [
      document.cookie,
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
      ...(await caches.keys()),
      ...(await indexedDB.databases()).map(({ name }) => name),
    ]);
    expect(kept).toEqual([""]);
  };
  for (const { href } of allPages()) {
    await open(page, `${href.replace(/\/$/, "")}/`);
    await page.locator("footer").scrollIntoViewIfNeeded();
    await keepsNothing();
  }
  // Nor what somebody chooses, looks for or writes.
  await open(page, "/changelog/");
  await page.getByRole("searchbox", { name: "Search the changes" }).fill("quotation");
  await expect(page).toHaveURL(/[?&]q=quotation/);
  await keepsNothing();
  await open(page, "/pricing/");
  await page.getByText("Yearly", { exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "Yearly" }).first()).toBeChecked();
  await page.locator('main a[href*="plan=town"]').first().click();
  await form(page).getByLabel("Your email address").fill("ines@example.com");
  await form(page).getByRole("button", { name: "Start a plan" }).click();
  await expect(form(page)).toContainText("nothing was sent to ines@example.com.");
  await keepsNothing();
  const own = new URL(page.url()).origin;
  expect(asked.filter((url) => /^https?:/.test(url) && !url.startsWith(own))).toEqual([]);
});

test("guesses from a wrong address which page was meant, and leads to it", async ({ page }) => {
  await open(page, "/contact/");
  await page.route("**/prcing/", async (route) => {
    const body = readFileSync(join(SITE, pathOf(id), "404.html"), "utf8");
    await route.fulfill({ status: 404, contentType: "text/html; charset=utf-8", body });
  });
  await page.goto(new URL(`${pathOf(id)}/prcing/`, page.url()).href);
  const main = page.locator("main");
  await expect(main.locator("h1")).toHaveText("We can't find this page");
  const guess = main.getByRole("heading", { name: "Did you mean" }).locator("..");
  await expect(guess.getByRole("link")).toHaveAttribute("href", `${pathOf(id)}/pricing`);
  expect(await main.getByRole("link").count()).toBeGreaterThan(4);
  // What Next.js hands to a page stays out of the elements.
  await expect(page.locator("[params], [searchparams]")).toHaveCount(0);
  await guess.getByRole("link").click();
  await expect(page).toHaveURL(/\/pricing\/?$/);
});

test("has each picture of the product by day and by night, in its size and light", async () => {
  const folder = join(repo, folderOf(id), "public/product");
  const sizes = { "": [1344, 1008], "-detail": [1080, 810], "-wide": [1960, 1120] };
  const wanted = Object.keys(pictures).flatMap((name) =>
    (name === "board" ? ["", "-detail", "-wide"] : ["", "-detail"]).flatMap((view) =>
      ["light", "dark"].map((mode) => ({ file: `${name}${view}-${mode}.webp`, view })),
    ),
  );
  expect(readdirSync(folder).sort()).toEqual(wanted.map(({ file }) => file).sort());
  for (const { file, view } of wanted) {
    const { width, height } = await sharp(join(folder, file)).metadata();
    expect([width, height], file).toEqual(sizes[view as keyof typeof sizes]);
    // A phone gets the parts alone, so these weigh less.
    const most = view === "-detail" ? 45_000 : 75_000;
    expect(statSync(join(folder, file)).size, file).toBeLessThan(most);
  }
});

for (const [mode, width, file] of [
  ["light", 1280, "board-wide-light"],
  ["dark", 1280, "board-wide-dark"],
  ["light", 390, "board-detail-light"],
  ["dark", 390, "board-detail-dark"],
] as const) {
  test(`loads one picture of the board, ${file}, and keeps its place before`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const loaded: string[] = [];
    page.on("request", (request) => {
      const [, name] = /\/product\/(board-.+)\.webp$/.exec(request.url()) ?? [];
      if (name) loaded.push(name);
    });
    await openTemplate(page, { id, show: "/" }, mode === "dark" ? { mode } : {});
    const picture = page.locator("[data-slot=browser-frame] img").filter({ visible: true });
    await expect(picture).toHaveCount(1);
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => loaded).toEqual([file]);
    // Without the tilt with which the frame begins.
    const shape = await picture.evaluate((img: HTMLImageElement) => [
      img.offsetWidth,
      img.offsetHeight,
    ]);
    const [wide = 0, high = 0] = width > 672 ? [1960, 1120] : [1080, 810];
    expect(Math.abs((shape[1] ?? 0) - ((shape[0] ?? 0) * high) / wide)).toBeLessThanOrEqual(1);
  });
}

test("says of each picture beside a feature what it shows, once", async ({ page }) => {
  await open(page, "/features/calendar/");
  await expect(page.getByRole("img", { name: pictures.calendar })).toHaveCount(1);
  await expect(page.getByRole("img", { name: pictures.things })).toHaveCount(1);
});
