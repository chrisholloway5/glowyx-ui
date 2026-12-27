/** What Restaurant promises beyond what every template does. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../../../scripts/items/load.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { evenings } from "../../../../templates/restaurant/content/evenings.ts";
import { card, dishes, tables } from "../../../../templates/restaurant/content/house.ts";
import { place, site } from "../../../../templates/restaurant/content/site.ts";
import { isBuilt, openTemplate, pagesOfTemplate } from "./page.ts";

const id = "restaurant";
const BOOKINGS = "restaurant-bookings";

/** Opens a page at a moment. The clock goes on from there. A Wednesday in March 2027 when none is given. */
async function open(page: Page, show: string, time = "2027-03-03T10:00:00Z") {
  await page.clock.install({ time: new Date(time) });
  await openTemplate(page, { id, show });
}

/** Whoever opens the page has put out the lamp before. */
const byDay = (page: Page) => page.addInitScript(() => localStorage.setItem("theme", "light"));

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const title = (page: Page) => page.locator("h1");
const times = (page: Page) => page.getByRole("radio", { name: /^\d\d:\d\d/ });
/** What the first free time says, such as "17:30". */
const firstTime = async (page: Page) =>
  (await page.locator("[data-slot=time-slot-time]").first().textContent()) ?? "";
const time = (page: Page, clock: string) =>
  page.getByRole("radio", { name: new RegExp(`^${clock}`) });

const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => !path.endsWith(".md"))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

async function fillGuest(page: Page, email = "robin@example.com") {
  await page.getByRole("textbox", { name: "Name" }).fill("Robin");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
}

/** Somebody sits at the table for eight, which is the only one for that many. */
async function takeBigTable(page: Page, starts: readonly string[]) {
  await page.evaluate(
    ([key, all, table]) => {
      const bookings = all.map((start, at) => ({
        code: `OTHER${at}`,
        people: 8,
        start,
        table,
        cancelled: false,
      }));
      const before = JSON.parse(localStorage.getItem(key) ?? "[]");
      localStorage.setItem(key, JSON.stringify([...before, ...bookings]));
    },
    [BOOKINGS, starts, tables.sizes.reduce((sum, { count }) => sum + count, 0) - 1] as const,
  );
}

/** Puts a booking of tomorrow at 19:30 into the browser, as if it had been made before. */
const keep = (page: Page, more: { email?: string; start?: string; name?: string } = {}) =>
  page.addInitScript(
    ([key, more]) => {
      const booking = {
        code: "KEPT34",
        people: 2,
        start: "2027-03-04T19:30:00.000Z",
        table: 0,
        name: "Robin",
        email: "robin@example.com",
        phone: "",
        note: "",
        moves: 0,
        cancelled: false,
      };
      localStorage.setItem(key, JSON.stringify([{ ...booking, ...more }]));
    },
    [BOOKINGS, more] as const,
  );

/** What was put into the calendar, as text. */
async function savedBy(page: Page, press: () => Promise<void>) {
  const download = page.waitForEvent("download");
  await press();
  const file = await download;
  return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
}

test("has its name, its phone number and its currency in one file each", () => {
  expect(filesWith(site.name)).toEqual(["content/site.ts"]);
  expect(filesWith(place.phone)).toEqual(["content/site.ts"]);
  expect(filesWith(new URL(site.url).host)).toEqual(["content/site.ts"]);
  expect(filesWith("GBP")).toEqual(["content/house.ts"]);
  for (const { name } of dishes) expect(filesWith(name)).toEqual(["content/house.ts"]);
  for (const { name } of evenings) expect(filesWith(name)).toEqual(["content/evenings.ts"]);
});

