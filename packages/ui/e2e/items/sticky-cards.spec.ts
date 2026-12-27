import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("sticky-cards");

testEffectPage("sticky-cards", open, { scene: "Dim" });

test.use({ viewport: { width: 720, height: 760 } });

/** Scrolls there at once, if anywhere, and waits until the script has looked. */
const jump = (page: Page, top?: number) =>
  page.evaluate(async (top) => {
    if (top !== undefined) scrollTo({ top, behavior: "instant" });
    for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
  }, top);

const topsOf = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-sticky-cards-card]")].map((card) =>
      Math.round(card.getBoundingClientRect().top),
    ),
  );

/** Which card is seen at every 4th px down the middle of the window. `null` where there is none. */
const seen = (page: Page) =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-sticky-cards-card]")];
    return Array.from({ length: innerHeight / 4 }, (_, i) => {
      const at = document.elementFromPoint(innerWidth / 2, i * 4);
      const index = cards.findIndex((card) => card.contains(at));
      return index < 0 ? null : index;
    });
  });

/** Which element has the focus, and whether another lies on it. Firefox is content when most of it is in the window. */
const focusSeen = (page: Page) =>
  page.evaluate(() => {
    const focused = document.activeElement;
    if (!focused || focused === document.body) return "nothing has the focus";
    const { left, right, top, bottom } = focused.getBoundingClientRect();
    const sides = [left + 2, right - 2];
    const free = [top + 2, (top + bottom) / 2, Math.min(bottom - 2, innerHeight - 1)].every((y) =>
      sides.every((x) => document.elementFromPoint(x, y) === focused),
    );
    return `${focused.textContent}${free ? "" : ` is covered at ${top}`}`;
  });

const held = (page: Page) => page.locator("[data-sticky-cards-card][data-held]").count();
/** How large each card is drawn. */
const scales = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-sticky-cards-face]")].map((face) => {
      const { transform } = getComputedStyle(face);
      return transform === "none" ? 1 : Math.round(new DOMMatrix(transform).a * 100) / 100;
    }),
  );

test("each is held a little below the one before, and they leave together", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Equal");
  expect(await topsOf(page)).toEqual([300, 668, 1036, 1404]);
  await jump(page, 276);
  expect(await topsOf(page)).toEqual([24, 392, 760, 1128]);
  await jump(page, 700);
  expect(await topsOf(page)).toEqual([24, 40, 336, 704]);
  // Here the last one arrives, and from here on the page takes all of them along.
  await jump(page, 1332);
  expect(await topsOf(page)).toEqual([24, 40, 56, 72]);
  await expect.poll(() => scales(page)).toEqual([0.91, 0.94, 0.97, 1]);
  await jump(page, 1432);
  expect(await topsOf(page)).toEqual([-76, -60, -44, -28]);
  await expect.poll(() => scales(page)).toEqual([0.91, 0.94, 0.97, 1]);
  await jump(page, 0);
  expect(await topsOf(page)).toEqual([300, 668, 1036, 1404]);
  await expect.poll(() => scales(page)).toEqual([1, 1, 1, 1]);
});

for (const scene of ["Mixed", "High", "Thirty"]) {
  test(`nothing sticks out under a shorter card (${scene})`, { tag: "@engines" }, async ({
    page,
  }) => {
    test.slow();
    await open(page, scene);
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const wrong: string[] = [];
    for (let y = 0; y < Math.min(end, 4200); y += 70) {
      await jump(page, y);
      const cards = (await seen(page)).filter((card) => card !== null);
      // From the top of the window to its foot the cards come in their order, each once.
      if (cards.some((card, i) => card < (cards[i - 1] ?? 0))) {
        wrong.push(`${y}: ${[...new Set(cards)]} … ${cards.at(-1)}`);
      }
    }
    expect(wrong).toEqual([]);
  });
}

test("a card that is higher than the window can be read to its end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mixed");
  const lines = await page.locator("article").nth(2).locator("p, button").count();
  const read = new Set<string>();
  // It begins at 1076, and is held 1740 further down.
  for (let y = 1076 - 60; y <= 1740; y += 40) {
    await jump(page, y);
    for (const text of await page.evaluate(() =>
      [...(document.querySelectorAll("article")[2]?.querySelectorAll("p, button") ?? [])]
        .filter((line) => {
          const { left, top, bottom } = line.getBoundingClientRect();
          return [top + 1, bottom - 1].every(
            (y) => document.elementFromPoint(left + 5, y) === line,
          );
        })
        .map((line) => line.textContent ?? ""),
    )) {
      read.add(text);
    }
  }
  expect(read.size).toBe(lines);
  // Its lower edge stands above that of the window, and nothing has come over it yet.
  await jump(page, 1740);
  const foot = () =>
    page
      .locator("article")
      .nth(2)
      .evaluate((card) => card.getBoundingClientRect().bottom);
  expect(await foot()).toBeCloseTo(736, 0);
  expect((await seen(page)).at(-1)).toBe(null);
  await jump(page, 1900);
  expect(await foot()).toBeCloseTo(736, 0);
  expect((await seen(page)).at(-1)).toBe(3);
});

