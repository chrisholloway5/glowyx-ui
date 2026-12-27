import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { QueryCondition, QueryField, QueryNode } from "../../lib/query-conditions.js";
import { QueryBuilder, type QueryBuilderProps, QueryGroup, QueryRule } from "./query-builder.js";

const fields: QueryField[] = [
  { id: "name", label: "Name", kind: "text" },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "vip", label: "VIP", kind: "boolean" },
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: [
      { value: "open", label: "Open" },
      { value: "paid", label: "Paid" },
    ],
  },
];
const more = (id: string, value?: number): QueryCondition => ({
  ...{ id, field: "total", operator: "more" },
  ...(value !== undefined && { value }),
});
const query = (...rules: QueryNode["rules"]): QueryNode => ({
  id: "root",
  combinator: "and",
  rules,
});
/** Rule 1, a group with rules 2 and 3, and rule 4. */
const nested = query(
  more("a", 1),
  { id: "G", combinator: "or", rules: [more("b", 2), more("c", 3)] },
  more("d", 4),
);

const button = (name: string) => screen.getByRole("button", { name });
const box = (name: string) => screen.getByRole("combobox", { name });
const sentence = () => document.querySelector("[data-slot=query-builder-sentence]")?.textContent;
const last = (onValueChange: ReturnType<typeof vi.fn>) =>
  onValueChange.mock.lastCall?.[0] as QueryNode;
const choose = async (menu: string, item: string) => {
  await userEvent.click(button(menu));
  await userEvent.click(await screen.findByRole("menuitem", { name: item }));
};

function Builder(props: Partial<QueryBuilderProps>) {
  return <QueryBuilder aria-label="Rules" locale="en-US" fields={fields} {...props} />;
}

/** Its owner takes a change only later, when `accept` is called. */
function Late({ onAsk }: { onAsk: (accept: () => void) => void }) {
  const [value, setValue] = useState(nested);
  return (
    <>
      <Builder value={value} onValueChange={(next) => onAsk(() => setValue(next))} />
      <input aria-label="Elsewhere" />
    </>
  );
}

afterEach(() => vi.useRealTimers());

