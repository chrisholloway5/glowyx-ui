import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ClashField, joinFields, SaveClash, type SaveClashProps } from "./save-clash.js";

const title: ClashField = {
  name: "title",
  label: "Title",
  base: "Plan",
  mine: "My plan",
  theirs: "Her plan",
};
const due: ClashField = {
  name: "due",
  label: "Due",
  base: "10 May",
  mine: "12 May",
  theirs: "14 May",
};
const note: ClashField = { name: "note", label: "Note", base: "", mine: "", theirs: "Urgent" };
const fields = [title, due, note];
const their = { name: "Ben" };

const draw = (over: Partial<SaveClashProps> = {}) => (
  <SaveClash
    fields={fields}
    their={their}
    onResolve={() => {}}
    locale="en-GB"
    timeZone="UTC"
    {...over}
  />
);
const root = () => document.querySelector("[data-slot=save-clash]") as HTMLElement;
const group = (name: string) => screen.getByRole("radiogroup", { name });
const choice = (name: string, label: RegExp) =>
  within(group(name)).getByRole("radio", { name: label });
const save = () => screen.getByRole("button", { name: "Save" });
const said = () => root().querySelector("[data-slot=announcer]")?.textContent;

describe("joinFields", () => {
  const x = (base: unknown, mine: unknown, theirs: unknown) =>
    joinFields([{ name: "f", label: "F", base, mine, theirs }]);
  const joined = (value: unknown, from: string) => ({
    joined: [{ name: "f", value, from }],
    open: [],
  });
  const nothing = { joined: [], open: [] };

  it("has nine cases", () => {
    // Nothing changed; only theirs; only mine; both the same; both different.
    expect(x("a", "a", "a")).toEqual(nothing);
    expect(x("a", "a", "b")).toEqual(joined("b", "theirs"));
    expect(x("a", "b", "a")).toEqual(joined("b", "mine"));
    expect(x("a", "b", "b")).toEqual(joined("b", "both"));
    expect(x("a", "b", "c")).toEqual({ joined: [], open: ["f"] });
    // Empty before: one added, both added the same, both added differently, one cleared.
    expect(x(undefined, undefined, "b")).toEqual(joined("b", "theirs"));
    expect(x(null, "b", "b")).toEqual(joined("b", "both"));
    expect(x("", "b", "c")).toEqual({ joined: [], open: ["f"] });
    expect(x("a", "", "a")).toEqual(joined("", "mine"));
  });

  it("compares dates by time, and objects whatever the order of their keys", () => {
    expect(x(new Date(0), new Date(0), new Date(1)).joined[0]?.from).toBe("theirs");
    expect(x({ a: 1, b: [2] }, { b: [2], a: 1 }, { a: 1, b: [2] })).toEqual(nothing);
    expect(x({ a: 1 }, { a: 2 }, { a: 1 }).joined[0]?.from).toBe("mine");
    expect(x(new Set([1]), new Set([2]), new Set([1])).joined[0]?.from).toBe("mine");
    expect(x(null, undefined, null).joined[0]?.from).toBe("mine");
  });

  it("keeps a map by what is in it, and a list apart from an object", () => {
    expect(x(new Map([[1, 2]]), new Map([[1, 3]]), new Map([[1, 2]])).joined[0]?.from).toBe("mine");
    expect(x({ 0: 1 }, [1], { 0: 1 }).joined[0]?.from).toBe("mine");
  });

  it("takes an equal of the field", () => {
    const equal = (a: unknown, b: unknown) => String(a).toLowerCase() === String(b).toLowerCase();
    expect(
      joinFields([{ name: "f", label: "F", base: "a", mine: "A", theirs: "a", equal }]),
    ).toEqual(nothing);
  });
});

