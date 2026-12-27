/** What Documentation promises beyond what every template does. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { repo } from "../../../../scripts/items/load.ts";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { name, newest, url, versions } from "../../../../templates/docs-site/content/product.ts";
import { words } from "../../../../templates/docs-site/content/words.ts";
import { type Entry, search } from "../../../../templates/docs-site/lib/search.ts";
import { test as withClipboard } from "../clipboard.ts";
import { needsBuild, openTemplate, pagesOfTemplate } from "./page.ts";

const id = "docs-site";
const base = pathOf(id);
const open = (page: Page, show: string) => openTemplate(page, { id, show });
const handbook = join(repo, folderOf(id), "content/handbook");
const older = versions[1].id;

/** The files of a version, as the addresses that they should have, in the order of their numbers. */
const filesOf = (version: string) =>
  readdirSync(join(handbook, version))
    .sort()
    .flatMap((chapter) =>
      readdirSync(join(handbook, version, chapter))
        .sort()
        .map((file) => ({
          file: join(handbook, version, chapter, file),
          path: `${chapter.replace(/^\d+-/, "")}/${file.replace(/^\d+-|\.md$/g, "")}`,
        })),
    );

const indexOf = (version: string): Entry[] =>
  JSON.parse(readFileSync(join(SITE, base, "search", `${version}.json`), "utf8"));

/** The files of the template in which a word stands, but for its sheets, its readme and what comments say. */
const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => !path.endsWith(".md"))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

const palette = (page: Page) => page.getByRole("dialog", { name: words.search });
const results = (page: Page) => palette(page).getByRole("option");
async function openSearch(page: Page) {
  await page.keyboard.press("ControlOrMeta+k");
  await expect(results(page).first()).toBeVisible();
}

test("has its name and its address in one file, but for the code of the sample", () => {
  expect(filesWith(name)).toEqual(["content/product.ts"]);
  expect(filesWith(new URL(url).host)).toEqual(["content/product.ts"]);
});

test("makes a page of every Markdown file, in the tree of its folders", async ({ page }) => {
  needsBuild(id);
  const sheets = pagesOfTemplate(id).filter((path) => path.startsWith("/docs/"));
  const expected = versions.flatMap(({ id: version }) =>
    filesOf(version).map(
      ({ path }) => `/docs/${version === newest.id ? "" : `${version}/`}${path}/`,
    ),
  );
  expect(sheets).toEqual([...expected].sort());

  await open(page, "/docs/start/first-plot/");
  const tree = page.getByRole("navigation", { name: words.handbook });
  const links = await tree
    .getByRole("link")
    .evaluateAll((all) => all.map((link) => link.getAttribute("href")));
  expect(links).toEqual(filesOf(newest.id).map(({ path }) => `${base}/docs/${path}`));
  await expect(tree.locator("[aria-current=page]")).toHaveText(/First plot$/);
});

test("leads through all sheets with the link to the next one", async ({ page }) => {
  await open(page, "/docs/start/first-plot/");
  for (const { path } of filesOf(newest.id).slice(1)) {
    await page.locator("[data-slot=next-link]").click();
    await expect(page).toHaveURL(new RegExp(`/docs/${path}/?$`));
  }
  await expect(page.locator("[data-slot=next-link]")).toHaveCount(0);
  await page.locator("[data-slot=previous-link]").click();
  await expect(page).toHaveURL(new RegExp(`/docs/${filesOf(newest.id).at(-2)?.path}/?$`));
});

