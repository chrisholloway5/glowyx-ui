import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("org-chart");
const everywhere = { tag: "@engines" };

const card = (page: Page, id: string) => page.locator(`[data-org-id="${id}"]`);
const person = (page: Page, id: string) =>
  page
    .locator("li")
    .filter({ has: card(page, id) })
    .last();
const box = (page: Page) => page.locator("[data-slot=scroll-box]");
const toggle = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(` under ${name}$`) });
const boxOf = async (part: Locator) => {
  const found = await part.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, middle: found.x + found.width / 2, bottom: found.y + found.height };
};
/** The sideways scrolling of the page, which there never is. */
const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Where a line that a pseudo-element draws is, in px of the page. */
const lineOf = (part: Locator, which: "::before" | "::after") =>
  part.evaluate((one, pseudo) => {
    const style = getComputedStyle(one, pseudo);
    const outer = one.getBoundingClientRect();
    const px = (value: string) => Number.parseFloat(value);
    return {
      shown: style.display !== "none",
      left: outer.left + px(style.left),
      right: outer.right - px(style.right),
      top: outer.top + px(style.top),
      bottom: outer.bottom - px(style.bottom),
    };
  }, which);

test(
  "puts teams side by side where there is room, below the middle of who leads them",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await open(page, "Auto");
    const [ana, tom, mei, omar] = await Promise.all(
      ["ana", "tom", "mei", "omar"].map((id) => boxOf(card(page, id))),
    );
    if (!ana || !tom || !mei || !omar) throw new Error("Somebody is missing");
    expect(tom.y).toBe(mei.y);
    expect(mei.y).toBe(omar.y);
    expect(tom.y).toBeGreaterThan(ana.bottom + 40);
    expect(tom.width).toBe(220);
    expect(ana.middle).toBeCloseTo(mei.middle, 0);
    // Those without a team stand below each other, and end where the card above them does.
    const [lea, noah] = [await boxOf(card(page, "lea")), await boxOf(card(page, "noah"))];
    expect(noah.x).toBe(lea.x);
    expect(noah.y).toBeGreaterThan(lea.bottom);
    expect(lea.x + lea.width).toBeCloseTo(tom.x + tom.width, 0);

    // The line runs from the middle of the first to the middle of the last.
    const [first, last] = [
      await lineOf(person(page, "tom"), "::after"),
      await lineOf(person(page, "omar"), "::before"),
    ];
    expect(first.left).toBeCloseTo(tom.middle, -0.5);
    expect(last.right).toBeCloseTo(omar.middle, -0.5);
    expect(first.top).toBeCloseTo(last.top, 1);
    expect(first.bottom).toBeCloseTo(tom.y, 0);
    expect((await lineOf(person(page, "tom"), "::before")).shown).toBe(false);
    expect((await lineOf(person(page, "omar"), "::after")).shown).toBe(false);
    // The button lies on the line to the team.
    expect((await boxOf(toggle(page, "Ana Silva"))).middle).toBeCloseTo(ana.middle, 0);
    expect(await pageOverflow(page)).toBe(0);
  },
);

test(
  "is a list in a narrow box, on a phone and beside something else",
  everywhere,
  async ({ page }) => {
    for (const [scene, width] of [
      ["Auto", 320],
      ["Auto", 280],
      ["Auto", 767],
      ["InARow", 480],
      ["Names", 320],
      ["Names", 220],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, scene);
      expect(await pageOverflow(page), `${scene} ${width}`).toBe(0);
      if (width > 220) {
        const over = await box(page).evaluate((one) => one.scrollWidth - one.clientWidth);
        expect(over, `${scene} ${width}`).toBe(0);
      }
    }
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, "Auto");
    const places = await Promise.all(
      ["ana", "tom", "lea", "noah", "mei", "ivy", "omar"].map((id) => boxOf(card(page, id))),
    );
    for (const [at, place] of places.entries()) {
      if (at > 0) expect(place.y).toBeGreaterThan((places[at - 1]?.bottom ?? 0) + 11);
    }
    // Each level stands in by 32 px, and the rail goes on to the last one of a team.
    expect(places.slice(0, 3).map((place) => Math.round(place.x - (places[0]?.x ?? 0)))).toEqual([
      0, 32, 64,
    ]);
    const rail = await lineOf(person(page, "tom"), "::after");
    expect(rail.shown).toBe(true);
    expect(rail.bottom).toBeCloseTo((await lineOf(person(page, "mei"), "::before")).top, 0);
    expect((await lineOf(person(page, "omar"), "::after")).shown).toBe(false);
  },
);

