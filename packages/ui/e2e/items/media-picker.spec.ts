import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/media-picker.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const dialog = (page: Page) => page.getByRole("dialog");
const files = (page: Page) => dialog(page).getByRole("listbox", { name: "Media" });
const file = (page: Page, index: number) =>
  files(page).getByRole("option", { name: `${index}-photo.jpg, Picture`, exact: true });
const start = async (page: Page, name: string) => {
  await page.getByRole("button", { name, exact: true }).click();
  await expect(files(page)).toBeVisible();
};
/** Ends the oldest upload. */
const finish = (page: Page) =>
  page.evaluate(() => (window as unknown as { finish: () => void }).finish());
const drop = (page: Page, name: string, type: string) =>
  dialog(page)
    .getByRole("listbox", { name: "Media" })
    .evaluate(
      (target, [name, type]) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(["x"], name as string, { type }));
        for (const each of ["dragenter", "dragover", "drop"]) {
          target.dispatchEvent(
            new DragEvent(each, { bubbles: true, cancelable: true, dataTransfer }),
          );
        }
      },
      [name, type],
    );

for (const [width, dir] of [
  [1280, "ltr"],
  [1280, "rtl"],
  [700, "ltr"],
  [360, "rtl"],
] as const) {
  test(`the arrow keys go by the rows that are drawn, ${width}px ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, { dir });
    await start(page, "Cover");
    const on = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    await expect(async () => {
      // Once the window has stopped growing.
      const [one, two] = [await box(file(page, 0)), await box(file(page, 0))];
      expect(one).toEqual(two);
    }).toPass();
    const tops = await files(page)
      .getByRole("option")
      .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().top)));
    const columns = tops.filter((top) => top === tops[0]).length;
    expect(columns).toBeGreaterThan(1);
    await file(page, 0).focus();
    await page.keyboard.press(on);
    await expect(file(page, 1)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(file(page, 1 + columns)).toBeFocused();
    await page.keyboard.press(back);
    await expect(file(page, columns)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(file(page, 0)).toBeFocused();
    await page.keyboard.press("End");
    await expect(file(page, columns - 1)).toBeFocused();
  });
}

test("Enter and a double press use a file at once, and the focus goes back", async ({ page }) => {
  await open(page);
  const cover = page.getByRole("button", { name: "Cover", exact: true });
  await start(page, "Cover");
  await expect(dialog(page).getByRole("searchbox")).toBeFocused();
  await expect(file(page, 3)).toHaveAttribute("aria-selected", "true");
  await file(page, 5).press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#cover")).toHaveText("f5");
  await expect(cover).toBeFocused();
  await start(page, "Cover");
  await file(page, 2).dblclick();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#cover")).toHaveText("f2");
  await expect(cover).toBeFocused();
});

test("Tab goes to the chosen file, and Escape leaves all as it was", async ({ page }) => {
  await open(page);
  await start(page, "Cover");
  const search = dialog(page).getByRole("searchbox");
  await search.fill("photo");
  await search.press("Escape");
  // The first one only empties the search.
  await expect(search).toHaveValue("");
  await expect(dialog(page)).toBeVisible();
  for (let i = 0; i < 12; i++) {
    if (await file(page, 3).evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(file(page, 3)).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("Space");
  await expect(file(page, 0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#cover")).toHaveText("f3");
});

test("a file that is dropped is uploaded, also while the window is closed", async ({ page }) => {
  await open(page);
  await start(page, "Cover");
  await drop(page, "sea.jpg", "image/jpeg");
  const uploads = dialog(page).getByRole("list", { name: "Uploads" });
  await expect(uploads).toContainText("sea.jpg");
  await finish(page);
  await expect(uploads).toHaveCount(0);
  const sea = files(page).getByRole("option", { name: "sea.jpg, Picture" });
  await expect(sea).toHaveAttribute("aria-selected", "true");
  await drop(page, "lake.jpg", "image/jpeg");
  await expect(uploads).toContainText("lake.jpg");
  await dialog(page).getByRole("button", { name: "Use", exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#cover")).toHaveText("sea.jpg");
  await finish(page);
  await start(page, "Cover");
  await expect(files(page).getByRole("option").first()).toHaveAccessibleName("lake.jpg, Picture");
  await expect(sea).toHaveAttribute("aria-selected", "true");
});

test("draws more files as people come near the end, and stops at the most", async ({ page }) => {
  await open(page);
  await start(page, "Photos");
  const options = files(page).getByRole("option");
  await expect(options).toHaveCount(120);
  await options.last().scrollIntoViewIfNeeded();
  await expect.poll(() => options.count()).toBeGreaterThan(120);
  await dialog(page).getByRole("searchbox").fill("99");
  await expect(options).toHaveCount(3);
  await options.first().click();
  await options.last().click({ modifiers: ["Shift"] });
  await dialog(page).getByRole("searchbox").fill("");
  await expect(file(page, 0)).toHaveAttribute("aria-disabled", "true");
  await dialog(page).getByRole("button", { name: "Use 3 files" }).click();
  await expect(page.locator("#photos")).toHaveText("f99 f199 f299");
});

test("opens where the chosen file is", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page);
  await start(page, "Cover");
  await expect(file(page, 0)).toBeInViewport();
  await file(page, 11).dblclick();
  await expect(dialog(page)).toHaveCount(0);
  await start(page, "Cover");
  await expect(file(page, 11)).toBeInViewport({ ratio: 1 });
  await expect(file(page, 0)).not.toBeInViewport();
});

test("names and sizes keep their order among text from the right", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await start(page, "Cover");
  const starts = await file(page, 3)
    .locator("bdi")
    .evaluate((name) => {
      const at = (index: number) => {
        const range = document.createRange();
        range.setStart(name.firstChild as Text, index);
        range.setEnd(name.firstChild as Text, index + 1);
        return range.getBoundingClientRect().left;
      };
      return [at(0), at(2)];
    });
  expect(starts[0]).toBeLessThan(starts[1] as number);
});

test("a picture that doesn't load has the icon of its kind", async ({ page }) => {
  await open(page);
  await start(page, "Cover");
  await expect(file(page, 0).locator("img")).toBeVisible();
  await expect(file(page, 1).locator("img")).toHaveCount(0);
  await expect(file(page, 1).locator("svg").first()).toBeVisible();
});

test("the folders stand at the side, or in a list to open where there is no room", async ({
  page,
}) => {
  await open(page);
  await start(page, "Cover");
  const side = dialog(page).getByRole("listbox", { name: "Folders" });
  await side.getByRole("option", { name: "Odd" }).click();
  await expect(files(page).getByRole("option")).toHaveCount(6);
  await page.setViewportSize({ width: 400, height: 800 });
  await expect(side).toBeHidden();
  const choice = dialog(page).getByRole("combobox", { name: "Folders" });
  await expect(choice).toContainText("Odd");
  await choice.click();
  await page.getByRole("option", { name: "All folders" }).click();
  await expect(files(page).getByRole("option")).toHaveCount(12);
});

for (const [what, host] of [
  ["320px", ""],
  ["320px and text of twice the size", "html{font-size:200%}"],
] as const) {
  test(`fits a window of ${what}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, { host });
    await start(page, "Cover");
    const use = dialog(page).getByRole("button", { name: "Use", exact: true });
    await file(page, 4).click();
    await expect(file(page, 4)).toHaveAttribute("aria-selected", "true");
    await dialog(page).getByRole("button", { name: "Details" }).click();
    await expect(dialog(page).getByRole("group", { name: "Details" })).toContainText("300 × 200");
    expect(
      await page.evaluate(() => {
        const popup = document.querySelector("[role=dialog]") as HTMLElement;
        return [
          document.documentElement.scrollWidth - innerWidth,
          popup.scrollWidth - popup.clientWidth,
        ].every((over) => over <= 0);
      }),
    ).toBe(true);
    await use.click();
    await expect(page.locator("#cover")).toHaveText("f4");
  });
}