test("keeps the sheet when somebody changes the version", async ({ page }) => {
  await open(page, "/docs/guides/more-than-one-pen/");
  const menu = page.getByRole("button", { name: words.chooseVersion });
  await menu.click();
  await page.getByRole("menuitem", { name: versions[1].name }).click();
  await expect(page).toHaveURL(new RegExp(`/docs/${older}/guides/more-than-one-pen/?$`));
  await expect(page.locator("main")).toContainText(words.older(versions[1].name));

  // Its note leads back to the same sheet of today.
  await page.getByRole("link", { name: words.newer(newest.name) }).click();
  await expect(page).toHaveURL(/\/docs\/guides\/more-than-one-pen\/?$/);

  // A sheet that the older version hasn't got: the menu says so before anybody goes there.
  await open(page, "/docs/guides/fill-an-area/");
  await menu.click();
  const item = page.getByRole("menuitem", { name: versions[1].name });
  await expect(item).toContainText(words.notInVersion("First plot"));
  await item.click();
  await expect(page).toHaveURL(new RegExp(`/docs/${older}/start/first-plot/?$`));
});

test("has a plain copy of every sheet, with all of its text", async ({ page }) => {
  needsBuild(id);
  for (const { id: version } of versions) {
    for (const { file, path } of filesOf(version)) {
      const copy = readFileSync(join(SITE, base, "text", version, `${path}.md`), "utf8");
      const [, own = ""] = /^---\n[\s\S]*?\n---\n([\s\S]*)$/.exec(readFileSync(file, "utf8")) ?? [];
      expect(copy, path).toMatch(/^# .+/);
      for (const line of own.split("\n").filter((line) => line && !/\]\(/.test(line))) {
        expect(copy, `${version}/${path}`).toContain(line);
      }
      // Links in it lead somewhere without the site around them.
      expect(copy, `${version}/${path}`).not.toMatch(/\]\((?!https?:|#|mailto:)/);
    }
  }
  await open(page, "/docs/reference/commands/");
  await expect(page.getByRole("link", { name: words.plainTextLink })).toHaveAttribute(
    "href",
    `${base}/text/${newest.id}/reference/commands.md`,
  );
});

test("has the words of every sheet in its index, in the order of the handbook", () => {
  needsBuild(id);
  for (const { id: version } of versions) {
    const index = indexOf(version);
    const sheets = index.filter(({ heading }) => !heading).map(({ href }) => href);
    const folder = version === newest.id ? "" : `${version}/`;
    expect(sheets).toEqual(filesOf(version).map(({ path }) => `${base}/docs/${folder}${path}`));
    // Every part leads to a heading that is there.
    for (const { href } of index) {
      const [path = "", anchor] = href.split("#");
      const html = readFileSync(join(SITE, path, "index.html"), "utf8");
      if (anchor) expect(html, href).toContain(`id="${decodeURIComponent(anchor)}"`);
    }
  }
});

test("finds the start of a word, several words in any order, and a word with a mistake", () => {
  needsBuild(id);
  const index = indexOf(newest.id);
  const first = (query: string) => {
    const { entries, guessed } = search(index, query);
    return { found: entries[0] && [entries[0].title, entries[0].heading].join("/"), guessed };
  };
  expect(first("commands")).toEqual({ found: "Commands/", guessed: false });
  expect(first("coord").found).toMatch(/^Paper and coordinates/);
  expect(first("gap choose").found).toBe("Fill an area/Choose the gap");
  // What says a word most comes before what says it once.
  const titles = search(index, "crosses").entries.map(({ title }) => title);
  expect(titles.slice(0, 2).sort()).toEqual(["More than one pen", "Plotter"]);
  expect(first("--quiet").found).toBe("Commands/In a script");
  for (const slip of ["mragin", "margn", "marrgin", "margim"]) {
    expect(first(slip), slip).toEqual({ found: first("margin").found, guessed: true });
  }
  expect(search(index, "xylophone").entries).toEqual([]);
  expect(search(index, "   ").entries).toEqual([]);
});

test("asks for the search only when somebody wants it, and opens what it finds", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await open(page, "/docs/start/first-plot/");
  expect(asked.filter((path) => path.includes("/search/"))).toEqual([]);
  await openSearch(page);
  expect(asked.filter((path) => path.includes("/search/"))).toEqual([
    `${base}/search/${newest.id}.json`,
  ]);
  // Before anybody types it lists all sheets.
  await expect(results(page)).toHaveCount(filesOf(newest.id).length);

  // With the keyboard alone.
  await page.keyboard.type("curves");
  await expect(results(page).first()).toContainText("Plot an SVG file / Curves");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/guides\/plot-an-svg-file\/?#curves$/);
  await expect(palette(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: "Curves" })).toBeInViewport();

  // And with the pointer, from the field at the top.
  await page.getByRole("button", { name: words.search }).click();
  await page.keyboard.type("mragin");
  await expect(palette(page)).toContainText(words.searchGuessed("margin"));
  await results(page).filter({ hasText: "The margin" }).first().click();
  await expect(page).toHaveURL(/\/docs\/start\/paper-and-coordinates\/?#the-margin$/);
  await expect(palette(page)).toBeHidden();
});

test("looks in the version that somebody reads", async ({ page }) => {
  await open(page, `/docs/${older}/start/first-plot/`);
  await openSearch(page);
  await expect(results(page)).toHaveCount(filesOf(older).length);
  await expect(results(page).first()).toHaveAttribute(
    "href",
    `${base}/docs/${older}/start/first-plot`,
  );
});

test("says when the search can't be loaded, and finds it at the next try", async ({ page }) => {
  await open(page, "/docs/start/first-plot/");
  let isOff = true;
  await page.route(/\/search\/\d+\.json$/, (route) => (isOff ? route.abort() : route.fallback()));
  await page.keyboard.press("ControlOrMeta+k");
  await expect(palette(page)).toContainText(words.searchFailed);
  isOff = false;
  await page.keyboard.press("Escape");
  await openSearch(page);
});

test("draws the line beside the contents as far as somebody has read, and leaves it there", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await open(page, "/docs/reference/sheet/");
  const contents = page.getByRole("navigation", { name: words.contents });
  const ink = contents.locator("li > svg > path").nth(1);
  const nib = contents.locator("li > svg > g");
  const drawn = () =>
    ink.evaluate((path) => Number.parseFloat(getComputedStyle(path).strokeDasharray));
  const heightOf = async (part: Locator) => (await part.boundingBox())?.y ?? 0;
  await expect(nib).toBeVisible();
  const start = { ink: await drawn(), nib: await heightOf(nib) };

  const heading = page.getByRole("heading", { name: "text", exact: true });
  await heading.evaluate((it) => it.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(contents.locator("[aria-current]")).toHaveText("text");
  await expect.poll(drawn).toBeGreaterThan(start.ink + 60);
  // The nib stands at the heading that is being read.
  const entry = contents.getByRole("link", { name: "text", exact: true });
  await expect
    .poll(async () => Math.abs((await heightOf(nib)) - (await heightOf(entry))))
    .toBeLessThan(30);
  const far = { ink: await drawn(), nib: await heightOf(nib) };

  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => heightOf(nib)).toBeLessThan(far.nib - 60);
  expect(await drawn()).toBeCloseTo(far.ink, 0);

  // At the end of the sheet the line is whole.
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }));
  const whole = await ink.evaluate((path: SVGPathElement) => path.getTotalLength());
  await expect.poll(drawn).toBeCloseTo(whole, 0);
});

