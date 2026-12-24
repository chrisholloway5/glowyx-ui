import { afterEach, describe, expect, it, vi } from "vitest";
import { focusTarget } from "./skip-link-target.js";

function draw(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.getElementById("target") as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("focusTarget", () => {
  it("lends an element a tabindex and takes the outline away, until the focus leaves", () => {
    const main = draw('<main id="target">Text<button>Next</button></main>');
    expect(focusTarget(main)).toBe(true);
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute("tabindex", "-1");
    expect(main.style.outlineStyle).toBe("none");
    document.querySelector("button")?.focus();
    expect(main).not.toHaveAttribute("tabindex");
    expect(main).not.toHaveAttribute("style");
  });

  it("gives back the styles and the tabindex the element had", () => {
    const main = draw(
      '<main id="target" tabindex="-1" style="color: red; outline: 1px solid"></main>',
    );
    focusTarget(main);
    expect(main.style.outlineStyle).toBe("none");
    main.blur();
    expect(main).toHaveAttribute("tabindex", "-1");
    expect(main.style.outlineStyle).toBe("solid");
    expect(main.style.color).toBe("red");
  });

  it("gives back an outline that is only partly the element's own", () => {
    const main = draw('<main id="target" style="outline-color: red; outline-offset: 4px"></main>');
    focusTarget(main);
    main.blur();
    expect(main.style.outlineColor).toBe("red");
    expect(main.style.outlineOffset).toBe("4px");
    expect(main.style.outlineStyle).toBe("");
  });

  it("leaves a field as it is", () => {
    const input = draw('<input id="target">');
    expect(focusTarget(input)).toBe(true);
    expect(input).toHaveFocus();
    expect(input.outerHTML).toBe('<input id="target">');
  });

  it("says so when an element takes no focus, and leaves nothing behind", () => {
    const disabled = draw('<button id="target" disabled></button>');
    expect(focusTarget(disabled)).toBe(false);
    expect(disabled.outerHTML).toBe('<button id="target" disabled=""></button>');
  });

  it("is still itself after a second call", () => {
    const main = draw('<main id="target"></main>');
    focusTarget(main);
    focusTarget(main);
    main.blur();
    expect(main.outerHTML).toBe('<main id="target"></main>');
  });

  it("keeps the focus while another window has it", () => {
    const main = draw('<main id="target"></main>');
    focusTarget(main);
    // The window's blur reaches the element, which stays the document's active one.
    main.dispatchEvent(new FocusEvent("blur"));
    expect(main).toHaveAttribute("tabindex", "-1");
    main.blur();
    expect(main).not.toHaveAttribute("tabindex");
  });

  it("works inside a shadow root", () => {
    const host = draw('<div id="target"></div>');
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<main></main>";
    const main = root.querySelector("main") as HTMLElement;
    const focus = vi.spyOn(main, "focus");
    expect(focusTarget(main)).toBe(true);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(root.activeElement).toBe(main);
  });
});
