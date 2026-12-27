import { afterEach, describe, expect, it } from "vitest";
import { arrange, focusRow, successor } from "./list-keys-focus.js";

afterEach(() => document.body.replaceChildren());

const list = () => {
  document.body.innerHTML = `<div data-list-keys="">
    <div data-list-row="a"><div data-list-cell="x"><button>one</button></div></div>
    <div data-list-row="b"><div data-list-cell="x"><button>two</button></div></div>
  </div>`;
  return document.body.firstElementChild as HTMLElement;
};

describe("list keys and the focus", () => {
  it("leaves one stop, the only control of the current cell", () => {
    const root = list();
    arrange(root, "b", "x");
    const [one, two] = root.querySelectorAll("button");
    expect(one?.getAttribute("tabindex")).toBe("-1");
    expect(two?.getAttribute("tabindex")).toBeNull();
    expect(focusRow(root, "a", "x")).toBe(true);
    expect(document.activeElement).toBe(one);
    expect(focusRow(root, "c", "x")).toBe(false);
  });

  it("finds the next row, else the one before", () => {
    expect(successor(["a", "b", "c"], ["a", "c"], "b")).toBe("c");
    expect(successor(["a", "b", "c"], ["a"], "c")).toBe("a");
    expect(successor(["a"], [], "a")).toBeNull();
  });
});
