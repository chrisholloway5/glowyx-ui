import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture } from "./page.js";

const { open } = itemPage("avatar-group");

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const more = (page: Page, name: string) => page.getByRole("button", { name });
const maskOf = (link: Locator) =>
  link.evaluate((element) => {
    const avatar = element.querySelector("[data-shape]");
    return avatar && getComputedStyle(avatar).maskImage;
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: what is behind the group shows between two avatars`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await open(page, "Ground", { dir });
    const seen = await picture(page, { x: 0, y: 0, width: 1100, height: 900 });
    const groups = await page.locator("[data-slot=avatar-group]").evaluateAll((groups) =>
      groups.map((group) => ({
        name: group.getAttribute("title") ?? "",
        boxes: Array.from(group.querySelectorAll("[data-slot=avatar]"), (avatar) => {
          const { left, right, top, height } = avatar.getBoundingClientRect();
          return { left, right, middle: top + height / 2, corner: top + height / 16 };
        }),
      })),
    );
    expect(groups).toHaveLength(48);
    const colour = (x: number, y: number) => {
      const [red = 0, , blue = 0] = seen.at(Math.floor(x), Math.floor(y));
      return red > 180 && blue < 80 ? "red" : blue > 180 && red < 80 ? "blue" : "between";
    };
    const wrong: string[] = [];
    for (const { name, boxes } of groups) {
      // The one on top, by where it begins to cover the other, and which way the other lies.
      const lastOnTop = name.includes("last-on-top");
      for (const at of [0, 1]) {
        const top = boxes[lastOnTop ? at + 1 : at];
        if (!top) throw new Error("no avatar");
        const toLeft = lastOnTop === (dir === "ltr");
        const edge = toLeft ? top.left : top.right;
        const away = toLeft ? -1 : 1;
        // A pixel's own middle. The gap has two.
        const point = (distance: number) => edge + away * (distance - 0.5);
        const row = [point(-2), point(1), point(5)].map((x) => colour(x, top.middle));
        if (row.join() !== "blue,red,blue") wrong.push(`${name}: ${row}`);
      }
    }
    expect(wrong).toEqual([]);
  });
}

test("without any of its props nothing is cut out, and a ring parts the avatars", async ({
  page,
}) => {
  await open(page, "Before");
  const avatar = page.locator("[data-slot=avatar]").first();
  expect(
    await avatar.evaluate((element) => {
      const { maskImage, boxShadow } = getComputedStyle(element);
      return [maskImage, boxShadow.includes("0px 0px 0px 2px")];
    }),
  ).toEqual(["none", true]);
  await expect(page.locator("[data-slot=avatar-group-item]")).toHaveCount(0);
});

for (const [list, order] of [
  ["Crew", "last on top"],
  ["Turned round", "first on top"],
] as const) {
  test(`${order}: a link with the focus or the mouse on it is whole and lies on top`, {
    tag: "@engines",
  }, async ({ page, browserName }) => {
    await open(page, "Links");
    const link = page.getByRole("list", { name: list }).getByRole("link", { name: "Ben Okafor" });
    // Whose is the point that lies under a neighbour, at either end?
    const ends = () =>
      link.evaluate((element) => {
        const { left, right, top, height } = element.getBoundingClientRect();
        return [left + 3, right - 3].map((x) =>
          element.contains(document.elementFromPoint(x, top + height / 2)),
        );
      });
    const covered = order === "last on top" ? [true, false] : [false, true];
    expect(await ends()).toEqual(covered);
    expect(await maskOf(link)).toContain("radial-gradient");

    // Safari's Tab leaves links out, unless the user asks for them.
    if (browserName === "webkit") await link.focus();
    else {
      await page.getByRole("list", { name: list }).getByRole("link").first().focus();
      await page.keyboard.press("Tab");
    }
    await expect(link).toBeFocused();
    if (await link.evaluate((element) => element.matches(":focus-visible"))) {
      expect(await ends()).toEqual([true, true]);
      expect(await maskOf(link)).toBe("none");
    }

    await link.evaluate((element) => element.blur());
    expect(await ends()).toEqual(covered);
    await link.hover();
    expect(await ends()).toEqual([true, true]);
    expect(await maskOf(link)).toBe("none");
  });
}

test("the number is one Tab stop. Its list opens by keys, and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Crew");
  await page.keyboard.press("Tab");
  const button = more(page, "4 more people");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  const list = page.getByRole("dialog", { name: "Crew" });
  await expect(list.getByRole("listitem")).toHaveCount(9);
  await expect(button).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(button).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Between" })).toBeFocused();
  // Escape swallows no press that comes after it.
  await button.click();
  await expect(list).toBeVisible();
});

test("the list scrolls from the ninth name on", async ({ page }) => {
  await open(page, "Crew");
  const room = async (button: Locator) => {
    await button.click();
    const body = page.locator("[data-slot=popover-body]");
    await expect(body).toHaveCount(1);
    const scrolls = await body.evaluate((box) => box.scrollHeight > box.clientHeight);
    await page.keyboard.press("Escape");
    await expect(body).toHaveCount(0);
    return scrolls;
  };
  expect(await room(more(page, "3 more people"))).toBe(false);
  expect(await room(more(page, "4 more people"))).toBe(true);
});

test("of a thousand it draws a few, and more as one scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Loading");
  await more(page, "997 more people").click();
  const rows = page.getByRole("dialog").getByRole("listitem");
  await expect(rows).toHaveCount(50);
  const body = page.locator("[data-slot=popover-body]");
  await body.evaluate((box) => box.scrollTo(0, box.scrollHeight));
  await expect(rows).toHaveCount(100);
  await expect(page.getByText("Person 100", { exact: true })).toBeAttached();
  // What was in sight stays there.
  await expect(page.getByText("Person 50", { exact: true })).toBeInViewport();
});

test("it has its size before the page comes to life", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  const group = page.locator("[data-slot=avatar-group]").first();
  await open(page, "Links", { hydrate: "never" });
  const before = await boxOf(group);
  await open(page, "Links");
  expect(await boxOf(group)).toEqual(before);
});
