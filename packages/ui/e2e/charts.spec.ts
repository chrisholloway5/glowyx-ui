import { inflateSync } from "node:zlib";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("charts");

const plotOf = (root: Locator) => root.locator("[data-slot$=chart-plot]");
const tooltipOf = (root: Locator) => root.locator("[data-slot$=chart-tooltip]");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not in the page");
  const { x, y, width, height } = box;
  return { x, y, width, height, right: x + width, bottom: y + height };
}

/** The colour that CSS gives a system colour in this page. */
const systemColor = (page: Page, name: string) =>
  page.evaluate((color) => {
    const probe = document.createElement("div");
    probe.style.color = color;
    document.body.append(probe);
    const { color: drawn } = getComputedStyle(probe);
    probe.remove();
    return drawn;
  }, name);

test.describe("a finger", () => {
  // As on a phone, where the page can be pinched.
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 400, height: 720 } });
  const openPhone = async (page: Page) => {
    await open(page, { host: "body{margin:0} [data-testid=lead]{height:200px}" });
    await page.evaluate(() => {
      const viewport = document.createElement("meta");
      viewport.name = "viewport";
      viewport.content = "width=device-width, initial-scale=1";
      document.head.append(viewport);
    });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(400);
  };

  test("shows a tooltip at the first tap, though the chart has the keyboard's focus", async ({
    page,
  }) => {
    await openPhone(page);
    const line = page.getByTestId("line");
    const cursor = line.getByRole("slider");
    await cursor.focus();
    await expect(tooltipOf(line)).toContainText("Day 12");
    const plot = await boxOf(plotOf(line));
    await page.touchscreen.tap(plot.x + 2, plot.y + plot.height / 2);
    // The tap took the focus away, as a press on anything that can't hold it does.
    await expect(cursor).not.toBeFocused();
    await expect(tooltipOf(line)).toContainText("Day 1");
    await expect(tooltipOf(line)).not.toContainText("Day 12");
    await page.touchscreen.tap(plot.x + 100, plot.y - 100);
    await expect(tooltipOf(line)).toHaveCount(0);
  });

  test("leaves no tooltip when it scrolls the page", async ({ page }) => {
    await openPhone(page);
    const line = page.getByTestId("line");
    const plot = await boxOf(plotOf(line));
    const cdp = await page.context().newCDPSession(page);
    const x = plot.x + plot.width / 2;
    const y = plot.y + plot.height / 2;
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", dy: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y: y + dy }],
      });
    await finger("touchStart", 0);
    await expect(tooltipOf(line)).toBeVisible();
    for (let dy = -10; dy >= -160; dy -= 10) await finger("touchMove", dy);
    await finger("touchEnd", 0);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    await expect(tooltipOf(line)).toHaveCount(0);
  });

  test("moves the tooltip as it slides along the plot", async ({ page }) => {
    await openPhone(page);
    const line = page.getByTestId("line");
    await expect(plotOf(line)).toHaveCSS("touch-action", "pan-y pinch-zoom");
    const plot = await boxOf(plotOf(line));
    const cdp = await page.context().newCDPSession(page);
    const y = plot.y + plot.height / 2;
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    await finger("touchStart", plot.x + 2);
    await expect(tooltipOf(line)).toContainText("Day 1");
    for (let x = plot.x + 7; x < plot.right; x += 5) await finger("touchMove", x);
    await expect(tooltipOf(line)).toContainText("Day 12");
    await finger("touchEnd", 0);
    await expect(tooltipOf(line)).toContainText("Day 12");
  });

  test("can pinch to zoom with both fingers on the plot", async ({ page }) => {
    await openPhone(page);
    const plot = await boxOf(plotOf(page.getByTestId("line")));
    const cdp = await page.context().newCDPSession(page);
    const y = plot.y + plot.height / 2;
    const fingers = (type: "touchStart" | "touchMove" | "touchEnd", apart: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [-apart, apart].map((dx, id) => ({ x: plot.x + plot.width / 2 + dx, y, id })),
      });
    await fingers("touchStart", 20);
    for (let apart = 25; apart <= 100; apart += 5) await fingers("touchMove", apart);
    await fingers("touchEnd", 0);
    await expect.poll(() => page.evaluate(() => window.visualViewport?.scale)).toBeGreaterThan(1.5);
  });
});