test("stops a link to a heading below all that sticks to the top, with scripts and without", async ({
  page,
  browser,
}) => {
  /** How far the heading stands below the lowest bar at the top of the window. */
  const below = (on: Page) =>
    on.evaluate(() => {
      const bars = document.querySelectorAll(
        "[data-slot=navbar], [data-slot=table-of-contents]:has([data-slot=table-of-contents-trigger])",
      );
      const ends = [...bars]
        .map((bar) => bar.getBoundingClientRect())
        .filter(({ top, height }) => height > 0 && height < 100 && top < 100)
        .map(({ bottom }) => bottom);
      const heading = document.getElementById("text") as HTMLElement;
      return heading.getBoundingClientRect().top - Math.max(...ends);
    });
  const context = await browser.newContext({ javaScriptEnabled: false });
  const quiet = await context.newPage();
  for (const width of [390, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "/docs/reference/sheet/#text");
    await expect.poll(() => below(page), `at ${width}`).toBeGreaterThan(6);
    expect(await below(page), `at ${width}`).toBeLessThan(30);

    await quiet.setViewportSize({ width, height: 800 });
    await openTemplate(quiet, { id, show: "/docs/reference/sheet/#text" }, { scripts: false });
    expect(await below(quiet), `at ${width} without scripts`).toBeGreaterThan(6);
  }
  await context.close();
});