test.describe("the lamp", () => {
  test("is lit at first, on a device with light colours too, and stays as it was left", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await openTemplate(page, { id, show: "/contact/" });
    const root = page.locator("html");
    const lamp = page.getByRole("button", { name: "The lamp", exact: true });
    await expect(root).toHaveClass(/\bdark\b/);
    await expect(lamp).toHaveAttribute("aria-pressed", "true");
    await lamp.click();
    await expect(root).not.toHaveClass(/\bdark\b/);
    await expect(lamp).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(root).not.toHaveClass(/\bdark\b/);
    // The same in words, at the foot of the page.
    await button(page, "Light the lamp").last().click();
    await expect(root).toHaveClass(/\bdark\b/);
  });

  test("lets the keyboard press it, and the light spreads", async ({ page }) => {
    await openTemplate(page, { id, show: "/" });
    const lamp = page.getByRole("button", { name: "The lamp", exact: true });
    await lamp.focus();
    await page.keyboard.press("Enter");
    await expect(lamp).toHaveAttribute("aria-pressed", "false");
    await expect(lamp).toBeFocused();
  });

  for (const path of [...(isBuilt(id) ? pagesOfTemplate(id) : []), "/404/"]) {
    test(`${path} is as sound by day`, async ({ page }) => {
      await byDay(page);
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await openTemplate(page, { id, show: path });
        await page.evaluate(() => window.probes.settle());
        await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
        expect(await page.evaluate(() => window.probes.sideways())).toEqual([]);
      }
      expect(await page.evaluate(() => window.probes.axeProblems())).toEqual([]);
    });
  }

  for (const width of [390, 1280]) {
    for (const mode of ["night", "day"]) {
      test(`words over the first picture can be read by ${mode} at ${width}`, async ({ page }) => {
        if (mode === "day") await byDay(page);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width, height: 800 });
        await openTemplate(page, { id, show: "/" });
        await page.evaluate(() => window.probes.settle());
        const words = page.locator(
          "[data-slot=backdrop] :is(h1, h1 + p, [data-slot^=opening], [data-slot^=opening] *)",
        );
        const boxes = await words.evaluateAll((all) =>
          // The words alone: the dot beside the hours has a colour of its own.
          all.flatMap((each) => {
            const own = [...each.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
            if (!own.some((node) => node.textContent?.trim())) return [];
            const range = document.createRange();
            range.setStartBefore(own[0] as Node);
            range.setEndAfter(own.at(-1) as Node);
            const { x, y, width, height } = range.getBoundingClientRect();
            const canvas = new OffscreenCanvas(1, 1).getContext("2d");
            if (!canvas) throw new Error("no canvas");
            canvas.fillStyle = getComputedStyle(each).color;
            canvas.fillRect(0, 0, 1, 1);
            return {
              text: each.textContent,
              box: { x, y, width, height },
              color: [...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3)],
            };
          }),
        );
        expect(boxes.length).toBeGreaterThan(2);
        await page.addStyleTag({
          content:
            "[data-slot=backdrop] * { color: transparent } [data-slot=status-dot] { opacity: 0 }",
        });
        const bright = ([r = 0, g = 0, b = 0]: number[]) => {
          const line = [r, g, b].map((each) => {
            const part = each / 255;
            return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * (line[0] ?? 0) + 0.7152 * (line[1] ?? 0) + 0.0722 * (line[2] ?? 0);
        };
        for (const { text, box, color } of boxes) {
          const png = await page.screenshot({ clip: box });
          const { data, info } = await sharp(png)
            .removeAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
          const word = bright(color);
          let least = 21;
          for (let at = 0; at < data.length; at += info.channels) {
            const ground = bright([...data.subarray(at, at + 3)]);
            const [low, high] = [Math.min(word, ground), Math.max(word, ground)];
            least = Math.min(least, (high + 0.05) / (low + 0.05));
          }
          expect(least, `${text}`).toBeGreaterThan(4.5);
        }
      });
    }
  }
});

test.describe("the hours", () => {
  test("say what holds now, by the clock of the house", async ({ page }) => {
    await open(page, "/", "2027-03-03T17:00:00Z");
    const now = page.locator("[data-slot=backdrop]");
    await expect(now).toContainText("17:30");
    await expect(now).not.toContainText("23:00");
    await page.clock.fastForward("01:00:00");
    await expect(now).toContainText("23:00");
  });

  for (const zone of ["America/Los_Angeles", "Asia/Tokyo"]) {
    test.describe(`read in ${zone}`, () => {
      test.use({ timezoneId: zone });
      test("are still those of the house", async ({ page }) => {
        await open(page, "/book/");
        await button(page, /Wednesday,? 3 March/).click();
        await expect(times(page).first()).toBeVisible();
        const all = await page.locator("[data-slot=time-slot-time]").allTextContents();
        for (const each of all) expect(each).toMatch(/^(1[789]|2[01]):[03]0$/);
      });
    });
  }

  test("close the book on a holiday, and shorten the day before", async ({ page }) => {
    await open(page, "/book/?day=2027-12-24", "2027-12-20T10:00:00Z");
    await expect(times(page).first()).toBeVisible();
    // Until three only, and a table is taken for two hours.
    for (const each of await times(page).all()) await expect(each).toHaveAccessibleName(/^1[23]:/);
    await expect(button(page, /Saturday,? 25 December/)).toBeDisabled();
    await expect(button(page, /Sunday,? 26 December/)).toBeDisabled();
    await expect(button(page, /Wednesday,? 29 December/)).toBeEnabled();
  });

  test("move an order past the holidays, when it isn't ready before they begin", async ({
    page,
  }) => {
    await open(page, "/order/", "2027-12-24T14:09:30Z");
    await button(page, "Add Greens and garlic").click();
    await button(page, "Go on").click();
    const soon = page.getByRole("radio", { name: "As soon as it's ready" });
    await expect(soon).toHaveAccessibleDescription("today at 14:45");
    // Twenty minutes later it would be ready after the door is closed. Then come two holidays and two closed days.
    await page.clock.fastForward("20:00");
    await expect(soon).toHaveAccessibleDescription("Wednesday at 17:30");
  });

  test("are the same on a page that was made last year", async ({ page }) => {
    const said: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") said.push(message.text());
    });
    page.on("pageerror", (error) => said.push(error.message));
    await open(page, "/", `${new Date().getUTCFullYear() + 1}-02-10T19:00:00Z`);
    await page.evaluate(() => window.probes.settle());
    expect(said).toEqual([]);
  });
});

