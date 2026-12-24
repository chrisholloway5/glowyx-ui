import { afterEach, describe, expect, it } from "vitest";
import { nearControl, nearControlHover } from "./near-control.js";

afterEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
});

/** The rules as the browser read them: a selector it can't read leaves none. */
function read(css: string) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return Array.from(style.sheet?.cssRules ?? []);
}

describe("nearControl", () => {
  it("keeps the hover half to devices that hover, and the focus half to all", () => {
    const [hover, focus, ...others] = read(nearControl("[data-swap]", "color:red"));
    expect(others).toEqual([]);
    expect(hover?.cssText).toMatch(/^@media \(hover: ?hover\)/);
    expect(hover?.cssText).toContain(":hover");
    expect(focus?.cssText).toContain(":focus-visible");
    expect(focus?.cssText).not.toContain(":hover");
  });

  it("reaches a part of the target in every selector", () => {
    const css = nearControl("[data-swap]", "color:red", "::after");
    expect(css.match(/::after[,{]/g)).toHaveLength(4);
  });

  it("holds nothing that React 18 would escape", () => {
    expect(nearControl("[data-swap]", "color:red", " [data-letter]")).not.toMatch(/[&<>"']/);
  });

  it("gives the hover half alone", () => {
    const css = nearControlHover("[data-swap]", "color:red");
    expect(read(css)).toHaveLength(1);
    expect(css).not.toContain("focus");
  });

  it("answers the control around it, or itself, and nothing disabled", () => {
    // The state is what jsdom can't show: here every element is in it.
    const css = nearControlHover("[data-swap]", "").replaceAll(":hover)", ")");
    const [selector = ""] = css.slice(css.indexOf("{") + 1).split("{");
    const answers = (html: string) => {
      document.body.innerHTML = html;
      return document.querySelector("[data-swap]")?.matches(selector.replaceAll(":hover", ""));
    };
    const text = "<span data-swap>Read on</span>";
    expect(answers(`<a href="#a"><b>${text}</b></a>`)).toBe(true);
    expect(answers(`<div role="button">${text}</div>`)).toBe(true);
    expect(answers(`<details><summary>${text}</summary></details>`)).toBe(true);
    expect(answers(`<p>${text}</p>`)).toBe(true);
    expect(answers('<button data-swap type="button">Read on</button>')).toBe(true);
    expect(answers(`<button disabled>${text}</button>`)).toBe(false);
    expect(answers(`<fieldset disabled><button>${text}</button></fieldset>`)).toBe(false);
    expect(answers(`<a href="#a" aria-disabled="true">${text}</a>`)).toBe(false);
    expect(answers('<button data-swap disabled type="button">Read on</button>')).toBe(false);
  });
});
