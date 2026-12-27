import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("key-value-editor");
const everywhere = { tag: "@engines" };

const names = (page: Page) => page.locator("[data-part=key]");
const nameIn = (page: Page, row: number) =>
  page.getByRole("textbox", { name: `Name, row ${row}`, exact: true });
const valueIn = (page: Page, name: string) => page.getByLabel(`Value of ${name}`, { exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const values = (locator: Locator) =>
  locator.evaluateAll((all) => all.map((each) => (each as HTMLInputElement).value));
const sent = async (page: Page) => {
  await button(page, "Save").click();
  await expect(page.getByTestId("sent")).not.toBeEmpty();
  return JSON.parse(await page.getByTestId("sent").innerText());
};
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** Without the clipboard, which all tests on a computer share. The browser puts in what nobody takes. */
async function paste(page: Page, text: string, into: Locator) {
  await into.click();
  const isLeft = await into.evaluate((field, copied) => {
    const event = new Event("paste", { bubbles: true, cancelable: true });
    // Firefox makes a ClipboardEvent of a script's without what is in it.
    Object.defineProperty(event, "clipboardData", { value: { getData: () => copied } });
    return field.dispatchEvent(event);
  }, text);
  if (isLeft) await page.keyboard.insertText(text);
  return isLeft;
}

test(
  "a whole .env file goes into any name, and one key takes it back",
  everywhere,
  async ({ page }) => {
    await open(page, "Variables");
    await paste(
      page,
      'PORT=4000\n# where it runs\nexport REGION="eu north"\nTOKEN=a#b\nnonsense',
      nameIn(page, 4),
    );
    await expect(
      page.getByText("2 added, 1 updated, 1 line left out", { exact: true }).last(),
    ).toBeVisible();
    expect(await values(names(page))).toEqual([
      "PORT",
      "PUBLIC_URL",
      "LOG_LEVEL",
      "REGION",
      "TOKEN",
      "",
    ]);
    await expect(valueIn(page, "PORT")).toHaveValue("4000");
    await expect(valueIn(page, "REGION")).toHaveValue("eu north");
    await expect(valueIn(page, "TOKEN")).toHaveValue("a#b");

    await page.keyboard.press("ControlOrMeta+Z");
    await expect(names(page)).toHaveCount(4);
    await expect(valueIn(page, "PORT")).toHaveValue("3000");
  },
);

test(
  "a pasted word is only a word, and its undo is the browser's",
  everywhere,
  async ({ page }) => {
    await open(page, "Variables");
    expect(await paste(page, "REGION", nameIn(page, 4))).toBe(true);
    await expect(names(page)).toHaveCount(5);
    await expect(nameIn(page, 4)).toHaveValue("REGION");
    await expect(nameIn(page, 4)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+Z");
    await expect(names(page)).toHaveCount(4);
    await expect(nameIn(page, 4)).toHaveValue("");
  },
);

test("a new pair is typed by the keyboard alone, and is sent", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await nameIn(page, 1).click();
  await page.keyboard.type("PORT");
  await expect(nameIn(page, 1)).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("3000");
  await expect(valueIn(page, "PORT")).toHaveValue("3000");
  // The empty row at the end isn't sent.
  expect(await sent(page)).toEqual([
    ["env[0].key", "PORT"],
    ["env[0].value", "3000"],
  ]);
});

test("a row goes, and its place says how it comes back", everywhere, async ({ page }) => {
  await open(page, "Variables");
  const before = await box(valueIn(page, "LOG_LEVEL"));
  await button(page, "Remove PUBLIC_URL").click();
  await expect(names(page)).toHaveCount(3);
  await expect(button(page, "Undo")).toBeVisible();
  // The rows below stay where they are, so a second press doesn't take another one by mistake.
  expect((await box(valueIn(page, "LOG_LEVEL"))).y).toBeCloseTo(before.y, 0);
  await button(page, "Undo").click();
  expect(await values(names(page))).toEqual(["PORT", "PUBLIC_URL", "LOG_LEVEL", ""]);
  expect((await box(valueIn(page, "LOG_LEVEL"))).y).toBeCloseTo(before.y, 0);
});

test(
  "one name twice holds the form back, and the first of them gets the focus",
  everywhere,
  async ({ page }) => {
    await open(page, "Variables");
    await nameIn(page, 3).fill("PORT");
    await button(page, "Save").click();
    await expect(page.getByTestId("sent")).toBeEmpty();
    await expect(names(page).first()).toBeFocused();
    await expect(names(page).first()).toHaveAttribute("aria-invalid", "true");
    await names(page).first().fill("HOST");
    await expect(page.getByText("PORT is there twice")).toHaveCount(0);
    expect(await sent(page)).toContainEqual(["env[0].key", "HOST"]);
  },
);

test("a value that the server keeps is never sent as dots", everywhere, async ({ page }) => {
  await open(page, "Secrets");
  await expect(valueIn(page, "WEBHOOK_KEY")).toHaveAttribute("type", "password");
  const first = await sent(page);
  expect(first).toContainEqual(["env[1].id", "b"]);
  expect(first.map(([name]: string[]) => name)).not.toContain("env[1].value");

  await button(page, "Replace value of API_TOKEN").click();
  await expect(valueIn(page, "API_TOKEN")).toBeFocused();
  await page.keyboard.type("new-token");
  await expect.poll(() => sent(page)).toContainEqual(["env[1].value", "new-token"]);
});

test("a shown secret goes back to dots by the same button", everywhere, async ({ page }) => {
  await open(page, "Secrets");
  await button(page, "Show value of WEBHOOK_KEY").click();
  await expect(valueIn(page, "WEBHOOK_KEY")).toHaveAttribute("type", "text");
  await button(page, "Hide value of WEBHOOK_KEY").click();
  await expect(valueIn(page, "WEBHOOK_KEY")).toHaveAttribute("type", "password");
});

test("a name is chosen from those that no row has", everywhere, async ({ page }) => {
  await open(page, "Headers");
  const field = page.getByLabel("Header, row 2", { exact: true });
  await field.click();
  await field.pressSequentially("a");
  await expect(page.getByRole("option")).toHaveText(["Cache-Control"]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Cache-Control");
  await expect(names(page)).toHaveCount(3);
  // Enter took the name, and didn't send the form.
  await expect(page.getByTestId("sent")).toBeEmpty();
});

test(
  "name and value lie side by side with room, and below each other without",
  everywhere,
  async ({ page }) => {
    await open(page, "Variables");
    const at = async (row: number) => {
      const name = await box(names(page).nth(row));
      const value = await box(page.locator("[data-slot=key-value-editor-value]").nth(row));
      return { name, value };
    };
    const [first, draft] = [await at(0), await at(3)];
    expect(first.value.y).toBeCloseTo(first.name.y, 0);
    expect(first.value.height).toBeCloseTo(40, 0);
    // One line of borders from the first row to the empty one.
    expect(draft.value.x).toBeCloseTo(first.value.x, 0);
    expect(draft.value.width).toBeCloseTo(first.value.width, 0);

    for (const width of [320, 220]) {
      await page.setViewportSize({ width, height: 900 });
      const { name, value } = await at(1);
      expect(value.x).toBeCloseTo(name.x, 0);
      expect(value.width).toBeCloseTo(name.width, 0);
      expect(value.y).toBeGreaterThan(name.y + 30);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(width);
    }

    await page.setViewportSize({ width: 640, height: 900 });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    const { name, value } = await at(1);
    expect(value.y).toBeGreaterThan(name.y + 60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      640,
    );
  },
);

test("from right to left the name stands at the right", everywhere, async ({ page }) => {
  await open(page, "Variables", { dir: "rtl" });
  const name = await box(names(page).first());
  const value = await box(page.locator("[data-slot=key-value-editor-value]").first());
  const remove = await box(button(page, "Remove PORT"));
  expect(name.x).toBeGreaterThan(value.x + 100);
  expect(remove.x + remove.width).toBeLessThanOrEqual(value.x + 1);
});

test("a value with lines shows all of them", everywhere, async ({ page }) => {
  await open(page, "Variables");
  await paste(page, 'KEY="one\ntwo\nthree"', nameIn(page, 4));
  const field = valueIn(page, "KEY");
  await expect(field).toHaveValue("one\ntwo\nthree");
  const room = await field.evaluate((element) => element.clientHeight - element.scrollHeight);
  expect(room).toBeGreaterThanOrEqual(0);
  expect(await sent(page)).toContainEqual(["env[3].value", "one\ntwo\nthree"]);
});

for (const width of [320, 1000]) {
  test(`nothing moves when React wakes the page, ${width}px wide`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Secrets", { hydrate: "never" });
    const look = () =>
      page.getByTestId("form").evaluate((form) =>
        [...form.querySelectorAll("*")]
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return `${element.tagName} ${[x, y, width, height].map(Math.round).join(" ")}`;
          }),
      );
    const before = await look();
    await page.addScriptTag({ url: `${page.url()}.js` });
    await awake(page);
    expect(await look()).toEqual(before);
  });
}