test.describe("the keyboard", () => {
  test.use({ viewport: { width: 1000, height: 720 } });

  test("comes back to the row it left", async ({ page }) => {
    await open(page);
    const line = page.getByTestId("line");
    const cursor = line.getByRole("slider");
    await cursor.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "After" })).toBeFocused();
    await expect(tooltipOf(line)).toHaveCount(0);
    await page.keyboard.press("Shift+Tab");
    await expect(cursor).toHaveAttribute("aria-valuetext", /^Day 3:/);
    await expect(tooltipOf(line)).toContainText("Day 3");
  });

  for (const top of [560, 620, 660]) {
    test(`scrolls a chart that starts at ${top}px into a 720px window, with its x axis`, async ({
      page,
    }) => {
      await open(page, {
        host: `body{margin:0} [data-testid=lead]{height:${top}px} [data-testid=tail]{height:900px}`,
      });
      const line = page.getByTestId("line");
      await page.keyboard.press("Tab");
      await expect(line.getByRole("slider")).toBeFocused();
      await expect
        .poll(async () => {
          const plot = await boxOf(plotOf(line));
          const axis = await boxOf(line.locator("[data-slot=line-chart-x-axis]"));
          return plot.y >= 0 && axis.bottom <= 720;
        })
        .toBe(true);
    });
  }

  test("finds an input as large as the plot, which the mouse never meets", async ({ page }) => {
    await open(page);
    const line = page.getByTestId("line");
    const plot = await boxOf(plotOf(line));
    const input = await boxOf(line.getByRole("slider"));
    for (const side of ["x", "y", "width", "height"] as const)
      expect(Math.abs(input[side] - plot[side]), side).toBeLessThanOrEqual(0.5);
    // Every point of the plot, the corners and the middle, is the plot's own as before.
    const hits = await plotOf(line).evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return [0.02, 0.5, 0.98].flatMap((x) =>
        [0.02, 0.5, 0.98].map((y) => {
          const hit = document.elementFromPoint(left + x * width, top + y * height);
          return el.contains(hit) && hit?.localName !== "input";
        }),
      );
    });
    expect(hits).toEqual(Array(9).fill(true));
    await page.mouse.click(plot.x + 100, plot.y + 100);
    await expect(line.getByRole("slider")).not.toBeFocused();
  });
});

