import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

test.use({ viewport: { width: 320, height: 800 } });

const open = fixture("display");

for (const dir of ["ltr", "rtl"] as const) {
  test(`avatars in a group overlap whatever they are drawn as, in ${dir}`, async ({ page }) => {
    await open(page, { dir });
    // Two plain ones, one that opens a tooltip, one in a link, one in a tooltip's button, and one
    // with corners of its own.
    const avatars = await page.getByTestId("avatars").evaluate((group) =>
      Array.from(group.children, (el) => {
        const { left, right, width, height } = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        const line = s.textDecorationLine;
        return { left, right, width, height, ring: s.boxShadow, corner: s.borderRadius, line };
      }),
    );
    expect(avatars).toHaveLength(6);
    for (const [i, avatar] of avatars.entries()) {
      expect([avatar.width, avatar.height], `avatar ${i}`).toEqual([40, 40]);
      expect(avatar.ring, `the ring of avatar ${i}`).toContain("0px 0px 0px 2px");
      expect(avatar.line, `the line under avatar ${i}`).toBe("none");
      const before = avatars[i - 1];
      if (!before) continue;
      const overlap = dir === "ltr" ? before.right - avatar.left : avatar.right - before.left;
      expect(overlap, `avatar ${i} over the one before it`).toBeCloseTo(8, 1);
    }
    const corners = avatars.map((avatar) => Number.parseFloat(avatar.corner));
    expect(Math.min(...corners.slice(0, 5)), "the round ones").toBeGreaterThanOrEqual(20);
    expect(corners[5], "the one with its own corners").toBeLessThan(20);
  });
}

/** The colours of points in the viewport, as red, green and blue. */
async function pixels(page: Page, points: { x: number; y: number }[]) {
  const picture = (await page.screenshot()).toString("base64");
  return page.evaluate(
    async ([data, at]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      return at.map(({ x, y }) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3));
    },
    [picture, points] as const,
  );
}

test("the ring of each avatar in a group shows over the one before it", async ({ page }) => {
  // One fill for all, so that only the ring can tell two neighbours apart.
  await open(page, {
    host: "[data-slot=avatar-fallback] { background: blue; color: transparent }",
  });
  const seams = await page.getByTestId("avatars").evaluate((group) =>
    Array.from(group.children)
      .slice(1)
      .map((el) => {
        const { left, top, height } = el.getBoundingClientRect();
        return { x: Math.floor(left) - 1, y: Math.floor(top + height / 2) };
      }),
  );
  expect(seams).toHaveLength(5);
  for (const [i, [red]] of (await pixels(page, seams)).entries())
    expect(red, `the ring of avatar ${i + 1}`).toBeGreaterThan(200);
});

test("words after the avatars in a group keep a margin of their own", async ({ page }) => {
  await open(page);
  const [gap, off] = await page.getByTestId("counted").evaluate((group) => {
    const [, last, others] = Array.from(group.children, (el) => el.getBoundingClientRect());
    if (!last || !others) throw new Error("no words");
    const words = document.createRange();
    words.selectNodeContents(group.children[1]?.firstChild as Element);
    const text = words.getBoundingClientRect();
    return [others.left - last.right, (text.left + text.right) / 2 - (last.left + last.right) / 2];
  });
  expect(gap).toBeCloseTo(12, 1);
  // Nothing covers the last avatar, so its initials are in its middle.
  expect(off).toBeCloseTo(0, 0);
});