test("another search or folder begins at the top", async ({ page }) => {
  await open(page);
  await start(page, "Photos");
  const top = () =>
    dialog(page)
      .locator("[data-slot=media-picker-scroller]")
      .evaluate((scroller) => scroller.scrollTop);
  await file(page, 100).scrollIntoViewIfNeeded();
  await expect.poll(top).toBeGreaterThan(300);
  await dialog(page).getByRole("searchbox").fill("photo");
  await expect.poll(top).toBe(0);
});

test("a long name is cut at its end, whichever way it and the page are read", async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, { dir });
    await start(page, "Strangers");
    for (const id of ["latin", "arabic"]) {
      const isBegun = await dialog(page)
        .locator(`[data-id=${id}] bdi`)
        .evaluate((name) => {
          const range = document.createRange();
          range.setStart(name.firstChild as Text, 0);
          range.setEnd(name.firstChild as Text, 1);
          const first = range.getBoundingClientRect();
          const box = (name.parentElement as HTMLElement).getBoundingClientRect();
          return first.left >= box.left - 1 && first.right <= box.right + 1;
        });
      expect(isBegun, `${id}, ${dir}`).toBe(true);
    }
  }
});

test("runs nothing that stands in a name, an address or a description", async ({ page }) => {
  await open(page);
  await start(page, "Strangers");
  const markup = dialog(page).locator("[data-id=markup]");
  await expect(markup).toHaveAccessibleName(
    /^<img src=x onerror=window.ran=1>\.mp4, Video, "><script>/,
  );
  await markup.click();
  await expect(dialog(page).getByRole("group", { name: "Details" }).locator("video")).toBeVisible();
  expect(await page.evaluate(() => "ran" in window)).toBe(false);
});