test.describe("the mouse", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows no tooltip over the y axis's numbers", async ({ page }) => {
    await open(page);
    for (const name of ["line", "bars"]) {
      const root = page.getByTestId(name);
      const plot = await boxOf(plotOf(root));
      await page.mouse.move(plot.x + 100, plot.y + 100);
      await expect(tooltipOf(root)).toBeVisible();
      const tick = await boxOf(root.locator("[data-slot$=chart-tick]").nth(1));
      await page.mouse.move(tick.right - 10, tick.y + tick.height / 2);
      await expect(tooltipOf(root), name).toHaveCount(0);
    }
  });

  for (const width of [576, 1200]) {
    test(`reads each month beside its bars, inside the plot, at ${width}px`, async ({ page }) => {
      await open(page, { host: `[data-testid]{width:${width}px}` });
      const root = page.getByTestId("bars");
      const plot = await boxOf(plotOf(root));
      for (let month = 0; month < 6; month++) {
        await page.mouse.move(plot.x + ((month + 0.5) / 6) * plot.width, plot.y + 5);
        const band = await boxOf(root.locator("[data-slot=bar-chart-band]"));
        const tip = await boxOf(tooltipOf(root));
        expect(band.x, `band ${month}`).toBeCloseTo(plot.x + (month / 6) * plot.width, 0);
        // On the side with more room: 12px beyond the band, or 24px beyond the bars where that is less.
        const bars = root.locator("[data-slot=bar-chart-group]").nth(month);
        const first = await boxOf(bars.locator("[data-slot=bar-chart-bar]").first());
        const last = await boxOf(bars.locator("[data-slot=bar-chart-bar]").last());
        const right = Math.min(band.right + 12, last.right + 24);
        const left = Math.max(band.x - 12, first.x - 24);
        expect(month < 3 ? tip.x - right : left - tip.right, `month ${month}`).toBeCloseTo(0, 0);
        expect(tip.x, `month ${month}`).toBeGreaterThanOrEqual(plot.x - 0.5);
        expect(tip.right, `month ${month}`).toBeLessThanOrEqual(plot.right + 0.5);
      }
    });
  }

  for (const [chart, months] of [
    ["three-months", 3],
    ["one-month", 1],
  ] as const) {
    // At 576px three wide bands leave little room beside the middle one, and a single band leaves none.
    test(`covers no bar where the bands are wide (${chart})`, async ({ page }) => {
      await open(page, { host: "[data-testid]{width:576px}" });
      const root = page.getByTestId(chart);
      const plot = await boxOf(plotOf(root));
      for (let month = 0; month < months; month++) {
        await page.mouse.move(plot.x + ((month + 0.5) / months) * plot.width, plot.y + 5);
        const tip = await boxOf(tooltipOf(root));
        const group = root.locator("[data-slot=bar-chart-group]").nth(month);
        for (const bar of await group.locator("[data-slot=bar-chart-bar]").all()) {
          const { x, right } = await boxOf(bar);
          expect(tip.x >= right || tip.right <= x, `month ${month}`).toBe(true);
        }
        expect(tip.x).toBeGreaterThanOrEqual(plot.x - 0.5);
        expect(tip.right).toBeLessThanOrEqual(plot.right + 0.5);
        expect(tip.bottom).toBeLessThanOrEqual(plot.bottom + 0.5);
      }
    });
  }

  for (const width of [460, 500, 520]) {
    for (const [chart, months] of [
      ["three-months-sales", 3],
      ["one-month-sales", 1],
    ] as const) {
      // Too narrow for the tooltip beside the bars: it slides over them before it breaks a name.
      test(`keeps each name on one line in a ${width}px chart (${chart})`, async ({ page }) => {
        await open(page, { host: `[data-testid]{width:${width}px}` });
        const root = page.getByTestId(chart);
        await root.scrollIntoViewIfNeeded();
        const plot = await boxOf(plotOf(root));
        for (let month = 0; month < months; month++) {
          await page.mouse.move(plot.x + ((month + 0.5) / months) * plot.width, plot.y + 5);
          await expect(tooltipOf(root)).toContainText(["Jan", "Feb", "Mar"][month] as string);
          const lines = await root
            .locator("[data-slot=bar-chart-tooltip-label]")
            .evaluateAll((labels) =>
              labels.map((label) => {
                const range = document.createRange();
                range.selectNodeContents(label);
                return range.getClientRects().length;
              }),
            );
          expect(lines, `month ${month}`).toEqual([1, 1, 1]);
          const tip = await boxOf(tooltipOf(root));
          expect(tip.x).toBeGreaterThanOrEqual(plot.x - 0.5);
          expect(tip.right).toBeLessThanOrEqual(plot.right + 0.5);
          expect(tip.bottom).toBeLessThanOrEqual(plot.bottom + 0.5);
        }
      });
    }
  }

  test("stays near a month's bars where its band is wide", async ({ page }) => {
    await open(page, { host: "[data-testid]{width:1200px}" });
    for (const [chart, months] of [
      ["three-months", 3],
      ["one-month", 1],
    ] as const) {
      const root = page.getByTestId(chart);
      await root.scrollIntoViewIfNeeded();
      const plot = await boxOf(plotOf(root));
      for (let month = 0; month < months; month++) {
        await page.mouse.move(plot.x + ((month + 0.5) / months) * plot.width, plot.y + 5);
        await expect(tooltipOf(root)).toContainText(["Jan", "Feb", "Mar"][month] as string);
        const tip = await boxOf(tooltipOf(root));
        const bars = root.locator("[data-slot=bar-chart-group]").nth(month);
        const first = await boxOf(bars.locator("[data-slot=bar-chart-bar]").first());
        const last = await boxOf(bars.locator("[data-slot=bar-chart-bar]").last());
        const gap = Math.max(tip.x - last.right, first.x - tip.right);
        expect(gap, `${chart}, month ${month}`).toBeCloseTo(24, 0);
      }
    }
  });

  test("reads the first and the last row beside their marks at 320px", async ({ page }) => {
    await open(page, { host: "[data-testid]{width:320px}" });
    const line = page.getByTestId("line");
    const bars = page.getByTestId("bars");
    const dots = line.locator("[data-slot=line-chart-dot]");
    const months = bars.locator("[data-slot=bar-chart-group]");
    const columns = (month: Locator) => month.locator("[data-slot=bar-chart-bar]");
    for (const [root, title, end, marks] of [
      [line, "Day 1", 0, dots],
      [line, "Day 12", 1, dots],
      [bars, "Jan", 0, columns(months.first())],
      [bars, "Jun", 1, columns(months.last())],
    ] as const) {
      const plot = await boxOf(plotOf(root));
      await page.mouse.move(end ? plot.right - 2 : plot.x + 2, plot.y + 5);
      await expect(tooltipOf(root)).toContainText(title);
      const tip = await boxOf(tooltipOf(root));
      const boxes = await Promise.all((await marks.all()).map(boxOf));
      expect(boxes.length, title).toBeGreaterThan(1);
      for (const { x, right } of boxes) expect(tip.x >= right || tip.right <= x, title).toBe(true);
      expect(tip.x, title).toBeGreaterThanOrEqual(plot.x - 0.5);
      expect(tip.right, title).toBeLessThanOrEqual(plot.right + 0.5);
    }
  });
});

