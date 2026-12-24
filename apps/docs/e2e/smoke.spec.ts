import { expect, type Locator, type Page, test } from "@playwright/test";
import { blockDocs } from "../src/content/blocks";
import { componentDocs } from "../src/content/components";

const componentSlugs = componentDocs.map((doc) => doc.slug);

/** Presses Tab until `target` has focus, the way a keyboard user reaches it. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 100; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the control");
}

for (const path of [
  "/",
  "/docs/getting-started/",
  "/docs/components/",
  ...componentSlugs.map((slug) => `/docs/components/${slug}/`),
  ...blockDocs.flatMap(({ slug }) => [`/docs/blocks/${slug}/`, `/blocks/${slug}/`]),
]) {
  test(`${path} renders without console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    // A block page has two: its own, and the block's.
    await expect(page.locator("main h1").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(`${path} fits a 320px phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    const width = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth;
    });
    expect(width).toBeLessThanOrEqual(320);
  });
}

test("theme toggle switches and remembers dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

for (const mode of ["light", "dark"] as const) {
  test(`the home page shows the components in ${mode} mode, and links to the dashboard`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/");
    const picture = page.getByRole("img", { name: /^A pottery studio's page/ });
    await expect(picture).toHaveCount(1);
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveAttribute("src", new RegExp(`components-${mode}`));
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(1920);
    await expect(
      page.getByRole("heading", { name: `${componentDocs.length} components` }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Analytics dashboard" }).click();
    await expect(page.locator("main h1").first()).toHaveText("Analytics dashboard");
  });
}

for (const [setting, css] of [
  ["twice the text size", "html { font-size: 200% }"],
  [
    "wide text spacing",
    "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
  ],
] as const) {
  for (const width of [320, 360]) {
    test(`the home page's hero shows all its text at ${width}px with ${setting}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await page.addStyleTag({ content: css });
      const hero = page.locator("section", { has: page.locator("h1") });
      // The hero cuts off what reaches past it, so nothing scrolls into view.
      const ends = await hero.evaluate(async (section) => {
        await document.fonts.ready;
        return [...section.querySelectorAll("h1, p, a")].map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
          return { text: el.textContent, right: Math.max(right, el.getBoundingClientRect().right) };
        });
      });
      expect(ends).toHaveLength(4);
      for (const { text, right } of ends) expect(right, `${text}`).toBeLessThanOrEqual(width);
    });
  }
}

test("the home page's moving light and heading stop and go on with a button", async ({ page }) => {
  await page.goto("/");
  const states = () =>
    page.evaluate(() => document.getAnimations().map((animation) => animation.playState));
  await expect.poll(states).toEqual(Array(4).fill("running"));
  await tabTo(page, page.getByRole("button", { name: "Pause motion" }));
  await page.keyboard.press("Enter");
  await expect.poll(states).toEqual(Array(4).fill("paused"));
  // The same button, so the focus stays, under the name of what it does now.
  const resume = page.getByRole("button", { name: "Resume motion" });
  await expect(resume).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(states).toEqual(Array(4).fill("running"));
});

for (const [slug, examples] of [
  ["aurora", 1],
  ["gradient-text", 2],
] as const) {
  test(`every example of ${slug} has a button that stops it`, async ({ page }) => {
    await page.goto(`/docs/components/${slug}/`);
    const running = () =>
      page.evaluate(
        () => document.getAnimations().filter(({ playState }) => playState === "running").length,
      );
    const pause = page.getByRole("button", { name: "Pause motion" });
    await expect(pause).toHaveCount(examples);
    for (let left = examples; left > 0; left -= 1) {
      await pause.first().scrollIntoViewIfNeeded();
      await expect.poll(running).toBeGreaterThan(0);
      await pause.first().click();
      await expect(pause).toHaveCount(left - 1);
      await expect.poll(running).toBe(0);
    }
  });
}

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing moves on the home page, so no button offers to stop it", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.getByRole("button", { name: "Pause motion" })).toHaveCount(0);
  });
});

for (const width of [320, 340]) {
  test(`the site's name stays on one line at ${width}px, and the page fits`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const lines = await page.getByRole("link", { name: "Glowyx UI" }).evaluate(async (link) => {
      await document.fonts.ready;
      return (
        link.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(link).lineHeight)
      );
    });
    expect(lines).toBeCloseTo(1, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("Browse components leads to a list of every component, with what each one is", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Browse components" }).click();
  await expect(page).toHaveURL(/\/docs\/components\/$/);
  const items = page.locator("main li");
  await expect(items).toHaveCount(componentDocs.length + blockDocs.length);
  for (const { title, description } of [...componentDocs, ...blockDocs])
    await expect(
      items.filter({ has: page.getByRole("link", { name: title, exact: true }) }),
    ).toContainText(description);
});

for (const [from, title] of [
  ["/docs/", "Getting started"],
  ["/docs/blocks/", "Components"],
] as const) {
  test(`${from} leads to ${title}`, async ({ page }) => {
    await page.goto(from);
    await expect(page.locator("main h1")).toHaveText(title);
  });
}

for (const mode of ["light", "dark"] as const) {
  test(`a wrong address leads on to the docs, in the ${mode} theme chosen on the site`, async ({
    page,
    request,
  }) => {
    // GitHub Pages answers a wrong address with 404.html.
    const body = await (await request.get("/404.html")).text();
    await page.route("**/docs/components/buton/", (route) =>
      route.fulfill({ status: 404, contentType: "text/html; charset=utf-8", body }),
    );
    // The theme chosen on the site is the opposite of the system's.
    await page.emulateMedia({ colorScheme: mode === "light" ? "dark" : "light" });
    await page.addInitScript((theme) => localStorage.setItem("glowyx-theme", theme), mode);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/docs/components/buton/");
    await expect(page).toHaveTitle("Page not found | Glowyx UI");
    const main = page.locator("main#content");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    const colours = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "background: var(--background); color: var(--foreground)";
      document.body.append(probe);
      const of = (el: Element) => [
        getComputedStyle(el).backgroundColor,
        getComputedStyle(el).color,
      ];
      return { body: of(document.body), theme: of(probe) };
    });
    expect(colours.body).toEqual(colours.theme);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    expect(errors).toEqual([]);

    await expect(main.getByRole("link", { name: "Getting started" })).toHaveAttribute(
      "href",
      "/docs/getting-started/",
    );
    await main.getByRole("link", { name: "Components" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
    await expect(page.locator("main h1")).toHaveText("Components");
  });
}

