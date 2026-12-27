import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("data-table-cards");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const cards = (page: Page) => page.getByRole("list", { name: "Guests" });
const table = (page: Page) => page.getByRole("table", { name: "Guests" });
const card = (page: Page, name: string) => page.getByRole("article", { name, exact: true });
const wide = (page: Page, width: number) =>
  page.locator("#box").evaluate((el, to) => {
    el.style.width = `${to}px`;
  }, width);
const hash = (page: Page) => page.evaluate(() => location.hash);
/** Only WebKit writes a loop of a ResizeObserver into the console. The others tell the window alone. */
test.beforeEach(({ page }) =>
  page.addInitScript(() =>
    window.addEventListener("error", ({ message }) => console.error(message)),
  ),
);
const isWider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test("is a table or cards by its own width, and only one of them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  await expect(table(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await wide(page, 639);
  await expect(cards(page).getByRole("article")).toHaveCount(5);
  await expect(table(page)).toHaveCount(0);
  // Just above the border it stays what it is, from either side.
  await wide(page, 650);
  await page.waitForTimeout(100);
  await expect(cards(page)).toBeVisible();
  await wide(page, 661);
  await expect(table(page)).toBeVisible();
  await wide(page, 650);
  await page.waitForTimeout(100);
  await expect(table(page)).toBeVisible();
});

test("doesn't change for ever where the table brings the page a bar of its own", {
  tag: "@engines",
}, async ({ page }) => {
  // So wide that the table fits just as long as the page has no bar.
  await page.setViewportSize({ width: 665, height: 400 });
  await open(page, "Page");
  const changes = await page.evaluate(async () => {
    const layout = document.querySelector("[data-slot=data-table-layout]") as HTMLElement;
    let seen = 0;
    const watch = new MutationObserver((all) => {
      seen += all.length;
    });
    watch.observe(layout, { childList: true });
    layout.style.width = "639px";
    await new Promise((done) => setTimeout(done, 100));
    layout.style.width = "";
    await new Promise((done) => setTimeout(done, 500));
    const before = seen;
    await new Promise((done) => setTimeout(done, 500));
    watch.disconnect();
    return seen - before;
  });
  expect(changes).toBe(0);
});

for (const [part, find] of [
  ["checkbox", (page: Page) => page.getByRole("checkbox", { name: "Select Lin 3" })],
  ["name", (page: Page) => page.getByRole("button", { name: "Lin 3", exact: true })],
  ["menu", (page: Page) => page.getByRole("button", { name: "Menu of Lin 3" })],
] as const) {
  test(`the focus stays on a row's ${part} when the table becomes cards and back`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Both");
    await find(page).focus();
    await wide(page, 400);
    await expect(cards(page)).toBeVisible();
    await expect(find(page)).toBeFocused();
    await wide(page, 900);
    await expect(table(page)).toBeVisible();
    await expect(find(page)).toBeFocused();
  });
}

const isIn = (page: Page, slot: string) =>
  page.evaluate((name) => document.activeElement?.closest(`[data-slot=${name}]`) !== null, slot);

test("the focus doesn't fall to the page from what stands above the rows", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  await table(page).getByRole("button", { name: "Name" }).focus();
  await wide(page, 400);
  await expect(cards(page)).toBeVisible();
  expect(await isIn(page, "data-table-cards")).toBe(true);
  await page.getByRole("combobox", { name: "Sort by" }).focus();
  await wide(page, 900);
  await expect(table(page)).toBeVisible();
  expect(await isIn(page, "table-container")).toBe(true);
});

