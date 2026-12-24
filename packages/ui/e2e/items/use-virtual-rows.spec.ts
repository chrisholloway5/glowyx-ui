import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./use-virtual-rows.fixture.js";

const openPage = fixture("../items/use-virtual-rows.fixture", "body{margin:0}");
const errors: string[] = [];

test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // Firefox says so of anything that changes the page while it scrolls, which is what this is for.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

async function open(page: Page, scene: string) {
  await page.evaluate((name) => {
    window.scene = name;
  }, scene);
  await openPage(page);
  await settled(page);
}

/** Three frames with a task after each, in which every measurement and the renders after it have happened. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise((done) => requestAnimationFrame(done));
      await new Promise((done) => setTimeout(done));
    }
  });

type Row = { id: number; top: number; bottom: number };

/** The drawn rows, counted from the top of the box or of the window, and what of them is in view. */
const rows = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector<HTMLElement>("[data-testid=box]");
    const scrolls = box && getComputedStyle(box).overflowY === "auto";
    const from = scrolls ? box.getBoundingClientRect().top : 0;
    const height = Math.min(scrolls ? box.clientHeight : innerHeight, innerHeight);
    const all = [...document.querySelectorAll<HTMLElement>("[data-id]")].map((row): Row => {
      const { top, bottom } = row.getBoundingClientRect();
      return { id: Number(row.dataset.id), top: top - from, bottom: bottom - from };
    });
    return { all, height, seen: all.filter((row) => row.bottom > 0.5 && row.top < height - 0.5) };
  });

/** Every pixel of the view has a row, and they follow each other without a gap. */
async function expectFull(page: Page) {
  const { seen, height } = await rows(page);
  expect(seen[0]?.top).toBeLessThanOrEqual(0.5);
  // WebKit has the last line of a table below its last row.
  expect(seen.at(-1)?.bottom).toBeGreaterThanOrEqual(height - 1);
  seen.slice(1).forEach((row, index) => {
    expect(Math.abs(row.top - (seen[index]?.bottom ?? Number.NaN))).toBeLessThan(0.1);
  });
}

const scrollBy = (page: Page, by: number) =>
  page.evaluate((top) => {
    const box = document.querySelector("[data-testid=box]");
    const scroller =
      box && getComputedStyle(box).overflowY === "auto" ? box : document.scrollingElement;
    scroller?.scrollBy({ top, behavior: "instant" });
  }, by);

const topOf = async (page: Page, id: number) =>
  (await rows(page)).all.find((row) => row.id === id)?.top ?? Number.NaN;

for (const scene of ["even", "uneven", "table"]) {
  test(`only the rows near the view are drawn, and no place stays empty: ${scene}`, async ({
    page,
  }) => {
    await open(page, scene);
    for (const by of [0, 900, 13_000, 250_000, -90_000, 1e9, -700]) {
      await scrollBy(page, by);
      await settled(page);
      await expectFull(page);
      expect((await rows(page)).all.length).toBeLessThan(50);
    }
  });
}

const expectLastAtEnd = async (page: Page) => {
  const { seen, height } = await rows(page);
  expect(seen.at(-1)?.id).toBe(9999);
  expect(Math.abs((seen.at(-1)?.bottom ?? 0) - height)).toBeLessThan(1);
};

test("the last row is at the end of the scrollbar, whatever was guessed before", async ({
  page,
}) => {
  await open(page, "uneven");
  await scrollBy(page, 1e9);
  await settled(page);
  await expectLastAtEnd(page);
});

for (const scene of ["uneven", "page"]) {
  test(`End and Home go all the way, and the app can keep them: ${scene}`, async ({ page }) => {
    await open(page, scene);
    const button = page.getByRole("button", { name: "Row 1", exact: true });
    const top = await topOf(page, 1);
    await button.focus();
    await page.evaluate(() => window.list.set({ keep: [1] }));
    await page.keyboard.press("End");
    await settled(page);
    await expectLastAtEnd(page);
    await page.keyboard.press("Home");
    await settled(page);
    expect(await topOf(page, 1)).toBeCloseTo(top, 0);
    await page.evaluate(() =>
      document.addEventListener("keydown", (event) => event.preventDefault()),
    );
    await page.keyboard.press("End");
    await settled(page);
    expect(await topOf(page, 1)).toBeCloseTo(top, 0);
  });
}

