import { readFile } from "node:fs/promises";
import { type Download, expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-export.fixture");

const part = (page: Page, name: string) => page.getByRole("region", { name });
const openMenu = (page: Page, name: string) =>
  part(page, name)
    .getByRole("button", { name: /^Export/ })
    .click();
const item = (page: Page, name: string) => page.getByRole("menuitem", { name });
const read = async (file: Download) => readFile(await file.path());

/** Picks an item and answers with the file. */
async function save(page: Page, from: string, name: string): Promise<Download> {
  await openMenu(page, from);
  const file = page.waitForEvent("download");
  await item(page, name).click();
  return file;
}

/** What the picture of a chart says, read by the browser as a page would show it. */
async function picture(page: Page, name: string) {
  const text = await part(page, name)
    .locator("figure")
    .evaluate((chart) => window.chartToSvg(chart));
  return page.evaluate((text) => {
    const file = new DOMParser().parseFromString(text, "image/svg+xml");
    return {
      text,
      broken: file.querySelector("parsererror")?.textContent ?? null,
      fills: [...file.querySelectorAll("[fill]")].map((one) => one.getAttribute("fill")),
      swatch: file.querySelector("g + g :is(path, rect)[fill]")?.getAttribute("fill"),
      words: [...file.querySelectorAll("text")].map((one) => one.textContent),
    };
  }, text);
}

test("an SVG has every bar, line, label and swatch, and needs nothing of the page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { text, broken, words, fills, swatch } = await picture(page, "Bars");
  expect(broken).toBeNull();
  expect(text).not.toMatch(/var\(|class=|<style|NaN|undefined|okl|color\(/);
  const values = await part(page, "Bars")
    .locator('[data-slot="bar-chart-bar-label-text"]')
    .allTextContents();
  expect(values).toHaveLength(6);
  const wanted = ["Revenue by month", "Online", "In the <shop>", "Jan", "Feb", "Mar", "0", "2K"];
  for (const word of [...wanted, ...values]) expect(words).toContain(word);
  // The first thing under the heading is a swatch, and three bars have its colour.
  expect(fills.filter((fill) => fill === swatch)).toHaveLength(4);
});

for (const name of ["Bars", "Survey"]) {
  test(`every text of ${name} is where it is on the page`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page);
    const moved = await part(page, name)
      .locator("figure")
      .evaluate((chart) => {
        const middle = ({ left, top, width, height }: DOMRect) => [
          left + width / 2,
          top + height / 2,
        ];
        const range = document.createRange();
        const seen: [string, number, number][] = [];
        const walker = document.createTreeWalker(chart, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const hidden = node.parentElement?.closest(".sr-only, table, figcaption");
          const parent = node.parentElement;
          if (hidden || !parent || !node.textContent?.trim()) continue;
          if (getComputedStyle(parent).visibility === "hidden") continue;
          range.selectNodeContents(node);
          const [x = 0, y = 0] = middle(range.getBoundingClientRect());
          seen.push([node.textContent.trim(), x, y]);
        }
        const holder = document.body.appendChild(document.createElement("div"));
        holder.style.cssText = "position:absolute;left:0;top:0";
        holder.innerHTML = window.chartToSvg(chart, { include: ["legend"] });
        const drawn = [...holder.querySelectorAll("text")].map((text) => {
          const [x = 0, y = 0] = middle(text.getBoundingClientRect());
          return [text.textContent ?? "", x, y] as const;
        });
        holder.remove();
        // Both have the same first text, and from there on the same steps.
        const first = seen.find(([text]) => text === drawn[0]?.[0]);
        const [dx, dy] = [
          (drawn[0]?.[1] ?? 0) - (first?.[1] ?? 0),
          (drawn[0]?.[2] ?? 0) - (first?.[2] ?? 0),
        ];
        return {
          count: drawn.length - seen.length,
          lost: seen
            .filter(
              ([text, x, y]) =>
                !drawn.some(
                  ([other, a, b]) => other === text && Math.hypot(a - x - dx, b - y - dy) < 2.5,
                ),
            )
            .map(([text]) => text),
        };
      });
    expect(moved).toEqual({ count: 0, lost: [] });
  });
}