test("a menu that is open goes with its table, and the focus is on its button in the card", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  const button = page.getByRole("button", { name: "Menu of Lin 3" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await wide(page, 400);
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(cards(page)).toBeVisible();
});

test("a chosen card keeps to the round corners of a list with lines", async ({ page }) => {
  await open(page, "One");
  await page.getByRole("radio", { name: "Select Rue 1" }).click();
  const corners = (locator: Locator) =>
    locator.evaluate((el) => {
      const { borderTopLeftRadius, borderBottomLeftRadius } = getComputedStyle(el);
      return [borderTopLeftRadius, borderBottomLeftRadius];
    });
  const [round] = await corners(page.getByRole("list", { name: "One" }));
  expect(round).not.toBe("0px");
  expect(await corners(card(page, "Rue 1"))).toEqual([round, "0px"]);
  expect(await corners(card(page, "Ada 2"))).toEqual(["0px", "0px"]);
  expect(await corners(card(page, "Zoe 8"))).toEqual(["0px", round]);
});

test("the ring of a card with the focus lies over the next one, also a chosen one", async ({
  page,
}) => {
  await open(page, "LinkLines");
  const { x, y, width, height } = await box(card(page, "Rue 1"));
  // Two pixels off the card, and three wide.
  const below = { x: x + width / 2, y: y + height + 3, width: 4, height: 1 };
  const before = await page.screenshot({ clip: below });
  await page.getByRole("link", { name: "Rue 1" }).focus();
  await page.keyboard.press("Shift");
  await page.waitForTimeout(300);
  expect((await page.screenshot({ clip: below })).equals(before)).toBe(false);
});

test("a state stands on one line with its title", async ({ page }) => {
  await open(page, "Named");
  const bottom = (text: string) =>
    page.getByText(text, { exact: true }).evaluate((el) => {
      // Its foot is where the letters stand.
      const foot = document.createElement("span");
      foot.style.display = "inline-block";
      el.append(foot);
      const { bottom } = foot.getBoundingClientRect();
      foot.remove();
      return bottom;
    });
  for (const size of ["sm", "md", "lg"]) {
    expect(await bottom(`Title ${size}`)).toBeCloseTo(await bottom(`State ${size}`), 0);
  }
});

test("takes no focus that is elsewhere", async ({ page }) => {
  await open(page, "Both");
  await wide(page, 400);
  await expect(cards(page)).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
});

test("ticks a run of cards with Shift, marks no text, and keeps the ticks in the table", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  await wide(page, 400);
  await page.getByRole("checkbox", { name: "Select Rue 1" }).click();
  await page.getByRole("checkbox", { name: "Select Tom 4" }).click({ modifiers: ["Shift"] });
  await expect(cards(page).locator("[role=checkbox][data-checked]")).toHaveCount(4);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
  await wide(page, 900);
  await expect(table(page).locator("tbody [role=checkbox][data-checked]")).toHaveCount(4);
});

test("the bar for what is ticked goes on over the cards, and gives the focus back to them", async ({
  page,
}) => {
  await open(page, "Both");
  await page.getByRole("checkbox", { name: "Select Lin 3" }).click();
  const bar = page.getByRole("toolbar", { name: "Actions for the selected rows" });
  await expect(bar).toBeVisible();
  await wide(page, 400);
  await expect(cards(page)).toBeVisible();
  await expect(bar).toBeVisible();
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(bar).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(() => document.activeElement?.closest("[data-slot=data-table-cards]") !== null),
    )
    .toBe(true);
});

test("a new page begins at its first card", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 500 });
  await open(page, "Both");
  const next = page.getByRole("button", { name: "Next", exact: true });
  await next.scrollIntoViewIfNeeded();
  await next.click();
  await expect(card(page, "Kai 6")).toBeVisible();
  await expect
    .poll(async () => (await box(page.locator("[data-slot=data-table-cards]"))).y)
    .toBeGreaterThanOrEqual(0);
});

test("a card that goes gives the focus to the one that takes its place", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  await wide(page, 400);
  await page.getByRole("button", { name: "Menu of Ada 2" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(card(page, "Ada 2")).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.activeElement?.closest("[data-row]")?.getAttribute("data-row") ?? null,
      ),
    )
    .toBe("3");
});