test("shows nothing without scripts that needs one, and leads to every sheet all the same", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openTemplate(page, { id, show: "/docs/guides/fill-an-area/" }, { scripts: false });
    await expect(page.locator("[data-slot=navbar] button:visible")).toHaveCount(0);
    await page.getByRole("link", { name: words.menu }).click();
    await expect(page).toHaveURL(/\/#contents$/);
    const inside = await page
      .locator("main a:visible")
      .evaluateAll((all) => all.map((link) => link.getAttribute("href")));
    const first = filesOf(older)[0]?.path;
    const expected = [...filesOf(newest.id).map(({ path }) => path), `${older}/${first}`];
    expect(inside).toEqual(expect.arrayContaining(expected.map((path) => `${base}/docs/${path}`)));
  }
  await context.close();
});

test("names the key of the search as the reader's machine calls it", async ({ browser }) => {
  for (const [userAgent, platform, keys] of [
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", "⌘ K"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Win32", "Ctrl K"],
  ] as const) {
    const context = await browser.newContext({ userAgent });
    await context.addInitScript((platform) => {
      Object.defineProperty(navigator, "platform", { get: () => platform });
      Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
    }, platform);
    const page = await context.newPage();
    await open(page, "/");
    await expect(page.locator("[data-slot=navbar] kbd")).toHaveText(keys);
    await context.close();
  }
});

test("draws the line of the pen beside the words on a page from right to left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await open(page, "/docs/guides/fill-an-area/");
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  const contents = page.getByRole("navigation", { name: words.contents });
  const [line, entry] = [contents.locator("li > svg > path").first(), contents.getByRole("link")];
  await expect
    .poll(async () => {
      const [a, b] = [await line.boundingBox(), await entry.first().boundingBox()];
      return a && b ? a.x - b.x - b.width : Number.NaN;
    })
    .toBeGreaterThan(0);
  // "4 mm, 45°" would be read as "mm, 45° 4".
  await expect(page.locator(".drawing ~ span bdi").first()).toHaveText("4 mm, 45°");
});

test("leaves the text of a sheet its room beside both lists where letters are twice as large", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/docs/guides/fill-an-area/");
  // As a browser does it that enlarges text alone: the page's limits of width stay as they were.
  await page.addStyleTag({ content: "html{font-size:200%!important}" });
  const { width = 0 } = (await page.locator("main").boundingBox()) ?? {};
  expect(width).toBeGreaterThan(560);
});

test("changes the language of all code at once, and has it on the next sheet and tomorrow", async ({
  page,
}) => {
  await open(page, "/docs/start/first-plot/");
  const tabs = page.getByRole("tab", { name: "Python", selected: true });
  await page.getByRole("tab", { name: "Python" }).nth(1).click();
  await expect(tabs).toHaveCount(await page.getByRole("tab", { name: "Python" }).count());
  await expect(page.locator("main")).toContainText("pip install");
  await expect(page.getByText("npm install nibfarer", { exact: true })).toBeHidden();
  await open(page, "/docs/reference/sheet/");
  await expect(tabs).toHaveCount(await page.getByRole("tab", { name: "Python" }).count());
});