test.describe("a table", () => {
  test("is taken, moved and given back, with nothing but its link", async ({ page, context }) => {
    // The day before the clocks go forward, for a day after it.
    await open(page, "/book/?day=2027-03-31", "2027-03-27T10:00:00Z");
    await expect(button(page, "Take this table")).toBeDisabled();
    await time(page, "18:00").click();
    await expect(page.getByText("Two guests, Wednesday 31 March, 18:00")).toBeVisible();
    await fillGuest(page);
    await page.getByRole("textbox", { name: "Something we should know" }).fill("A pram");
    await button(page, "Take this table").click();
    await expect(title(page)).toHaveText("The table is yours");
    await expect(title(page)).toBeFocused();
    await expect(page.locator("main time")).toHaveText("18:00");
    // Summer time: an hour before Greenwich says so.
    await expect(page.locator("main time")).toHaveAttribute("datetime", /T17:00:00/);
    await expect(page.locator("main")).toContainText("Robin, 2 guests");
    await expect(page.locator("main")).toContainText("“A pram”");

    const { name, text } = await savedBy(page, () => button(page, "Into my calendar").click());
    expect(name).toBe(`${site.name}-2027-03-31.ics`);
    expect(text).toMatch(/DTSTART(;TZID=Europe\/London:20270331T180000|:20270331T170000Z)/);

    const link = page.url();
    expect(link).toMatch(/\?booking=[A-Z\d]{6}$/);
    await page.close();
    const later = await context.newPage();
    await later.clock.install({ time: new Date("2027-03-28T10:00:00Z") });
    await openTemplate(later, { id, show: `/book/${new URL(link).search}` });
    await expect(title(later)).toHaveText("The table is yours");

    await button(later, "Take another time").click();
    await expect(title(later)).toHaveText("Move it to this time");
    await expect(title(later)).toBeFocused();
    await expect(later.getByRole("textbox", { name: "Name" })).toHaveValue("Robin");
    // Its own table doesn't stand in its way.
    await expect(time(later, "18:00")).toBeVisible();
    await time(later, "18:30").click();
    await button(later, "Move it to this time").click();
    await expect(title(later)).toHaveText("Moved. The table is yours");
    await expect(later.locator("main time")).toHaveText("18:30");
    // The same entry in the calendar, and newer than the one that is there.
    const moved = await savedBy(later, () => button(later, "Into my calendar").click());
    const line = (from: string, name: string) => new RegExp(`^${name}:.*$`, "m").exec(from)?.[0];
    expect(line(moved.text, "UID")).toBe(line(text, "UID"));
    expect(line(moved.text, "SEQUENCE")?.trim()).toBe("SEQUENCE:1");
    expect(new URL(later.url()).search).toBe(new URL(link).search);

    await button(later, "Give the table back").click();
    await later.getByRole("alertdialog").getByRole("button", { name: "Keep it" }).click();
    await expect(title(later)).toHaveText("Moved. The table is yours");
    await button(later, "Give the table back").click();
    await later.getByRole("alertdialog").getByRole("button", { name: "Give it back" }).click();
    await expect(title(later)).toHaveText("The table is free again");
    await expect(title(later)).toBeFocused();
    await later.reload();
    await expect(title(later)).toHaveText("The table is free again");
  });

  test("runs out: the only one for eight is had once", async ({ page }) => {
    await open(page, "/book/");
    await page.getByRole("radio", { name: "8", exact: true }).click();
    await expect(times(page).first()).toBeVisible();
    const clock = await firstTime(page);
    await time(page, clock).click();
    await expect(page.getByText(new RegExp(`^Eight guests, .+, ${clock}$`))).toBeVisible();
    await fillGuest(page);
    await button(page, "Take this table").click();
    await expect(title(page)).toHaveText("The table is yours");
    const start = (await page.locator("main time").getAttribute("datetime")) ?? "";
    await page.goto(page.url().replace(/\?.*$/, `?day=${start.slice(0, 10)}`));
    await page.getByRole("radio", { name: "8", exact: true }).click();
    // Nor half an hour later, while they still sit there.
    await expect(page.locator("[data-slot=time-slots]")).not.toContainText(clock);
    await page.getByRole("radio", { name: "2", exact: true }).click();
    await expect(times(page).first()).toBeVisible();
  });

  test("that somebody else took in the meantime is said, and the rest shown", async ({ page }) => {
    await open(page, "/book/");
    await page.getByRole("radio", { name: "8", exact: true }).click();
    await times(page).first().click();
    await fillGuest(page);
    const day = page.locator("[data-date][aria-label*=selected]");
    await takeBigTable(page, [
      `${await day.getAttribute("data-date")}T${await firstTime(page)}:00Z`,
    ]);
    await button(page, "Take this table").click();
    await expect(page.getByText("Somebody was quicker")).toBeVisible();
    await expect(button(page, "Take this table")).toBeDisabled();
    await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Robin");
  });

  test("on a full day leads to the next free one", async ({ page }) => {
    await open(page, "/book/?day=2027-03-04");
    await expect(times(page).first()).toBeVisible();
    await takeBigTable(
      page,
      ["17:30", "19:30", "21:30"].map((at) => `2027-03-04T${at}:00Z`),
    );
    await page.getByRole("radio", { name: "8", exact: true }).click();
    await expect(page.getByText("Every table is taken on this day.")).toBeVisible();
    await expect(button(page, /Thursday,? 4 March.* Full$/)).toBeVisible();
    await button(page, "Show me the next free day").click();
    await expect(times(page).first()).toBeVisible();
  });

  test("can't be had on an evening that takes them all", async ({ page }) => {
    await open(page, "/book/");
    await expect(times(page).first()).toBeVisible();
    // The second Wednesday of the month is One Long Table.
    await expect(button(page, /Wednesday,? 3 March/)).toBeEnabled();
    await expect(button(page, /Wednesday,? 10 March/)).toBeDisabled();
  });

  test("isn't taken when nothing answers, and what was written stays", async ({ page }) => {
    await open(page, "/book/");
    await times(page).first().click();
    await fillGuest(page, "offline@example.com");
    await button(page, "Take this table").click();
    await expect(page.getByText("No answer came")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Robin");
    await expect(button(page, "Take this table")).toBeEnabled();
    expect(await page.evaluate((key) => localStorage.getItem(key), BOOKINGS)).toBeNull();
  });

  test("is one table when only the answer got lost, also at another time", async ({ page }) => {
    await open(page, "/book/");
    await times(page).first().click();
    await fillGuest(page, "lost@example.com");
    await button(page, "Take this table").click();
    await expect(page.getByText("No answer came")).toBeVisible();
    const kept = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), BOOKINGS);
    const [first] = await kept();
    await times(page).last().click();
    await button(page, "Take this table").click();
    await expect(title(page)).toHaveText("The table is yours");
    const all = await kept();
    expect(all).toHaveLength(1);
    expect(all[0].code).toBe(first.code);
    expect(all[0].start).not.toBe(first.start);
  });

  test("asks for a name and an address, and leads to the first that is missing", async ({
    page,
  }) => {
    await open(page, "/book/");
    await times(page).first().click();
    await button(page, "Take this table").click();
    await expect(page.getByText("Under which name?")).toBeVisible();
    await expect(page.getByText("We need an address to write to.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
  });

  test("is given back on a phone with the new title in sight", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await keep(page);
    await open(page, "/book/?booking=KEPT34");
    await button(page, "Give the table back").click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Give it back" }).click();
    await expect(title(page)).toHaveText("The table is free again");
    await expect(title(page)).toBeFocused();
    await expect(title(page)).toBeInViewport({ ratio: 1 });
  });

  test("stands whole on a narrow phone, whoever it is for", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await keep(page, { name: "Friederike-Charlotte von Hohenzollern-Sigmaringen" });
    await open(page, "/book/?booking=KEPT34");
    await expect(page.getByText(/^Friederike-Charlotte/)).toBeVisible();
    const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wider).toBeLessThanOrEqual(0);
  });

  test("isn't half moved after the browser's Back", async ({ page }) => {
    await keep(page);
    await open(page, "/book/");
    // Within the site, as from the page on which it was made.
    await page.evaluate(() => {
      history.pushState(null, "", "?booking=KEPT34");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect(title(page)).toHaveText("The table is yours");
    await button(page, "Take another time").click();
    await expect(title(page)).toHaveText("Move it to this time");
    await page.goBack();
    await expect(title(page)).toHaveText("A table");
    await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("");
  });

  test("that has gone by can't be moved or given back", async ({ page }) => {
    await keep(page, { start: "2027-03-01T19:30:00.000Z" });
    await open(page, "/book/?booking=KEPT34");
    await expect(title(page)).toHaveText("The table was yours");
    await expect(button(page, "Take another time")).toHaveCount(0);
    await expect(button(page, "Give the table back")).toHaveCount(0);
  });

  test("isn't called unknown when nothing answers", async ({ page }) => {
    await keep(page, { email: "offline@example.com" });
    await open(page, "/book/?booking=KEPT34");
    await expect(title(page)).toHaveText("We can't look that up just now");
    await page.evaluate(
      (key) =>
        localStorage.setItem(key, localStorage.getItem(key)?.replace("offline@", "robin@") ?? ""),
      BOOKINGS,
    );
    await button(page, "Try again").click();
    await expect(title(page)).toHaveText("The table is yours");
  });

  test("is never shown as an empty form first, when its link is opened", async ({ page }) => {
    await openTemplate(page, { id, show: "/contact/" });
    // The page as it is while its scripts are on their way.
    let release = () => {};
    const held = new Promise<void>((done) => {
      release = done;
    });
    await page.route(/\.js(\?|$)/, async (route) => {
      await held;
      await route.fallback();
    });
    const link = page.url().replace("/contact/", "/book/?booking=NOBODY");
    await page.goto(link, { waitUntil: "commit" });
    await expect(title(page)).toHaveText("A table");
    await expect(title(page)).toBeHidden();
    release();
    await expect(title(page)).toHaveText("We don't know this booking");
    await expect(title(page)).toBeVisible();
  });

  test("that nobody knows is said", async ({ page }) => {
    await open(page, "/book/?booking=NOBODY");
    await expect(title(page)).toHaveText("We don't know this booking");
    await page.locator("main").getByRole("button", { name: "Book a table" }).click();
    await expect(title(page)).toHaveText("A table");
  });
});