test("small avatars overlap less, which leaves room for their initials", async ({ page }) => {
  await open(page);
  const [overlap, off] = await page.getByTestId("small").evaluate((group) => {
    const [, wide, next] = Array.from(group.children, (el) => el.getBoundingClientRect());
    if (!wide || !next) throw new Error("no avatars");
    const words = document.createRange();
    words.selectNodeContents(group.children[1]?.firstChild as Element);
    const text = words.getBoundingClientRect();
    const middle = (wide.left + next.left - 2) / 2;
    return [wide.right - next.left, (text.left + text.right) / 2 - middle];
  });
  expect(overlap).toBeCloseTo(6, 1);
  expect(off).toBeCloseTo(0, 0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`initials stand in the middle of what shows of their avatar, in ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    const off = await page.getByTestId("avatars").evaluate((group) => {
      const ltr = getComputedStyle(group).direction === "ltr";
      return Array.from(group.children, (el) => {
        const own = el.getBoundingClientRect();
        const next = el.nextElementSibling?.getBoundingClientRect();
        // The next avatar and its 2px ring cover the end of this one.
        const left = next && !ltr ? next.right + 2 : own.left;
        const right = next && ltr ? next.left - 2 : own.right;
        const words = document.createRange();
        words.selectNodeContents(el.querySelector("[data-slot=avatar-fallback]") as Element);
        const text = words.getBoundingClientRect();
        return (text.left + text.right) / 2 - (left + right) / 2;
      });
    });
    expect(off).toHaveLength(6);
    for (const [i, by] of off.entries()) expect(by, `avatar ${i}`).toBeCloseTo(0, 0);
  });
}

test("avatars in a group stay where they are while one has its popover open", async ({ page }) => {
  await open(page);
  const people = page.getByTestId("people");
  const places = () =>
    people.locator("[data-slot=popover-trigger]").evaluateAll((els) =>
      els.map((el) => {
        const words = document.createRange();
        words.selectNodeContents(el);
        return [el.getBoundingClientRect().left, words.getBoundingClientRect().left];
      }),
    );
  const closed = await places();
  for (const initials of ["AL", "JD"]) {
    await people.getByText(initials).click();
    await expect(page.getByText("Profile")).toBeVisible();
    expect(await people.locator("> *").count(), "Base UI's own elements").toBeGreaterThan(3);
    expect(await places(), `${initials} open`).toEqual(closed);
    await page.keyboard.press("Escape");
    await expect(page.getByText("Profile")).toHaveCount(0);
  }
});

/** How far the middle of a checkbox is below the middle of the line it stands in. */
function offsets(page: Page) {
  return page.getByTestId("orders").evaluate((table) =>
    Array.from(table.querySelectorAll("[data-slot=checkbox]"), (box) => {
      const cell = box.parentElement as HTMLElement;
      const at = (el: Element) => {
        const { top, height } = el.getBoundingClientRect();
        return top + height / 2;
      };
      return [box.getAttribute("aria-label"), at(box) - at(cell)] as const;
    }),
  );
}

test("a checkbox in a table cell lines up with the text of its row", async ({ page }) => {
  await open(page);
  const found = await offsets(page);
  expect(found).toHaveLength(10);
  for (const [name, offset] of found) expect(Math.abs(offset), name ?? "").toBeLessThanOrEqual(0.5);
});

test("a checkbox stays in the line of its cell", async ({ page }) => {
  await open(page);
  // The words after it are beside it, not below it.
  const drop = await page.getByRole("checkbox", { name: "Gift" }).evaluate((box) => {
    const words = document.createRange();
    words.selectNodeContents(box.parentElement?.lastChild as Text);
    const at = ({ top, height }: DOMRect) => top + height / 2;
    return at(words.getBoundingClientRect()) - at(box.getBoundingClientRect());
  });
  expect(Math.abs(drop)).toBeLessThanOrEqual(0.5);
  // And it goes where the cell's text goes.
  const middle = await page.getByRole("checkbox", { name: "Paid" }).evaluate((box) => {
    const at = ({ left, width }: DOMRect) => left + width / 2;
    const cell = box.parentElement as HTMLElement;
    return at(box.getBoundingClientRect()) - at(cell.getBoundingClientRect());
  });
  expect(Math.abs(middle)).toBeLessThanOrEqual(0.5);
});

test("a selected row has a background, and one that says false has none", async ({ page }) => {
  await open(page);
  const fills = await page
    .getByTestId("orders")
    .locator("tbody tr")
    .evaluateAll((rows) => rows.map((row) => getComputedStyle(row).backgroundColor));
  const none = "rgba(0, 0, 0, 0)";
  const marked = [false, true, false, true, false, true, false, false];
  expect(fills.map((fill) => fill !== none)).toEqual(marked);
  expect(fills[1]).toBe(fills[3]);
  expect(fills[1]).toBe(fills[5]);
});

for (const dark of [false, true]) {
  test(`what a selected row holds stands out from it, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    await open(page, { dark });
    const found = await page.getByTestId("orders").evaluate((table) => {
      const row = table.querySelector("[data-selected=true]") as Element;
      const context = document.createElement("canvas").getContext("2d", {
        willReadFrequently: true,
      }) as CanvasRenderingContext2D;
      /** The contrast of a fill with the row's own, both over the page's background. */
      const light = (...fills: string[]) => {
        for (const fill of fills) {
          context.fillStyle = fill;
          context.fillRect(0, 0, 1, 1);
        }
        const [r = 0, g = 0, b = 0] = [...context.getImageData(0, 0, 1, 1).data].map((byte) => {
          const part = byte / 255;
          return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      };
      const page = getComputedStyle(document.documentElement).getPropertyValue("--background");
      const fill = getComputedStyle(row).backgroundColor;
      return ["avatar-fallback", "skeleton", "badge][data-variant=secondary"].map((slot) => {
        const part = row.querySelector(`[data-slot=${slot}]`) as Element;
        const own = light(page, fill, getComputedStyle(part).backgroundColor);
        const behind = light(page, fill);
        return [slot, Math.max(own, behind) / Math.min(own, behind)] as const;
      });
    });
    for (const [slot, contrast] of found) expect(contrast, slot).toBeGreaterThan(1.03);
  });
}

test("a table's caption starts where its cells do, clear of the round corner", async ({ page }) => {
  await open(page);
  const [caption, cell] = await page.getByTestId("orders").evaluate((table) => {
    const box = table.querySelector("th [data-slot=checkbox]") as Element;
    const words = document.createRange();
    words.selectNodeContents(table.querySelector("caption") as Element);
    return [words.getBoundingClientRect().left, box.getBoundingClientRect().left];
  });
  expect(caption).toBeCloseTo(cell ?? 0, 0);
});

test("a field or a text beside a button in a card's footer keeps to one line", async ({ page }) => {
  await open(page);
  const rows = await page
    .getByTestId("footers")
    .locator("[data-slot=card-footer]")
    .evaluateAll((footers) =>
      footers.map((footer) => {
        const shown = Array.from(footer.children).filter((el) => el.clientWidth > 1);
        const [first, button] = shown.map((el) => el.getBoundingClientRect());
        if (!first || !button) throw new Error("an empty footer");
        return [shown.length, button.left - first.right, button.top < first.bottom] as const;
      }),
    );
  expect(rows).toHaveLength(3);
  for (const [i, [count, gap, beside]] of rows.entries()) {
    expect(count, `footer ${i}`).toBe(2);
    expect(gap, `footer ${i}`).toBeCloseTo(12, 0);
    expect(beside, `footer ${i}`).toBe(true);
  }
});

test("buttons in a card's footer keep their lines while one holds a popover open", async ({
  page,
}) => {
  await open(page);
  const footer = page.getByTestId("buttons");
  const height = await footer.evaluate((el) => el.clientHeight);
  expect(height).toBeGreaterThan(80);
  await footer.getByRole("button", { name: "Choose a date" }).click();
  await expect(page.getByRole("dialog", { name: "Date" })).toBeVisible();
  await expect(footer.locator("[data-base-ui-focus-guard]")).not.toHaveCount(0);
  expect(await footer.evaluate((el) => el.clientHeight)).toBe(height);
});

test("cards and alerts in a grid stay as wide as the grid", async ({ page }) => {
  await open(page);
  const grid = page.getByTestId("grid");
  const widths = await grid.evaluate((box) =>
    Array.from(box.children, (el) => el.getBoundingClientRect().width),
  );
  expect(widths).toEqual([288, 288, 288]);
  // So a wide table scrolls in its own box, which the keyboard reaches.
  await expect(grid.locator("[data-slot=table-container]")).toHaveAttribute("tabindex", "0");
});

test("text without a title stands in the middle of the alert's icon", async ({ page }) => {
  await open(page);
  const off = await page
    .getByTestId("fills")
    .locator("[data-slot=alert]")
    .first()
    .evaluate((alert) => {
      const words = document.createRange();
      words.selectNodeContents(alert.querySelector("[data-slot=alert-content]") as Element);
      const icon = alert.querySelector("[data-slot=alert-icon]") as Element;
      const at = ({ top, height }: DOMRect) => top + height / 2;
      return at(words.getClientRects()[0] as DOMRect) - at(icon.getBoundingClientRect());
    });
  expect(Math.abs(off)).toBeLessThanOrEqual(1);
});

test("long text and a row of buttons stay inside a card and an alert", async ({ page }) => {
  await open(page);
  const past = await page.getByTestId("long").evaluate((box) => {
    const edge = box.getBoundingClientRect().right;
    return Array.from(box.querySelectorAll("[data-slot]"), (el) => {
      const content = document.createRange();
      content.selectNodeContents(el);
      return [el.getAttribute("data-slot"), content.getBoundingClientRect().right - edge] as const;
    }).filter(([, by]) => by > 0);
  });
  expect(past).toEqual([]);
});

test("separators, badges and alert icons print when the browser leaves out backgrounds", async ({
  page,
}) => {
  await open(page);
  const prints = await page
    .getByTestId("fills")
    .locator("[data-slot=separator], [data-slot=badge], [data-slot=alert-icon]")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).printColorAdjust));
  expect(prints).toEqual(Array(13).fill("exact"));
  // Safari and older versions of Chrome read only the prefixed name.
  const styles = await page.locator("style").allTextContents();
  expect(styles.join("")).toContain("-webkit-print-color-adjust:exact");
});

