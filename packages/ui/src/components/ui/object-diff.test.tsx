import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ObjectDiff, type ObjectDiffProps } from "./object-diff.js";

const before = {
  delivery: { address: { town: "Lisbon", street: "Rua A" } },
  total: 10,
  coupon: "SPRING",
};
const after = {
  delivery: { address: { town: "Porto", street: "Rua A" } },
  total: 10,
  note: "",
};

function Diff(props: Partial<ObjectDiffProps>) {
  return <ObjectDiff locale="en-US" before={before} after={after} {...props} />;
}

const rows = () =>
  Array.from(document.querySelectorAll("[data-slot=object-diff-line]"), (line) =>
    line.textContent?.replace(/\s+/g, " ").trim(),
  );
const slot = (name: string) => document.querySelector(`[data-slot=object-diff-${name}]`);
const toggle = () => screen.getByRole("switch", { name: "Only what changed" });

describe("ObjectDiff", () => {
  it("says each change with its path, the new value and the old", () => {
    render(<Diff />);
    expect(rows()).toEqual([
      "~delivery, address, town: Porto, before Lisbon",
      "−coupon: SPRING, removed",
      "+note: empty text, added",
    ]);
    expect(slot("counts")).toHaveTextContent("1 changed, 1 added, 1 removed");
    expect(screen.getByRole("group", { name: "1 changed, 1 added, 1 removed" })).toBeVisible();
  });

  it("says that nothing changed", () => {
    render(<Diff after={before} />);
    expect(slot("counts")).toHaveTextContent("Nothing changed");
    expect(rows()).toEqual([]);
  });

  it("shows what is the same too on the switch, and follows the prop", () => {
    const view = render(<Diff />);
    fireEvent.click(toggle());
    expect(rows()).toContain("total: 10");
    view.rerender(<Diff onlyChanged={false} />);
    view.rerender(<Diff onlyChanged />);
    expect(rows()).not.toContain("total: 10");
  });

  it("nests the paths in a tree of plain lists", () => {
    render(<Diff view="tree" />);
    const town = screen.getByText("Porto").closest("li") as HTMLElement;
    expect(town.parentElement?.closest("li")).toHaveTextContent(/^address/);
    expect(rows()[0]).toBe("~town: Porto, before Lisbon");
    expect(document.querySelector("[role=tree]")).toBeNull();
  });

  it("writes each kind of value so that it can be told apart", () => {
    render(
      <Diff
        before={{}}
        after={{
          a: null,
          b: undefined,
          c: Number.NaN,
          d: new Date("2027-01-02T03:04:05Z"),
          e: new Date("no"),
          f: false,
          g: { h: ["x", 1n], i: () => {} },
          j: "null",
        }}
      />,
    );
    expect(rows()).toEqual([
      "+a: null, added",
      "+b: undefined, added",
      "+c: NaN, added",
      "+d: 2027-01-02T03:04:05.000Z, added",
      "+e: Invalid Date, added",
      "+f: false, added",
      '+g: {"h": ["x", 1], "i": function}, added',
      "+j: null, added",
    ]);
    // "null" the text and null the value look different.
    expect(document.querySelectorAll("[data-special]")).toHaveLength(2);
  });

  it("names the paths with labelOf", () => {
    render(<Diff labelOf={(path) => (path.at(-1) === "town" ? "Town" : undefined)} />);
    expect(rows()[0]).toBe("~Town: Porto, before Lisbon");
  });

  it("keeps hidden values out of the page, also inside what is new or gone", () => {
    const { container } = render(
      <Diff
        before={{ password: "old-secret", gone: { password: "gone-secret" } }}
        after={{
          password: "new-secret",
          users: [{ id: "u1", password: "first-secret", name: "Ana" }],
          keys: { deep: { token: "deep-secret" } },
        }}
        listKey="id"
        hidden={(path) =>
          path.at(-1) === "password" || path.join(".") === "users.u1.name" || path[0] === "keys"
        }
      />,
    );
    expect(container.innerHTML).not.toContain("secret");
    expect(container.innerHTML).not.toContain("Ana");
    expect(rows()).toContain("~password: changed, not shown");
    expect(rows()).toContain("+keys: added, not shown");
    expect(rows()).toContain('+users: [{"id": "u1", "password": •••, "name": •••}], added');
    expect(rows()).toContain('−gone: {"password": •••}, removed');
  });

  it("leaves ignored paths out, also inside what is new", () => {
    render(
      <Diff before={{}} after={{ a: { at: 1, x: 2 } }} ignore={(path) => path.at(-1) === "at"} />,
    );
    expect(rows()).toEqual(['+a: {"x": 2}, added']);
  });

  it("finds moved entries of a list by their key", () => {
    render(
      <Diff
        before={{ lines: [{ sku: "a" }, { sku: "b" }, { sku: "c" }] }}
        after={{ lines: [{ sku: "c" }, { sku: "a" }, { sku: "b" }] }}
        listKey="sku"
      />,
    );
    expect(rows()).toEqual(["↕lines, c: moved from place 3 to place 1"]);
    expect(slot("counts")).toHaveTextContent("1 moved");
  });

  it("cuts a long value only with a button that shows all of it", () => {
    const long = "x".repeat(500);
    render(<Diff before={{ a: "y" }} after={{ a: long }} />);
    expect(slot("value")).not.toHaveTextContent(long);
    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(slot("value")).toHaveTextContent(long);
    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    expect(slot("value")).not.toHaveTextContent(long);
  });

  it("says that a value which holds itself was not followed", () => {
    const one: Record<string, unknown> = {};
    one.self = one;
    const two: Record<string, unknown> = { n: 1 };
    two.self = two;
    render(<Diff before={one} after={two} />);
    expect(slot("circle")).toHaveTextContent(
      "A value that holds itself, or lies very deep, was not followed.",
    );
  });

  it("writes a new value that holds itself", () => {
    const one: Record<string, unknown> = {};
    one.self = one;
    render(<Diff before={{}} after={{ a: one }} />);
    expect(rows()).toEqual(['+a: {"self": …}, added']);
  });

  it("shows ten thousand paths a part at a time", () => {
    const many = (n: number) =>
      Object.fromEntries(Array.from({ length: 10_000 }, (_, i) => [`k${i}`, n]));
    render(<Diff before={many(1)} after={many(2)} />);
    expect(rows()).toHaveLength(100);
    expect(slot("counts")).toHaveTextContent("10,000 changed");
    const more = screen.getByRole("button", { name: "Show 100 more of 9,900" });
    fireEvent.click(more);
    expect(rows()).toHaveLength(200);
  });

  it("puts the focus on the first new line when the button for more goes", () => {
    const many = (n: number) =>
      Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`k${i}`, n]));
    render(<Diff before={many(1)} after={many(2)} />);
    const more = screen.getByRole("button", { name: "Show 1 more of 1" });
    act(() => more.focus());
    fireEvent.click(more);
    expect(document.activeElement).toHaveAttribute("data-slot", "object-diff-line");
    expect(document.activeElement).toHaveTextContent("k100");
  });

  it("keeps the focus inside when new records take away what had it", () => {
    const view = render(<Diff before={{ a: "y" }} after={{ a: "x".repeat(500) }} />);
    const button = screen.getByRole("button", { name: "Show all" });
    act(() => button.focus());
    view.rerender(<Diff before={{ a: "y" }} after={{ a: "short" }} />);
    expect(slot("root") ?? document.querySelector("[data-slot=object-diff]")).toHaveFocus();
    act(() => toggle().focus());
    view.rerender(<Diff />);
    expect(toggle()).toHaveFocus();
  });

  it("tells the items of a list without a key by their place, and leaves ignored ones out", () => {
    render(
      <Diff
        before={{}}
        after={{ a: [{ password: "p-one" }, "skipped"] }}
        hidden={(path) => path.join(".") === "a.0.password"}
        ignore={(path) => path.join(".") === "a.1"}
      />,
    );
    expect(rows()).toEqual(['+a: [{"password": •••}], added']);
  });

  it("writes a value that stands twice both times", () => {
    const shared = { n: 1 };
    render(<Diff before={{}} after={{ a: [shared, shared] }} />);
    expect(rows()).toEqual(['+a: [{"n": 1}, {"n": 1}], added']);
    expect(slot("circle")).toBeNull();
  });

  it("says on the button whether all of a value shows", () => {
    render(<Diff before={{}} after={{ a: "x".repeat(300) }} />);
    const button = screen.getByRole("button", { name: "Show all" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("shows two values that are no records, also as a tree", () => {
    render(<Diff before={1} after={2} view="tree" />);
    // It has no path, and so no name.
    expect(rows()).toEqual(["~2, before 1"]);
    expect(document.querySelector("[data-slot=object-diff-level]:empty")).not.toBeNull();
  });

  it("keeps its own focus after more lines when a value goes later", () => {
    const many = (n: number, last: string) => ({
      ...Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`k${i}`, n])),
      long: last,
    });
    const view = render(<Diff before={many(1, "a")} after={many(2, "x".repeat(300))} />);
    fireEvent.click(screen.getByRole("button", { name: "Show 2 more of 2" }));
    act(() => screen.getByRole("button", { name: "Show all" }).focus());
    view.rerender(<Diff before={many(1, "a")} after={many(2, "b")} />);
    expect(document.querySelector("[data-slot=object-diff]")).toHaveFocus();
  });

  it.each([
    ["a number and its text", 1, "1", '"1", before 1'],
    ["nothing and its word", null, "null", '"null", before null'],
    ["a blank at the end", "Rua A", "Rua A ", '"Rua A ", before "Rua A"'],
    ["two blanks", "Rua A", "Rua  A", '"Rua  A", before "Rua A"'],
    ["a blank that doesn't break", "Rua A", "Rua\u00a0A", '"Rua\\u00a0A", before "Rua A"'],
    ["a sign nobody sees", "admin", "ad\u200bmin", '"ad\\u200bmin", before "admin"'],
    ["an accent of its own", "caf\u00e9", "cafe\u0301", '"cafe\\u0301", before "caf\u00e9"'],
    ["a large number and a number", 5, 5n, "5n, before 5"],
    [
      "a moment and its text",
      new Date(0),
      new Date(0).toISOString(),
      '"1970-01-01T00:00:00.000Z", before 1970-01-01T00:00:00.000Z',
    ],
  ])("shows what differs in values that look alike: %s", (_, from, to, text) => {
    render(<Diff before={{ x: from }} after={{ x: to }} />);
    const line = slot("change")?.textContent;
    expect(line).toBe(`x: ${text}`);
  });

  it("shows the lines and the blanks of a text", () => {
    render(<Diff before={{}} after={{ a: "one\ntwo", b: " c", d: "می\u200cخواهم" }} />);
    expect(rows()).toEqual([
      '+a: "one\\ntwo", added',
      '+b: " c", added',
      "+d: می\u200cخواهم, added",
    ]);
  });

  it("writes no key and no number of what stands below a hidden path", () => {
    const { container } = render(
      <Diff
        before={{ tokens: { "sk-secret-1": 1 }, users: [{ email: "secret@example.com", n: 1 }] }}
        after={{
          tokens: { "sk-secret-1": 1, "sk-secret-2": 1 },
          users: [{ email: "secret@example.com", n: 2 }],
        }}
        listKey="email"
        hidden={(path) => path[0] === "tokens" || path.at(-1) === "email"}
      />,
    );
    expect(container.innerHTML).not.toContain("secret");
    expect(rows()).toEqual(["~tokens: changed, not shown", "~users, 0, n: 2, before 1"]);
    fireEvent.click(toggle());
    expect(container.innerHTML).not.toContain("secret");
  });

  it("doesn't write what is hidden through a value that holds its holder", () => {
    interface User {
      password: string;
      sessions: { id: string; user: User }[];
    }
    const user = (...ids: string[]) => {
      const made: User = { password: "secret", sessions: [] };
      made.sessions = ids.map((id) => ({ id, user: made }));
      return { user: made };
    };
    const { container } = render(
      <Diff
        before={user("a")}
        after={user("a", "b")}
        listKey="id"
        hidden={(path) => path.join(".") === "user.password"}
      />,
    );
    expect(rows()).toEqual(['+user, sessions, b: {"id": "b", "user": …}, added']);
    expect(container.innerHTML).not.toContain("secret");
  });

  it("writes a very deep value without breaking the page", () => {
    let deep: unknown = 1;
    for (let i = 0; i < 50_000; i++) deep = { a: deep };
    render(<Diff before={{ b: deep }} after={{ c: deep, b: { a: { a: 1 } } }} view="tree" />);
    expect(rows()).toHaveLength(2);
  });

  it("compares again only when something it compares has changed", () => {
    const ignore = vi.fn(() => false);
    const view = render(<Diff ignore={ignore} />);
    ignore.mockClear();
    view.rerender(<Diff ignore={ignore} className="opacity-50" />);
    expect(ignore).not.toHaveBeenCalled();
    view.rerender(<Diff ignore={ignore} after={{}} />);
    expect(ignore).toHaveBeenCalled();
    expect(slot("counts")).toHaveTextContent("3 removed");
  });

  it("tells the buttons for long values apart", () => {
    const long = "x".repeat(300);
    render(<Diff before={{ a: long, b: 1 }} after={{ a: `${long}y`, b: long }} />);
    const buttons = screen.getAllByRole("button", { name: "Show all" });
    expect(buttons).toHaveLength(3);
    expect(buttons[0]).toHaveAccessibleDescription("a");
    expect(buttons[1]).toHaveAccessibleDescription("a before");
    expect(buttons[2]).toHaveAccessibleDescription("b");
  });

  it('names an empty key, and keeps the places 1 and "1" apart in a tree', () => {
    render(<Diff before={{ "": 1 }} after={{ "": 2 }} />);
    expect(rows()).toEqual(['~"": 2, before 1']);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const list = (n: number) => [
      { id: 1, n },
      { id: "1", n },
    ];
    render(<Diff before={list(1)} after={list(2)} listKey="id" view="tree" />);
    expect(rows()).toHaveLength(3);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("can write every word in another language", () => {
    const labels = Object.fromEntries(
      ["none", "onlyChanged", "before", "wasAdded", "wasRemoved", "emptyText", "showAll"]
        .concat(["showLess", "circle"])
        .map((name) => [name, "ß"]),
    );
    const functions = Object.fromEntries(
      ["changed", "added", "removed", "moved", "wasMoved", "hidden", "more"].map((name) => [
        name,
        () => "ß",
      ]),
    );
    const one: Record<string, unknown> = {};
    one[1] = one;
    const { container } = render(
      <Diff
        labels={{ ...labels, ...functions }}
        hidden={(path) => path[0] === "5"}
        listKey="id"
        before={{ 1: 1, 2: 2, 3: [{ id: 1 }, { id: 2 }], 5: 1, 7: one, ...Array(300).fill(1, 9) }}
        after={{
          1: "",
          4: "1".repeat(300),
          3: [{ id: 2 }, { id: 1 }],
          5: 2,
          7: 1,
          ...Array(300).fill(2, 9),
        }}
      />,
    );
    expect(container.textContent).not.toMatch(/[a-z]{2}/i);
  });

  it("takes the words of another language and its numbers", () => {
    render(<Diff locale="de-DE" labels={{ changed: (n) => `${n} geändert` }} />);
    expect(slot("counts")).toHaveTextContent("1 geändert");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ObjectDiff before={before} after={after} ref={ref} className="opacity-50" size="sm" />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("data-size", "sm");
  });

  it("renders on a server", () => {
    expect(renderToString(<Diff />)).toContain("Porto");
  });

  it("has no axe violations", async () => {
    render(<Diff view="tree" />);
    await expectNoA11yViolations(document.body);
  });
});