test.describe("an order", () => {
  /** The basket has a line for every dish, with what was chosen. */
  const add = async (page: Page, dish: string) => await button(page, `Add ${dish}`).click();
  const total = (page: Page) => page.locator("[data-slot=order-summary-total-value]");

  test("adds up with extras, a tip and the way, and the page after it says the same", async ({
    page,
  }) => {
    await open(page, "/order/", "2027-03-05T17:59:30Z");
    await add(page, "Chicken on the string");
    const dialog = page.getByRole("dialog");
    // Half a bird: 19.00, a pot of green sauce: 1.50, and that twice.
    await dialog.getByText("Green sauce").click();
    await dialog.getByRole("button", { name: /^Increase/ }).click();
    await dialog.getByRole("button", { name: "Add, £41" }).click();
    await expect(dialog).toBeHidden();
    await expect(button(page, "Add Chicken on the string")).toBeFocused();
    await expect(page.locator("main")).toContainText("Chicken on the string is in your basket");
    await button(page, "Go on").click();
    await expect(title(page)).toHaveText("Nearly supper");
    await expect(title(page)).toBeFocused();
    await expect(total(page)).toContainText("£41.00");

    await page.getByRole("radio", { name: "You bring it" }).click();
    await expect(total(page)).toContainText("£44.50");
    // Of the dishes, and not of the way: a tenth of 41.00.
    await page.getByRole("radio", { name: "10%" }).click();
    await expect(total(page)).toContainText("£48.60");
    await expect(page.getByRole("radio", { name: "As soon as" })).toHaveAccessibleDescription(
      "today at 18:55",
    );
    await page.getByRole("textbox", { name: "House and street" }).fill("1 Mill Lane");
    await page.getByRole("textbox", { name: "Postcode" }).fill("ab1 2cd");
    await fillGuest(page);
    await page.waitForTimeout(1200);
    await button(page, "Order for £48.60").click();
    await expect(page.getByText("We drive to QX1, QX2 only.")).toBeVisible();
    await page.getByRole("textbox", { name: "Postcode" }).fill("qx2 7ab");
    await button(page, "Order for £48.60").click();

    await expect(title(page)).toHaveText("It's on, Robin");
    await expect(title(page)).toBeFocused();
    await expect(page.locator("main time").first()).toHaveText("18:55");
    await expect(total(page)).toContainText("£48.60");
    await page.reload();
    await expect(title(page)).toHaveText("It's on, Robin");
    // The basket is empty for the next one.
    await button(page, "Order something else").click();
    await expect(page.getByText("Nothing in it yet").first()).toBeVisible();
  });

  test("counts down to the minute, and says when it is ready", async ({ page }) => {
    await open(page, "/order/", "2027-03-05T17:59:30Z");
    await add(page, "Greens and garlic");
    await button(page, "Go on").click();
    await fillGuest(page);
    await page.waitForTimeout(1200);
    await button(page, "Order for £5.00").click();
    await expect(page.locator("main time").first()).toHaveText(/18:3[56]/);
    await expect(page.getByText(/^In 3[56] minutes$/)).toBeVisible();
    await page.clock.fastForward("10:00");
    await expect(page.getByText(/^In 2[56] minutes$/)).toBeVisible();
    await page.clock.fastForward("30:00");
    await expect(page.getByText("It's ready. Come in, it's warm.")).toBeVisible();
  });

  test("that is too small to drive says what is missing", async ({ page }) => {
    await open(page, "/order/");
    await add(page, "Apple and lovage");
    await button(page, "Go on").click();
    await page.getByRole("radio", { name: "You bring it" }).click();
    // The way is worth fifteen pounds, and this is one of four.
    await expect(page.getByText("£11 more, and we drive")).toBeVisible();
    await page.getByRole("radio", { name: "I fetch it" }).click();
    await expect(page.getByText("more, and we drive")).toBeHidden();
  });

  test("costs nothing to bring from a certain sum on", async ({ page }) => {
    await open(page, "/order/");
    await add(page, "Shoulder of lamb, for two");
    await page.getByRole("dialog").getByText("Pickled walnuts").click();
    await page.getByRole("dialog").getByText("Green sauce").click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^Add, / })
      .click();
    await button(page, "Go on").click();
    await page.getByRole("radio", { name: "You bring it" }).click();
    // 42.00 and 2.00 and 1.50 are fifty pence more than it takes.
    await expect(total(page)).toContainText("£45.50");
  });

  test("stays in the basket after a reload, and what is taken out comes back", async ({ page }) => {
    await open(page, "/order/");
    await add(page, "Greens and garlic");
    await add(page, "Greens and garlic");
    await page.reload();
    const basket = page.getByRole("complementary", { name: "Your basket" });
    await expect(basket).toContainText("£10.00");
    await basket.getByRole("button", { name: /^Remove/ }).click();
    await expect(basket).toContainText("Greens and garlic removed");
    await expect(basket.getByRole("button", { name: "Go on" })).toBeDisabled();
    await basket.getByRole("button", { name: /Undo/ }).click();
    await expect(basket).toContainText("£10.00");
  });

  test("isn't made when nothing answers, and can be sent again", async ({ page }) => {
    await open(page, "/order/");
    await add(page, "Greens and garlic");
    await button(page, "Go on").click();
    await fillGuest(page, "offline@example.com");
    await page.waitForTimeout(1200);
    await button(page, "Order for £5.00").click();
    await expect(page.getByText("No answer came")).toBeVisible();
    await page.getByRole("textbox", { name: "Email" }).fill("robin@example.com");
    await page.locator("main form button[type=submit]").click();
    await expect(title(page)).toHaveText("It's on, Robin");
  });

  test("is cooked once when only the answer got lost, also after a look at another page", async ({
    page,
  }) => {
    await open(page, "/order/");
    await add(page, "Greens and garlic");
    await button(page, "Go on").click();
    await fillGuest(page, "lost@example.com");
    await page.waitForTimeout(1200);
    await button(page, "Order for £5.00").click();
    await expect(page.getByText("No answer came")).toBeVisible();
    // Without a new load, as people do who look something up on the card.
    await page.locator("header").getByRole("link", { name: "The card" }).first().click();
    await expect(page).toHaveURL(/\/menu\/$/);
    await page.goBack();
    await expect(title(page)).toHaveText("Nearly supper");
    await fillGuest(page, "lost@example.com");
    await page.waitForTimeout(1200);
    await button(page, "Order for £5.00").click();
    await expect(title(page)).toHaveText("It's on, Robin");
    const orders = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("restaurant-orders") ?? "[]"));
    expect(await orders()).toHaveLength(1);
    // The next one is another order.
    await button(page, "Order something else").click();
    await add(page, "Greens and garlic");
    await button(page, "Go on").click();
    await fillGuest(page);
    await page.waitForTimeout(1200);
    await button(page, "Order for £5.00").click();
    await expect(title(page)).toHaveText("It's on, Robin");
    expect(await orders()).toHaveLength(2);
  });

  test("has no more than twenty of a dish, however often it is added", async ({ page }) => {
    await open(page, "/order/");
    const press = button(page, "Add Greens and garlic");
    for (let at = 0; at < 22; at++) await press.click();
    const kept = () => page.evaluate(() => localStorage.getItem("restaurant-basket"));
    await expect
      .poll(async () => JSON.parse((await kept()) ?? "{}").value)
      .toMatchObject([{ dish: "greens", quantity: 20 }]);
  });

  test("goes back a step with the browser's Back", async ({ page }) => {
    await open(page, "/order/");
    await add(page, "Greens and garlic");
    await button(page, "Go on").click();
    await expect(title(page)).toHaveText("Nearly supper");
    await page.goBack();
    await expect(title(page)).toHaveText("Supper to take home");
  });
});