test("a PNG has twice the pixels", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const file = await save(page, "Bars", "Download image");
  expect(file.suggestedFilename()).toBe("revenue-by-month.png");
  const bytes = await read(file);
  const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  const svg = (await read(await save(page, "Bars", "Download vector image"))).toString();
  const [, across, down] = /width="([\d.]+)" height="([\d.]+)"/.exec(svg) ?? [];
  expect([width, height]).toEqual([2 * Number(across), 2 * Number(down)]);
  expect(svg).toContain("Source: the till &amp; the shop");
  // It isn't an empty sheet: the bars' colour is in it.
  const colours = await page.evaluate(
    async (data) => {
      const image = await createImageBitmap(await (await fetch(data)).blob());
      const pen = Object.assign(document.createElement("canvas"), {
        width: image.width,
        height: image.height,
      }).getContext("2d");
      pen?.drawImage(image, 0, 0);
      const { data: pixels } = pen?.getImageData(0, 0, image.width, image.height) ?? { data: [] };
      const seen = new Set<string>();
      for (let i = 0; i < pixels.length; i += 4)
        seen.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`);
      return seen.size;
    },
    `data:image/png;base64,${bytes.toString("base64")}`,
  );
  expect(colours).toBeGreaterThan(10);
});

test("what a pointer or the keyboard brings up isn't in the picture, nor are the buttons", async ({
  page,
}) => {
  await open(page);
  const before = await picture(page, "Inside");
  const chart = part(page, "Inside").locator("figure");
  await chart.locator('[data-slot="area-chart-plot"]').hover();
  const tooltip = page.locator('[data-slot="chart-tooltip"]').first();
  await expect(tooltip).toBeVisible();
  const during = await picture(page, "Inside");
  expect(during.words).toEqual(before.words);
  expect(during.words).not.toContain("Export");
  // Each file numbers its own ids.
  const plain = (text: string) => text.replace(/chart\d+-/g, "");
  expect(plain(during.text)).toBe(plain(before.text));
});

test("a chart that scrolls is drawn whole, and the page stays as it was", async ({ page }) => {
  await open(page);
  const chart = part(page, "Wide").locator("figure");
  const state = () =>
    page.evaluate(() => [
      document.getElementById("root")?.innerHTML,
      scrollY,
      ...[...document.querySelectorAll("figure *")].map((one) => one.scrollLeft),
    ]);
  await chart.scrollIntoViewIfNeeded();
  const before = await state();
  const { fills, words } = await picture(page, "Wide");
  expect(fills.filter((fill) => fill === "#010203")).toHaveLength(60);
  expect(words).toContain("Steps");
  expect(await state()).toEqual(before);
});

test("the menu closes once the file is there, the button has the focus, and it is said", async ({
  page,
}) => {
  await open(page);
  const button = part(page, "Bars").getByRole("button", { name: "Export chart" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(item(page, "Download image")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const file = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await file).suggestedFilename()).toBe("revenue-by-month.csv");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.getByText("Saved as revenue-by-month.csv")).toHaveCount(1);
  expect((await read(await file)).toString()).toBe(
    "\uFEFFmonth,online,shop\r\nJan,1840.5,1261\r\nFeb,1987,1194.25\r\nMar,2241.75,1330\r\n",
  );
});

test("inside a chart the data has the series that show", async ({ page }) => {
  await open(page);
  await part(page, "Inside").getByRole("button", { name: "Shop" }).click();
  const text = (await read(await save(page, "Inside", "Download data"))).toString();
  expect(text).toBe("\uFEFFmonth,Online\r\nJan,1840.5\r\nFeb,1987\r\nMar,2241.75\r\n");
});

test("when it fails the menu stays open and says so", async ({ page }) => {
  await open(page);
  await openMenu(page, "Gone");
  await item(page, "Download image").click();
  await expect(page.getByRole("menu").getByText("couldn't be exported")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("a page without a clipboard offers no copy of the picture", async ({ page }) => {
  await open(page);
  // This page isn't on https.
  expect(await page.evaluate(() => isSecureContext)).toBe(false);
  await openMenu(page, "Bars");
  await expect(page.getByRole("menuitem")).toHaveText([
    "Download imagePNG",
    "Download vector imageSVG",
    "Download dataCSV",
    "Copy data",
  ]);
});

test("fades, turned texts and the title of a whole group are drawn", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const svg = await page.evaluate(() => {
    const own = document.body.appendChild(document.createElement("div"));
    own.innerHTML = `
      <div style="width:200px;height:20px;background:rgb(1,2,3);mask-image:linear-gradient(to right,transparent,black 2rem)"></div>
      <div style="width:80px;height:16px;transform:rotate(-90deg);translate:max(10px, 5%)">Turned</div>`;
    return window.chartToSvg(own, { title: "Both" });
  });
  expect(svg).toMatch(/<mask id="[^"]+" maskUnits="userSpaceOnUse"[^>]*><rect [^>]*fill="url\(#/);
  expect(svg).toMatch(/<stop offset="0" stop-color="#ffffff" stop-opacity="0"\/>/);
  expect(svg).toMatch(/<g transform="matrix\(0 -1 1 0 [^"]+"><text [^>]*>Turned<\/text>/);
  expect(svg).toContain(">Both</text>");
});

test("a name longer than the drawing gets the chart's width, and a cut one keeps its emoji whole", async ({
  page,
}) => {
  await open(page);
  const { narrow, wide, lone } = await page.evaluate(() => {
    const own = document.body.appendChild(document.createElement("div"));
    own.style.cssText = "width:400px;font:16px sans-serif";
    own.innerHTML =
      '<div style="width:40px;height:40px;margin:0 auto;background:rgb(1,2,3)"></div><p style="margin:0;width:0"></p>';
    const size = (title: string) => {
      const svg = window.chartToSvg(own, { title });
      return [/ width="(\d+)"/.exec(svg)?.[1], /<g transform="[^"]*"><text/g.exec(svg) !== null];
    };
    const [narrow, wide] = [size("Ab"), size("Heating in the old school")];
    own.innerHTML = "";
    let lone = 0;
    for (let width = 60; width < 90; width++) {
      own.innerHTML = `<div style="width:${width}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${"\u{1f389}".repeat(9)}</div>`;
      if (/[\ud800-\udbff](?![\udc00-\udfff])/.test(window.chartToSvg(own, { include: [] })))
        lone++;
    }
    return { narrow, wide, lone };
  });
  expect(narrow).toEqual(["88", true]);
  expect(wide).toEqual(["448", true]);
  expect(lone).toBe(0);
});