/** What a system colour is on this page. */
function systemColor(page: Page, name: string) {
  return page.evaluate((color) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.backgroundColor = color;
    const { backgroundColor } = getComputedStyle(probe);
    probe.remove();
    return backgroundColor;
  }, name);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in a ${colorScheme} contrast theme`, () => {
    test.use({ forcedColors: "active", colorScheme });

    test("a selected row is framed, and what its cells hold reads as in any other row", async ({
      page,
    }) => {
      await open(page);
      const rows = await page
        .getByTestId("orders")
        .locator("tbody tr")
        .evaluateAll((all) =>
          all.map((row) => {
            const s = getComputedStyle(row);
            // A ticked box is filled in any row: choices.spec.ts has its colours.
            const held = [...row.querySelectorAll("td, a, span")].filter(
              (el) => !el.closest("[data-slot=checkbox]"),
            );
            const looks = held.map((el) => {
              const { color, backgroundColor, forcedColorAdjust } = getComputedStyle(el);
              return `${color} ${backgroundColor} ${forcedColorAdjust}`;
            });
            const frame = s.outlineStyle === "none" ? "" : `${s.outlineWidth} ${s.outlineColor}`;
            return { frame, fill: s.backgroundColor, looks: [...new Set(looks)] };
          }),
        );
      const frame = `2px ${await systemColor(page, "Highlight")}`;
      expect(rows.map((row) => row.frame)).toEqual(["", frame, "", frame, "", frame, "", ""]);
      const [plain, selected] = rows;
      // The fill keeps its transparency and takes the page's colour, so it is not seen.
      const rgb = (color = "") => color.match(/\d+/g)?.slice(0, 3);
      expect(rgb(selected?.fill)).toEqual(rgb(await systemColor(page, "Canvas")));
      expect(selected?.looks).toEqual(plain?.looks);
    });

    test("every avatar in a group has an edge", async ({ page }) => {
      await open(page);
      const edges = await page.getByTestId("avatars").evaluate((group) =>
        Array.from(group.querySelectorAll("[data-size]"), (el) => {
          const { borderTopWidth, borderTopColor } = getComputedStyle(el);
          return [borderTopWidth, borderTopColor === getComputedStyle(el).color];
        }),
      );
      expect(edges).toEqual(Array(6).fill(["1px", true]));
    });

    test("lines, scrollbars and skeletons show, and so do Badge's and Alert's variants", async ({
      page,
    }) => {
      await open(page);
      const fills = page.getByTestId("fills");
      /** One style of every element in a slot. */
      const all = (slot: string, name: "backgroundColor" | "borderTopColor" | "color") =>
        fills
          .locator(slot)
          .evaluateAll((els, key) => els.map((el) => getComputedStyle(el)[key]), name);
      const text = await systemColor(page, "CanvasText");
      const button = await systemColor(page, "ButtonText");
      expect(await all("[data-slot=separator]", "backgroundColor")).toEqual([text, text]);
      await expect(fills.locator("[data-slot=scroll-area-thumb]")).toHaveCount(2);
      expect(await all("[data-slot=scroll-area-thumb]", "backgroundColor")).toEqual([
        button,
        button,
      ]);
      await expect(fills.locator("[data-slot=skeleton]")).toHaveCSS("border-top-width", "1px");
      expect(await all("[data-slot=skeleton]", "borderTopColor")).toEqual([text]);
      // Their colours are gone, so the words and the icons tell the variants apart.
      expect(await all("[data-slot=badge]", "borderTopColor")).toEqual(Array(7).fill(text));
      expect(await all("[data-slot=badge]", "color")).toEqual(Array(7).fill(text));
      expect(await all("[data-slot=alert]", "borderTopColor")).toEqual(Array(4).fill(text));
      expect(await all("[data-slot=alert-icon] svg", "color")).toEqual(Array(4).fill(text));
      const icons = await fills
        .locator("[data-slot=alert-icon] svg")
        .evaluateAll((els) => els.map((el) => el.innerHTML));
      expect(new Set(icons).size).toBe(4);
    });
  });
}