test("rows above that turn out taller don't push what is read", async ({ page }) => {
  await open(page, "uneven");
  await scrollBy(page, 200_000);
  await settled(page);
  // Upwards, where every row is new. Each step moves what is read by just that step.
  for (let step = 0; step < 25; step += 1) {
    const { seen } = await rows(page);
    const [{ id, top }] = seen as [Row];
    await scrollBy(page, -130);
    await settled(page);
    expect(Math.abs((await topOf(page, id)) - top - 130)).toBeLessThan(1.5);
  }
});

test("a row above the view that grows by itself moves nothing", async ({ page }) => {
  await open(page, "uneven");
  await scrollBy(page, 5000);
  await settled(page);
  const { all, seen } = await rows(page);
  const [{ id, top }] = seen as [Row];
  const above = all[0]?.id ?? 0;
  expect(above).toBeLessThan(id);
  await page.evaluate((grown) => {
    const row = document.querySelector<HTMLElement>(`[data-id="${grown}"]`);
    if (row) row.style.height = "500px";
  }, above);
  await settled(page);
  expect(Math.abs((await topOf(page, id)) - top)).toBeLessThan(1);
});

for (const scene of ["uneven", "table", "page"]) {
  test(`rows put in front, or taken away, don't move what is read: ${scene}`, async ({ page }) => {
    await open(page, scene);
    await scrollBy(page, 3000);
    await settled(page);
    const { seen } = await rows(page);
    const [, { id, top }] = seen as [Row, Row];
    const show = async (from: number) => {
      await page.evaluate(
        (start) =>
          window.list.set({ ids: Array.from({ length: 10_000 }, (_, index) => index + start) }),
        from,
      );
      await settled(page);
      expect(Math.abs((await topOf(page, id)) - top)).toBeLessThan(1);
    };
    await show(-50);
    await show(-400);
    await show(0);
    await show(10);
  });
}

test("rows can be put in front at the very top too", async ({ page }) => {
  await open(page, "uneven");
  await page.evaluate(() =>
    window.list.set({ ids: Array.from({ length: 10_020 }, (_, index) => index - 20) }),
  );
  await settled(page);
  expect(Math.abs(await topOf(page, 0))).toBeLessThan(1);
});

test("something that opens above the list pushes it, as it would without the hook", async ({
  page,
}) => {
  await open(page, "uneven");
  await page.evaluate(() => window.list.set({ above: 120 }));
  await settled(page);
  expect(Math.abs((await topOf(page, 0)) - 120)).toBeLessThan(1);
});