test.describe("forced colours", () => {
  test.use({ forcedColors: "active", viewport: { width: 800, height: 900 } });

  test("each bar swatch shows what its bars show: solid, hollow and striped", async ({ page }) => {
    await open(page);
    const root = page.getByTestId("bars");
    await root.getByRole("slider").focus();
    const ink = await systemColor(page, "CanvasText");
    const looks = (marks: Locator) =>
      marks.evaluateAll(
        (els, color) =>
          els.map((el) => {
            const s = getComputedStyle(el);
            return {
              solid: s.backgroundColor === color,
              striped: s.backgroundImage.includes(color),
              border: s.borderTopStyle === "solid" && s.borderTopColor === color,
            };
          }),
        ink,
      );
    const three = [
      { solid: true, striped: false, border: true },
      { solid: false, striped: false, border: true },
      { solid: false, striped: true, border: true },
    ];
    const january = root.locator("[data-slot=bar-chart-group]").first();
    expect(await looks(january.locator("[data-slot=bar-chart-bar]"))).toEqual(three);
    for (const place of ["legend", "tooltip"]) {
      const swatches = root.locator(`[data-slot=bar-chart-${place}] [data-slot=bar-chart-swatch]`);
      expect(await looks(swatches), place).toEqual(three);
    }
  });

  test("the active month has a line on both sides of its band", async ({ page }) => {
    await open(page);
    const root = page.getByTestId("bars");
    await root.getByRole("slider").focus();
    const band = root.locator("[data-slot=bar-chart-band]");
    const ink = await systemColor(page, "CanvasText");
    for (const side of ["left", "right"]) {
      await expect(band).toHaveCSS(`border-${side}-width`, "1px");
      await expect(band).toHaveCSS(`border-${side}-style`, "solid");
      await expect(band).toHaveCSS(`border-${side}-color`, ink);
    }
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme });
      test("the line chart's zero line has the text's colour", async ({ page }) => {
        await open(page);
        const zero = page.getByTestId("line").locator("[data-slot=line-chart-grid][data-zero]");
        await expect(zero).toHaveCSS("stroke", await systemColor(page, "CanvasText"));
      });
    });
  }

  test("a focused chart shows one outline, round its plot, and nothing of its input", async ({
    page,
  }) => {
    await open(page);
    const line = page.getByTestId("line");
    const cursor = line.getByRole("slider");
    // The rest of the plot as it looks without the input.
    await page.keyboard.press("Tab");
    await expect(cursor).toBeFocused();
    await expect(plotOf(line)).toHaveCSS("outline-style", "solid");
    await expect(cursor).toHaveCSS("outline-style", "none");
    const withInput = await plotOf(line).screenshot();
    await cursor.evaluate((el) => {
      el.style.clipPath = "inset(50%)";
    });
    expect((await plotOf(line).screenshot()).equals(withInput)).toBe(true);
  });
});

