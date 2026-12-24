import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/mask-painter.fixture");

type Places = [number, number][];
interface Read {
  size: number[];
  colours: string[];
  at: string[];
  hash: number;
  marked: number;
}
const read = (page: Page, places: Places = [], marked?: string): Promise<Read> =>
  page.evaluate(
    ([places, marked]) =>
      (window as unknown as { read: (places: unknown, marked: unknown) => Promise<Read> }).read(
        places,
        marked,
      ),
    [places, marked] as const,
  );
const set = (page: Page, props: Record<string, unknown>) =>
  page.evaluate(
    (props) => (window as unknown as { setProps: (props: unknown) => void }).setProps(props),
    props,
  );
const area = (page: Page) => page.getByRole("application");
const changes = (page: Page) => page.getByTestId("changes");
/** Where a pixel of the picture, 1200 by 800, is in the window. */
async function placeOf(page: Page) {
  await expect(area(page)).toBeVisible();
  const box = await page.locator("[data-slot=mask-painter-image]").boundingBox();
  if (!box) throw new Error("The picture has no box");
  return (x: number, y: number) =>
    [box.x + (x / 1200) * box.width, box.y + (y / 800) * box.height] as const;
}
async function drag(page: Page, places: Places) {
  const at = await placeOf(page);
  const [[x, y], ...rest] = places as [[number, number], ...Places];
  await page.mouse.move(...at(x, y));
  await page.mouse.down();
  for (const [x, y] of rest) await page.mouse.move(...at(x, y));
  await page.mouse.up();
}

const WHITE = "ffffffff";
const BLACK = "ff000000";

test.describe("on a screen with two pixels for each", () => {
  test.use({ deviceScaleFactor: 2 });

  test("the mask has the picture's pixels, enlarged or not", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Box" }).click();
    await drag(page, [
      [300, 200],
      [500, 300],
      [600, 400],
    ]);
    const places: Places = [
      [297, 300],
      [303, 300],
      [597, 300],
      [603, 300],
      [400, 197],
      [400, 203],
      [400, 397],
      [400, 403],
    ];
    const edges = [BLACK, WHITE, WHITE, BLACK, BLACK, WHITE, WHITE, BLACK];
    const first = await read(page, places);
    expect(first).toMatchObject({ size: [1200, 800], colours: [BLACK, WHITE], at: edges });

    // The same box again, with the picture four times as large.
    await page.keyboard.press("Control+z");
    await expect(changes(page)).toHaveText("marked empty");
    await area(page).focus();
    const before = await placeOf(page);
    const [x, y] = before(450, 300);
    await page.mouse.move(x, y);
    await page.keyboard.down("Control");
    for (let turn = 0; turn < 3; turn++) await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await expect
      .poll(async () => (await placeOf(page))(1200, 0)[0] - before(1200, 0)[0])
      .toBeGreaterThan(300);
    await page.waitForTimeout(200);
    await drag(page, [
      [300, 200],
      [600, 400],
    ]);
    expect(await read(page, places)).toMatchObject({ size: [1200, 800], at: edges });
  });
});

test("a quick stroke has no gaps, hard edges, and one step to undo, also past the edge", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await drag(page, [
    [200, 200],
    [1000, 200],
    [1400, 400],
    [1000, 600],
    [200, 600],
  ]);
  const along: Places = [];
  for (let x = 200; x <= 1000; x += 10) along.push([x, 200], [x, 600]);
  const drawn = await read(page, along);
  expect(new Set(drawn.at)).toEqual(new Set([WHITE]));
  expect(drawn.colours).toEqual([BLACK, WHITE]);
  await expect(changes(page)).toHaveText("marked");

  await page.getByRole("button", { name: "Eraser" }).click();
  await drag(page, [
    [600, 100],
    [600, 700],
  ]);
  const rubbed = await read(page, [[600, 200]]);
  expect(rubbed.at).toEqual([BLACK]);

  await page.getByRole("button", { name: "Undo" }).click();
  expect((await read(page)).hash).toBe(drawn.hash);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(changes(page)).toHaveText("marked marked marked empty");
  expect((await read(page)).marked).toBe(0);
  await page.getByRole("button", { name: "Redo" }).click();
  await page.getByRole("button", { name: "Redo" }).click();
  expect((await read(page)).hash).toBe(rubbed.hash);
});

test("Escape drops the stroke that goes on", async ({ page }) => {
  await open(page);
  const at = await placeOf(page);
  await area(page).focus();
  await page.mouse.move(...at(200, 200));
  await page.mouse.down();
  await page.mouse.move(...at(600, 200));
  await page.keyboard.press("Escape");
  await page.mouse.move(...at(800, 200));
  await page.mouse.up();
  expect((await read(page)).marked).toBe(0);
  await expect(changes(page)).toHaveText("");
});