test("nothing is left of a high card above the one that lies on it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mixed");
  // The fourth one is held at 56: 300, less 56, and all that comes before it.
  await jump(page, 300 + 480 + 200 + 1400 + 3 * 48 - 56);
  expect((await topsOf(page)).slice(0, 4)).toEqual([24, 40, -664, 56]);
  const cards = await seen(page);
  expect(cards).toContain(1);
  expect(cards).toContain(3);
  expect(cards).not.toContain(2);
});

test("what comes after the list can be clicked when the pile has gone by", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mixed");
  const after = page.getByRole("button", { name: "After them" });
  const place = await after.evaluate((el) => el.getBoundingClientRect().top);
  // The first card is 320 px higher than the last, and stands behind this button now.
  await jump(page, place - 300);
  await after.click({ timeout: 2000 });
});

for (const scene of ["Equal", "Mixed", "High"]) {
  test(`Tab brings a control in a covered card into full view (${scene})`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    const names = await page
      .locator("article button")
      .evaluateAll((all) => all.map((button) => button.textContent ?? ""));
    const visited: string[] = [];
    const look = async () => {
      // The page scrolls a frame later, and on a busy computer some more.
      let seen = "";
      for (let turn = 0; turn < 10 && !names.includes(seen); turn++) {
        await jump(page);
        seen = await focusSeen(page);
      }
      visited.push(seen);
    };
    await page.getByRole("button", { name: "First 1" }).focus();
    for (const [i] of names.entries()) {
      if (i > 0) await page.keyboard.press("Tab");
      await look();
    }
    expect(visited).toEqual(names);
    visited.length = 0;
    // And back, from below the pile.
    await page.keyboard.press("Tab");
    await jump(page, 6000);
    for (const _ of names) {
      await page.keyboard.press("Shift+Tab");
      await look();
    }
    expect(visited).toEqual(names.reverse());
  });
}

test("a low window shows a plain list, until it is higher", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 460 });
  await open(page, "Equal");
  expect(await held(page)).toBe(0);
  await jump(page, 700);
  expect(await topsOf(page)).toEqual([-400, -32, 336, 704]);
  await page.setViewportSize({ width: 720, height: 760 });
  await expect.poll(() => held(page)).toBe(4);
  expect(await topsOf(page)).toEqual([24, 40, 336, 704]);
  await page.setViewportSize({ width: 720, height: 460 });
  await expect.poll(() => held(page)).toBe(0);
  expect(await topsOf(page)).toEqual([-400, -32, 336, 704]);
});

test("reduced motion holds the cards and leaves their size alone", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Dim");
  await jump(page, 1332);
  expect(await topsOf(page)).toEqual([24, 40, 56, 72]);
  expect(await scales(page)).toEqual([1, 1, 1, 1]);
  await expect(page.locator("[data-sticky-cards-shade]").first()).toHaveCSS("opacity", "0");
});

test("paper has a plain list, and so has a page whose script never came", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mixed");
  const { paper, plain } = await page.evaluate(() => {
    const heights = [...document.querySelectorAll("article")].map((card) => card.offsetHeight);
    return { paper: heights, plain: heights.length };
  });
  await jump(page, 2400);
  await page.emulateMedia({ media: "print" });
  const gaps = () =>
    page.evaluate(() => {
      const boxes = [...document.querySelectorAll("[data-sticky-cards-card]")].map((card) => {
        const { position, clipPath } = getComputedStyle(card);
        return { ...card.getBoundingClientRect().toJSON(), position, clipPath };
      });
      return boxes.map(({ top, position, clipPath }, i) => [
        i === 0 ? 48 : Math.round(top - boxes[i - 1].bottom),
        position,
        clipPath,
      ]);
    });
  expect(paper).toHaveLength(plain);
  expect(await gaps()).toEqual(paper.map(() => [48, "relative", "none"]));
  await page.emulateMedia({ media: "screen" });
  await open(page, "Mixed", { hydrate: "never" });
  await jump(page, 2400);
  expect(await gaps()).toEqual(paper.map(() => [48, "relative", "none"]));
});