test("dots, the arc of an open side and what is cut to nothing look as on the page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { svg, seen } = await page.evaluate(async () => {
    const own = document.body.appendChild(document.createElement("div"));
    own.style.width = "40px";
    own.innerHTML = `
      <div style="width:20px;height:20px;background:radial-gradient(circle,rgb(255,0,0) 3px,transparent 3px) 0 0/10px 10px"></div>
      <div style="box-sizing:border-box;width:40px;height:40px;border:4px solid rgb(0,0,255);border-left:0;border-radius:0 40px 40px 0/0 20px 20px 0"></div>
      <div style="height:0;overflow:hidden">Cut</div>`;
    const svg = window.chartToSvg(own, { background: "transparent", include: [] });
    const at = await window.coloursIn(svg);
    return {
      svg,
      seen: {
        dots: [at(5, 5), at(15, 15)],
        between: at(10, 10),
        corner: at(38, 22),
        arc: at(38, 40),
        open: at(1, 40),
      },
    };
  });
  const [red, blue, nothing] = ["255 0 0 255", "0 0 255 255", "0 0 0 0"];
  expect(seen).toEqual({
    dots: [red, red],
    between: nothing,
    corner: nothing,
    arc: blue,
    open: nothing,
  });
  expect(svg).not.toContain("Cut");
});

test("a picture in a right-to-left page keeps its words in their places", async ({ page }) => {
  await open(page);
  const inset = await page.evaluate(() => {
    const own = document.body.appendChild(document.createElement("div"));
    own.style.width = "200px";
    own.innerHTML = '<p style="margin:0">Words</p>';
    const there = document.body.appendChild(document.createElement("div"));
    there.dir = "rtl";
    there.innerHTML = window.chartToSvg(own, { include: [] });
    const [picture, words] = ["svg", "text"].map((name) =>
      there.querySelector(name)?.getBoundingClientRect(),
    );
    return (words?.left ?? 0) - (picture?.left ?? 0);
  });
  // The room around the drawing, and not the width of the word to the left of it.
  expect(inset).toBeGreaterThan(20);
  expect(inset).toBeLessThan(28);
});