/** The colours that a PDF fills with, as hex: "r g b rg" in its page streams. */
function pdfFills(pdf: Buffer): Set<string> {
  const text = pdf.toString("latin1");
  const fills = new Set<string>();
  for (const match of text.matchAll(/stream\r?\n/g)) {
    const start = (match.index ?? 0) + match[0].length;
    let content: string;
    try {
      content = inflateSync(pdf.subarray(start, text.indexOf("endstream", start))).toString(
        "latin1",
      );
    } catch {
      continue;
    }
    for (const [, r, g, b] of content.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) rg\b/g)) {
      const hex = [r, g, b].map((n) =>
        Math.round(Number(n) * 255)
          .toString(16)
          .padStart(2, "0"),
      );
      fills.add(`#${hex.join("")}`);
    }
  }
  return fills;
}

test.describe("paper", () => {
  test("a printer with its default settings draws lone points and swatches", async ({ page }) => {
    await open(page);
    // These two colours are on points alone and on a swatch alone.
    const fills = pdfFills(await page.pdf());
    expect([...fills], "a lone point").toContain("#a05010");
    expect([...fills], "a bar swatch").toContain("#208020");
  });

  test("the active row's dots, guide and band print as they show", async ({ page }) => {
    await open(page);
    for (const [name, mark] of [
      ["line", "line-chart-dot"],
      ["line", "line-chart-guide"],
      ["bars", "bar-chart-band"],
    ] as const) {
      const root = page.getByTestId(name);
      await root.getByRole("slider").focus();
      await expect(root.locator(`[data-slot=${mark}]`).first()).toHaveCSS(
        "print-color-adjust",
        "exact",
      );
    }
  });
});

test("negative numbers keep their minus sign in front on a right-to-left page", async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const root = page.getByTestId("bars");
  await root.getByRole("slider").focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  /** An element's text as it reads from left to right. */
  const drawn = (locator: Locator) =>
    locator.evaluate((el) => {
      const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
      return Array.from(node.data, (char, i) => {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        return { char, x: range.getBoundingClientRect().x };
      })
        .sort((a, b) => a.x - b.x)
        .map(({ char }) => char)
        .join("");
    });
  expect(await drawn(root.locator("[data-slot=bar-chart-tick]").first())).toBe("-100");
  expect(await drawn(root.locator("[data-slot=bar-chart-tooltip-value]").last())).toBe("-100");
});

