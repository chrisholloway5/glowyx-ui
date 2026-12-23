import { expect, type Locator, type Page, test } from "@playwright/test";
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
  ...componentSlugs.map((slug) => `/docs/components/${slug}/`),
]) {
  test(`${path} renders without console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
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
  for (const { title: name } of componentDocs) {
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