test("a press anywhere on a card opens it, but not one on what is in it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Both");
  await wide(page, 400);
  const pressed = page.locator("#pressed");
  await card(page, "Ada 2").getByText("Comes at noon").click();
  await expect(pressed).toHaveText("Ada 2");
  await page.getByRole("checkbox", { name: "Select Lin 3" }).click();
  await page.getByRole("button", { name: "Menu of Lin 3" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(card(page, "Lin 3")).toHaveCount(0);
  await expect(pressed).toHaveText("Ada 2");
  await page.getByRole("button", { name: "Tom 4", exact: true }).press("Enter");
  await expect(pressed).toHaveText("Tom 4");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a card with a link opens from every corner, ${dir}`, async ({ page }) => {
    await open(page, "Links", { dir });
    for (const [name, id, x, y] of [
      ["Ada 2", 2, 6, 6],
      ["Lin 3", 3, -6, -6],
    ] as const) {
      const at = await box(card(page, name));
      await page.mouse.click(
        x > 0 ? at.x + x : at.x + at.width + x,
        y > 0 ? at.y + y : at.y + at.height + y,
      );
      expect(await hash(page)).toBe(`#guest-${id}`);
    }
    await page.getByRole("button", { name: "Edit Tom 4" }).click();
    await page.getByRole("checkbox", { name: "Select Tom 4" }).click();
    expect(await hash(page)).toBe("#guest-3");
  });

  test(`long words and fifty facts stay in a card 320 pixels wide, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, "Hard", { dir, host: "reset" });
    expect(await isWider(page)).toBe(false);
    const out = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-slot=data-table-card]")].flatMap((el) => {
        const own = el.getBoundingClientRect();
        return [...el.querySelectorAll<HTMLElement>("dt,dd,h3,button")]
          .filter((part) => {
            const { left, right } = part.getBoundingClientRect();
            return left < own.left || right > own.right || part.scrollWidth > part.clientWidth + 1;
          })
          .map((part) => part.textContent?.slice(0, 40));
      }),
    );
    expect(out).toEqual([]);
  });
}

test("fits a card of one's own width beside others, and never one wider than the page", async ({
  page,
}) => {
  await open(page, "Links");
  const tops = async () => {
    const all = await page.getByRole("article").all();
    return new Set(await Promise.all(all.map(async (each) => Math.round((await box(each)).y))));
  };
  await page.setViewportSize({ width: 1920, height: 900 });
  expect((await tops()).size).toBe(2);
  await page.setViewportSize({ width: 600, height: 900 });
  expect((await tops()).size).toBe(4);
  await page.setViewportSize({ width: 250, height: 900 });
  expect((await tops()).size).toBe(8);
  expect(await isWider(page)).toBe(false);
});

test("is there before the script, as what you name", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Phone", { hydrate: "never" });
  await expect(cards(page).getByRole("article")).toHaveCount(8);
  await expect(table(page)).toHaveCount(0);
});

test("one of them can be chosen by keyboard", { tag: "@engines" }, async ({ page }) => {
  await open(page, "One");
  await page.getByRole("radio", { name: "Select Rue 1" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Select Ada 2" })).toBeChecked();
  await expect(card(page, "Ada 2")).toHaveAttribute("data-selected", "");
});

test("a chosen card is told by its border in forced colours", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium can force colours here.");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Links");
  const edge = (name: string) =>
    card(page, name).evaluate((el) => getComputedStyle(el).borderTopColor);
  await page.getByRole("checkbox", { name: "Select Ada 2" }).click();
  await expect.poll(async () => (await edge("Ada 2")) === (await edge("Lin 3"))).toBe(false);
});

test("a record opens from a card on a phone, and gives the focus back to it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, "Records");
  await card(page, "Tom 4").getByText("Comes at noon").click();
  await expect(page.getByRole("heading", { name: "All of Tom 4" })).toBeFocused();
  await expect(page.locator("[data-row='4']")).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "All of Tom 4" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tom 4", exact: true })).toBeFocused();
});

for (const [where, size] of [
  ["beside the cards", { width: 1280, height: 720 }],
  ["over them on a phone", { width: 360, height: 640 }],
] as const) {
  test(`a record ${where} asks before it closes, and the focus and the page stay at its card`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, "Asked");
    const link = page.getByRole("article").nth(29).getByRole("link");
    const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
    const query = () => new URL(page.url()).search;
    await link.click();
    await expect.poll(query).toBe("?guest=30");
    // Beside a panel the cards are narrower and higher, so the place on the screen counts, not the page's.
    // By its slot: under an open dialog the page has no roles.
    const top = async () => (await box(page.locator("[data-row='30']"))).y;
    const before = await top();
    await page.getByRole("textbox", { name: "Town" }).fill("Faro");
    await page.evaluate(() => history.back());
    await expect(question).toBeVisible();
    await expect.poll(query).toBe("?guest=30");
    await page.waitForTimeout(400);
    expect(Math.abs((await top()) - before)).toBeLessThan(5);
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(question).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Town" })).toHaveCount(0);
    await expect.poll(query).toBe("");
    await expect(link).toBeFocused();
    await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
    await expect(link).toBeInViewport({ ratio: 1 });
  });
}

test("a record that was opened from a card gives the focus to its row, if that is a table by then", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, "Records");
  await page.getByRole("button", { name: "Tom 4", exact: true }).click();
  await expect(page.getByRole("heading", { name: "All of Tom 4" })).toBeFocused();
  await page.setViewportSize({ width: 1000, height: 640 });
  await expect(page.locator("[data-slot=table-container]")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "All of Tom 4" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "All of Tom 4" })).toHaveCount(0);
  await expect(table(page).getByRole("button", { name: "Tom 4", exact: true })).toBeFocused();
});
