import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { iconSizes, iconWeights, type StateIconOwnProps, stateIconProps } from "./state-icon.js";

type IconProps = StateIconOwnProps & { className?: string };

/** An icon, in the page's HTML where the star is. */
function draw({ className, ...own }: IconProps = {}, around = "*"): Element {
  const html = renderToStaticMarkup(<svg {...stateIconProps("test-icon", own, className)} />);
  document.body.innerHTML = around.split("*").join(html);
  const icon = document.querySelector("svg");
  if (!icon) throw new Error("no icon");
  return icon;
}

/** Whether its classes turn the icon on. jsdom has no Tailwind, so the selector is asked by itself. */
function isOn(icon: Element): boolean {
  if (icon.classList.contains("[--glowyx-icon-on:1]")) return true;
  for (const name of icon.classList) {
    const selector = /^\[(.+)\]:\[--glowyx-icon-on:1\]$/.exec(name)?.[1];
    if (selector) return icon.matches(selector.replaceAll("_", " ").replaceAll("&", "svg"));
  }
  return false;
}

describe("stateIconProps", () => {
  it.each([
    ["button", "<button @><span>*</span></button>"],
    ["link", '<a href="/" @>*</a>'],
    ["element with the role of a button", '<div role="button" @>*</div>'],
  ])("follows the state of a %s around it", (_, around) => {
    for (const state of ["aria-expanded", "aria-pressed", "aria-checked"]) {
      expect(isOn(draw({}, around.replace("@", `${state}="true"`))), state).toBe(true);
      expect(isOn(draw({}, around.replace("@", `${state}="false"`))), state).toBe(false);
    }
    expect(isOn(draw({}, around.replace("@", 'aria-pressed="mixed"')))).toBe(false);
    expect(isOn(draw({}, around.replace("@", "")))).toBe(false);
  });

  it("is off with no button around it", () => {
    expect(isOn(draw())).toBe(false);
  });

  it("isn't turned on by an expanded tree item or row around its button", () => {
    for (const role of ["treeitem", "row"]) {
      const around = `<div role="${role}" aria-expanded="true"><button>*</button></div>`;
      expect(isOn(draw({}, around)), role).toBe(false);
    }
  });

  it("looks at the nearest button", () => {
    const card = (outer: boolean, inner: boolean) =>
      `<div role="button" aria-expanded="${outer}"><button aria-expanded="${inner}">*</button></div>`;
    expect(isOn(draw({}, card(true, false)))).toBe(false);
    expect(isOn(draw({}, card(false, true)))).toBe(true);
    expect(isOn(draw({}, card(true, true)))).toBe(true);
  });

  it("shows what `on` says, whatever the button says", () => {
    const off = draw({ on: false }, '<button aria-expanded="true">*</button>');
    expect(isOn(off)).toBe(false);
    expect(off).toHaveAttribute("data-off");
    expect(off).not.toHaveAttribute("data-on");
    const on = draw({ on: true }, '<button aria-expanded="false">*</button>');
    expect(isOn(on)).toBe(true);
    expect(on).toHaveAttribute("data-on");
    expect(on).not.toHaveAttribute("data-off");
  });

  it("names no state while it follows: only CSS knows it", () => {
    const icon = draw({}, '<button aria-expanded="true">*</button>');
    expect(icon).not.toHaveAttribute("data-on");
    expect(icon).not.toHaveAttribute("data-off");
  });

  it("leaves its size to a Button until one is asked for", () => {
    // Button and Toggle size `svg:not([class*='size-'])`.
    const free = draw();
    expect(free).toHaveAttribute("width", "1.25rem");
    expect(free).toHaveAttribute("height", "1.25rem");
    expect(free.matches("[class*='size-']")).toBe(false);
    for (const [size, px] of [...Object.entries(iconSizes), [32, 32]]) {
      const icon = draw({ size } as IconProps);
      expect(icon).toHaveAttribute("width", `${Number(px) / 16}rem`);
      expect(icon).toHaveAttribute("height", `${Number(px) / 16}rem`);
      expect(icon.matches("[class*='size-']")).toBe(true);
    }
  });

  it("has a line for each weight", () => {
    expect(draw()).toHaveAttribute("stroke-width", "2");
    for (const [weight, width] of Object.entries(iconWeights)) {
      expect(draw({ weight } as IconProps)).toHaveAttribute("stroke-width", String(width));
    }
  });

  it("is hidden without a label, and an image with one", () => {
    expect(draw()).toHaveAttribute("aria-hidden", "true");
    expect(draw({ label: "" })).toHaveAttribute("aria-hidden", "true");
    const icon = draw({ label: "Open" });
    expect(icon).toHaveAttribute("role", "img");
    expect(icon).toHaveAccessibleName("Open");
    expect(icon).not.toHaveAttribute("aria-hidden");
  });

  it("puts the caller's classes last", () => {
    const icon = draw({ size: "lg", className: "shrink size-8" });
    expect(icon).toHaveClass("shrink", "size-8");
    expect(icon).not.toHaveClass("shrink-0");
  });
});
