import { expect, test } from "@playwright/test";
import { Button, Card, Input } from "glowyx-ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { shadowNames } from "../../../../scripts/theme/effects/shadows.ts";
import { classesOf, sheets } from "../../../../scripts/theme/effects/sheets.ts";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };

const parts = renderToStaticMarkup(
  h(
    "div",
    null,
    h(Button, null, "Send"),
    h(Button, { variant: "outline" }, "Back"),
    h(Card, { tabIndex: 0 }, "A card"),
    h(Input, { "aria-label": "Name" }),
  ),
);

test(
  "every ready style leaves a component its focus ring and its colours",
  everywhere,
  async ({ page }) => {
    await openStyled(page, parts);
    const wrong = await page.evaluate(
      (all) => {
        /** The shadows that show, one by one. */
        const layers = (el: Element) =>
          getComputedStyle(el)
            .boxShadow.split(/,(?![^(]*\))/)
            .map((layer) => layer.trim())
            .filter((layer) => !/^(?:none|rgba\(0, 0, 0, 0\).*)$/.test(layer));
        const problems: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("body > div > *")) {
          const resting = layers(el);
          el.focus({ focusVisible: true } as FocusOptions);
          const ring = layers(el).filter((layer) => !resting.includes(layer));
          const { color, backgroundColor, outlineStyle } = getComputedStyle(el);
          const what = el.dataset.slot ?? el.tagName;
          if (ring.length === 0 && el.tagName !== "DIV") problems.push(`${what} shows no focus`);
          for (const name of all) {
            el.classList.add(name);
            const now = getComputedStyle(el);
            const there = layers(el);
            if (ring.some((layer) => !there.includes(layer)))
              problems.push(`${what} ${name}: ring`);
            if (now.outlineStyle !== outlineStyle) problems.push(`${what} ${name}: outline`);
            // Glass is a surface, and brings its colours.
            if (!name.startsWith("glass-")) {
              if (now.color !== color) problems.push(`${what} ${name}: text`);
              if (now.backgroundColor !== backgroundColor) problems.push(`${what} ${name}: fill`);
            }
            el.classList.remove(name);
          }
          el.blur();
        }
        return problems;
      },
      Object.keys(sheets)
        .flatMap(classesOf)
        // For an empty element of its own.
        .filter((name) => !name.startsWith("rule-")),
    );
    expect(wrong).toEqual([]);
  },
);

test("the forty-eight differ, and win over a component's own", everywhere, async ({ page }) => {
  for (const root of ["", "dark"]) {
    await openStyled(page, parts, { root });
    const seen = await page.evaluate((names) => {
      const card = document.querySelector("[data-slot=card]") as Element;
      const own = getComputedStyle(card).boxShadow;
      return names.map((name) => {
        card.classList.add(name);
        const { boxShadow } = getComputedStyle(card);
        card.classList.remove(name);
        return boxShadow === own ? "its own" : boxShadow;
      });
    }, shadowNames);
    expect(new Set(seen).size).toBe(48);
    expect(seen).not.toContain("its own");
  }
});

test(
  "a role looks as components do today, until a theme changes it",
  everywhere,
  async ({ page }) => {
    for (const root of ["", "dark", "wireframe"]) {
      await openStyled(
        page,
        `${parts}<i id="popup" style="box-shadow: var(--popup-shadow)"></i><i id="probe"></i>`,
        { root },
      );
      /** The shadows that show, of what is found, and of an element with the class. */
      const both = (selector: string, name: string) =>
        page.evaluate(
          ([selector = "", name = ""]) => {
            const shown = (el: Element | null) =>
              el &&
              getComputedStyle(el)
                .boxShadow.split(/,(?![^(]*\))/)
                .map((layer) => layer.trim())
                .filter((layer) => !/^(?:none|rgba\(0, 0, 0, 0\).*)$/.test(layer));
            const probe = document.querySelector("#probe") as Element;
            probe.className = name;
            return [shown(document.querySelector(selector)), shown(probe)];
          },
          [selector, name],
        );
      for (const [selector, name] of [
        ["[data-slot=card]", "shadow-role-card"],
        ["button", "shadow-role-control"],
        ["#popup", "shadow-role-popup"],
        ["#popup", "shadow-role-dialog"],
        ["#popup", "shadow-role-floating"],
      ] as const) {
        const [today, role] = await both(selector, name);
        expect(role, `${name} ${root}`).toEqual(today);
      }
    }
  },
);

const offsets = (shadow: string) =>
  Array.from(shadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g), ([, x]) => Number(x));

test("the long ones fall to the end of the line", everywhere, async ({ page }) => {
  await openStyled(
    page,
    '<p class="shadow-long-4"></p><div dir="rtl"><p class="shadow-long-4"></p></div>',
  );
  const seen = await page
    .locator("p")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).boxShadow));
  const [ltr = [], rtl = []] = seen.map(offsets);
  expect(Math.max(...ltr)).toBeGreaterThan(0);
  expect(rtl.map((x) => -x || 0)).toEqual(ltr);
});

test(
  "the direction decides, not the page round it or the language",
  everywhere,
  async ({ page }) => {
    const island =
      '<p dir="ltr" class="shadow-long-4"></p><p dir="ltr" lang="ar" class="shadow-long-4"></p>' +
      '<p dir="ltr" class="edge-thick-start"></p><hr dir="ltr" class="rule-fade-start">';
    const read = () =>
      page.locator("body > div > *").evaluateAll((all) =>
        all.map((el) => {
          const { boxShadow, backgroundImage } = getComputedStyle(el);
          return [boxShadow, backgroundImage, getComputedStyle(el, "::after").backgroundPosition];
        }),
      );
    await openStyled(page, `<div>${island}</div>`);
    const alone = await read();
    await openStyled(page, `<div>${island}</div>`, { dir: "rtl" });
    expect(await read()).toEqual(alone);
    await openStyled(page, `<div>${island.replaceAll('dir="ltr"', "")}</div>`, { dir: "rtl" });
    const turned = await read();
    for (const [at, styles] of turned.entries()) expect(styles).not.toEqual(alone[at]);
  },
);

test(
  "what is inside has none of it, and strength 0 or the wireframe mode takes it away",
  everywhere,
  async ({ page }) => {
    const body = shadowNames
      .map((name) => `<p class="${name}"><b class="shadow-inset-sm">in</b></p>`)
      .join("");
    const strong = (selector: string) =>
      page.locator(selector).evaluateAll((all) =>
        all.flatMap((el) => {
          const { boxShadow } = getComputedStyle(el);
          const colours = boxShadow.match(/(?:rgba?|okl(?:ab|ch)|color)\([^)]*\)/g) ?? [];
          return colours.filter((colour) => !/[,/] 0\)$/.test(colour));
        }),
      );
    await openStyled(page, body);
    expect(new Set(await strong("b")).size).toBe(1);
    expect((await strong("p")).length).toBeGreaterThan(40);
    await openStyled(page, body, { host: ":root{--glowyx-shadow-strength:0}" });
    expect(await strong("p")).toEqual([]);
    await openStyled(page, body, { root: "wireframe" });
    expect(await strong("p")).toEqual([]);
  },
);