test.describe("the card", () => {
  test("has every dish with its price as text", async ({ page }) => {
    await openTemplate(page, { id, show: "/menu/" });
    for (const { id, name, dishes } of card) {
      const course = page.locator(`main section#${id}`);
      await expect(course.getByRole("heading", { level: 2 })).toHaveText(name);
      await expect(course.getByRole("listitem")).toHaveCount(dishes.length);
      for (const dish of dishes) {
        await expect(course).toContainText(dish.name);
        await expect(course).toContainText(`£${dish.price.toFixed(2).replace(".00", "")}`);
      }
    }
  });

  test("marks in its row of courses the one that is read", async ({ page }) => {
    await openTemplate(page, { id, show: "/menu/" });
    const courses = page.getByRole("navigation", { name: "Courses" });
    await courses.getByRole("link", { name: "Afterwards" }).click();
    await expect(courses.locator("[aria-current]")).toHaveText("Afterwards");
    await expect(page.locator("#after")).toBeInViewport();
    await page.evaluate(() => document.querySelector("#fire")?.scrollIntoView());
    await expect(courses.locator("[aria-current]")).toHaveText("From the fire");
  });

  test("marks what somebody can't eat, hides nothing and remembers it", async ({ page }) => {
    await openTemplate(page, { id, show: "/menu/" });
    await button(page, "Is there something you can't eat?").click();
    await page.getByRole("checkbox", { name: "Milk" }).or(button(page, "Milk")).first().click();
    const trout = page.getByRole("listitem").filter({ hasText: "Smoked trout" });
    await expect(trout.locator("[data-slot=allergen-mark-avoided]")).toBeVisible();
    await expect(page.locator("main section[id] > ul > li")).toHaveCount(dishes.length);
    await page.reload();
    await expect(button(page, "1 thing left out")).toBeVisible();
  });

  test("is one sheet from the browser's own menu as well", async ({ page }) => {
    await open(page, "/menu/");
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("navigation").first()).toBeHidden();
    await expect(button(page, "Print it on one sheet")).toBeHidden();
    const margin = { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" };
    const pdf = await page.pdf({ format: "A4", margin });
    expect([...pdf.toString("latin1").matchAll(/\/MediaBox/g)]).toHaveLength(1);
  });

  test("prints on one sheet of A4, without the page around it", async ({ page }) => {
    await openTemplate(page, { id, show: "/menu/" });
    await page.evaluate(() => {
      window.print = () => {
        document.documentElement.dataset.asked = "yes";
      };
    });
    await button(page, "Print it on one sheet").click();
    await expect(page.locator("html[data-asked]")).toHaveCount(1);
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const sheets = [...pdf.toString("latin1").matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)];
    expect(
      sheets.map(([, width, height]) => [width, height].map((at) => Math.round(Number(at)))),
    ).toEqual([[595, 842]]);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByText("Three cheeses")).toBeVisible();
    await expect(page.locator("footer")).toBeHidden();
    await expect(page.getByRole("button", { name: "The lamp", exact: true })).toBeHidden();
  });
});

