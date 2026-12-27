import { afterEach, describe, expect, it } from "vitest";
import { type RowFocus, rowFocus } from "./row-focus.js";

/** A table with a link and a button in each row, wired as React does it. */
function build(rows: readonly string[]) {
  const root = document.createElement("div");
  const line = (name: string) =>
    `<tr id="${name}"><td><a href="#${name}">Open ${name}</a></td><td><button>Delete ${name}</button></td></tr>`;
  root.innerHTML = `<table><thead><tr><th><button>Sort</button></th></tr></thead><tbody>${rows.map(line).join("")}</tbody></table>`;
  document.body.append(root);
  const focus = rowFocus();
  root.addEventListener("focusin", ({ target }) =>
    focus.handlers.onFocus({ target: target as Element, currentTarget: root }),
  );
  // As React does, which tells nobody of a focus that goes with its element.
  root.addEventListener("focusout", ({ target }) => {
    if ((target as Element).isConnected) focus.handlers.onBlur({ target: target as Element });
  });
  return { root, focus };
}

const button = (name: string) =>
  [...document.querySelectorAll<HTMLElement>("a, button")].find(
    ({ textContent }) => textContent === name,
  ) as HTMLElement;

async function drop(focus: RowFocus, root: Element, ...ids: string[]) {
  focus.settle(root);
  for (const id of ids) document.getElementById(id)?.remove();
  focus.settle(root);
  await Promise.resolve();
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("rowFocus", () => {
  it("goes to the same cell of the row that takes the place", async () => {
    const { root, focus } = build(["a", "b", "c"]);
    button("Delete b").focus();
    await drop(focus, root, "b");
    expect(document.activeElement).toBe(button("Delete c"));
    button("Open a").focus();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Open c"));
  });

  it("goes to the row before after the last one, and then to the table's first button", async () => {
    const { root, focus } = build(["a", "b"]);
    button("Delete b").focus();
    await drop(focus, root, "b");
    expect(document.activeElement).toBe(button("Delete a"));
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Sort"));
  });

  it("knows its place after other rows have come and gone", async () => {
    const { root, focus } = build(["a", "b", "c", "d"]);
    button("Delete c").focus();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Delete c"));
    await drop(focus, root, "c");
    expect(document.activeElement).toBe(button("Delete d"));
  });

  it("takes another control of the row when that cell has none", async () => {
    const { root, focus } = build(["a", "b"]);
    button("Delete b").remove();
    button("Delete a").focus();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Open b"));
  });

  it("holds for a menu that a row has opened elsewhere on the page", async () => {
    const { root, focus } = build(["a", "b"]);
    button("Delete a").focus();
    const menu = document.createElement("button");
    document.body.append(menu);
    menu.focus();
    // React sends the focus of a portal by the row that has opened it.
    focus.handlers.onFocus({ target: menu, currentTarget: root });
    menu.remove();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Delete b"));
  });

  it("leaves people alone who have left the table, or never were in it", async () => {
    const { root, focus } = build(["a", "b", "c"]);
    await drop(focus, root, "c");
    expect(document.activeElement).toBe(document.body);
    button("Delete a").focus();
    button("Delete a").blur();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(document.body);
  });

  it("counts the rows of the table around, not those of one in a cell", async () => {
    const { root, focus } = build(["a", "b"]);
    const cell = document.querySelector("#a td") as HTMLElement;
    cell.innerHTML =
      "<table><tbody><tr><td></td><td><button>Inner</button></td></tr></tbody></table>";
    button("Inner").focus();
    await drop(focus, root, "a");
    expect(document.activeElement).toBe(button("Open b"));
  });
});