test(
  "what was typed before React wakes the page stays, and is sent",
  everywhere,
  async ({ page }) => {
    await open(page, "Variables", { hydrate: "never" });
    await valueIn(page, "PORT").fill("8080");
    await nameIn(page, 4).fill("REGION");
    await page.addScriptTag({ url: `${page.url()}.js` });
    await awake(page);
    await expect(valueIn(page, "PORT")).toHaveValue("8080");
    await expect(names(page)).toHaveCount(5);
    await expect(nameIn(page, 4)).toBeFocused();
    const data = await sent(page);
    expect(data).toContainEqual(["env[0].value", "8080"]);
    expect(data).toContainEqual(["env[3].key", "REGION"]);
  },
);

test(
  "a letter in a list of three hundred touches its own row alone",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    await names(page).nth(150).click();
    await page.evaluate(() => {
      const rows = new Set<string>();
      new MutationObserver((changes) => {
        for (const { target } of changes) {
          const element = target instanceof Element ? target : target.parentElement;
          rows.add(element?.closest("[data-row]")?.getAttribute("data-row") ?? "none");
        }
        document.documentElement.dataset.touched = [...rows].join(" ");
      }).observe(document.querySelector("[data-testid=editor] ul") as Element, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    });
    await page.keyboard.type("X");
    await expect(valueIn(page, "NAME_150X")).toHaveValue("150");
    expect(await page.locator("html").getAttribute("data-touched")).toBe("150");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `a checkbox stands before each pair, level with its name, ${dir}`,
    everywhere,
    async ({ page }) => {
      await open(page, "Switches", { dir });
      for (const width of [1000, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const row of [0, 1]) {
          const tick = await box(page.getByRole("checkbox").nth(row));
          const name = await box(names(page).nth(row));
          expect(tick.y + tick.height / 2).toBeCloseTo(name.y + name.height / 2, 0);
          const between =
            dir === "ltr" ? name.x - tick.x - tick.width : tick.x - name.x - name.width;
          expect(between).toBeGreaterThanOrEqual(8);
        }
        // The empty row begins where the others do.
        expect((await box(names(page).nth(2))).x).toBeCloseTo((await box(names(page).nth(1))).x, 0);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(wide).toBeLessThanOrEqual(width);
      }
    },
  );
}

test(
  "a pair is switched off and on by keyboard, and a form hears of it",
  everywhere,
  async ({ page }) => {
    await open(page, "Switches");
    const ticks = page.getByRole("checkbox", { name: "Use tag" });
    await expect(ticks.first()).toBeChecked();
    await expect(ticks.last()).not.toBeChecked();
    await ticks.first().press("Space");
    await expect(ticks.first()).not.toBeChecked();
    await expect(ticks.first()).toBeFocused();
    await ticks.last().press("Space");
    const data = await sent(page);
    expect(data).toContainEqual(["env[0].off", "true"]);
    expect(data).not.toContainEqual(["env[1].off", "true"]);
    expect(data).toContainEqual(["env[1].key", "tag"]);
  },
);