test("the kept row stays in the page with its focus, in its place", async ({ page }) => {
  await open(page, "uneven");
  const button = page.getByRole("button", { name: "Row 3", exact: true });
  const top = await topOf(page, 3);
  await button.focus();
  await page.evaluate(() => window.list.set({ keep: [3] }));
  await scrollBy(page, 200_000);
  await settled(page);
  await expectFull(page);
  await expect(button).toBeFocused();
  // It is still where it would be, so the browser finds the way back to it.
  await button.evaluate((element) =>
    element.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await settled(page);
  await settled(page);
  await expectFull(page);
  expect((await rows(page)).seen[0]?.id).toBe(3);
  await scrollBy(page, -1e9);
  await settled(page);
  expect(Math.abs((await topOf(page, 3)) - top)).toBeLessThan(1);
});

test("scrollToIndex lands on a row whose height was unknown", async ({ page }) => {
  await open(page, "uneven");
  const go = async (index: number, align?: "start" | "center" | "end" | "nearest") => {
    await page.evaluate(([to, how]) => window.list.go(to, how && { align: how }), [
      index,
      align,
    ] as const);
    await settled(page);
    await expectFull(page);
    const { all, height } = await rows(page);
    const row = all.find(({ id }) => id === index);
    if (!row) throw new Error(`Row ${index} isn't drawn`);
    return { ...row, height };
  };
  expect(Math.abs((await go(7000)).top)).toBeLessThan(1);
  const middle = await go(2345, "center");
  expect(Math.abs(middle.top + middle.bottom - middle.height)).toBeLessThan(2);
  const last = await go(5678, "end");
  expect(Math.abs(last.bottom - last.height)).toBeLessThan(1);
  // Already in view: it stays. Below: at the end. Above: at the start.
  const near = await go(5678, "nearest");
  expect(near.top).toBe(last.top);
  const below = await go(5690, "nearest");
  expect(Math.abs(below.bottom - below.height)).toBeLessThan(1);
  expect(Math.abs((await go(5600, "nearest")).top)).toBeLessThan(1);
  const end = await go(9999);
  expect(Math.abs(end.bottom - end.height)).toBeLessThan(1);
});

test("scrollToIndex leaves the room that the scroller keeps for a sticky header", async ({
  page,
}) => {
  await open(page, "uneven");
  await page.getByTestId("box").evaluate((box) => {
    box.style.scrollPaddingTop = "50px";
  });
  await page.evaluate(() => window.list.go(500));
  await settled(page);
  expect(Math.abs((await topOf(page, 500)) - 50)).toBeLessThan(1);
});

test("scrollToIndex takes a row that is added in the same event", async ({ page }) => {
  await open(page, "uneven");
  await page.evaluate(() => {
    window.list.set({ ids: Array.from({ length: 10_500 }, (_, index) => index) });
    window.list.go(10_400);
  });
  await settled(page);
  expect(Math.abs(await topOf(page, 10_400))).toBeLessThan(1);
});

test("scrollToIndex waits for that row when the browser tells of the scroll first", async ({
  page,
}) => {
  await open(page, "uneven");
  await page.evaluate(() => {
    window.list.set({ ids: Array.from({ length: 10_500 }, (_, index) => index) });
    window.list.go(10_400);
    // React draws the new rows in a later task, and a frame can come before it.
    document.querySelector("[data-testid=box]")?.dispatchEvent(new Event("scroll"));
  });
  await settled(page);
  expect(Math.abs(await topOf(page, 10_400))).toBeLessThan(1);
});

test("a list that starts at its end follows new rows, until somebody scrolls up", async ({
  page,
}) => {
  await open(page, "end");
  const grow = async (length: number) => {
    await page.evaluate(
      (count) => window.list.set({ ids: Array.from({ length: count }, (_, index) => index) }),
      length,
    );
    await settled(page);
  };
  const expectAtEnd = async (id: number) => {
    const { seen, height } = await rows(page);
    expect(seen.at(-1)?.id).toBe(id);
    expect(Math.abs((seen.at(-1)?.bottom ?? 0) - height)).toBeLessThan(1);
    expect(await page.evaluate(() => window.list.atEnd)).toBe(true);
  };
  await expectAtEnd(299);
  for (let count = 301; count < 330; count += 1) await grow(count);
  await expectAtEnd(328);
  // Also when the last row itself grows, as text that is being written.
  await page.evaluate(() => {
    const row = document.querySelector<HTMLElement>("[data-id='328']");
    if (row) row.style.height = "350px";
  });
  await settled(page);
  await expectAtEnd(328);

  await scrollBy(page, -500);
  await settled(page);
  expect(await page.evaluate(() => window.list.atEnd)).toBe(false);
  const [{ id, top }] = (await rows(page)).seen as [Row];
  await grow(360);
  expect(Math.abs((await topOf(page, id)) - top)).toBeLessThan(1);

  await scrollBy(page, 1e9);
  await settled(page);
  await grow(361);
  await expectAtEnd(360);
});

test("a list in a dialog begins at its end, while the dialog still grows", async ({ page }) => {
  await open(page, "dialog");
  for (let time = 0; time < 2; time += 1) {
    await page.evaluate(() => window.list.show?.(true));
    await settled(page);
    await page.waitForFunction(() => document.getAnimations().length === 0);
    await settled(page);
    await expectFull(page);
    const { seen, height } = await rows(page);
    expect(seen.at(-1)?.id).toBe(2999);
    expect(Math.abs((seen.at(-1)?.bottom ?? 0) - height)).toBeLessThan(1);
    await scrollBy(page, -50_000);
    await settled(page);
    await expectFull(page);
    await page.evaluate(() => window.list.show?.(false));
  }
});

test("a short list at its end grows until it scrolls", async ({ page }) => {
  await open(page, "short");
  expect(await topOf(page, 0)).toBe(0);
  await page.evaluate(() =>
    window.list.set({ ids: Array.from({ length: 14 }, (_, index) => index) }),
  );
  await settled(page);
  const { seen, height } = await rows(page);
  expect(seen.at(-1)).toEqual({ id: 13, top: height - 40, bottom: height });
});

test("a scroll within the drawn rows renders nothing", async ({ page }) => {
  await open(page, "even");
  await scrollBy(page, 4005);
  await settled(page);
  const before = await page.evaluate(() => window.list.renders);
  await scrollBy(page, 10);
  await settled(page);
  expect(await page.evaluate(() => window.list.renders)).toBe(before);
});

test("a list of 80 million px scrolls to every row", async ({ page }) => {
  await open(page, "huge");
  await expectFull(page);
  for (const index of [500_000, 999_999, 13, 987_000, 20_000, 400_000]) {
    await page.evaluate((to) => window.list.go(to), index);
    await settled(page);
    await expectFull(page);
    if (index !== 999_999) expect(Math.abs(await topOf(page, index))).toBeLessThan(1);
  }
  // Steps are as long as anywhere else, and none is lost between two of them.
  for (let step = 0; step < 10; step += 1) {
    const [{ id, top }] = (await rows(page)).seen as [Row];
    await scrollBy(page, 100);
    await settled(page);
    expect(Math.abs((await topOf(page, id)) - top + 100)).toBeLessThan(1);
  }
  await scrollBy(page, 1e9);
  await settled(page);
  await scrollBy(page, -3000);
  await settled(page);
  await scrollBy(page, 1e9);
  await settled(page);
  expect((await rows(page)).seen.at(-1)?.id).toBe(999_999);
  await scrollBy(page, -1e9);
  await settled(page);
  expect((await rows(page)).seen[0]).toMatchObject({ id: 0, top: 0 });
});

test("a box without a height draws what the window shows", async ({ page }) => {
  await open(page, "open");
  await expect.poll(async () => (await rows(page)).seen.length).toBeGreaterThan(20);
  await page.evaluate(() => scrollTo({ top: 50_000, behavior: "instant" }));
  await settled(page);
  await settled(page);
  expect((await rows(page)).all.length).toBeLessThan(120);
});

test("the list wakes up in a tab that was hidden", async ({ page }) => {
  await open(page, "uneven");
  await scrollBy(page, 9000);
  await settled(page);
  const show = (display: string) =>
    page.getByTestId("box").evaluate((box, value) => {
      box.style.display = value;
    }, display);
  await show("none");
  await settled(page);
  await page.evaluate(() =>
    window.list.set({ ids: Array.from({ length: 5000 }, (_, index) => index) }),
  );
  await settled(page);
  await show("block");
  await settled(page);
  await expectFull(page);
});

test("no rows, and rows again", async ({ page }) => {
  await open(page, "uneven");
  await scrollBy(page, 90_000);
  await settled(page);
  await page.evaluate(() => window.list.set({ ids: [] }));
  await settled(page);
  expect((await rows(page)).all).toEqual([]);
  await page.evaluate(() =>
    window.list.set({ ids: Array.from({ length: 800 }, (_, index) => index) }),
  );
  await settled(page);
  await expectFull(page);
});

test("printing takes up to 2,000 rows", async ({ page }) => {
  await open(page, "even");
  await scrollBy(page, 100_000);
  await settled(page);
  const [first] = (await rows(page)).seen;
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  expect((await rows(page)).all.length).toBe(2000);
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await settled(page);
  await expectFull(page);
  expect((await rows(page)).seen[0]).toEqual(first);
});