test(
  "a closed team's button keeps clear of the next card in a list",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, "Auto");
    await toggle(page, "Tom Baker").click();
    const button = await boxOf(toggle(page, "Tom Baker"));
    expect((await boxOf(card(page, "mei"))).y - button.bottom).toBeGreaterThanOrEqual(6);
  },
);

test("those without a team share one column beside the teams", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page, "Mixed");
  const [mei, omar, ivy, tom] = await Promise.all(
    ["mei", "omar", "ivy", "tom"].map((id) => boxOf(card(page, id))),
  );
  if (!mei || !omar || !ivy || !tom) throw new Error("Somebody is missing");
  expect(omar.x).toBe(mei.x);
  expect(tom.y).toBe(mei.y);
  expect(tom.x).toBeGreaterThan(mei.x + mei.width);
  // One gap between them, however high the team beside them is.
  expect(omar.y - mei.bottom).toBeCloseTo(12, 0);
  expect(ivy.y - omar.bottom).toBeCloseTo(12, 0);
  // The line begins with their rail and reaches the column of the team.
  const [corner, next] = [
    await lineOf(person(page, "mei"), "::after"),
    await lineOf(person(page, "tom"), "::before"),
  ];
  expect(corner.right).toBeCloseTo(next.left, 0);
  expect(corner.top).toBeCloseTo(next.top, 1);
  expect((await lineOf(person(page, "ivy"), "::after")).shown).toBe(false);
  // On a phone it is one list, whose rail goes on past them.
  await page.setViewportSize({ width: 320, height: 900 });
  expect((await lineOf(person(page, "ivy"), "::after")).shown).toBe(true);
});

test(
  "a chart that is too wide scrolls in its box, and begins with the top in the middle",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await open(page, "Many");
    expect(await pageOverflow(page)).toBe(0);
    const outer = await boxOf(box(page));
    await expect(async () => {
      expect((await boxOf(card(page, "top"))).middle).toBeCloseTo(outer.middle, -1);
    }).toPass();
    await expect(box(page)).toHaveAttribute("tabindex", "0");
    await open(page, "ManyFocused");
    await expect(async () => {
      expect((await boxOf(card(page, "12 c"))).middle).toBeCloseTo(outer.middle, -1);
    }).toPass();
  },
);

test(
  "a team that opens and closes leaves its button where it was",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    for (const dir of ["ltr", "rtl"] as const) {
      await open(page, "Many", { dir });
      const button = toggle(page, "Lead 7");
      await button.scrollIntoViewIfNeeded();
      const before = await boxOf(button);
      await button.click();
      await expect(card(page, "7 a")).toBeVisible();
      expect((await boxOf(button)).x).toBeCloseTo(before.x, 0);
      await button.click();
      await expect(card(page, "7 a")).toHaveCount(0);
      expect((await boxOf(button)).x).toBeCloseTo(before.x, 0);
    }
  },
);

test("focusId brings somebody into sight and marks the way there", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "FindMany");
  await page.getByRole("button", { name: "Find 7 d" }).click();
  await expect(card(page, "7 d")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("li[data-way=on]")).toHaveCount(4);

  await open(page, "Find");
  for (const [id, lead] of [
    ["noah", "tom"],
    ["ivy", "mei"],
    ["ben", "omar"],
  ] as const) {
    await page.getByRole("button", { name: `Find ${id}` }).click();
    await expect(card(page, id)).toBeVisible();
    const row = page.locator("ul[data-kind=row]");
    const drawn = await row.evaluate((one) => ({
      knows: CSS.supports("left", "anchor(--a left)"),
      width: getComputedStyle(one, "::after").borderTopWidth,
    }));
    if (!drawn.knows) {
      // Nothing half drawn where the browser has no anchors.
      expect(drawn.width).toBe("0px");
      continue;
    }
    if (lead === "mei") continue;
    const way = await lineOf(row, "::after");
    const [ana, to] = [await boxOf(card(page, "ana")), await boxOf(card(page, lead))];
    expect(way.left).toBeCloseTo(Math.min(ana.middle, to.middle), -0.5);
    expect(way.right).toBeCloseTo(Math.max(ana.middle, to.middle), -0.5);
  }
  await open(page, "FindMixed");
  await page.getByRole("button", { name: "Find mei" }).click();
  const row = page.locator("ul[data-kind=row]");
  if (await page.evaluate(() => CSS.supports("left", "anchor(--a left)"))) {
    const way = await lineOf(row, "::after");
    expect(way.left).toBeCloseTo((await lineOf(person(page, "mei"), "::before")).left, 0);
    expect(way.right).toBeCloseTo((await boxOf(card(page, "ana"))).middle, -0.5);
  }
});