for (const width of [390, 1440]) {
  test(`a long command stops short of its Copy button at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const command = page.locator("figure", { hasText: "npx shadcn@latest add" });
    const code = command.locator("pre");
    expect(await code.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
    const [text, copy] = [
      await code.boundingBox(),
      await command.getByRole("button", { name: "Copy" }).boundingBox(),
    ];
    if (!text || !copy) throw new Error("no command or no Copy button");
    expect(text.x + text.width).toBeLessThanOrEqual(copy.x);
  });
}

// GitHub Pages answers a wrong address with 404.html.
for (const path of ["/", "/docs/components/button/", "/404.html"]) {
  test(`${path} has the site's icon, and one for the home screen of a phone`, async ({
    page,
    request,
  }) => {
    await page.goto(path);
    for (const [rel, sizes, type] of [
      ["icon", "any", "image/svg+xml"],
      ["apple-touch-icon", "180x180", "image/png"],
    ] as const) {
      const link = page.locator(`link[rel="${rel}"]`);
      await expect(link).toHaveAttribute("sizes", sizes);
      const answer = await request.get(`${await link.getAttribute("href")}`);
      expect(answer.status()).toBe(200);
      expect(answer.headers()["content-type"]).toBe(type);
    }
  });
}

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/docs/getting-started/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await skip.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("serves the copy registry", async ({ request }) => {
  const res = await request.get("/r/button.json");
  expect(res.ok()).toBe(true);
  expect((await res.json()).name).toBe("button");
});

for (const slug of componentSlugs) {
  test(`/docs/components/${slug}/ shows a preview, install tabs and props`, async ({ page }) => {
    await page.goto(`/docs/components/${slug}/`);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Preview" }).first()).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("tab", { name: "CLI" })).toBeVisible();
    await expect(page.getByRole("table", { name: /props/i }).first()).toBeVisible();
  });
}