test("a page that is scrolled when the script comes keeps its length and its place", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Mixed", { hydrate: 1200 });
  const lengthOf = () => page.evaluate(() => [document.documentElement.scrollHeight, scrollY]);
  await jump(page, 500);
  const before = await lengthOf();
  expect(await held(page)).toBe(0);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect.poll(() => held(page)).toBe(6);
  expect(await lengthOf()).toEqual(before);
  expect((await topsOf(page)).slice(0, 2)).toEqual([24, 328]);
});

test("cards that come later and grow find their places", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Grows");
  await jump(page, 596);
  expect(await topsOf(page)).toEqual([24, 72]);
  await page.getByRole("button", { name: "Add a card" }).click();
  await expect.poll(() => held(page)).toBe(3);
  expect(await topsOf(page)).toEqual([24, 72, 440]);
  await jump(page, 980);
  expect(await topsOf(page)).toEqual([24, 40, 56]);
  await page.getByRole("button", { name: "Make them higher" }).click();
  // The third one begins 200 px further down now.
  await expect.poll(() => topsOf(page)).toEqual([24, 40, 256]);
});

test("a bar that comes later takes the pile along", async ({ page }) => {
  await open(page, "Equal");
  await jump(page, 1000);
  expect((await topsOf(page)).slice(0, 2)).toEqual([24, 40]);
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-inset-top", "64px"),
  );
  expect((await topsOf(page)).slice(0, 2)).toEqual([88, 104]);
});

test("a card that no longer fits below a new bar goes on to its lower edge", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Snug");
  // The second one is held here: from 40 to 740 in a window of 760.
  await jump(page, 660);
  expect((await topsOf(page))[1]).toBe(40);
  const setBar = (height: string) =>
    page.evaluate(
      (height) => document.documentElement.style.setProperty("--glowyx-inset-top", height),
      height,
    );
  await setBar("64px");
  await expect.poll(async () => (await topsOf(page))[1]).toBe(760 - 24 - 700);
  await setBar("0px");
  await expect.poll(async () => (await topsOf(page))[1]).toBe(40);
});

test("cards go by their own places where other things stand in the list", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Between");
  // 300, a heading of 220 and the space after it. The second card touches the first at 504.
  expect((await topsOf(page))[0]).toBe(568);
  await jump(page, 1096 - 510);
  expect(await topsOf(page)).toEqual([24, 510, 1026]);
  await expect.poll(() => scales(page)).toEqual([1, 1, 1]);
  const cuts = () =>
    page
      .locator("[data-sticky-cards-card]")
      .evaluateAll((all) => all.map((card) => getComputedStyle(card).clipPath));
  expect(await cuts()).toEqual(["none", "none", "none"]);
  // The third one lies on both, and is lower than they are.
  await jump(page, 1612 - 56);
  expect(await topsOf(page)).toEqual([24, 40, 56]);
  await expect.poll(() => scales(page)).toEqual([0.94, 0.97, 1]);
  const shown = (await seen(page)).filter((card) => card !== null);
  expect(shown).toEqual([...shown].sort((a, b) => a - b));
});

test("thirty cards keep most of the window for the last one", async ({ page }) => {
  await open(page, "Thirty");
  // The last one begins at 10972, and all their edges take a third of the window.
  const last = 24 + Math.round(760 / 3);
  await jump(page, 10_972 - last);
  const tops = await topsOf(page);
  expect(tops[0]).toBe(24);
  expect(tops.at(-1)).toBe(last);
  // No more than five of them make one smaller.
  await expect.poll(async () => (await scales(page))[0]).toBe(0.85);
});

test("is held in a box that scrolls, below its padding", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Boxed");
  const box = page.getByRole("region", { name: "Box" });
  expect(await held(page)).toBe(3);
  await box.evaluate((el) => el.scrollTo({ top: 520, behavior: "instant" }));
  expect(await topsOf(page)).toEqual([44, 60, 76]);
  await box.evaluate((el) => el.scrollTo({ top: 560, behavior: "instant" }));
  expect(await topsOf(page)).toEqual([4, 20, 36]);
});

test("stays a plain list in a box that hides what doesn't fit", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Hidden");
  expect(await held(page)).toBe(0);
  await jump(page, 400);
  expect(await topsOf(page)).toEqual([-100, 268]);
});