test.describe("the evenings", () => {
  test("come from their rules, the next one first, and leave out what is over", async ({
    page,
  }) => {
    await open(page, "/events/", "2027-03-05T10:00:00Z");
    const names = page.locator("main article h2");
    // Sunday the 7th, Wednesday the 10th, the last Thursday, and the end of the year.
    await expect(names).toHaveText([
      "Flour and Fire",
      "One Long Table",
      "Sloe Night",
      "The Last Supper of the Year",
    ]);
    const bread = page.locator("main article").first();
    await expect(bread.getByRole("listitem")).toHaveCount(3);
    await expect(bread.getByRole("listitem").first()).toContainText("Sunday 7 March");
    await page.clock.fastForward(3 * 24 * 60 * 60_000);
    await expect(names.first()).toHaveText("One Long Table");
  });

  test("go into a calendar with their hours", async ({ page }) => {
    await open(page, "/events/", "2027-03-05T10:00:00Z");
    const { name, text } = await savedBy(page, () =>
      button(page, "Put One Long Table on Wednesday 10 March into my calendar").click(),
    );
    expect(name).toBe("long-table-2027-03-10.ics");
    expect(text).toMatch(/DTSTART(;TZID=Europe\/London:20270310T190000|:20270310T190000Z)/);
    expect(text).toMatch(/DTEND(;TZID=Europe\/London:20270310T220000|:20270310T220000Z)/);
  });

  test("ask for a chair with a letter that names the evening", async ({ page }) => {
    await open(page, "/events/", "2027-03-05T10:00:00Z");
    const ask = page.getByRole("link", {
      name: "Ask for a chair at Sloe Night on Thursday 25 March",
    });
    const href = decodeURIComponent((await ask.getAttribute("href")) ?? "");
    expect(href).toBe(`mailto:${site.email}?subject=A chair at Sloe Night, Thursday 25 March`);
  });
});