for (const width of [320, 500, 800, 1200]) {
  test(`a line chart's labels stand under their points at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, { host: `[data-testid]{width:${width}px}` });
    const root = page.getByTestId("line");
    const axis = root.locator("[data-slot=line-chart-x-axis]");
    await expect(axis).toHaveAttribute("data-measured", "");
    const { box, labels } = await axis.evaluate((el) => {
      const edges = (node: Element) => {
        const { left, right } = node.getBoundingClientRect();
        return { left, right, middle: (left + right) / 2 };
      };
      const labels = Array.from(el.children, (label, row) => ({ row, ...edges(label), label }));
      return {
        box: edges(el),
        labels: labels
          .filter(({ label }) => getComputedStyle(label).visibility === "visible")
          .map(({ label, ...place }) => place),
      };
    });
    expect(labels.length).toBeGreaterThan(2);
    const last = labels.length - 1;
    for (const [i, { row, left, right, middle }] of labels.entries()) {
      const point = box.left + (row / 11) * (box.right - box.left);
      const half = (right - left) / 2;
      // The first and the last label that show stop at the axis's edges. The others need no moving.
      const free = point - half >= box.left && point + half <= box.right;
      if (i !== 0 && i !== last) expect(free, `row ${row}`).toBe(true);
      const at = free ? point : i === 0 ? box.left + half : box.right - half;
      expect(Math.abs(middle - at), `row ${row}`).toBeLessThanOrEqual(0.5);
      const next = labels[i + 1];
      if (next) expect(next.left - right, `after row ${row}`).toBeGreaterThanOrEqual(7.5);
    }
  });
}

test("rows that move on keep their labels in every frame", async ({ page }) => {
  await open(page, { host: "[data-testid=minutes]{width:700px}" });
  const root = page.getByTestId("minutes");
  for (const chart of ["line-chart", "bar-chart"])
    await expect(root.locator(`[data-slot=${chart}-x-axis]`)).toHaveAttribute("data-measured", "");
  const updates = await root.evaluate(async (el) => {
    const seen = () =>
      ["line-chart", "bar-chart"].map(
        (chart) =>
          Array.from(el.querySelectorAll(`[data-slot=${chart}-x-label]`)).filter(
            (label) => getComputedStyle(label).visibility === "visible",
          ).length,
      );
    /** The next frame, once it is painted. */
    const painted = () =>
      new Promise((done) => {
        requestAnimationFrame(() => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = done;
          port2.postMessage(null);
        });
      });
    const updates: number[][][] = [];
    for (let i = 0; i < 10; i++) {
      el.querySelector("button")?.click();
      const frames: number[][] = [];
      for (let frame = 0; frame < 5; frame++) {
        await painted();
        frames.push(seen());
      }
      updates.push(frames);
    }
    return updates;
  });
  for (const frames of updates) {
    const settled = frames.at(-1) as number[];
    // More than the server's six, so a frame with the server's labels would show.
    expect(Math.min(...settled)).toBeGreaterThan(6);
    expect(frames).toEqual(frames.map(() => settled));
  }
});

test("labels thin out again when only their text gets wider", async ({ page }) => {
  await open(page, { host: "[data-testid=minutes]{width:700px}" });
  await page.evaluate(() => {
    // What a browser reports when a size changes again in the frame that handles it.
    window.addEventListener("error", (event) => {
      document.body.dataset.error = event.message;
    });
  });
  const root = page.getByTestId("minutes");
  const labels = (chart: string) =>
    root.locator(`[data-slot=${chart}-x-label]`).evaluateAll((els) => {
      const seen = els.filter((el) => getComputedStyle(el).visibility === "visible");
      return {
        some: seen.length > 1,
        cut: seen.filter((el) => el.scrollWidth > el.clientWidth + 1).length,
      };
    });
  for (const chart of ["line-chart", "bar-chart"]) {
    await expect(root.locator(`[data-slot=${chart}-x-axis]`)).toHaveAttribute("data-measured", "");
    expect(await labels(chart), chart).toEqual({ some: true, cut: 0 });
  }
  // As a visitor's own tool sets the letters apart, but further, so that it matters in any font.
  await page.addStyleTag({ content: "[data-slot] { letter-spacing: 0.5em !important }" });
  for (const chart of ["line-chart", "bar-chart"])
    await expect.poll(() => labels(chart), chart).toEqual({ some: true, cut: 0 });
  await expect(page.locator("body")).not.toHaveAttribute("data-error");
});

test("a long word in emptyLabel wraps inside its chart", async ({ page }) => {
  await open(page, { host: "[data-testid=empty]{width:288px}" });
  const text = await page.getByTestId("empty").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = Array.from(range.getClientRects());
    const box = el.getBoundingClientRect();
    return {
      inside: lines.every((line) => line.left >= box.left - 0.5 && line.right <= box.right + 0.5),
    };
  });
  expect(text).toEqual({ inside: true });
});

test("a size in style reaches the plot and the ring, without Tailwind", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page);
  const tall = page.getByTestId("tall");
  for (const chart of ["line-chart", "bar-chart"]) {
    expect((await boxOf(tall.locator(`[data-slot=${chart}]`))).height, chart).toBe(320);
    const plot = await boxOf(tall.locator(`[data-slot=${chart}-plot]`));
    expect(plot.height, chart).toBeGreaterThan(260);
  }
  expect((await boxOf(tall.locator("[data-slot=donut-chart]"))).width).toBe(320);
});
