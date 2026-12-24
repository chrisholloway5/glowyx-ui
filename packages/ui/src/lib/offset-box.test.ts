import { afterEach, describe, expect, it } from "vitest";
import { offsetBox } from "./offset-box.js";

function element(parent: Element, values: Record<string, unknown>): HTMLElement {
  const made = document.createElement("div");
  for (const [name, value] of Object.entries({ offsetWidth: 80, offsetHeight: 30, ...values })) {
    Object.defineProperty(made, name, { value, configurable: true });
  }
  parent.append(made);
  return made;
}

describe("offsetBox", () => {
  afterEach(() => document.body.replaceChildren());

  it("adds up the way to the root, with the borders between and without its own", () => {
    const root = element(document.body, { clientLeft: 9, clientTop: 9 });
    const card = element(root, {
      offsetParent: root,
      offsetLeft: 100,
      offsetTop: 50,
      clientLeft: 2,
      clientTop: 1,
    });
    const link = element(card, {
      offsetParent: card,
      offsetLeft: 10,
      offsetTop: 20,
      clientLeft: 5,
      clientTop: 5,
    });
    expect(offsetBox(link, root)).toEqual({ x: 112, y: 71, width: 80, height: 30 });
  });

  it("follows a box between that is scrolled, not the root's own scrolling", () => {
    const root = element(document.body, {});
    root.scrollTop = 40;
    const list = element(root, {});
    list.scrollTop = 25;
    list.scrollLeft = -10;
    const row = element(list, { offsetParent: root, offsetLeft: 0, offsetTop: 100 });
    expect(offsetBox(row, root)).toEqual({ x: 10, y: 75, width: 80, height: 30 });
  });

  it("knows nothing of what is hidden or elsewhere", () => {
    const root = element(document.body, {});
    expect(offsetBox(element(root, { offsetWidth: 0, offsetHeight: 0 }), root)).toBeNull();
    expect(offsetBox(element(document.body, {}), root)).toBeNull();
  });
});