test("the files keep half of the room beside failed uploads and the details", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await start(page, "Strangers");
  const name = "longfilename".repeat(12);
  await dialog(page)
    .locator("input[type=file]")
    .setInputFiles(
      [`${name}.jpg`, "one.jpg", "two.jpg"].map((name, index) => ({
        name,
        mimeType: "image/jpeg",
        buffer: Buffer.from("x".repeat(index === 0 ? 11 : 1)),
      })),
    );
  await expect(dialog(page).getByText("The limit is 10 bytes.")).toBeVisible();
  await page.evaluate(() => (window as unknown as { fail: () => void }).fail());
  await expect(dialog(page).getByText("There is no room left for it.")).toBeAttached();
  await dialog(page).getByRole("button", { name: "Details" }).click();
  const tile = dialog(page).locator("[data-id=latin]");
  // The details are drawn anew between down and up, and the file must not move from under the pointer.
  await tile.click({ timeout: 5000 });
  await expect(tile).toHaveAttribute("aria-selected", "true");
  const main = await box(dialog(page).locator("[data-slot=media-picker-main]"));
  const files = await box(dialog(page).locator("[data-slot=media-picker-scroller]"));
  expect(files.height).toBeGreaterThan(main.height * 0.4);
  const details = await box(dialog(page).getByRole("group", { name: "Details" }));
  const bar = await box(dialog(page).locator("[data-slot=media-picker-bar]"));
  expect(details.y + details.height).toBeLessThanOrEqual(bar.y);
  // What there is no room for is reached by scrolling.
  await dialog(page).getByRole("button", { name: "Cancel the upload of two.jpg" }).click();
  await expect(dialog(page).getByText("two.jpg")).toHaveCount(0);
});

test("no button reaches out of a small window with large text", async ({ page }) => {
  // Without the growth of the window, in which a box is a little off.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, { host: "html{font-size:200%}body{font-family:Arial!important}" });
  await start(page, "Strangers");
  const room = await box(dialog(page).locator("[data-slot=media-picker-toolbar]"));
  for (const name of ["Upload", "Details", "Show chosen", "Clear", "Cancel", "Use none"]) {
    const button = await box(dialog(page).getByRole("button", { name, exact: true }));
    expect(button.x, name).toBeGreaterThanOrEqual(room.x - 1);
    expect(button.x + button.width, name).toBeLessThanOrEqual(room.x + room.width + 1);
  }
});

test("the focus stays in the window when the upload that has it ends", async ({ page }) => {
  await open(page);
  await start(page, "Cover");
  await drop(page, "sea.jpg", "image/jpeg");
  const cancel = dialog(page).getByRole("button", { name: "Cancel the upload of sea.jpg" });
  for (let i = 0; i < 12; i++) {
    if (await cancel.evaluate((button) => button === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(cancel).toBeFocused();
  await finish(page);
  await expect(cancel).toHaveCount(0);
  await expect(files(page).locator(":focus")).toHaveCount(1);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("the search doesn't take the focus, which would open the keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page);
    await page.getByRole("button", { name: "Cover", exact: true }).tap();
    await expect(files(page)).toBeVisible();
    await expect(dialog(page)).toBeFocused();
    await file(page, 3).tap();
    await dialog(page).getByRole("button", { name: "Use", exact: true }).tap();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator("#cover")).toHaveText("f3");
  });
});
