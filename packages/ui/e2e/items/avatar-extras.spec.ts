import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/avatar-extras.fixture");

// The gap is 2px wide: at one pixel each, a point in it can hold the edge of the mark.
test.use({ deviceScaleFactor: 3 });

/** The colours of the page at these points, "red" for the ground and "blue" for an avatar. */
async function coloursAt(page: Page, points: { x: number; y: number }[]): Promise<string[]> {
  const picture = (await page.screenshot({ fullPage: true })).toString("base64");
  return page.evaluate(
    async ({ picture, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no canvas");
      context.drawImage(image, 0, 0);
      const scale = image.width / document.documentElement.scrollWidth;
      return points.map(({ x, y }) => {
        const [r = 0, , b = 0] = context.getImageData(
          Math.floor(x * scale),
          Math.floor(y * scale),
          1,
          1,
        ).data;
        return r > 200 && b < 60 ? "red" : b > 200 && r < 60 ? "blue" : "another";
      });
    },
    { picture, points },
  );
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`the ground shows between an avatar and its mark, in ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const marks = await page.getByTestId("mark").evaluateAll(
      (roots, dir) =>
        roots.map((root) => {
          const avatar = root.querySelector("[data-slot=avatar]")?.getBoundingClientRect();
          const badge = root
            .querySelector("[data-slot=avatar-mark-badge]")
            ?.getBoundingClientRect();
          if (!avatar || !badge) throw new Error("no avatar or no mark");
          // From the middle of the mark's round start straight up or down into the avatar, or for a
          // mark that is a circle, towards the avatar's middle.
          const radius = badge.height / 2;
          const x = dir === "ltr" ? badge.left + radius : badge.right - radius;
          const y = badge.top + radius;
          const down = y > avatar.top + avatar.height / 2 ? -1 : 1;
          const across = badge.width > badge.height + 1 ? 0 : dir === "ltr" ? -1 : 1;
          const beyond = (distance: number) => ({
            x: x + ((radius + distance) * across) / Math.hypot(across, down),
            y: y + ((radius + distance) * down) / Math.hypot(across, down),
          });
          return {
            name: `${avatar.width}px, mark ${badge.width}px`,
            // How far the mark's far end stands out of the avatar.
            out: dir === "ltr" ? badge.right - avatar.right : avatar.left - badge.left,
            gap: beyond(1),
            face: beyond(5),
            flat: badge.width / badge.height,
          };
        }),
      dir,
    );
    expect(marks).toHaveLength(24);
    const gaps = await coloursAt(
      page,
      marks.map(({ gap }) => gap),
    );
    const faces = await coloursAt(
      page,
      marks.map(({ face }) => face),
    );
    for (const [i, { name, out, flat }] of marks.entries()) {
      expect([gaps[i], faces[i]], name).toEqual(["red", "blue"]);
      expect(Math.abs(out), name).toBeLessThan(12);
      expect(flat, name).toBeGreaterThanOrEqual(1);
    }
  });
}

test("a dot is smaller than whatever has something to show", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const widths = await page
    .getByTestId("fillings")
    .evaluate((row) =>
      Array.from(row.children, (mark) => [
        mark.getAttribute("title"),
        mark.querySelector("[data-slot=avatar-mark-badge]")?.getBoundingClientRect().width,
      ]),
    );
  expect(Object.fromEntries(widths)).toEqual({
    dot: 10,
    text: 15,
    picture: 15,
    icon: 15,
    avatar: 15,
    presence: 15,
  });
});

test("an avatar keeps the ring it has around it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const beside = await page.getByTestId("ringed").evaluateAll((roots) =>
    roots.flatMap((root) => {
      const { left, top, width, height } = root.getBoundingClientRect();
      const middle = { x: left + width / 2, y: top + height / 2 };
      return [
        { x: left - 3, y: middle.y },
        { x: left + width + 3, y: middle.y },
        { x: middle.x, y: top - 3 },
      ];
    }),
  );
  expect(beside).toHaveLength(6);
  expect(await coloursAt(page, beside)).toEqual(Array(6).fill("blue"));
  // The room for the ring is no part of the avatar: it takes no place and no clicks.
  const boxes = await page.getByTestId("ringed").evaluateAll((roots) =>
    roots.map((root) => {
      root.scrollIntoView();
      const { left, top, width, height } = root.getBoundingClientRect();
      const at = (x: number) => root.contains(document.elementFromPoint(x, top + height / 2));
      return { width, height, inside: at(left + 2), outside: at(left - 3) };
    }),
  );
  expect(boxes).toEqual(Array(2).fill({ width: 40, height: 40, inside: true, outside: false }));
});

test("in a group each mark stands before the next avatar", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const inFront = await page.getByTestId("group").evaluate((group) => {
    group.scrollIntoView();
    return Array.from(group.querySelectorAll("[data-slot=avatar-mark-badge]"), (badge) => {
      const box = badge.getBoundingClientRect();
      const at = document.elementFromPoint(box.right - 2, box.top + box.height / 2);
      return badge.contains(at);
    });
  });
  expect(inFront).toEqual([true, true, true]);
});

test("a long name stays in its box, and all of it is one stop that reads the name whole", async ({
  page,
}) => {
  await open(page);
  const link = page.getByRole("link", {
    name: /^Wilhelmina Featherstonehaugh-Montgomery ?, 120 unread/,
  });
  await expect(link).toHaveCount(1);
  const box = await link.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(200);
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ada" })).toBeFocused();
});

test("an avatar with the focus has no hole, which would cut its ring off", async ({ page }) => {
  await open(page);
  const link = page.getByRole("link", { name: "Ada" });
  const hole = () =>
    link.evaluate((el) => {
      const content = el.closest("[data-slot=avatar-mark-content]");
      return content && getComputedStyle(content).maskImage;
    });
  expect(await hole()).toContain("radial-gradient");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  expect(await hole()).toBe("none");
});