test("runs the other way where people write from right to left", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await open(page, "Auto", { dir: "rtl" });
  const [tom, mei, omar] = await Promise.all(
    ["tom", "mei", "omar"].map((id) => boxOf(card(page, id))),
  );
  if (!tom || !mei || !omar) throw new Error("Somebody is missing");
  expect(tom.x).toBeGreaterThan(mei.x);
  expect(mei.x).toBeGreaterThan(omar.x);
  expect((await lineOf(person(page, "tom"), "::after")).right).toBeCloseTo(tom.middle, -0.5);
  const lea = await boxOf(card(page, "lea"));
  expect(lea.x).toBeCloseTo(tom.x, 0);
  expect((await lineOf(person(page, "lea"), "::before")).right).toBeGreaterThan(lea.x + lea.width);
});

test("is a list on paper, whatever it is on the screen", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  for (const scene of ["Auto", "Always"]) {
    await open(page, scene);
    expect((await boxOf(card(page, "tom"))).y).toBe((await boxOf(card(page, "mei"))).y);
    await page.emulateMedia({ media: "print" });
    expect((await boxOf(card(page, "mei"))).y).toBeGreaterThan(
      (await boxOf(card(page, "noah"))).bottom,
    );
    await page.emulateMedia({ media: null });
  }
});

test("moves nothing when React wakes the page", everywhere, async ({ page }) => {
  for (const width of [320, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    const places = () =>
      page.locator("[data-slot=org-chart-card]").evaluateAll((all) =>
        all.map((one) => {
          const { left, top, height } = one.getBoundingClientRect();
          return [left, top, height];
        }),
      );
    for (const scene of ["Auto", "Mixed"]) {
      await open(page, scene, { hydrate: "never" });
      const sent = await places();
      await open(page, scene);
      expect(await places()).toEqual(sent);
    }
  }
});

test("a card is pressed anywhere, but for the button of its team", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await open(page, "Pressed");
  const tom = await boxOf(card(page, "tom"));
  await page.mouse.click(tom.x + tom.width - 6, tom.y + 20);
  await expect(page.getByText("Pressed: Tom Baker")).toBeVisible();
  await toggle(page, "Mei Tanaka").click();
  await expect(card(page, "ivy")).toHaveCount(0);
  await expect(page.getByText("Pressed: Tom Baker")).toBeVisible();
  // Tab goes from a card to the button of its team, and on into the team.
  await page.getByRole("button", { name: "Ana Silva", exact: true }).focus();
  const stops = [];
  for (let at = 0; at < 4; at += 1) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent,
      ),
    );
  }
  expect(stops).toEqual(["7 under Ana Silva", "Tom Baker", "2 under Tom Baker", "Lea Fischer"]);
});

test("shows the same people when a list becomes a chart", everywhere, async ({ page }) => {
  const [phone, turned] = [
    { width: 500, height: 900 },
    { width: 900, height: 500 },
  ];
  for (const [scene, id] of [
    ["Many", "top"],
    ["ManyFocused", "12 c"],
  ] as const) {
    await page.setViewportSize(phone);
    await open(page, scene);
    for (let turn = 0; turn < 2; turn++) {
      await page.setViewportSize(turned);
      await expect(async () => {
        const [one, outer] = [await boxOf(card(page, id)), await boxOf(box(page))];
        expect(one.middle).toBeCloseTo(outer.middle, -1);
      }).toPass({ timeout: 3000 });
      await page.setViewportSize(phone);
      await expect(page.locator("ul[data-kind=row]").first()).toHaveCSS("display", "block");
    }
  }
  // Somebody who has the focus is what people look at.
  const button = toggle(page, "Lead 3");
  await button.focus();
  await page.setViewportSize(turned);
  await expect(async () => {
    const [one, outer] = [await boxOf(button), await boxOf(box(page))];
    expect(one.x).toBeGreaterThan(outer.x);
    expect(one.x + one.width).toBeLessThan(outer.x + outer.width);
  }).toPass({ timeout: 3000 });
});

test("begins in the middle in a dialog that opens later", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await open(page, "InADialog");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(async () => {
    const [top, outer] = [await boxOf(card(page, "top")), await boxOf(box(page))];
    expect(top.middle).toBeCloseTo(outer.middle, -1);
  }).toPass();
});

test("fits into a Pan Zoom as a whole", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await open(page, "InPanZoom");
  await page.locator("[data-slot=pan-zoom-frame]").focus();
  await page.keyboard.press("0");
  for (const id of ["ana", "tom", "ben", "noah"]) {
    await expect(card(page, id)).toBeInViewport({ ratio: 1 });
  }
});