test("a ring's dashes begin where they do on the page, and an edge that shows only while scrolling stays out", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(async () => {
    const own = document.body.appendChild(document.createElement("div"));
    own.style.width = "40px";
    // The first quarter from the top on, and a strip that is there but can't be seen.
    own.innerHTML = `
      <style>.edge::after{content:"";position:absolute;left:0;top:0;width:40px;height:20px;background:rgb(255,0,0);opacity:0}</style>
      <svg viewBox="0 0 40 40" style="display:block;width:40px;height:40px">
        <circle cx="20" cy="20" r="16" fill="none" stroke="rgb(0,0,255)" stroke-width="8" stroke-dasharray="25.13 100" transform="rotate(-90 20 20)"/>
      </svg>
      <div class="edge" style="position:relative;height:20px;background:rgb(0,255,0)"></div>`;
    const at = await window.coloursIn(
      window.chartToSvg(own, { background: "transparent", include: [] }),
    );
    return {
      quarters: [at(31, 9), at(31, 31), at(9, 31), at(9, 9)],
      strip: at(20, 50),
    };
  });
  const nothing = "0 0 0 0";
  expect(seen).toEqual({
    quarters: ["0 0 255 255", nothing, nothing, nothing],
    strip: "0 255 0 255",
  });
});

test("a row whose button stays out keeps its words under those of the others", async ({ page }) => {
  await open(page);
  const places = await page.evaluate(() => {
    const own = document.body.appendChild(document.createElement("div"));
    own.innerHTML = `
      <button data-slot="chart-toggle" style="display:block;height:100px">Pause</button>
      <div role="row" style="display:flex"><button data-slot="tree-toggle" style="width:24px;padding:0">x</button><span>Open</span></div>
      <div role="row" style="display:flex"><span style="width:24px"></span><span>Leaf</span></div>`;
    const svg = window.chartToSvg(own, { include: [] });
    return [...svg.matchAll(/<text x="([\d.]+)"[^>]*>(\w+)<|<svg [^>]*height="(\d+)"/g)].map(
      ([, x, word, height]) => (word ? [word, x] : Number(height) < 140),
    );
  });
  const [low, open_, leaf] = places as [boolean, string[], string[]];
  // A button above the chart leaves no gap.
  expect(low).toBe(true);
  expect([open_[0], leaf[0]]).toEqual(["Open", "Leaf"]);
  expect(open_[1]).toBe(leaf[1]);
});

test("from right to left, a colon stays behind its word and a dash before its line", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(async () => {
    const own = document.body.appendChild(document.createElement("div"));
    own.dir = "rtl";
    own.style.cssText = "width:200px;font:16px/20px sans-serif";
    own.innerHTML = `
      <style>.dash::before{content:"";width:20px;height:4px;margin-top:8px;flex-shrink:0;background:rgb(0,0,255)}</style>
      <p style="margin:0"><b>From:</b> Browser</p>
      <p style="margin:0">Alone:</p>
      <div class="dash" style="display:flex;gap:10px;height:40px"><span style="width:20px"></span></div>`;
    const svg = window.chartToSvg(own, { background: "transparent", include: [] });
    const at = await window.coloursIn(svg);
    const there = document.body.appendChild(document.createElement("div"));
    there.innerHTML = svg;
    const colons = [...there.querySelectorAll("text")].flatMap((text) => {
      const words = text.textContent ?? "";
      if (!words.endsWith(":")) return [];
      const [first, last] = [0, words.length - 1].map((i) => text.getExtentOfChar(i).x);
      return [[words, (last ?? 0) > (first ?? 0) ? "right" : "left"]];
    });
    const { width } = there.querySelector("svg")?.getBoundingClientRect() ?? { width: 0 };
    return { colons, dash: [at(width - 58, 50), at(width - 58, 60), at(10, 50)] };
  });
  // The second one has no words after it, and stands on the left on the page too.
  expect(seen.colons).toEqual([
    ["From:", "right"],
    ["Alone:", "left"],
  ]);
  expect(seen.dash).toEqual(["0 0 255 255", "0 0 0 0", "0 0 0 0"]);
});

test("a gauge, which is no figure, has its name on top too, unless the drawing says it", async ({
  page,
}) => {
  await open(page);
  const names = await page.evaluate(() =>
    ["<p>70%</p>", "<p>70%</p><p>Disk &amp; tape</p>"].map((inside) => {
      const own = document.body.appendChild(document.createElement("div"));
      own.setAttribute("aria-label", "Disk & tape");
      own.innerHTML = inside;
      return window.chartToSvg(own).match(/>Disk &amp; tape<\/text>/g)?.length;
    }),
  );
  expect(names).toEqual([1, 1]);
});
