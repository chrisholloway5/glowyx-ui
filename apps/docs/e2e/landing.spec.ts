import { expect, type Locator, type Page, test } from "@playwright/test";
import axe from "axe-core";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";
import { themeVersion } from "../src/generated/theme-version";
import { counts } from "../src/lists/counts";
import { HOME_THEME_KEY } from "../src/site/home/home-script";
import { THEME_KEY } from "../src/site/theme/keys";

/** Presses Tab until `target` has focus, the way a keyboard user reaches it. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 100; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the control");
}

/** The share of an element that the window shows. */
const shown = (target: Locator) =>
  target.evaluate((el) => {
    const { top, height } = el.getBoundingClientRect();
    return Math.max(0, Math.min(innerHeight, top + height) - Math.max(0, top)) / height;
  });

const live = (page: Page) => page.locator(".home-show [data-live]");
/** A part further down, once somebody has come near it and it answers. */
async function reach(page: Page, part: "icons" | "words" | "themes") {
  const heading = { icons: "#icons", words: "#fonts", themes: "#themes" }[part];
  await page.locator(heading).scrollIntoViewIfNeeded();
  const box = page.locator(`[data-live=${part}]`);
  await expect(box).toBeAttached();
  await box.scrollIntoViewIfNeeded();
  return box;
}
/** One of the theme's variables, as the page has it now. */
const token = (page: Page, name: string) =>
  page.evaluate((of) => getComputedStyle(document.documentElement).getPropertyValue(of), name);
const lamp = (page: Page) => page.getByRole("slider", { name: "Brand hue" });
/** Puts the lamp at a hue the way the keyboard does, and waits until the page wears it. */
async function light(page: Page, hue: number) {
  const before = await token(page, "--primary");
  await lamp(page).focus();
  await page.keyboard.press(hue < 180 ? "Home" : "End");
  const from = hue < 180 ? 0 : 359;
  const steps = Math.abs(hue - from);
  const [big, small] = hue < 180 ? ["PageUp", "ArrowRight"] : ["PageDown", "ArrowLeft"];
  for (let at = 0; at < Math.floor(steps / 15); at += 1) await page.keyboard.press(big as string);
  for (let at = 0; at < steps % 15; at += 1) await page.keyboard.press(small as string);
  await expect(lamp(page)).toHaveAttribute("aria-valuetext", new RegExp(`^${hue} degrees`));
  await expect.poll(() => token(page, "--primary")).not.toBe(before);
}
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Texts that end past the window, but for what is hidden or scrolls in a box of its own. */
const cutOff = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const over: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.nodeValue?.trim() || !parent?.closest("header, main")) continue;
      if (parent.closest(".sr-only, code, noscript, [data-slot=line-chart], .home-row ul"))
        continue;
      // Hidden from the eye in this window alone: "max-md:sr-only".
      if (parent.clientWidth <= 1) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
      if (right > innerWidth + 0.5) over.push(node.nodeValue.trim());
    }
    return over;
  });