test("a step back during a stroke leaves all of the stroke to be seen", async ({ page }) => {
  await open(page);
  await drag(page, [
    [200, 600],
    [600, 600],
  ]);
  const at = await placeOf(page);
  await page.mouse.move(...at(200, 200));
  await page.mouse.down();
  await page.mouse.move(...at(600, 200));
  await page.keyboard.press("Control+z");
  await page.mouse.move(...at(1000, 200));
  await page.mouse.up();
  const shown = (x: number, y: number) =>
    page.locator("[data-slot=mask-painter-mask]").evaluate(
      (canvas: HTMLCanvasElement, [x, y]) => {
        const context = canvas.getContext("2d") as CanvasRenderingContext2D;
        const [left, top] = [(x / 1200) * canvas.width, (y / 800) * canvas.height];
        return (context.getImageData(left, top, 1, 1).data[3] as number) > 0;
      },
      [x, y] as const,
    );
  await expect.poll(() => shown(900, 200)).toBe(true);
  expect([await shown(300, 200), await shown(300, 600)]).toEqual([true, false]);
  expect((await read(page, [[300, 200]])).at).toEqual([WHITE]);
});

test("the menu enlarges the picture, and another one is seen whole", async ({ page }) => {
  await open(page);
  await expect(area(page)).toBeVisible();
  const wide = () =>
    page
      .locator("[data-slot=mask-painter-image]")
      .evaluate((image) => Math.round(image.getBoundingClientRect().width));
  const whole = await wide();
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Zoom in" }).click();
  await expect.poll(wide).toBe(Math.round(whole * 1.5));
  await page.getByRole("menuitem", { name: "Show the whole picture" }).click();
  await expect.poll(wide).toBe(whole);
  await area(page).press("+");
  await expect.poll(wide).toBeGreaterThan(whole);
  const other =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><path fill="#fed" d="M0 0h1200v800H0z"/></svg>';
  await set(page, { src: `data:image/svg+xml,${encodeURIComponent(other)}` });
  await expect.poll(wide).toBe(whole);
});

test("a picture of a site that allows nothing still gives a mask", {
  tag: "@engines",
}, async ({ page }) => {
  await page.route("https://pictures.example/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><path fill="#edc" d="M0 0h640v480H0z"/></svg>',
    }),
  );
  await open(page);
  await set(page, { src: "https://pictures.example/room.svg" });
  await expect(page.locator("[data-slot=mask-painter-image]")).toHaveAttribute("src", /example/);
  await expect(area(page)).toBeVisible();
  await area(page).click();
  expect(await read(page, [[320, 240]])).toMatchObject({ size: [640, 480], at: [WHITE] });
});

test("begins with a mask, white on black or see-through, and gives it back in each form", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const svg = (shapes: string) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400">${shapes}</svg>`,
    )}`;
  const left = '<path fill="#fff" d="M0 0h300v400H0z"/>';
  const places: Places = [
    [300, 400],
    [900, 400],
  ];
  const masks = [
    svg(`<path d="M0 0h600v400H0z"/>${left}`),
    svg(left),
    svg('<path fill="#a52" d="M300 0h300v400H300z"/>'),
  ];
  for (const [index, mask] of masks.entries()) {
    await set(page, { mask });
    await expect
      .poll(async () => (await read(page, places)).at, `mask ${index}`)
      .toEqual([WHITE, BLACK]);
    await set(page, {});
    await expect.poll(async () => (await read(page)).marked).toBe(0);
  }
  await set(page, { mask: masks[0] });
  await expect.poll(async () => (await read(page, places, "black")).at).toEqual([BLACK, WHITE]);
  expect((await read(page, places, "transparent")).at).toEqual(["0", BLACK]);
});

test.describe("by fingers", () => {
  test.use({ hasTouch: true });

  test("one paints, two move and zoom and leave no mark", async ({ page }) => {
    await open(page);
    const at = await placeOf(page);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, ...places: Places) =>
      cdp.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: places.map(([x, y], id) => ({ x: at(x, y)[0], y: at(x, y)[1], id })),
      });
    await touch("touchStart", [500, 400]);
    await touch("touchStart", [500, 400], [700, 400]);
    await touch("touchMove", [400, 400], [800, 400]);
    await touch("touchMove", [300, 400], [900, 400]);
    await touch("touchEnd");
    const wide = () =>
      page
        .locator("[data-slot=mask-painter-image]")
        .evaluate((image) => image.getBoundingClientRect().width);
    await expect.poll(wide).toBeGreaterThan(1500);
    expect((await read(page)).marked).toBe(0);
    await expect(changes(page)).toHaveText("");

    await touch("touchStart", [500, 400]);
    await touch("touchMove", [600, 400]);
    await touch("touchMove", [700, 400]);
    await touch("touchEnd");
    await expect(changes(page)).toHaveText("marked");
    expect((await read(page, [[600, 400]])).at).toEqual([WHITE]);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });
});
