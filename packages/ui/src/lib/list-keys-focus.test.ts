import { afterEach, describe, expect, it, vi } from "vitest";
import {
  arrange,
  enterCell,
  focusInstead,
  focusRow,
  placeOf,
  successor,
} from "./list-keys-focus.js";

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
    expect(one?.getAttribute("tabindex")).toBeNull();
    arrange(root, "a", "x");
    expect(one?.getAttribute("tabindex")).toBeNull();
    expect(two?.getAttribute("tabindex")).toBe("-1");
    const cells = [...root.querySelectorAll("[data-list-cell]")];
    expect(cells.map((cell) => cell.getAttribute("tabindex"))).toEqual(["-1", "-1"]);
    expect(focusRow(root, "c", "x")).toBe(false);
  });

  it("makes the row the stop where there are no columns, whatever stands in it", () => {
    const root = list();
    const rows = () =>
      [...root.querySelectorAll("[data-list-row]")].map((row) => row.getAttribute("tabindex"));
    arrange(root, "b", null);
    expect(rows()).toEqual(["-1", "0"]);
    for (const button of root.querySelectorAll("button")) expect(button.tabIndex).toBe(-1);
    expect(root.querySelector("[data-list-cell][tabindex]")).toBeNull();
    expect(focusRow(root, "a", null)).toBe(true);
    expect(document.activeElement).toBe(root.firstElementChild);
  });

  it("keeps out of a list that stands in a row", () => {
    const root = list();
    const inner = document.createElement("div");
    inner.dataset.listKeys = "";
    inner.innerHTML = `<div data-list-row="z"><div data-list-cell="y"><i data-list-cell="x">z</i>
      <button>three</button></div></div>`;
    root.querySelector("[data-list-cell]")?.append(inner);
    arrange(root, "b", "x");
    expect(inner.querySelectorAll("[tabindex]")).toHaveLength(0);
    arrange(root, "a", "x");
    expect(inner.querySelectorAll("[tabindex]")).toHaveLength(0);
    expect(focusRow(root, "z", "x")).toBe(false);
    expect(placeOf(root, inner.querySelector("button"), true)).toBeNull();
    expect(placeOf(inner, inner.querySelector("button"), true)?.id).toBe("z");
  });

  it("gives controls back the tabindex they had", () => {
    const root = list();
    const cell = root.querySelector("[data-list-cell]") as HTMLElement;
    cell.innerHTML = `<button tabindex="0">1</button><button>2</button><button tabindex="-1">3</button>`;
    const now = () =>
      [...cell.querySelectorAll("button")].map((each) => each.getAttribute("tabindex"));
    arrange(root, "b", "x");
    arrange(root, "b", "x");
    expect(now()).toEqual(["-1", "-1", "-1"]);
    // Several controls: the cell itself is the stop, until somebody goes in.
    arrange(root, "a", "x");
    expect(now()).toEqual(["-1", "-1", "-1"]);
    expect(cell.getAttribute("tabindex")).toBe("0");
    expect(enterCell(root, cell.parentElement as HTMLElement, cell)).toBe(true);
    expect(now()).toEqual(["0", null, "-1"]);
    expect(document.activeElement?.textContent).toBe("1");
    // The app has changed one meanwhile, and somebody is in the cell.
    cell.querySelector("button")?.setAttribute("tabindex", "3");
    arrange(root, "a", "x");
    expect(now()).toEqual(["3", null, "-1"]);
    expect(cell.getAttribute("tabindex")).toBe("-1");
    // From inside to the cell: they are out again.
    expect(focusRow(root, "a", "x")).toBe(true);
    expect(document.activeElement).toBe(cell);
    expect(now()).toEqual(["-1", "-1", "-1"]);
  });

  it("scrolls to the row, but not when it is told to stay", () => {
    const root = list();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    focusRow(root, "a", "x");
    focusRow(root, "a", "x", true);
    expect(focus.mock.calls).toEqual([[{ preventScroll: false }], [{ preventScroll: true }]]);
    focus.mockRestore();
  });

  it("puts the focus on a heading, and leaves a tabindex of its own", () => {
    document.body.innerHTML = `<h2>One</h2><h2 tabindex="0">Two</h2>`;
    for (const heading of document.querySelectorAll("h2")) {
      focusInstead(heading);
      expect(document.activeElement).toBe(heading);
    }
    const tabs = [...document.querySelectorAll("h2")].map((each) => each.getAttribute("tabindex"));
    expect(tabs).toEqual(["-1", "0"]);
  });

  it("finds the next row, else the one before", () => {
    expect(successor(["a", "b", "c"], ["a", "c"], "b")).toBe("c");
    expect(successor(["a", "b", "c"], ["a"], "c")).toBe("a");
    expect(successor(["a", "b", "c", "d"], ["a", "b", "z"], "d")).toBe("b");
    // All are new.
    expect(successor(["a", "b"], ["x", "y"], "b")).toBe("x");
    expect(successor(["a"], [], "a")).toBeNull();
  });
});