withClipboard(
  "copies code as it stands in the file, without the numbers of its lines",
  async ({ page, context, browserName }) => {
    withClipboard.skip(
      browserName !== "chromium",
      "Only Chromium lets a test read what was copied.",
    );
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/docs/reference/settings/");
    await page.getByRole("button", { name: /copy/i }).first().click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const [, code] = /```json[^\n]*\n([\s\S]*?)\n```/.exec(
      readFileSync(filesOf(newest.id).at(-1)?.file ?? "", "utf8"),
    ) as RegExpExecArray;
    expect(copied.replaceAll("\r", "").trim()).toBe(code);
  },
);

test("asks whether a sheet helped, says that nothing is sent, and says when it didn't get through", async ({
  page,
}) => {
  await open(page, "/docs/start/first-plot/");
  const block = page.locator("main footer");
  // Its code comes when somebody has nearly read to the end.
  await expect(block.getByRole("radio")).toHaveCount(0);
  await block.scrollIntoViewIfNeeded();
  await block.getByRole("radio").first().click();
  await expect(block).toContainText("nothing was sent");

  await open(page, "/docs/start/which-machines-work/");
  await block.scrollIntoViewIfNeeded();
  await block.getByRole("radio").nth(1).click();
  const field = block.getByRole("textbox", { name: words.missing });
  await field.fill("offline");
  await block.getByRole("button", { name: /send/i }).click();
  await expect(block.getByRole("alert")).toBeVisible();
  // What somebody wrote is still there.
  await expect(field).toHaveValue("offline");
});

test("guesses the sheet behind a wrong address, in the version that it names", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await open(page, "/changelog/");
  const main = page.locator("main");
  // As a server does it that has only files: the page of all wrong addresses, under the one that was asked for.
  const ask = async (path: string) => {
    await page.route(`**${path}`, async (route) => {
      const body = readFileSync(join(SITE, base, "404.html"), "utf8");
      await route.fulfill({ status: 404, contentType: "text/html; charset=utf-8", body });
    });
    await page.goto(new URL(`${base}${path}`, page.url()).href);
    const guesses = main.getByRole("heading", { name: "Did you mean" }).locator("..");
    return guesses.getByRole("link").first();
  };
  const guess = await ask("/docs/guides/plot-a-svg-file/");
  await expect(guess).toHaveAttribute("href", `${base}/docs/guides/plot-an-svg-file`);
  const old = await ask(`/docs/${older}/reference/plotte/`);
  await expect(old).toContainText(`Plotter (${versions[1].name})`);
  await old.click();
  await expect(page).toHaveURL(new RegExp(`/docs/${older}/reference/plotter/?$`));

  // An address that was cut short is no mistake: it leads to the first sheet below it.
  for (const [folder, first] of [
    ["/docs/", "start/first-plot"],
    ["/docs/guides/", "guides/plot-an-svg-file"],
    [`/docs/${older}/reference/`, `${older}/reference/sheet`],
  ] as const) {
    await ask(folder);
    const begins = main.getByText(words.folder);
    await expect(begins.getByRole("link")).toHaveAttribute("href", `${base}/docs/${first}`);
  }
  expect(errors).toEqual([]);
});

test("plots the drawing of the first page once, and has it from the start without motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "/");
  const line = page.locator(".plotted");
  const missing = () =>
    line.evaluate((path) => Number.parseFloat(getComputedStyle(path).strokeDashoffset));
  expect(await missing()).toBeGreaterThan(0.2);
  // With a line of a fixed width its dash would be measured in pixels, and the pen would draw in several places.
  await expect(line).toHaveCSS("vector-effect", "none");
  await expect.poll(missing, { timeout: 8000 }).toBe(0);
  const lasting = await line.evaluate((path) =>
    path.getAnimations().map((each) => Number(each.effect?.getComputedTiming().endTime)),
  );
  // Longer than five seconds would need a button that stops it.
  for (const time of lasting) expect(time).toBeLessThanOrEqual(5000);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  expect(await line.evaluate((path) => getComputedStyle(path).animationName)).toBe("none");
  await expect(page.locator(".plotted-tip")).toBeHidden();
});