async function axeProblems(page: Page) {
  await page.evaluate(axe.source);
  return page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
    });
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target)}`);
  });
}

test.describe("first view", () => {
  test("says what this is, how to have it, and shows it at work and by eye", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText(
      `${counts.looks.toLocaleString("en-US")} React components and variants in your colour`,
    );
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    for (const part of [
      title,
      page.getByRole("link", { name: "Browse components" }),
      page.getByRole("button", { name: "Copy the npm command" }).first(),
      page.locator(".home-show"),
      page.locator(".home-numbers"),
      page.getByRole("heading", { name: "Find it by eye" }),
    ])
      expect(await shown(part)).toBe(1);
    // What there is more of is seen before anybody scrolls.
    for (const plate of await page.locator(".home-row").first().locator(".home-plate").all())
      expect(await shown(plate)).toBeGreaterThanOrEqual(0.5);
  });

  test("leads on to the list of components", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Browse components" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
  });

  test("opens the search for whoever knows the name", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "or find it by name" }).click();
    await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "or find it by name" })).toBeFocused();
  });

  withClipboard("puts the npm command on the clipboard and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await page.getByRole("button", { name: "Copy the npm command" }).first().click();
    await expect(page.getByRole("button", { name: "Copied the npm command" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npm install glowyx-ui");
  });
});

test("speaks the package manager that somebody uses", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "pnpm", exact: true }).click();
  await expect(page.locator(".home-acts code")).toHaveText("pnpm add glowyx-ui");
  await expect(page.getByText(/^pnpm dlx shadcn@latest add /)).toHaveCount(2);
});

test.describe("the form", () => {
  test("counts, orders and takes the order back, from the keyboard", async ({ page }) => {
    await page.goto("/");
    const form = live(page);
    await expect(form).toBeVisible();
    await tabTo(page, form.getByRole("textbox", { name: "Quantity" }));
    await page.keyboard.press("ArrowUp");
    await expect(form.getByText("72 of 120").or(form.getByText("69 of 120"))).toBeVisible();
    await tabTo(page, form.getByRole("radio", { name: "Standard, 5 working days" }));
    await page.keyboard.press("ArrowDown");
    await expect(form.getByRole("radio", { name: "Express, 2 working days" })).toBeChecked();
    await tabTo(page, form.getByRole("button", { name: "Place order" }));
    await page.keyboard.press("Enter");
    const cancel = form.getByRole("button", { name: "Cancel order" });
    await expect(cancel).toBeVisible();
    await expect(cancel).toBeFocused();
    await expect(page.getByText(/^Ordered 6\d mugs|^Ordered 60 mugs/)).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(form.getByText("Low stock")).toBeVisible();
  });

  test("takes the place of its drawing without moving anything", async ({ page }) => {
    await page.route(/\.js/, async (route) => {
      await new Promise((done) => setTimeout(done, 300));
      await route.continue();
    });
    await page.goto("/", { waitUntil: "commit" });
    const box = page.locator(".home-show");
    await expect(page.locator(".home-show [data-not-alive]")).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    const before = await box.boundingBox();
    await expect(live(page)).toBeVisible();
    expect(await box.boundingBox()).toEqual(before);
  });
});

test.describe("the lamp", () => {
  test("turns the whole page to another colour from the keyboard", async ({ page }) => {
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    const before = await token(page, "--primary");
    await tabTo(page, lamp(page));
    await expect(lamp(page)).toHaveAttribute("aria-valuetext", "265 degrees, cobalt");
    await page.keyboard.press("ArrowRight");
    await expect(lamp(page)).toHaveAttribute("aria-valuetext", /^266 degrees/);
    await page.keyboard.press("PageDown");
    await expect(lamp(page)).toHaveAttribute("aria-valuetext", /^251 degrees/);
    await expect.poll(() => token(page, "--primary")).not.toBe(before);
    // What is on the page wears it, and not only the variable.
    const wears = () =>
      page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.background = "var(--primary)";
        const order = [...document.querySelectorAll("[data-live=form] button")].find(
          ({ textContent }) => textContent === "Place order",
        );
        const [button, primary] = [order, probe].map(
          (el) => el && getComputedStyle(el).backgroundColor,
        );
        probe.remove();
        return button === primary;
      });
    await expect.poll(wears).toBe(true);
  });

  test("colours the first row of the wall, which is live", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const bars = page.locator("[data-live-piece=bars]");
    await expect(bars).toBeAttached();
    await light(page, 100);
    const worn = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--primary)";
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
    const colours = () =>
      bars.locator("*").evaluateAll((all) =>
        all.flatMap((el) => {
          const { backgroundColor, color, fill, stroke } = getComputedStyle(el);
          return [backgroundColor, color, fill, stroke];
        }),
      );
    await expect.poll(colours).toContain(worn);
  });

  test("moves the light at once, and dresses the page when the hand rests", async ({ page }) => {
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    const thumb = page.locator(".home-lamp [data-slot=slider-thumb]");
    const box = await thumb.boundingBox();
    if (!box) throw new Error("no thumb");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const before = { place: await token(page, "--t"), primary: await token(page, "--primary") };
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 90, y, { steps: 6 });
    expect(await token(page, "--t")).not.toBe(before.place);
    await expect.poll(() => token(page, "--primary")).not.toBe(before.primary);
    // By ear it says what became of the colour once it is chosen.
    const status = page.locator(".home-lamp [role=status]");
    await expect(status).toBeEmpty();
    await page.mouse.up();
    await expect(page.locator(".home-say")).toHaveText(/, hue \d+\./);
  });

  test("leaves under the header with the first view, and not over the buttons in it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    const thumb = page.locator(".home-lamp [data-slot=slider-thumb]");
    const onTop = () =>
      thumb.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        return hit?.closest("header") ? "header" : hit?.closest(".home-lamp") ? "lamp" : "page";
      });
    await expect.poll(onTop).toBe("lamp");
    // To where the first view ends in the middle of the header.
    await page.evaluate(() => {
      const [first, header] = [".home-top", "header"].map(
        (part) => document.querySelector(part)?.getBoundingClientRect() ?? new DOMRect(),
      );
      scrollBy({
        top: (first?.bottom ?? 0) - (header?.height ?? 0) / 2,
        behavior: "instant",
      });
    });
    await expect.poll(onTop).toBe("header");
  });

  test("says why a button has another shade than the colour chosen", async ({ page }) => {
    await page.goto("/");
    await light(page, 100);
    await expect(page.locator(".home-lamp [role=status]")).toHaveText(
      "Darker on buttons, for contrast.",
    );
    await expect(page.locator(".home-say")).toHaveText(
      "Yellow, hue 100. Darker on buttons, for contrast.",
    );
  });

  test("keeps the colour for the visit before anything is painted, on this page alone", async ({
    page,
  }) => {
    await page.goto("/");
    const own = await token(page, "--primary");
    await light(page, 100);
    const [place, yellow] = [await token(page, "--t"), await token(page, "--primary")];
    await page.addInitScript(() => {
      addEventListener("DOMContentLoaded", () => {
        const style = getComputedStyle(document.documentElement);
        Object.assign(window, {
          atFirst: [style.getPropertyValue("--t"), style.getPropertyValue("--primary")],
        });
      });
    });
    await page.reload();
    const atFirst = () => page.evaluate(() => (window as unknown as { atFirst: string[] }).atFirst);
    const [firstPlace, firstPrimary] = await atFirst();
    expect(Number(firstPlace)).toBeCloseTo(Number(place), 3);
    expect(firstPrimary).toBe(yellow);
    await expect(lamp(page)).toHaveAttribute("aria-valuetext", "100 degrees, yellow");
    // By a link inside the site, and by its address.
    await page.getByRole("link", { name: "Browse components" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
    expect(await token(page, "--primary")).toBe(own);
    await page.reload();
    expect(await token(page, "--primary")).toBe(own);
  });

  test("starts from the theme that the visitor has kept, and goes back to it", async ({ page }) => {
    const css = "html:root{--ring:teal}";
    const own = { id: "custom:c=0f766e", title: "Your theme", css, v: themeVersion };
    await page.addInitScript(([key, theme]) => localStorage.setItem(key, theme), [
      THEME_KEY,
      JSON.stringify(own),
    ] as const);
    await page.goto("/");
    await expect(lamp(page)).toHaveAttribute("aria-valuetext", /teal$/);
    expect(await token(page, "--ring")).toBe("teal");
    await light(page, 20);
    expect(await token(page, "--ring")).not.toBe("teal");
    const themes = await reach(page, "themes");
    await themes.getByRole("button", { name: "Back to your theme" }).click();
    await expect.poll(() => token(page, "--ring")).toBe("teal");
  });

  test("takes the colour and the corners along to the theme maker", async ({ page }) => {
    await page.goto("/");
    await light(page, 100);
    const yellow = await token(page, "--primary");
    const themes = await reach(page, "themes");
    await themes.getByRole("button", { name: "Square" }).click();
    for (const name of ["Make your own", "Theme maker"])
      await expect(page.getByRole("link", { name })).toHaveAttribute(
        "href",
        /\/theme\/\?c=[\da-f]{6}&r=0$/,
      );
    await page.getByRole("link", { name: "Make your own" }).click();
    await expect(page).toHaveURL(/\/theme\/\?c=/);
    await expect.poll(() => token(page, "--primary")).toBe(yellow);
  });

  test("lights the sections too, which are pages of their own", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await light(page, 100);
    const yellow = await token(page, "--primary");
    await page.locator("#whole-page").scrollIntoViewIfNeeded();
    const frame = page.locator(".home-screens iframe").first();
    await expect
      .poll(() =>
        frame.evaluate((el: HTMLIFrameElement) => {
          const root = el.contentDocument?.documentElement;
          return root && getComputedStyle(root).getPropertyValue("--primary");
        }),
      )
      .toBe(yellow);
    // A row at a time, however many there are.
    const frames = page.locator(".home-screens iframe");
    await expect(frames).toHaveCount(3);
    await expect(page.locator(".home-screens li").nth(1).locator("iframe")).toBeAttached();
  });

  test("goes when the page is scrolled past its first view", async ({ page }) => {
    await page.goto("/");
    await page.locator("#install").scrollIntoViewIfNeeded();
    expect(await shown(page.locator(".home-strip"))).toBe(0);
  });

  test("works without a storage, and logs nothing", async ({ page }) => {
    const said: string[] = [];
    page.on("console", (message) => message.type() === "error" && said.push(message.text()));
    page.on("pageerror", (error) => said.push(String(error)));
    await page.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"])
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException("blocked", "SecurityError");
          },
        });
    });
    await page.goto("/");
    await light(page, 100);
    const themes = await reach(page, "themes");
    await themes.getByRole("button", { name: "Square" }).click();
    await expect.poll(() => token(page, "--radius")).toBe("0rem");
    await page.getByRole("button", { name: "Pause motion" }).click();
    await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
    expect(said).toEqual([]);
  });
});

test.describe("the doors", () => {
  test("answers what icon somebody needs, by a job and by a word that is wrong", async ({
    page,
  }) => {
    await page.goto("/");
    const icons = await reach(page, "icons");
    const drawings = icons.getByRole("list", { name: "Icons" }).getByRole("link");
    await expect(drawings).toHaveCount(12);
    await icons.getByRole("searchbox", { name: "Icon" }).fill("delete");
    await expect(icons.getByRole("status")).toHaveText(/^\d+ icons? answers? “delete”\.$/);
    await expect(drawings.first()).toHaveAccessibleName("Trash");
    await expect(icons.getByRole("figure", { name: "Trash in five styles" })).toBeVisible();
    // Each of the five is a drawing of its own.
    const art = await icons.locator("figure svg").evaluateAll((all) => all.map((s) => s.innerHTML));
    expect(new Set(art).size).toBe(5);
    await icons.getByRole("searchbox", { name: "Icon" }).fill("qqqq");
    await expect(icons.getByRole("status")).toHaveText("No icon answers “qqqq”.");
    await drawings.first().click();
    await expect(page).toHaveURL(/\/docs\/icons\/\?icon=[a-z0-9-]+$/);
  });

  test("sets somebody's own words in four typefaces, and takes them along", async ({ page }) => {
    await page.goto("/");
    const words = await reach(page, "words");
    const lines = words.locator(".home-said");
    await expect(lines).toHaveCount(4);
    await expect(words.locator("[data-face=here]")).toHaveCount(4);
    const faces = await lines.evaluateAll((all) =>
      all.map((el) => getComputedStyle(el).fontFamily),
    );
    expect(new Set(faces).size).toBe(4);
    await words.getByRole("textbox", { name: "Your words" }).fill("Tea & toast");
    for (const line of await lines.all()) await expect(line).toHaveText("Tea & toast");
    await words.getByRole("link").first().click();
    await expect(page).toHaveURL(/\/docs\/fonts\/[a-z0-9-]+\/\?text=Tea%20%26%20toast$/);
  });

  test("puts a theme on this page with one click, and takes it off again", async ({ page }) => {
    await page.goto("/");
    const own = await token(page, "--primary");
    const themes = await reach(page, "themes");
    const tile = themes.getByRole("list", { name: "Themes" }).getByRole("button").first();
    const name = (await tile.textContent())?.replace(/^(Aa)+/, "") ?? "";
    await tile.click();
    await expect(themes.getByRole("status")).toHaveText(`This page now wears ${name}.`);
    await expect.poll(() => token(page, "--primary")).not.toBe(own);
    await themes.getByRole("button", { name: "Square" }).click();
    await expect.poll(() => token(page, "--radius")).toBe("0rem");
    await themes.getByRole("button", { name: "Back to cobalt" }).click();
    await expect.poll(() => token(page, "--primary")).toBe(own);
    // The button is gone, and the focus has a place.
    await expect(themes.getByRole("button", { name: "Round" })).toBeFocused();
    expect(await page.evaluate((key) => sessionStorage.getItem(key), HOME_THEME_KEY)).toBeNull();
  });

  test("fetches nothing for them before somebody comes near", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
    const early = asked.filter((path) =>
      /\/(icons|fonts|themes|search)\/.*\.(json|css)$/.test(path),
    );
    expect(early).toEqual([]);
  });
});

test("each number is that of the page it leads to", async ({ page }) => {
  await page.goto("/");
  const links = await page
    .locator(".home-numbers a")
    .evaluateAll((all) =>
      all.map((a) => [a.getAttribute("href") ?? "", a.querySelector("b")?.textContent ?? ""]),
    );
  expect(links.length).toBeGreaterThan(3);
  for (const [href = "", count = ""] of links) {
    await page.goto(href);
    await expect(
      page
        .locator("main")
        .getByText(new RegExp(`(^|\\D)${count}(\\D|$)`))
        .first(),
      `${href} says ${count}`,
    ).toBeAttached();
  }
});

test("Tab goes through the first view in the order it is read", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(live(page)).toBeVisible();
  const order = [
    lamp(page),
    page.getByRole("link", { name: "built to WCAG 2.2 AA" }),
    page.getByRole("link", { name: "Browse components" }),
    page.getByRole("button", { name: "Copy the npm command" }).first(),
    live(page).getByRole("textbox", { name: "Quantity" }),
    page.locator(".home-made-of a").first(),
    page.locator(".home-row a").first(),
  ];
  for (const [at, stop] of order.entries()) {
    // The guide it leads to may not be written yet.
    if ((await stop.count()) === 0) continue;
    await tabTo(page, stop);
    if (at > 0) await expect(stop).toBeInViewport({ ratio: 1 });
  }
});

test.describe("motion", () => {
  const running = (page: Page) =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === "running").length,
    );

  test("stops with a button, and goes on with the same one", async ({ page }) => {
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await expect.poll(() => running(page)).toBeGreaterThan(0);
    await tabTo(page, page.getByRole("button", { name: "Pause motion" }));
    await page.keyboard.press("Enter");
    await expect.poll(() => running(page)).toBe(0);
    const play = page.getByRole("button", { name: "Play motion" });
    await expect(play).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => running(page)).toBeGreaterThan(0);
  });

  test("isn't there for whoever asks for less, nor is its button", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await expect.poll(() => running(page)).toBe(0);
    await expect(page.getByRole("button", { name: "Pause motion" })).toBeHidden();
  });
});

test.describe("every window", () => {
  for (const width of [305, 320, 375, 480, 640, 768, 960, 1280, 1920]) {
    test(`holds the page at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(live(page)).toBeAttached();
      expect(await sideways(page)).toBe(0);
      expect(await cutOff(page)).toEqual([]);
    });
  }

  for (const [setting, css] of [
    ["twice the text size", "html { font-size: 200% }"],
    [
      "wide text spacing",
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
    ],
  ] as const) {
    for (const width of [320, 768, 1280]) {
      test(`shows all its text at ${width}px with ${setting}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/");
        await page.addStyleTag({ content: css });
        await page.locator(".home-show").scrollIntoViewIfNeeded();
        await expect(live(page)).toBeAttached();
        expect(await cutOff(page)).toEqual([]);
        expect(await sideways(page)).toBe(0);
      });
    }
  }
});

test("a phone pushes a row of the wall along, and the page stays where it is", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const row = page.locator(".home-row").nth(1);
  const [first, last] = [row.locator(".home-piece a").first(), row.locator(".home-piece a").last()];
  await row.scrollIntoViewIfNeeded();
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(last).not.toBeInViewport();
  // The third looks in, so that one sees there is more.
  const third = await row.locator(".home-piece").nth(2).boundingBox();
  expect(third?.x).toBeLessThan(375 - 16);
  await last.focus();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await sideways(page)).toBe(0);
});

test("a command stops short of its Copy button at every width", async ({ page }) => {
  await page.goto("/");
  const command = page.locator("#install code", { hasText: "npx" }).first();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [text, copy] = [
      await command.boundingBox(),
      await command.locator("..").getByRole("button").boundingBox(),
    ];
    if (!text || !copy) throw new Error("no command or no Copy button");
    expect(text.x + text.width).toBeLessThanOrEqual(copy.x);
  }
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("has every word, link and command, and nothing that can't work", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".home-made-of noscript p")).toBeVisible();
    await expect(page.getByText("npm install glowyx-ui").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Copy / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause motion" })).toHaveCount(0);
    await expect(page.locator(".home-piece a").first()).toBeVisible();
    // The light still hangs from its strip, and what would move it is gone with the fields.
    await expect(page.locator(".home-strip")).toBeVisible();
    for (const part of await page.locator("main [data-needs-script]").all())
      await expect(part).toBeHidden();
    // What the doors show is drawn, and leads on.
    await expect(page.locator(".home-icons a")).toHaveCount(12);
    await expect(page.locator(".home-said")).toHaveCount(4);
    // In the typefaces it speaks of: their files come without script too.
    await page.locator(".home-said").first().scrollIntoViewIfNeeded();
    for (const face of ["Fraunces", "Unbounded", "Caveat", "Doto"])
      await expect
        .poll(() =>
          page.evaluate(
            (name) =>
              [...document.fonts].some(
                ({ family, status }) => status === "loaded" && family.includes(name),
              ),
            face,
          ),
        )
        .toBe(true);
  });
});

test.describe("forced colours", () => {
  test.use({ forcedColors: "active" });

  test("shows what is chosen, and leaves the light out", async ({ page }) => {
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await expect(page.locator(".home-pool")).toBeHidden();
    const themes = await reach(page, "themes");
    const look = (name: string) =>
      themes.getByRole("button", { name }).evaluate((el) => {
        const { borderColor, backgroundColor, color, outlineColor, outlineStyle } =
          getComputedStyle(el);
        return [borderColor, backgroundColor, color, outlineColor, outlineStyle].join(" ");
      });
    expect(await look("Round")).not.toBe(await look("Square"));
    expect(await sideways(page)).toBe(0);
  });
});

test("is grey in Wireframe, where a lamp of colours has nothing to light", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /wireframe/i }).click();
  await expect(page.locator(".home-lamp")).toBeHidden();
  await expect(page.locator(".home-pool")).toBeHidden();
  const themes = await reach(page, "themes");
  await expect(themes.getByText("Wireframe is on")).toBeVisible();
});

test("prints the words and the links, without the lamp and the controls", async ({ page }) => {
  await page.setViewportSize({ width: 718, height: 1000 });
  await page.goto("/");
  await expect(live(page)).toBeAttached();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".home-lamp")).toBeHidden();
  await expect(page.locator(".home-pool")).toBeHidden();
  for (const part of await page.locator("main [data-needs-script]").all())
    await expect(part).toBeHidden();
  await expect(page.getByRole("heading", { name: "Find it by eye" })).toBeVisible();
  await expect(page.getByText("npm install glowyx-ui").first()).toBeVisible();
  expect(await sideways(page)).toBe(0);
});

test.describe("axe", () => {
  for (const [name, width, scheme, hue] of [
    ["light", 1280, "light"],
    ["dark", 1280, "dark"],
    ["a phone", 320, "light"],
    ["a tablet, dark", 768, "dark"],
    ["yellow light", 1280, "light", 90],
    ["green light, dark", 1280, "dark", 110],
  ] as const) {
    test(`finds nothing, ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(live(page)).toBeAttached();
      if (hue) await light(page, hue);
      for (const part of ["icons", "words", "themes"] as const) await reach(page, part);
      expect(await axeProblems(page)).toEqual([]);
    });
  }
});