describe("SaveClash", () => {
  it("asks only for what both changed, preselects nothing, and lists what was joined", async () => {
    const user = userEvent.setup();
    render(draw());
    expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Ben saved this while you were editing",
    );
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    expect(choice("Due", /Mine: 12 May/)).toBeInTheDocument();
    expect(choice("Due", /Ben’s: 14 May/)).toBeInTheDocument();
    expect(choice("Due", /Before: 10 May/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "1 field joined" }));
    expect(choice("Note", /Ben’s: Urgent/)).toBeChecked();
    expect(choice("Note", /Before: Empty/)).not.toBeChecked();
  });

  it("saves the choices and what was joined, and a joined one can be changed", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    render(draw({ onResolve }));
    await user.click(choice("Title", /Mine/));
    await user.click(choice("Due", /Before/));
    await user.click(screen.getByRole("button", { name: "1 field joined" }));
    await user.click(choice("Note", /Mine/));
    await user.click(save());
    expect(onResolve).toHaveBeenCalledExactlyOnceWith({
      title: "My plan",
      due: "10 May",
      note: "",
    });
  });

  it("keeps a value nobody touched, and draws dates and lists", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    const more: ClashField[] = [
      { name: "same", label: "Same", base: 1, mine: 1, theirs: 1 },
      {
        name: "when",
        label: "When",
        base: new Date(0),
        mine: new Date("2026-05-12"),
        theirs: new Date("2026-05-14"),
      },
      { name: "tags", label: "Tags", base: [], mine: ["a", "b"], theirs: ["c"] },
      {
        name: "html",
        label: "Html",
        base: 0,
        mine: 1,
        theirs: 2,
        render: (v) => <b>n{String(v)}</b>,
      },
    ];
    render(draw({ fields: more, onResolve }));
    expect(choice("When", /Mine: 12 May 2026/)).toBeInTheDocument();
    expect(choice("Tags", /Mine: a and b/)).toBeInTheDocument();
    expect(choice("Tags", /Before: Empty/)).toBeInTheDocument();
    expect(choice("Html", /Mine: n1/)).toBeInTheDocument();
    for (const name of ["When", "Tags", "Html"]) await user.click(choice(name, /Ben/));
    await user.click(save());
    expect(onResolve.mock.calls[0]?.[0].same).toBe(1);
  });

  it("Save with open fields says how many and goes to the first", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    render(draw({ onResolve }));
    await user.click(choice("Title", /Mine/));
    await user.click(save());
    expect(onResolve).not.toHaveBeenCalled();
    expect(within(group("Due")).getAllByRole("radio")[0]).toHaveFocus();
    expect(root()).toHaveTextContent("1 field still to choose: Due");
    await waitFor(() => expect(said()).toBe("1 field still to choose: Due"));
    await user.click(choice("Due", /Mine/));
    expect(root().querySelector("[data-slot=save-clash-still]")).toBeNull();
  });

  it("is busy while it saves, takes one press, and shows a refusal", async () => {
    const user = userEvent.setup();
    let fail: (error: Error) => void = () => {};
    const onResolve = vi.fn(() => new Promise((_, reject) => (fail = reject)));
    render(draw({ fields: [title], onResolve }));
    await user.click(choice("Title", /Mine/));
    await user.click(save());
    await user.click(save());
    expect(onResolve).toHaveBeenCalledTimes(1);
    expect(save()).toHaveAttribute("aria-busy", "true");
    expect(choice("Title", /Mine/)).toHaveAttribute("aria-disabled", "true");
    await act(async () => fail(new Error("No connection.")));
    expect(root()).toHaveTextContent("No connection.");
    expect(save()).not.toHaveAttribute("aria-busy", "true");
  });

  it("new fields keep the choices that still fit, and it says so", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    const { rerender } = render(draw({ onResolve }));
    await user.click(choice("Title", /Mine/));
    await user.click(choice("Due", /Ben/));
    rerender(draw({ onResolve, fields: [title, { ...due, theirs: "20 May" }, note] }));
    expect(choice("Title", /Mine/)).toBeChecked();
    for (const radio of within(group("Due")).getAllByRole("radio")) expect(radio).not.toBeChecked();
    expect(root()).toHaveTextContent("Ben saved again. 1 choice no longer fits");
    await waitFor(() => expect(said()).toBe("Ben saved again. 1 choice no longer fits"));
    // Back to what it was: the old choice does not come back by itself.
    rerender(draw({ onResolve }));
    for (const radio of within(group("Due")).getAllByRole("radio")) expect(radio).not.toBeChecked();
    rerender(draw({ onResolve, fields: [title, due, { ...note, theirs: "Later" }] }));
    expect(root()).toHaveTextContent("Ben saved again. Your choices still fit");
  });

  it("the same fields written anew are no new clash", () => {
    const { rerender } = render(draw());
    rerender(draw({ fields: fields.map((field) => ({ ...field })) }));
    expect(root()).not.toHaveTextContent("saved again");
  });

  it("a late answer says nothing about the new clash", async () => {
    const user = userEvent.setup();
    let fail: (error: Error) => void = () => {};
    const onResolve = vi.fn(() => new Promise((_, reject) => (fail = reject)));
    const { rerender } = render(draw({ fields: [title], onResolve }));
    await user.click(choice("Title", /Mine/));
    await user.click(save());
    rerender(draw({ fields: [{ ...title, theirs: "Newer" }], onResolve }));
    expect(save()).not.toHaveAttribute("aria-busy", "true");
    await act(async () => fail(new Error("Old trouble")));
    expect(root()).not.toHaveTextContent("Old trouble");
    await user.click(save());
    expect(onResolve).toHaveBeenCalledTimes(2);
  });

  it("new fields under the focus leave it on the first open choice, or on Save", async () => {
    const user = userEvent.setup();
    const { rerender } = render(draw());
    await user.click(choice("Due", /Mine/));
    rerender(draw({ fields: [title, note] }));
    expect(within(group("Title")).getAllByRole("radio")[0]).toHaveFocus();
    rerender(draw({ fields: [note] }));
    // Not to Save: a held Enter would save what nobody has read.
    expect(screen.getByRole("heading")).toHaveFocus();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("their record deleted keeps the focus and offers two ways, and says one thing", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(draw({ onResolve, onCancel }));
    await user.click(choice("Due", /Mine/));
    rerender(draw({ onResolve, onCancel, deleted: true }));
    expect(screen.getByRole("heading")).toHaveTextContent("Ben deleted this record");
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    const keep = screen.getByRole("button", { name: "Keep mine as a new record" });
    expect(screen.getByRole("heading")).toHaveFocus();
    expect(root()).not.toHaveTextContent("saved again");
    await user.click(keep);
    expect(onResolve).toHaveBeenCalledWith({ title: "My plan", due: "12 May", note: "" });
    await user.click(screen.getByRole("button", { name: "Let my changes go" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("has Cancel and Let go only with onCancel", () => {
    const { rerender } = render(draw());
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    rerender(draw({ deleted: true }));
    expect(screen.queryByRole("button", { name: "Let my changes go" })).toBeNull();
    rerender(draw({ onCancel: () => {}, children: <button type="button">More</button> }));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
  });

  it("Another value opens the editor with the focus in it, and saves what was typed", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    const editable: ClashField = {
      ...title,
      edit: ({ value, onValueChange }) => (
        <input
          aria-label="New title"
          value={String(value)}
          onChange={(e) => onValueChange(e.target.value)}
        />
      ),
    };
    const { rerender } = render(draw({ fields: [editable], onResolve }));
    await user.click(choice("Title", /Another value/));
    const input = screen.getByRole("textbox", { name: "New title" });
    expect(input).toHaveFocus();
    expect(input).toHaveValue("My plan");
    await user.clear(input);
    await user.type(input, "Both plans");
    await user.click(save());
    expect(onResolve).toHaveBeenCalledWith({ title: "Both plans" });
    // Theirs changes: what was typed was written against the old one.
    rerender(draw({ fields: [{ ...editable, theirs: "Newer" }], onResolve }));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("offers no other value without an editor", () => {
    render(draw());
    expect(screen.queryByRole("radio", { name: /Another value/ })).toBeNull();
  });

  it("can be held by the app", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(draw({ value: {}, onValueChange }));
    await user.click(choice("Title", /Mine/));
    expect(onValueChange).toHaveBeenCalledWith({ title: { side: "mine", value: "My plan" } });
    expect(choice("Title", /Mine/)).not.toBeChecked();
    rerender(draw({ value: { title: { side: "theirs", value: "Her plan" } }, onValueChange }));
    expect(choice("Title", /Ben/)).toBeChecked();
    rerender(draw({ value: { title: { side: "theirs", value: "Old" } }, onValueChange }));
    expect(choice("Title", /Ben/)).not.toBeChecked();
  });

  it("40 fields", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    const many = Array.from({ length: 40 }, (_, n) => ({
      name: `f${n}`,
      label: `Field ${n}`,
      base: 0,
      mine: n % 2 ? 1 : 0,
      theirs: 2,
    }));
    render(draw({ fields: many, onResolve }));
    expect(screen.getByRole("button", { name: "20 fields joined" })).toBeInTheDocument();
    await user.click(save());
    expect(root()).toHaveTextContent("20 fields still to choose");
    expect(within(group("Field 1")).getAllByRole("radio")[0]).toHaveFocus();
  });

  it("another clash under the focused button takes the focus to the heading", () => {
    const { rerender } = render(draw({ fields: [note] }));
    act(() => save().focus());
    rerender(draw({ fields: [{ ...note, theirs: "Very urgent" }] }));
    expect(screen.getByRole("heading")).toHaveFocus();
    act(() => save().focus());
    rerender(draw({ fields: [note], deleted: true }));
    expect(screen.getByRole("heading")).toHaveFocus();
  });

  it("the second half of a double press, and a held Enter, save nothing", () => {
    const onResolve = vi.fn();
    const { rerender } = render(draw({ fields: [note], onResolve }));
    fireEvent.click(save(), { detail: 2 });
    expect(fireEvent.keyDown(save(), { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(save(), { key: " ", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(save(), { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(save(), { key: "Tab", repeat: true })).toBe(true);
    rerender(draw({ fields: [note], deleted: true, onResolve }));
    fireEvent.click(screen.getByRole("button", { name: /Keep mine/ }), { detail: 2 });
    expect(onResolve).not.toHaveBeenCalled();
  });

  it("saves what was joined without a touch, and can be pressed again afterwards", async () => {
    const user = userEvent.setup();
    let done: () => void = () => {};
    const onResolve = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    render(draw({ fields: [note], onResolve }));
    await user.click(save());
    expect(onResolve).toHaveBeenCalledWith({ note: "Urgent" });
    await act(async () => done());
    expect(save()).not.toHaveAttribute("aria-busy", "true");
    await user.click(save());
    expect(onResolve).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["a text", "Locked by Ben.", "Locked by Ben."],
    ["nothing", undefined, "That didn’t work. Try again."],
    ["an empty error", new Error(""), "That didn’t work. Try again."],
  ])("says a refusal that is %s, until a choice is made", async (_, thrown, seen) => {
    const user = userEvent.setup();
    render(draw({ fields: [title], onResolve: () => Promise.reject(thrown) }));
    await user.click(choice("Title", /Mine/));
    await user.click(save());
    await waitFor(() => expect(root()).toHaveTextContent(seen));
    await waitFor(() => expect(said()).toBe(seen));
    await user.click(choice("Title", /Ben/));
    expect(root().querySelector("[data-slot=save-clash-error]")).toBeNull();
  });

  it("marks the open groups as wrong after Save, and no longer after another clash", async () => {
    const user = userEvent.setup();
    const { rerender } = render(draw());
    const first = () => within(group("Title")).getAllByRole("radio")[0] as HTMLElement;
    expect(first()).not.toHaveAttribute("aria-invalid");
    await user.click(choice("Due", /Mine/));
    await user.click(save());
    expect(first()).toHaveAttribute("aria-invalid", "true");
    expect(choice("Due", /Mine/)).not.toHaveAttribute("aria-invalid");
    rerender(draw({ fields: [{ ...title, theirs: "Newer" }, due, note] }));
    expect(first()).not.toHaveAttribute("aria-invalid");
    expect(root()).not.toHaveTextContent("still to choose");
  });

  it("says how many choices no longer fit, and writes empty for every kind of nothing", async () => {
    const user = userEvent.setup();
    const { rerender } = render(draw());
    await user.click(choice("Title", /Mine/));
    await user.click(choice("Due", /Mine/));
    rerender(draw({ fields: [{ ...title, mine: null }, { ...due, mine: undefined }, note] }));
    expect(root()).toHaveTextContent("2 choices no longer fit");
    expect(choice("Title", /Mine: Empty/)).toBeInTheDocument();
    expect(choice("Due", /Mine: Empty/)).toBeInTheDocument();
  });

  it("the editor takes the focus once, when it is asked for", async () => {
    const user = userEvent.setup();
    const editable: ClashField = { ...title, edit: () => <input aria-label="New title" /> };
    const held = { title: { side: "own", value: "x" } } as const;
    render(draw({ fields: [editable, due] }));
    await user.click(choice("Title", /Another value/));
    act(() => choice("Due", /Mine/).focus());
    await user.click(choice("Due", /Mine/));
    expect(choice("Due", /Mine/)).toHaveFocus();
    render(draw({ fields: [editable], value: held }));
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
  });

  it("keeps the app's own handlers and name", async () => {
    const user = userEvent.setup();
    const heard = { onFocus: vi.fn(), onKeyDown: vi.fn() };
    render(draw({ ...heard, "aria-label": "Merge" } as Partial<SaveClashProps>));
    await user.tab();
    await user.keyboard("a");
    expect(heard.onFocus).toHaveBeenCalled();
    expect(heard.onKeyDown).toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Merge" })).toBeInTheDocument();
  });

  it("writes a date that is none as it is", () => {
    render(draw({ fields: [{ ...title, mine: new Date("x") }] }));
    expect(choice("Title", /Mine: Invalid Date/)).toBeInTheDocument();
  });

  it("takes a heading level, their time and its words", () => {
    render(
      draw({
        headingLevel: 3,
        their: { name: "Ben", at: "2026-05-05T14:20:00Z" },
        now: "2026-05-05T15:20:00Z",
        labels: { title: (name) => `${name} war schneller` },
      }),
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Ben war schneller");
    expect(root().querySelector("time")).toHaveAttribute("datetime", "2026-05-05T14:20:00.000Z");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(draw({ ref, className: "opacity-50" } as Partial<SaveClashProps>));
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(draw())).toContain("Her plan");
  });

  it("has no axe violations", async () => {
    render(draw({ onCancel: () => {} }));
    await expectNoA11yViolations(document.body);
  });
});