test("the sidebar lists every component page and marks the current one", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  const sidebar = page.getByRole("navigation", { name: "Docs" });
  for (const { title: name } of [...componentDocs, ...blockDocs]) {
    await expect(sidebar.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(sidebar.getByRole("link", { name: "Dialog", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("install tabs switch with the arrow keys", async ({ page }) => {
  await page.goto("/docs/components/button/");
  const tablist = page.getByRole("tablist", { name: "Installation" });
  await tablist.getByRole("tab", { name: "Package" }).click();
  await page.keyboard.press("ArrowRight");
  const cli = tablist.getByRole("tab", { name: "CLI" });
  await expect(cli).toBeFocused();
  await expect(cli).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "CLI" })).toContainText(
    "npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/button.json",
  );
  await page.keyboard.press("End");
  await expect(tablist.getByRole("tab", { name: "Manual" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tablist.getByRole("tab", { name: "Package" })).toBeFocused();
});

test("the code toggle shows an example's source", async ({ page }) => {
  await page.goto("/docs/components/button/");
  await page.getByRole("tab", { name: "Code" }).first().click();
  await expect(page.getByRole("tabpanel", { name: "Code" }).first()).toContainText(
    'from "glowyx-ui"',
  );
});

test("the Tabs example shows the panel of the tab you choose", async ({ page }) => {
  await page.goto("/docs/components/tabs/");
  await page.getByRole("tab", { name: "Activity" }).first().click();
  await expect(page.getByRole("tabpanel", { name: "Activity" })).toHaveText(
    "The last change was merged two hours ago.",
  );
});

test("the Accordion example opens a section and shows its answer", async ({ page }) => {
  await page.goto("/docs/components/accordion/");
  await page.getByRole("button", { name: "Is there a free plan?" }).first().click();
  await expect(page.getByText("The free plan covers one project.").first()).toBeVisible();
});

test("the Collapsible example shows its content when opened", async ({ page }) => {
  await page.goto("/docs/components/collapsible/");
  const trigger = page.getByRole("button", { name: "Show items" }).first();
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("listitem").filter({ hasText: /^Pen set$/ })).toBeVisible();
});

test("the Breadcrumbs example opens its collapsed pages in a menu", async ({ page }) => {
  await page.goto("/docs/components/breadcrumbs/");
  await page.getByRole("button", { name: "More pages" }).first().click();
  await expect(page.getByRole("menuitem", { name: "Getting started" })).toBeVisible();
});

test("the Pagination example moves to the page you press", async ({ page }) => {
  await page.goto("/docs/components/pagination/");
  await page.getByRole("button", { name: "6", exact: true }).click();
  await expect(page.getByRole("button", { name: "6", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("the sortable Table example sorts by a column", async ({ page }) => {
  await page.goto("/docs/components/table/");
  const table = page
    .getByRole("table")
    .filter({ has: page.getByRole("button", { name: "Amount" }) });
  await table.getByRole("button", { name: "Amount" }).click();
  await expect(table.getByRole("columnheader", { name: "Amount" })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
  await expect(table.getByRole("row").nth(1)).toContainText("$35.00");
});

test("Copy puts the code on the clipboard and says so", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/components/button/");
  const usage = page.locator("#usage").locator("..");
  await usage.getByRole("button", { name: "Copy" }).click();
  await expect(usage.getByRole("status")).toHaveText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('import { Button } from "glowyx-ui";');
});

test("the Dialog example opens and closes with the keyboard", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  const trigger = page.getByRole("button", { name: "Edit profile" }).first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Edit profile" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Drawer example opens from the right and Escape returns focus to its trigger", async ({
  page,
}) => {
  await page.goto("/docs/components/drawer/");
  const trigger = page.getByRole("button", { name: "Filters" }).first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveAttribute("data-swipe-direction", "right");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Popover example opens and Escape returns focus to its trigger", async ({ page }) => {
  await page.goto("/docs/components/popover/");
  const trigger = page.getByRole("button", { name: "Invite" }).first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const popover = page.getByRole("dialog", { name: "Invite people" });
  await expect(popover).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Tooltip example shows its tip on keyboard focus", async ({ page }) => {
  await page.goto("/docs/components/tooltip/");
  const trigger = page.getByRole("button", { name: "Add item" }).first();
  await trigger.focus();
  const tip = page.locator("[data-slot=tooltip-content]", { hasText: "Add item" });
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Preview Card example shows its card on keyboard focus and keeps focus on the link", async ({
  page,
}) => {
  await page.goto("/docs/components/preview-card/");
  const link = page.getByRole("link", { name: "Base UI" }).first();
  await link.focus();
  const card = page.locator("[data-slot=preview-card-content]");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Unstyled, accessible components");
  await expect(link).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(link).toBeFocused();
});

test("the Toast example shows a toast in the Notifications region", async ({ page }) => {
  await page.goto("/docs/components/toast/");
  await page.getByRole("button", { name: "Save changes" }).first().click();
  const region = page.getByRole("region", { name: "Notifications" });
  await expect(region.getByText("Changes saved")).toBeVisible();
  await expect(region.getByText("Your profile is up to date.")).toBeVisible();
});

test("the Menu example opens with the keyboard and returns focus on Escape", async ({ page }) => {
  await page.goto("/docs/components/menu/");
  const trigger = page.getByRole("button", { name: "Options" }).first();
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Edit/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Context Menu example opens on right-click", async ({ page }) => {
  await page.goto("/docs/components/context-menu/");
  await page.getByText("Q3 report.pdf").first().click({ button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("the Select example opens with the keyboard and closes with Escape", async ({ page }) => {
  await page.goto("/docs/components/select/");
  const trigger = page.getByRole("combobox", { name: "Fruit" }).first();
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the Form's Reset example clears the errors and leaves the focus on its button", async ({
  page,
}) => {
  await page.goto("/docs/components/form/");
  const form = page.getByRole("form", { name: "Invite" });
  const name = form.getByRole("textbox", { name: "Name" });
  const errors = form.locator("[data-slot=field-error]");
  const invite = form.getByRole("button", { name: "Invite" });
  await invite.click();
  await expect(errors).toHaveCount(1);
  await name.fill("Ada");
  await invite.click();
  await expect(errors).toHaveText("This person is in the team already.");

  const reset = form.getByRole("button", { name: "Reset" });
  await reset.press("Enter");
  await expect(errors).toHaveCount(0);
  await expect(name).toHaveValue("");
  await expect(reset).toBeFocused();

  // The server's error no longer holds the form back.
  await name.fill("Bob");
  await form.getByRole("textbox", { name: "Email" }).fill("bob@example.com");
  await invite.click();
  await expect(form.getByRole("status")).toHaveText("bob@example.com is invited.");
});

test("the Combobox example filters as you type and closes with Escape", async ({ page }) => {
  await page.goto("/docs/components/combobox/");
  const input = page.getByRole("combobox", { name: "Fruit" }).first();
  await input.fill("ap");
  await expect(page.getByRole("option")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
});

test("the Combobox's empty message stays rendered while options show", async ({ page }) => {
  await page.goto("/docs/components/combobox/");
  await page.getByRole("combobox", { name: "Fruit" }).first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  const empty = page.locator("[data-slot=combobox-empty]").first();
  await expect(empty).toBeAttached();
  expect(await empty.evaluate((el) => getComputedStyle(el).display)).not.toBe("none");
  expect(await empty.evaluate((el) => getComputedStyle(el).paddingTop)).toBe("0px");
});

test("on a phone the sidebar opens from a Browse docs button and closes after a choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/button/");
  const sidebar = page.getByRole("navigation", { name: "Docs" });
  const toggle = sidebar.getByRole("button", { name: "Browse docs" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar.getByRole("link", { name: "Dialog", exact: true })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await sidebar.getByRole("link", { name: "Dialog", exact: true }).click();
  await expect(page.locator("main h1")).toHaveText("Dialog");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("an open dialog covers the sticky site header", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  await page.getByRole("button", { name: "Edit profile" }).first().click();
  await expect(page.getByRole("dialog", { name: "Edit profile" })).toBeVisible();
  const covered = await page.evaluate(() => {
    const box = document.querySelector("header")?.getBoundingClientRect();
    if (!box) return false;
    return !document.elementFromPoint(box.left + 8, box.top + 8)?.closest("header");
  });
  expect(covered).toBe(true);
});

test("the line chart example reads each point with the arrow keys", async ({ page }) => {
  await page.goto("/docs/components/line-chart/");
  const cursor = page.getByRole("slider", { name: "Visitors per day" });
  await tabTo(page, cursor);
  const latest = (await cursor.getAttribute("aria-valuetext")) ?? "";
  await page.keyboard.press("ArrowLeft");
  await expect(cursor).not.toHaveAttribute("aria-valuetext", latest);
  await page.keyboard.press("Home");
  await expect(cursor).toHaveAttribute("aria-valuetext", /^1 Dec: /);
  await page.keyboard.press("End");
  await expect(cursor).toHaveAttribute("aria-valuetext", latest);
  await expect(page.locator("[data-slot=line-chart-tooltip]").first()).toBeVisible();
});

/** How many columns the elements stand in: the number of different left edges they have. */
async function distinctLefts(locator: Locator): Promise<number> {
  const lefts = await locator.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().x)),
  );
  return new Set(lefts).size;
}

for (const [width, columns, tiles] of [
  [320, 1, 1],
  [768, 2, 2],
  [1280, 3, 4],
] as const) {
  test(`the dashboard fits ${width}px, with its cards in ${columns} and its key numbers in ${tiles}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/blocks/analytics-dashboard/");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(page.locator("main [data-slot=card]:has(h2)")).toHaveCount(6);
    expect(await distinctLefts(page.locator("main [data-slot=card]:has(h2)"))).toBe(columns);
    await expect(page.locator("main dl > [data-slot=card]")).toHaveCount(4);
    expect(await distinctLefts(page.locator("main dl > [data-slot=card]"))).toBe(tiles);

    // Each number is whole, inside its own tile.
    const outside = await page.locator("main dl > [data-slot=card]").evaluateAll(
      (cards) =>
        cards.filter((card) => {
          const value = card.querySelector("dd > span") as HTMLElement;
          const range = document.createRange();
          range.selectNodeContents(value);
          const [text, tile] = [range.getBoundingClientRect(), card.getBoundingClientRect()];
          return text.width === 0 || text.left < tile.left || text.right > tile.right;
        }).length,
    );
    expect(outside).toBe(0);

    // Labels thin out once a chart knows its width.
    const axes = page.locator("main [data-slot$=-x-axis]");
    await expect(axes).toHaveCount(2);
    for (const axis of await axes.all()) {
      await expect
        .poll(() =>
          axis.evaluate((el) => {
            const boxes = [...el.querySelectorAll("[data-slot$=-x-label]")]
              .filter((label) => getComputedStyle(label).visibility === "visible")
              .map((label) => label.getBoundingClientRect());
            const overlaps = boxes.filter((box, i) => box.left < (boxes[i - 1]?.right ?? 0));
            return { some: boxes.length > 0, overlaps: overlaps.length };
          }),
        )
        .toEqual({ some: true, overlaps: 0 });
    }

    // The orders table scrolls in its own box, and only then is that box a tab stop.
    const orders = page.locator("main [data-slot=table-container]").last();
    const scrolls = width === 320;
    if (scrolls) await expect(orders).toHaveAttribute("tabindex", "0");
    else await expect(orders).not.toHaveAttribute("tabindex");
    expect(await orders.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(scrolls);
  });
}

// 320px is too narrow for four columns, but the phones most people have aren't.
for (const width of [360, 390]) {
  test(`the dashboard's orders table shows all its columns at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/blocks/analytics-dashboard/");
    await page.evaluate(() => document.fonts.ready);
    const orders = page.locator("main [data-slot=table-container]").last();
    await expect(orders.getByRole("columnheader")).toHaveCount(4);
    expect(await orders.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });
}

// The same table isn't as wide everywhere: Linux can draw each letter a whole number of pixels wide,
// and an app that installs the block has a font of its own.
test("the dashboard's orders table fits a 360px phone in a wide font too", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/blocks/analytics-dashboard/");
  await page.evaluate(() => document.fonts.ready);
  const orders = page.locator("main [data-slot=table-container]").last();
  // Sets the letters apart until the text is as wide as in DejaVu Sans, where this word takes 69px.
  await orders.getByRole("columnheader", { name: "Customer" }).evaluate((header) => {
    const text = document.createRange();
    text.selectNodeContents(header);
    const missing = 69 - text.getBoundingClientRect().width;
    document.body.style.letterSpacing = `${missing / "Customer".length}px`;
  });
  expect(await orders.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test("the dashboard's revenue table shows a whole week on a desktop, and says when there is more", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/blocks/analytics-dashboard/");
  await page.getByRole("button", { name: "Table" }).click();
  const table = page.locator("main [data-slot=scroll-area-viewport]");
  // Of 30 days, the last row in view is cut through its text, not along its edge.
  const cut = await table.evaluate((box) => {
    const { bottom } = box.getBoundingClientRect();
    const rows = [...box.querySelectorAll("tbody tr")].map((row) => row.getBoundingClientRect());
    const row = rows.find((rect) => rect.top < bottom - 1 && rect.bottom > bottom + 1);
    return row ? (bottom - row.top) / row.height : 0;
  });
  expect(cut).toBeGreaterThan(0.3);
  expect(cut).toBeLessThan(0.7);

  await page.getByRole("button", { name: "7 days" }).click();
  await expect(table.locator("tbody tr")).toHaveCount(7);
  expect(await table.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
});

test("the dashboard's target starts under its title, as the cards beside it do", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/blocks/analytics-dashboard/");
  const gapUnderTitle = (name: string) =>
    page
      .locator("main [data-slot=card]", { has: page.getByRole("heading", { name, exact: true }) })
      .evaluate((card) => {
        const [title, content] = ["card-header", "card-content"].map((slot) =>
          card.querySelector(`[data-slot=${slot}]`),
        );
        const first = content?.firstElementChild;
        if (!title || !first) throw new Error("the card has no title or no content");
        return first.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
      });
  expect(await gapUnderTitle("Target")).toBeCloseTo(await gapUnderTitle("Top products"), 0);
});

test("the dashboard fits a 320px phone at twice the text size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/blocks/analytics-dashboard/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.evaluate(() => document.fonts.ready);
  // The dashboard alone: the site's header isn't part of it.
  const dashboard = page.locator("main > div");
  expect(await dashboard.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const card = page.locator("[data-slot=card]", {
    has: page.getByRole("group", { name: "Revenue view" }),
  });
  const title = await card.getByRole("heading", { name: "Revenue" }).boundingBox();
  const view = await card.getByRole("group", { name: "Revenue view" }).boundingBox();
  if (!title || !view) throw new Error("the revenue card has no title or no switch");
  expect(view.y).toBeGreaterThanOrEqual(title.y + title.height);
});

test("the period switch updates the numbers and the charts", async ({ page }) => {
  await page.goto("/blocks/analytics-dashboard/");
  const revenue = page.locator("main dl > [data-slot=card]").first();
  await expect(revenue).toContainText("$48,920");
  await page.getByRole("button", { name: "7 days" }).click();
  await expect(
    page.getByText("Sales for the last 7 days, against the 7 days before"),
  ).toBeVisible();
  await expect(revenue).toContainText("$10,023");
  await expect(page.getByRole("slider", { name: "Revenue" })).toHaveAttribute("max", "6");
});

test("the block page previews the dashboard at each width, or at one you drag it to", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const frame = page.getByRole("group", { name: "Analytics dashboard preview" });
  const cards = frame.locator("[data-slot=card]:has(h2)");
  const phone = page.getByRole("button", { name: "Phone 360" });
  const widthOf = async () => (await frame.boundingBox())?.width;
  expect(await distinctLefts(cards)).toBe(3);
  await expect(frame).toHaveCSS("resize", "horizontal");

  await page.getByRole("button", { name: "Tablet 768" }).click();
  await expect.poll(widthOf).toBeCloseTo(768, 0);
  expect(await distinctLefts(cards)).toBe(2);
  await page.getByRole("button", { name: "Full" }).click();
  await expect.poll(widthOf).toBeGreaterThan(900);
  expect(await distinctLefts(cards)).toBe(3);

  await phone.click();
  await expect.poll(widthOf).toBeCloseTo(360, 0);
  expect(await distinctLefts(cards)).toBe(1);

  // Dragging the frame's corner sets its width by hand. The pressed button puts it back.
  await frame.evaluate((el) => {
    el.style.width = "500px";
  });
  await phone.click();
  await expect(phone).toHaveAttribute("aria-pressed", "true");
  await expect.poll(widthOf).toBeCloseTo(360, 0);

  // However far it is dragged, it stays as wide as the narrowest phone.
  await frame.evaluate((el) => {
    el.style.width = "15px";
  });
  await expect.poll(widthOf).toBeCloseTo(320, 0);

  await page.getByRole("link", { name: "Open full page" }).click();
  await expect(page).toHaveURL(/\/blocks\/analytics-dashboard\/$/);
  await expect(page).toHaveTitle("Analytics dashboard, full page | Glowyx UI");
  await expect(page.getByRole("navigation", { name: "Docs" })).toHaveCount(0);
  await expect(page.locator("main h1")).toHaveText("Overview");
});

test("the block page offers only the preview widths that fit", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const button = (name: string) => page.getByRole("button", { name });
  await expect(button("Full")).toBeVisible();
  await expect(button("Tablet 768")).toBeHidden();
  // The arrow keys pass over the hidden one.
  await button("Full").focus();
  await page.keyboard.press("ArrowRight");
  await expect(button("Phone 360")).toBeFocused();

  await page.setViewportSize({ width: 390, height: 900 });
  await expect(button("Full")).toBeHidden();
  await expect(button("Phone 360")).toBeHidden();
  await expect(page.getByRole("link", { name: "Open full page" })).toBeVisible();
});

test("the preview switch stays in the Tab order when the page narrows", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name });
  // The switch's one tab stop is the last button focused, whether it was chosen or not.
  for (const chosen of [true, false]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/docs/blocks/analytics-dashboard/");
    await button("Full").focus();
    await page.keyboard.press("ArrowRight");
    await expect(button("Tablet 768")).toBeFocused();
    if (chosen) await page.keyboard.press("Enter");
    await expect(button("Tablet 768")).toHaveAttribute("aria-pressed", String(chosen));
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Open full page" })).toBeFocused();

    await page.setViewportSize({ width: 1024, height: 900 });
    await page.getByRole("tabpanel", { name: "Preview" }).focus();
    await page.keyboard.press("Tab");
    await expect(button("Tablet 768")).toBeFocused();
    // Once another width is chosen, it goes.
    await page.keyboard.press("ArrowRight");
    await expect(button("Phone 360")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(button("Tablet 768")).toBeHidden();
  }
});

test("the block page has its sections in order, with names from the code set as code", async ({
  page,
}) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  const sections = page.locator("main section[aria-labelledby]");
  await expect(sections.locator("> h2")).toHaveText([
    "Installation",
    "Usage",
    "Built with",
    "Make it yours",
    "Keyboard and accessibility",
    "Motion and performance",
  ]);
  const makeItYours = page.getByRole("region", { name: "Make it yours" });
  await expect(makeItYours.locator("p code")).toHaveText([
    "analytics-dashboard-data.ts",
    "periods",
    "recentOrders",
    "periods",
    "recentOrders",
    "recentOrders",
    "OrdersCard",
    "emptyLabel",
    "--chart-1",
    "--chart-5",
    "hsl(12 76% 61%)",
    "--muted-foreground",
    "12 76% 61%",
    "hsl()",
    "@theme",
  ]);
  await expect(makeItYours).not.toContainText("`");
});

test("the headings and names in the docs' tables start where their cells do", async ({ page }) => {
  await page.goto("/docs/components/menu/");
  const tables = page.locator("main").getByRole("region", { name: /^(Props|Keyboard)/ });
  const alignments = await tables
    .locator("th")
    .evaluateAll((cells) => cells.map((cell) => getComputedStyle(cell).textAlign));
  expect(alignments.length).toBeGreaterThan(20);
  expect(new Set(alignments)).toEqual(new Set(["start"]));
});

test("Tab goes through the whole sidebar without leaving the window or moving the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/docs/components/button/");
  const links = page.getByRole("navigation", { name: "Docs" }).getByRole("link");
  const count = await links.count();
  expect(count).toBeGreaterThan(componentDocs.length);
  await links.first().focus();
  const lost: string[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i > 0) await page.keyboard.press("Tab");
    await expect(links.nth(i)).toBeFocused();
    const { name, seen } = await links.nth(i).evaluate((link) => {
      const { top, bottom } = link.getBoundingClientRect();
      const header = document.querySelector("body > header") as HTMLElement;
      const inside = top >= header.getBoundingClientRect().bottom && bottom <= innerHeight;
      return { name: link.textContent, seen: inside && scrollY === 0 };
    });
    if (!seen) lost.push(name);
  }
  expect(lost).toEqual([]);
});

test("the sidebar opens at the page you are on, however far down its list", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const nav = page.getByRole("navigation", { name: "Docs" });
  await expect(nav.getByRole("link", { name: "Analytics dashboard" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("link", { name: "Glowyx UI" }).first().click();
  await page.getByRole("link", { name: "Browse components" }).click();
  await expect(nav.getByRole("link", { name: "Components", exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page.locator("main").getByRole("link", { name: "Sparkline" }).click();
  await expect(page.locator("main h1")).toHaveText("Sparkline");
  await expect(nav.getByRole("link", { name: "Sparkline" })).toBeInViewport({ ratio: 1 });
});

test("nothing on the block page takes focus under the site header", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/docs/blocks/analytics-dashboard/");
  await page.getByRole("tab", { name: "Preview" }).focus();
  const stops: string[] = [];
  const hidden: string[] = [];
  // As far as the first link after the preview and the installation.
  while (!stops.includes("Toggle Group") && stops.length < 40) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const header = document.querySelector("body > header") as HTMLElement;
      const focused = document.activeElement as HTMLElement;
      const name = focused.textContent.trim();
      const covered =
        focused.getBoundingClientRect().top < header.getBoundingClientRect().bottom - 0.5;
      return { name, covered };
    });
    stops.push(stop.name);
    if (stop.covered) hidden.push(stop.name.slice(0, 40));
  }
  expect(stops).toEqual(expect.arrayContaining(["Full", "Open full page", "Getting started"]));
  expect(stops).toContain("Toggle Group");
  expect(hidden).toEqual([]);
});

test("a link to a section leaves its heading just under the site header", async ({ page }) => {
  await page.goto("/docs/blocks/analytics-dashboard/#make-it-yours");
  const heading = page.getByRole("heading", { name: "Make it yours" });
  const bottom = (await page.locator("body > header").boundingBox())?.height ?? 0;
  await expect.poll(async () => (await heading.boundingBox())?.y).toBeGreaterThan(bottom);
  expect((await heading.boundingBox())?.y).toBeLessThan(bottom + 60);
});

test("the block page shows the code and three ways to install it", async ({ page }) => {
  await page.goto("/docs/blocks/analytics-dashboard/");
  await page.getByRole("tab", { name: "Code" }).click();
  const code = page.getByRole("tabpanel", { name: "Code" });
  await expect(code.getByText("analytics-dashboard-data.ts", { exact: true })).toBeVisible();
  await expect(code).toContainText('from "glowyx-ui"');

  await expect(page.getByRole("tabpanel", { name: "Package" })).toContainText(
    "npm install glowyx-ui cn lucide-react",
  );
  await page.getByRole("tab", { name: "CLI" }).click();
  await expect(page.getByRole("tabpanel", { name: "CLI" })).toContainText(
    "npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json",
  );
  // With shadcn/ui's own Card, Table and the rest it doesn't compile, so say so before the CLI asks.
  await expect(page.getByRole("tabpanel", { name: "CLI" })).toContainText(
    "the CLI asks before replacing it. The block needs ours",
  );
  await expect(
    page
      .getByRole("tabpanel", { name: "CLI" })
      .getByRole("link", { name: "Coming from shadcn/ui" }),
  ).toHaveAttribute("href", /\/docs\/getting-started\/#coming-from-shadcn-ui$/);
  await page.getByRole("tab", { name: "Manual" }).click();
  const manual = page.getByRole("tabpanel", { name: "Manual" });
  await expect(manual.getByRole("link", { name: "Donut Chart" })).toHaveAttribute(
    "href",
    /\/docs\/components\/donut-chart\/$/,
  );
  await expect(
    manual.getByText("components/analytics-dashboard/analytics-dashboard-data.ts", { exact: true }),
  ).toBeVisible();
  await expect(manual).toContainText('from "@/components/ui/line-chart"');
  await expect(manual).not.toContainText("@/registry/");

  // Hundreds of lines scroll in their own box, so the sections below stay within reach.
  for (const file of [code.locator("pre").first(), manual.locator("pre").last()]) {
    const box = await file.evaluate((el) => [el.clientHeight, el.scrollHeight]);
    expect(box[0]).toBeLessThan(400);
    expect(box[1]).toBeGreaterThan(1000);
  }
});

const descriptionCases = [
  {
    page: "/docs/components/checkbox/",
    control: "checkbox",
    label: "Accept the terms",
    description: "You can leave at any time.",
  },
  {
    page: "/docs/components/switch/",
    control: "switch",
    label: "Wi-Fi",
    description: "Joins known networks automatically.",
  },
] as const;

async function textStart(locator: Locator) {
  return locator.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      // The first line box: a text node's leading whitespace is collapsed away.
      return rects[0]?.left ?? range.getBoundingClientRect().left;
    }
    throw new Error("no text node");
  });
}

for (const item of descriptionCases) {
  test(`${item.page} lines the description up under the label text`, async ({ page }) => {
    await page.goto(item.page);
    const label = page.locator("[data-slot=field-label]", { hasText: item.label });
    const description = page.locator("[data-slot=field-description]", {
      hasText: item.description,
    });
    await expect(label).toHaveCount(1);
    await expect(description).toHaveCount(1);
    const [labelLeft, descriptionLeft] = [await textStart(label), await textStart(description)];
    expect(Math.abs(labelLeft - descriptionLeft)).toBeLessThanOrEqual(1);
    await expect(page.getByRole(item.control, { name: item.label })).toHaveAccessibleDescription(
      item.description,
    );
  });
}