test("prints a sheet without what is only for a screen, and with all of its text", async ({
  page,
}) => {
  await open(page, "/docs/guides/fill-an-area/");
  await page.emulateMedia({ media: "print" });
  for (const width of [794, 1280]) {
    await page.setViewportSize({ width, height: 1100 });
    const { width: used = 0 } = (await page.locator("main").boundingBox()) ?? {};
    expect(used).toBeGreaterThan(width * 0.9);
  }
  await expect(page.getByText(words.changed)).toBeVisible();
  for (const only of [
    page.getByRole("navigation", { name: words.handbook }),
    page.getByRole("button", { name: words.search }),
    page.locator("[data-slot=next-link]"),
    page.getByText(words.helpful),
  ]) {
    await expect(only).toBeHidden();
  }
});

test("reads slanted and strong words written with _, and a bare address, but no name with _ in it", async () => {
  test.skip(!existsSync(join(repo, "packages/ui/dist/index.js")), "The package isn't built.");
  const { readInline } = await import("../../../../templates/docs-site/lib/markdown.ts");
  const kinds = (text: string) => readInline(text).map(({ kind }) => kind);
  expect(kinds("_slanted_ and __strong__")).toEqual(["em", "text", "strong"]);
  expect(kinds("on_pen_change and ein _größer_es Wort")).toEqual(["text"]);
  expect(kinds("[on_pen_up](1-a.md)")).toEqual(["link"]);
  expect(readInline("<https://a.example/x_y_z>")).toEqual([
    {
      kind: "link",
      href: "https://a.example/x_y_z",
      inside: [{ kind: "text", text: "https://a.example/x_y_z" }],
    },
  ]);
});

test("stops the build at a mistake in a sheet, and says where it is", async () => {
  // It takes the ids of headings from the package.
  test.skip(!existsSync(join(repo, "packages/ui/dist/index.js")), "The package isn't built.");
  const { readMarkdown } = await import("../../../../templates/docs-site/lib/markdown.ts");
  const head = "---\ntitle: One\ndescription: Two\nchanged: 2026-01-01\n---\n\n";
  const cases: [string, RegExp][] = [
    ["```js\nconst a = 1;", /one\.md:7/],
    ["Text\n\n![](a.svg)", /one\.md:9/],
    ["```js colour=red\nx\n```", /one\.md:7.*colour/],
    ["Text\n\nA | B\n--|--\n1 | 2", /one\.md:9.*begins and ends/],
    ["Text\n\n| A | B\n|---|---\n| 1 | 2", /one\.md:9.*begins and ends/],
    ["Text\n\nA | B\n|---|---|\n| 1 | 2 |", /one\.md:9.*begins and ends/],
    ["Text\n\n| 1 | 2 |\n| 3 | 4 |", /one\.md:9.*begins with its head/],
    ["| A | B |\n|---|---|\n| 1 | 2 |\n| 3 | 4", /one\.md:10.*begins and ends/],
    ["A [word][a].\n\n[a]: https://a.example", /one\.md:9.*behind its words/],
  ];
  for (const [text, says] of cases) {
    expect(() => readMarkdown(head + text, "one.md"), text).toThrow(says);
  }
});

test("asks early for the typefaces of the text and of code, by the addresses that its styles have", () => {
  // Without that, a sheet moves by up to 0.19 on a phone when they come: lines with code break anew.
  const html = readFileSync(join(SITE, base, "docs/reference/commands/index.html"), "utf8");
  const early = [...html.matchAll(/<link rel="preload" href="([^"]+\.woff2)" as="font"/g)];
  const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)]
    .map(([, file = ""]) => readFileSync(join(SITE, file), "utf8"))
    .join("");
  expect(early).toHaveLength(2);
  for (const [, file = ""] of early) expect(styles).toContain(file.split("/").at(-1));
});