test("tells search engines the same hours and the same street as the page", async ({ page }) => {
  await openTemplate(page, { id, show: "/" });
  const data = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "",
  );
  expect(data).toMatchObject({
    "@type": "Restaurant",
    name: site.name,
    telephone: place.phone,
    address: { postalCode: place.address.postcode },
  });
  expect(data.hasMenu).toBe(`${site.url}${new URL(data.hasMenu).pathname}`);
  const week = data.openingHoursSpecification.filter((each: object) => "dayOfWeek" in each);
  expect(week.flatMap(({ dayOfWeek }: { dayOfWeek: string[] }) => dayOfWeek)).not.toContain(
    "Monday",
  );
});

for (const [path, dead] of [
  ["/book/", "Take this table"],
  ["/order/", "Add Greens and garlic"],
] as const) {
  test(`${path} without scripts says how else to reach the house`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await openTemplate(page, { id, show: path }, { scripts: false });
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: place.phone })).toBeVisible();
    await expect(main.getByRole("link", { name: site.email })).toBeVisible();
    await expect(main.getByRole("button", { name: dead })).toHaveCount(0);
    await expect(main.locator("input:visible, [data-slot=skeleton]:visible")).toHaveCount(0);
    await context.close();
  });
}

test("the bar around the page on a phone follows the lamp", async ({ page }) => {
  await open(page, "/");
  const bar = () =>
    page.evaluate(() => document.querySelector<HTMLMetaElement>("meta[name=theme-color]")?.content);
  const night = await bar();
  await button(page, "The lamp").click();
  await expect(page.locator("html")).not.toHaveClass(/(^| )dark( |$)/);
  await expect.poll(bar).not.toBe(night);
});