describe("QueryBuilder", () => {
  it("begins with nothing, and puts the focus into what is added", async () => {
    const onValueChange = vi.fn();
    render(<Builder onValueChange={onValueChange} />);
    expect(screen.getByText("Everything matches")).toBeVisible();
    expect(sentence()).toBeUndefined();
    await userEvent.click(button("Add rule"));
    expect(last(onValueChange).rules).toEqual([
      { id: "rule-2", field: "name", operator: "contains" },
    ]);
    expect(box("Field of rule 1")).toHaveFocus();
    await userEvent.type(screen.getByRole("textbox", { name: "Value of rule 1" }), "Ada");
    expect(last(onValueChange).rules).toMatchObject([{ value: "Ada" }]);
    expect(sentence()).toBe("Name contains Ada");
    await userEvent.clear(screen.getByRole("textbox", { name: "Value of rule 1" }));
    expect(last(onValueChange).rules[0]).not.toHaveProperty("value");
  });

  it("adds a group with the other word and a rule, as deep as it may", async () => {
    const onValueChange = vi.fn();
    render(<Builder maxDepth={2} onValueChange={onValueChange} />);
    await userEvent.click(button("Add group"));
    expect(last(onValueChange).rules).toMatchObject([{ combinator: "or", rules: [{}] }]);
    expect(box("Field of rule 1")).toHaveFocus();
    const inner = screen.getByRole("group", { name: "Group 2, any of these, 1 rule" });
    expect(within(inner).queryByRole("button", { name: "Add group" })).toBeNull();
    expect(within(inner).getByRole("button", { name: "Add rule" })).toBeVisible();
    // And a rule in the last group can't be put into one more.
    await userEvent.click(button("More for rule 1"));
    await screen.findByRole("menuitem", { name: "Duplicate" });
    expect(screen.queryByRole("menuitem", { name: "Put into a group" })).toBeNull();
  });

  it("names every group and every control", async () => {
    render(<Builder defaultValue={nested} sortable allowNot />);
    expect(screen.getByRole("group", { name: "Rules" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Group 1, all of these, 3 rules" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Group 2, any of these, 2 rules" })).toBeVisible();
    for (const name of ["Field", "Operator"]) {
      for (const number of [1, 2, 3, 4]) expect(box(`${name} of rule ${number}`)).toBeVisible();
    }
    expect(screen.getByRole("textbox", { name: "Value of rule 3" })).toHaveValue("3");
    expect(sentence()).toBe(
      "Total is more than 1, (Total is more than 2 or Total is more than 3), and Total is more than 4",
    );
    await expectNoA11yViolations(document.body);
  });

  it("asks a group for all, any, none or not all", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Builder defaultValue={nested} onValueChange={onValueChange} />);
    const word = box("Rules of group 2");
    expect(within(word).getAllByRole("option")).toHaveLength(2);
    await userEvent.selectOptions(word, "All of these");
    expect(last(onValueChange).rules[1]).toMatchObject({ combinator: "and" });
    rerender(<Builder defaultValue={nested} onValueChange={onValueChange} allowNot />);
    await userEvent.selectOptions(word, "None of these");
    expect(last(onValueChange).rules[1]).toMatchObject({ combinator: "or", not: true });
    // One that is turned around stays so, also where nobody can choose it.
    rerender(<Builder defaultValue={nested} onValueChange={onValueChange} />);
    expect(word).toHaveDisplayValue("None of these");
    await userEvent.selectOptions(word, "Not all of these");
    expect(last(onValueChange).rules[1]).toMatchObject({ combinator: "and", not: true });
    await userEvent.selectOptions(word, "Any of these");
    expect(JSON.stringify(last(onValueChange))).not.toContain("not");
  });

  it("puts the focus on the next rule after one is removed, or on the button", async () => {
    render(<Builder defaultValue={nested} />);
    await userEvent.click(button("Remove rule 1"));
    // Next comes the group: its word.
    expect(box("Rules of group 2")).toHaveFocus();
    await userEvent.click(button("Remove rule 1"));
    expect(box("Field of rule 1")).toHaveFocus();
    await userEvent.click(button("Remove rule 1"));
    // The group went with its last rule, and what stood behind it is next.
    expect(screen.queryByRole("group", { name: /^Group 2/ })).toBeNull();
    expect(box("Field of rule 1")).toHaveFocus();
    await userEvent.click(button("Remove rule 1"));
    expect(button("Add rule")).toHaveFocus();
    expect(screen.getByText("Everything matches")).toBeVisible();
  });

  it("copies, groups and ungroups from the menus", async () => {
    const onValueChange = vi.fn();
    render(<Builder defaultValue={query(more("a", 1), more("b", 2))} {...{ onValueChange }} />);
    await choose("More for rule 1", "Duplicate");
    expect(last(onValueChange).rules).toMatchObject([{ value: 1 }, { value: 1 }, { value: 2 }]);
    await waitFor(() => expect(box("Field of rule 2")).toHaveFocus());
    await choose("More for rule 3", "Put into a group");
    expect(last(onValueChange).rules[2]).toMatchObject({ combinator: "or", rules: [{ id: "b" }] });
    await waitFor(() => expect(button("More for rule 3")).toHaveFocus());
    await choose("More for group 2", "Ungroup");
    expect(last(onValueChange).rules).toHaveLength(3);
    await waitFor(() => expect(box("Field of rule 3")).toHaveFocus());
  });

  it("moves a rule out of a group and back", async () => {
    const onValueChange = vi.fn();
    render(<Builder defaultValue={nested} sortable onValueChange={onValueChange} />);
    const ids = () =>
      last(onValueChange).rules.map((item) =>
        "rules" in item ? item.rules.map(({ id }) => id).join("") : item.id,
      );
    await choose("More for rule 3", "Move down");
    expect(ids()).toEqual(["a", "b", "c", "d"]);
    await waitFor(() => expect(button("More for rule 3")).toHaveFocus());
    await choose("More for rule 3", "Move up");
    expect(ids()).toEqual(["a", "bc", "d"]);
    await userEvent.click(button("More for rule 1"));
    expect(await screen.findByRole("menuitem", { name: "Move up" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("can be kept by its owner, who may refuse", async () => {
    const onValueChange = vi.fn();
    render(<Builder value={nested} onValueChange={onValueChange} />);
    await userEvent.click(button("Remove rule 1"));
    expect(last(onValueChange).rules).toHaveLength(2);
    expect(box("Field of rule 4")).toBeVisible();
    // Nothing has gone, so nobody is sent on. Not later either.
    expect(button("Remove rule 1")).toHaveFocus();
  });

  it("leaves people where they have gone while its owner makes up their mind", async () => {
    let take = () => {};
    render(<Late onAsk={(accept) => (take = accept)} />);
    await userEvent.click(button("Remove rule 1"));
    await userEvent.click(screen.getByRole("textbox", { name: "Elsewhere" }));
    act(() => take());
    expect(screen.queryByRole("combobox", { name: "Field of rule 4" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Elsewhere" })).toHaveFocus();
  });

  it("gives the focus back to the button of a menu in which nothing was chosen", async () => {
    render(<Builder defaultValue={nested} />);
    await userEvent.click(button("Remove rule 1"));
    expect(box("Rules of group 2")).toHaveFocus();
    await userEvent.click(button("More for rule 3"));
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(button("More for rule 3")).toHaveFocus());
  });

  it("shows the rules as text while it is read-only", () => {
    render(<Builder defaultValue={nested} readOnly name="rules" sentence={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("Total is more than 3")).toBeVisible();
    expect(screen.getByText("Any of these")).toBeVisible();
  });

  it("does nothing while it is disabled", () => {
    render(
      <form data-testid="form">
        <Builder defaultValue={nested} disabled name="rules" />
      </form>,
    );
    for (const one of [...screen.getAllByRole("button"), ...screen.getAllByRole("combobox")]) {
      expect(one).toBeDisabled();
    }
    expect([...new FormData(screen.getByTestId("form"))]).toEqual([]);
  });

  it("speaks another language", () => {
    render(
      <Builder
        defaultValue={query(more("a", 1500))}
        locale="de-DE"
        labels={{ all: "Alle", field: (rule) => `Feld von Regel ${rule}` }}
        words={{ operators: { more: "ist mehr als" } }}
      />,
    );
    expect(sentence()).toBe("Total ist mehr als 1.500");
    expect(box("Feld von Regel 1")).toBeVisible();
    expect(screen.getByRole("group", { name: "Group 1, alle, 1 rule" })).toBeVisible();
    expect(
      within(box("Operator of rule 1")).getByRole("option", { selected: true }),
    ).toHaveTextContent("ist mehr als");
  });

  it("is there on a server, and gives its ref and its attributes on", () => {
    expect(renderToString(<Builder defaultValue={nested} />)).toContain("Value of rule 4");
    const ref = createRef<HTMLElement>();
    render(<QueryBuilder ref={ref} fields={fields} id="segment" className="mt-4" />);
    expect(ref.current).toHaveAttribute("id", "segment");
    expect(ref.current).toHaveClass("mt-4");
  });

  it("says what was built a second after the last change", () => {
    vi.useFakeTimers();
    render(<Builder />);
    fireEvent.click(button("Add rule"));
    const field = screen.getByRole("textbox", { name: "Value of rule 1" });
    const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
    for (const value of ["A", "Ad", "Ada"]) {
      fireEvent.change(field, { target: { value } });
      act(() => vi.advanceTimersByTime(400));
    }
    expect(said()).toBe("");
    act(() => vi.advanceTimersByTime(700));
    expect(said()).toBe("Name contains Ada");
  });
});

describe("A rule of QueryBuilder", () => {
  it("keeps what fits another field, and has the rest back with the old one", async () => {
    const onValueChange = vi.fn();
    render(<Builder defaultValue={query(more("a", 7))} onValueChange={onValueChange} />);
    const field = box("Field of rule 1");
    await userEvent.selectOptions(field, "Name");
    expect(last(onValueChange).rules).toEqual([{ id: "a", field: "name", operator: "contains" }]);
    await userEvent.selectOptions(field, "Due");
    await userEvent.selectOptions(field, "Total");
    expect(last(onValueChange).rules).toEqual([more("a", 7)]);
    // Once something else has been entered, the old value is over.
    await userEvent.selectOptions(field, "Name");
    await userEvent.type(screen.getByRole("textbox", { name: "Value of rule 1" }), "x");
    await userEvent.selectOptions(field, "Total");
    expect(last(onValueChange).rules[0]).not.toHaveProperty("value");
  });

  it("keeps the value over an operator that needs none", async () => {
    const onValueChange = vi.fn();
    render(<Builder defaultValue={query(more("a", 7))} onValueChange={onValueChange} />);
    const operator = box("Operator of rule 1");
    await userEvent.selectOptions(operator, "is empty");
    expect(last(onValueChange).rules[0]).toEqual({ id: "a", field: "total", operator: "empty" });
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.selectOptions(operator, "is less than");
    expect(last(onValueChange).rules[0]).toMatchObject({ value: 7 });
    await userEvent.selectOptions(operator, "is between");
    const highest = screen.getByRole("textbox", { name: "Highest value of rule 1" });
    expect(screen.getByRole("textbox", { name: "Lowest value of rule 1" })).toHaveValue("7");
    await userEvent.type(highest, "9");
    await userEvent.tab();
    expect(last(onValueChange).rules[0]).toMatchObject({ operator: "between", value: [7, 9] });
  });

  it("brings no value back from a query that was there before", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Builder value={query(more("a", 7))} onValueChange={onValueChange} />,
    );
    await userEvent.selectOptions(box("Operator of rule 1"), "is empty");
    const empty = { id: "a", field: "total", operator: "empty" };
    rerender(<Builder value={query(empty)} onValueChange={onValueChange} />);
    // Another saved one, whose first rule happens to have the same id.
    rerender(<Builder value={query({ ...empty, field: "name" })} onValueChange={onValueChange} />);
    await userEvent.selectOptions(box("Operator of rule 1"), "contains");
    expect(last(onValueChange).rules).toEqual([{ id: "a", field: "name", operator: "contains" }]);
    await userEvent.selectOptions(box("Field of rule 1"), "Total");
    expect(last(onValueChange).rules[0]).not.toHaveProperty("value");
  });

  it("has a control for each kind of value", async () => {
    const onValueChange = vi.fn();
    render(
      <Builder
        onValueChange={onValueChange}
        defaultValue={query(
          { id: "a", field: "vip", operator: "is" },
          { id: "b", field: "due", operator: "before" },
          { id: "c", field: "status", operator: "is", value: ["paid", "lost"] },
          { id: "d", field: "name", operator: "is", value: ["Ada", "Ben"] },
        )}
      />,
    );
    await userEvent.selectOptions(box("Value of rule 1"), "No");
    expect(last(onValueChange).rules[0]).toMatchObject({ value: false });
    fireEvent.change(screen.getByLabelText("Value of rule 2"), { target: { value: "2026-12-24" } });
    expect(last(onValueChange).rules[1]).toMatchObject({ value: "2026-12-24" });
    // An option that is gone is still there to be taken off.
    const status = box("Value of rule 3");
    expect(status).toHaveTextContent("Paid, lost");
    await userEvent.click(status);
    await userEvent.click(await screen.findByRole("option", { name: "lost" }));
    await userEvent.click(screen.getByRole("option", { name: "Open" }));
    expect(last(onValueChange).rules[2]).toMatchObject({ value: ["paid", "open"] });
    await userEvent.keyboard("{Escape}");
    // Several texts stay several.
    await userEvent.click(button("Remove Ada"));
    expect(last(onValueChange).rules[3]).toMatchObject({ value: ["Ben"] });
    expect(button("Remove Ben")).toBeVisible();
  });

  it("takes an editor of the field's own", async () => {
    const onValueChange = vi.fn();
    const own: QueryField = {
      ...{ id: "colour", label: "Colour", kind: "text" },
      editor: ({ value, onValueChange }) => (
        <button type="button" onClick={() => onValueChange("red")}>
          {String(value ?? "Pick")}
        </button>
      ),
    };
    render(<Builder fields={[own]} onValueChange={onValueChange} />);
    await userEvent.click(button("Add rule"));
    await userEvent.click(
      within(screen.getByRole("group", { name: "Value of rule 1" })).getByRole("button"),
    );
    expect(last(onValueChange).rules).toMatchObject([{ field: "colour", value: "red" }]);
    expect(button("red")).toBeVisible();
  });

  it("stays when its field, its operator or all fields are gone", async () => {
    const onValueChange = vi.fn();
    const old = query(
      { id: "a", field: "fax", operator: "starts", value: "0351" },
      { id: "b", field: "name", operator: "sounds", value: "Ada" },
    );
    const { rerender } = render(<Builder defaultValue={old} onValueChange={onValueChange} />);
    expect(box("Field of rule 1")).toHaveDisplayValue("fax");
    expect(box("Field of rule 1")).toHaveAccessibleDescription(/This field is gone/);
    expect(screen.getByText("starts with 0351")).toBeVisible();
    expect(box("Operator of rule 2")).toHaveDisplayValue("sounds");
    // A change elsewhere leaves it alone.
    await userEvent.selectOptions(box("Operator of rule 2"), "is");
    expect(last(onValueChange).rules[0]).toEqual(old.rules[0]);
    await userEvent.selectOptions(box("Field of rule 1"), "Name");
    expect(last(onValueChange).rules[0]).toEqual({ ...old.rules[0], field: "name" });
    rerender(<Builder defaultValue={old} fields={[]} />);
    expect(button("Add rule")).toBeDisabled();
    expect(box("Field of rule 2")).toBeVisible();
  });

  it("draws yours, in every group", () => {
    render(
      <Builder defaultValue={nested}>
        <QueryGroup data-testid="all">
          {(rule) => <QueryRule rule={rule}>{`This is ${rule.id}`}</QueryRule>}
        </QueryGroup>
      </Builder>,
    );
    expect(screen.getByTestId("all")).toContainElement(box("Field of rule 4"));
    for (const id of ["a", "b", "c", "d"]) expect(screen.getByText(`This is ${id}`)).toBeVisible();
  });
});

function InForm({ onSubmit, ...props }: Partial<QueryBuilderProps> & { onSubmit?: () => void }) {
  const [sent, setSent] = useState("");
  return (
    <form
      noValidate={props.validate === "submit"}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
        setSent(String(new FormData(event.currentTarget).get("rules")));
      }}
    >
      <Builder name="rules" {...props} />
      <button type="submit">Send</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </form>
  );
}

describe("QueryBuilder in a form", () => {
  const half = query(more("a"), more("b", 2));

  it("is sent as JSON, and only that", async () => {
    const onSubmit = vi.fn();
    render(<InForm defaultValue={nested} onSubmit={onSubmit} />);
    const form = document.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form).keys()]).toEqual(["rules"]);
    await userEvent.click(button("Send"));
    expect(JSON.parse(document.querySelector("output")?.textContent ?? "")).toEqual(nested);
  });

  it("marks what isn't finished once the form is sent", async () => {
    render(<InForm defaultValue={half} validate="submit" />);
    const value = screen.getByRole("textbox", { name: "Value of rule 1" });
    expect(value).not.toHaveAttribute("aria-invalid", "true");
    await userEvent.click(button("Send"));
    expect(value).toHaveAttribute("aria-invalid", "true");
    expect(value).toHaveAccessibleDescription("Enter a value");
    expect(screen.getAllByText("Enter a value")).toHaveLength(1);
    // One that is begun afterwards isn't blamed for it.
    await userEvent.click(button("Add rule"));
    expect(screen.getAllByText("Enter a value")).toHaveLength(1);
    await userEvent.type(value, "5");
    await userEvent.tab();
    expect(screen.queryByText("Enter a value")).toBeNull();
  });

  it("holds the form back by the browser's own check, unless told not to", async () => {
    const onSubmit = vi.fn();
    const { unmount } = render(<InForm defaultValue={half} onSubmit={onSubmit} />);
    await userEvent.click(button("Send"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a value")).toBeVisible();
    unmount();
    render(<InForm defaultValue={half} onSubmit={onSubmit} validate="never" />);
    await userEvent.click(button("Send"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Enter a value")).toBeNull();
  });

  it("marks at once when that is wanted", () => {
    render(<Builder defaultValue={half} validate="always" />);
    expect(screen.getByText("Enter a value")).toBeVisible();
  });

  it("goes back with the form", async () => {
    render(<InForm defaultValue={half} validate="submit" />);
    await userEvent.click(button("Send"));
    await userEvent.click(button("Remove rule 2"));
    await userEvent.click(button("Reset"));
    await waitFor(() => expect(box("Field of rule 2")).toBeVisible());
    expect(screen.queryByText("Enter a value")).toBeNull();
  });
});