for (const path of ["/", "/menu/", "/order/"]) {
  test(`${path} stays as wide as a phone with a dish of a long name`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, path);
    const wider = await page.evaluate(() => {
      for (const each of document.querySelectorAll("main li span.font-serif")) {
        each.textContent = "Donaudampfschifffahrtskapitänsbrotzeit";
      }
      return document.documentElement.scrollWidth - innerWidth;
    });
    expect(wider).toBeLessThanOrEqual(0);
  });
}

test("the button that takes a table breaks its words on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/book/");
  const wider = await button(page, "Take this table").evaluate((each) => {
    const words = document.createTreeWalker(each, NodeFilter.SHOW_TEXT).nextNode() as Text;
    words.data = "Diesen Tisch jetzt verbindlich für uns reservieren";
    return document.documentElement.scrollWidth - innerWidth;
  });
  expect(wider).toBeLessThanOrEqual(0);
});

for (const width of [320, 390, 640, 1280]) {
  test(`a long name stands whole in the header at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "/");
    const problems = await page.evaluate((name) => {
      const link = [...document.querySelectorAll("header a")].find(
        (each) => each.textContent === name,
      );
      if (!link) return ["no name"];
      link.textContent = "Wirtshaus zur Donaudampfschifffahrt";
      const at = link.getBoundingClientRect();
      const others = [...document.querySelectorAll("header :is(a, button)")]
        .filter((each) => each !== link && each.checkVisibility())
        .filter((each) => {
          const box = each.getBoundingClientRect();
          return box.left < at.right && box.right > at.left && box.width > 0;
        });
      const lamp = document.querySelector("main button svg")?.getBoundingClientRect();
      return [
        ...others.map((each) => `lies on ${each.textContent}`),
        ...(link.scrollWidth > link.clientWidth + 1 ? ["is cut off"] : []),
        ...(document.documentElement.scrollWidth > innerWidth ? ["makes the page wider"] : []),
        ...(lamp && at.bottom > lamp.top + 20 ? ["hangs over the lamp"] : []),
      ];
    }, site.name);
    expect(problems).toEqual([]);
  });
}
