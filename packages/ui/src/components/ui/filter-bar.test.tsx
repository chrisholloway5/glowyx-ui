import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  conditionsToSearch,
  type QueryCondition,
  type QueryEditorProps,
  type QueryField,
  searchToConditions,
} from "../../lib/query-conditions.js";
import {
  FilterAdd,
  FilterBar,
  type FilterBarProps,
  FilterChip,
  FilterClear,
} from "./filter-bar.js";

const fields: QueryField[] = [
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: [
      { value: "open", label: "Open" },
      { value: "waiting", label: "Waiting" },
      { value: "paid", label: "Paid" },
      { value: "late", label: "Late" },
    ],
  },
  { id: "customer", label: "Customer", kind: "text" },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "gift", label: "Gift", kind: "boolean" },
];
const open: QueryCondition = { id: "s", field: "status", operator: "is", value: ["open"] };
const ada: QueryCondition = { id: "c", field: "customer", operator: "contains", value: "Ada" };
const more: QueryCondition = { id: "t", field: "total", operator: "more", value: 100 };

const group = (name: string | RegExp) => screen.getByRole("group", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const popup = () => screen.findByRole("dialog");
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

function setUp(props: Partial<FilterBarProps> = {}) {
  const onValueChange = vi.fn<NonNullable<FilterBarProps["onValueChange"]>>();
  const view = render(<FilterBar fields={fields} onValueChange={onValueChange} {...props} />);
  /** All that was handed on, without the ids. */
  const last = () => onValueChange.mock.lastCall?.[0].map(({ id, ...rest }) => rest);
  return { ...view, onValueChange, last, user: userEvent.setup() };
}

function Editor({ field, value, onValueChange, close }: QueryEditorProps) {
  return (
    <button
      type="button"
      onClick={() => {
        onValueChange(Number(value ?? 0) + 7);
        close();
      }}
    >
      {field.label} {String(value)}
    </button>
  );
}

let draws = 0;
/** Asked for each time a chip with this field is drawn. */
const counted: QueryField = {
  id: "customer",
  label: "Customer",
  kind: "text",
  describe: () => {
    draws += 1;
    return "is counted";
  },
};
const withCounted = [counted, ...fields.slice(2)];
function CountedPage() {
  const [value, setValue] = useState<readonly QueryCondition[]>([ada, open]);
  return <FilterBar fields={withCounted} value={value} onValueChange={setValue} />;
}

/** Keeps them as an address does: reading them back numbers them anew. */
function AddressPage() {
  const [search, setSearch] = useState("gift:true customer:ada");
  return (
    <>
      <FilterBar
        fields={fields}
        value={searchToConditions(search, fields).conditions}
        onValueChange={(value) => setSearch(conditionsToSearch(value))}
      />
      <output data-testid="search">{search}</output>
    </>
  );
}

/** Opens the list of fields and takes one. */
async function choose(user: ReturnType<typeof userEvent.setup>, field: string) {
  await user.click(button("Filter"));
  await user.click(within(await popup()).getByRole("option", { name: field }));
}

afterEach(() => vi.useRealTimers());

describe("adding", () => {
  test("goes from the field to its values in one popup, and the chip comes with the first", async () => {
    const { user, onValueChange, last } = setUp();
    await choose(user, "Status");
    const list = screen.getByRole("listbox", { name: "Status" });
    expect(list).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(within(list).getByRole("option", { name: "Open" }));
    expect(last()).toEqual([{ field: "status", operator: "is", value: ["open"] }]);
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: "add" });
    expect(group("Status is Open")).toBeInTheDocument();

    // It stays open for more.
    await user.click(within(list).getByRole("option", { name: "Paid" }));
    expect(last()).toEqual([{ field: "status", operator: "is", value: ["open", "paid"] }]);
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: "change" });
    await user.keyboard("{Escape}");
    await gone();
    expect(button("Filter")).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  test("closing without a value adds nothing", async () => {
    const { user, onValueChange } = setUp();
    for (const field of ["Status", "Customer", "Total", "Due", "Gift"]) {
      await choose(user, field);
      await user.keyboard("{Escape}");
      await gone();
    }
    await user.click(button("Filter"));
    await user.click(document.body);
    await gone();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });

  test("a text waits for a pause, or for Enter, which closes the popup", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { onValueChange, last } = setUp();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await choose(user, "Customer");
    const field = screen.getByRole("textbox", { name: "Customer" });
    expect(field).toHaveFocus();
    await user.type(field, "Ad");
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(400));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await user.type(field, "a{Enter}");
    expect(last()).toEqual([{ field: "customer", operator: "contains", value: "Ada" }]);
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await gone();
  });

  test("takes the operator first where there are several, and both ends of a range", async () => {
    const { user, onValueChange, last } = setUp();
    await choose(user, "Total");
    await user.selectOptions(screen.getByRole("combobox", { name: "Total: Condition" }), "between");
    await user.type(screen.getByRole("textbox", { name: "From" }), "500{Enter}");
    // Half of a range: Enter goes on to the other half.
    expect(screen.getByRole("textbox", { name: "To" })).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("100{Enter}");
    await gone();
    expect(last()).toEqual([{ field: "total", operator: "between", value: [100, 500] }]);
    expect(group("Total is between 100 and 500")).toBeInTheDocument();
  });

  test("an operator that says it all needs no value", async () => {
    const { user, last } = setUp();
    await choose(user, "Customer");
    await user.selectOptions(screen.getByRole("combobox"), "is empty");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(last()).toEqual([{ field: "customer", operator: "empty" }]);
    expect(group("Customer is empty")).toBeInTheDocument();
  });

  test("yes or no closes the popup at once", async () => {
    const { user, last } = setUp();
    await choose(user, "Gift");
    await user.click(screen.getByRole("option", { name: "No" }));
    await gone();
    expect(last()).toEqual([{ field: "gift", operator: "is", value: false }]);
    // There is nothing to change about "is".
    expect(within(group("Gift is no")).getAllByRole("button")).toHaveLength(2);
  });

  test("goes back to the fields, and on with a field that can only stand once", async () => {
    const { user, last } = setUp({ defaultValue: [open, ada] });
    await choose(user, "Customer");
    await user.click(button("All fields"));
    expect(screen.getByRole("listbox", { name: "Filter" })).toHaveFocus();
    await user.click(screen.getByRole("option", { name: "Status" }));
    expect(screen.getByRole("option", { name: "Open", selected: true })).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Late" }));
    expect(last()).toEqual([
      { field: "status", operator: "is", value: ["open", "late"] },
      { field: "customer", operator: "contains", value: "Ada" },
    ]);
  });

  test("the same field may stand twice", async () => {
    const { user, onValueChange } = setUp({ defaultValue: [ada] });
    await choose(user, "Customer");
    await user.keyboard("Li{Enter}");
    await gone();
    const ids = onValueChange.mock.lastCall?.[0].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    expect(group("Customer contains Li")).toBeInTheDocument();
  });
});

describe("a chip", () => {
  test("is named by its sentence, and its parts open only what they say", async () => {
    const { user, last, container } = setUp({ defaultValue: [open, more] });
    const chip = group("Total is more than 100");
    expect(
      within(chip)
        .getAllByRole("button")
        .map((one) => one.getAttribute("aria-label")),
    ).toEqual(["Change operator: is more than", "Change value: 100", "Remove filter: Total"]);
    await user.click(button("Change operator: is more than"));
    const operators = await screen.findByRole("listbox", { name: "Total: Condition" });
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(within(operators).getByRole("option", { name: "is less than" }));
    await gone();
    expect(last()?.[1]).toEqual({ field: "total", operator: "less", value: 100 });
    expect(button("Change operator: is less than")).toHaveFocus();

    await user.click(button("Change value: 100"));
    const value = await screen.findByRole("textbox", { name: "Total" });
    expect(screen.queryByRole("combobox")).toBeNull();
    await user.clear(value);
    await user.type(value, "50{Enter}");
    await gone();
    expect(group("Total is less than 50")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  test("asks for a value when the new operator needs another one, and is left alone without", async () => {
    const { user, onValueChange, last } = setUp({ defaultValue: [more] });
    await user.click(button(/^Change operator/));
    await user.click(await screen.findByRole("option", { name: "is between" }));
    expect(screen.getByRole("textbox", { name: "From" })).toHaveValue("100");
    await user.keyboard("{Escape}");
    await gone();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(group("Total is more than 100")).toBeInTheDocument();

    await user.click(button(/^Change operator/));
    await user.click(await screen.findByRole("option", { name: "is between" }));
    await user.type(screen.getByRole("textbox", { name: "To" }), "200{Enter}");
    expect(last()).toEqual([{ field: "total", operator: "between", value: [100, 200] }]);
  });

  test("the operator that is chosen already closes the popup too", async () => {
    const { user, onValueChange } = setUp({ defaultValue: [more] });
    await user.click(button(/^Change operator/));
    await user.click(await screen.findByRole("option", { name: "is more than" }));
    await gone();
    await user.click(button(/^Change operator/));
    await waitFor(() => expect(screen.getByRole("listbox")).toHaveFocus());
    await user.keyboard("{Enter}");
    await gone();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("counts its values from three on, with another word for the operator", async () => {
    const { user } = setUp({ defaultValue: [{ ...open, value: ["open", "paid"] }] });
    expect(button("Change operator: is")).toBeInTheDocument();
    await user.click(button("Change value: Open or Paid"));
    await user.click(await screen.findByRole("option", { name: "Late" }));
    expect(button("Change operator: is any of")).toHaveTextContent("is any of");
    const value = button("Change value: 3 chosen");
    expect(value).toHaveTextContent("3 chosen");
    expect(within(value).getByTitle("Status is Open, Paid, or Late")).toBeInTheDocument();
  });

  test("goes when its value is emptied, once the popup closes", async () => {
    const { user, onValueChange, last } = setUp({ defaultValue: [open, ada] });
    await user.click(button("Change value: Open"));
    await user.click(await screen.findByRole("option", { name: "Open" }));
    // Half a filter: another tick may follow.
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    await gone();
    expect(last()).toEqual([{ field: "customer", operator: "contains", value: "Ada" }]);
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "remove", condition: open });
    await waitFor(() => expect(button("Remove filter: Customer")).toHaveFocus());
  });

  test("Escape gives back what was typed over", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { last } = setUp({ defaultValue: [ada] });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(button("Change value: Ada"));
    await user.type(await screen.findByRole("textbox"), "x");
    act(() => vi.advanceTimersByTime(400));
    expect(last()?.[0]).toMatchObject({ value: "Adax" });
    await user.keyboard("{Escape}");
    await gone();
    expect(last()).toEqual([{ field: "customer", operator: "contains", value: "Ada" }]);
  });

  test("one of a field that is gone stays, says so and can be removed", async () => {
    const lost: QueryCondition = { id: "x", field: "colour", operator: "is", value: "red" };
    const { user, last } = setUp({ defaultValue: [lost, ada] });
    const chip = group("colour is red. Has no effect");
    expect(within(chip).getAllByRole("button")).toHaveLength(1);
    // What is done to the others leaves it as it is.
    await user.click(button("Remove filter: Customer"));
    expect(last()).toEqual([{ field: "colour", operator: "is", value: "red" }]);
    await user.click(button("Remove filter: colour"));
    expect(last()).toEqual([]);
  });

  test("an option that is gone can be taken off, and put back while the popup is open", async () => {
    const { user, last } = setUp({ defaultValue: [{ ...open, value: ["open", "draft"] }] });
    await user.click(button("Change value: Open or draft"));
    const draft = await screen.findByRole("option", { name: "draft" });
    await user.click(draft);
    expect(last()?.[0]).toMatchObject({ value: ["open"] });
    await user.click(draft);
    expect(last()?.[0]).toMatchObject({ value: ["open", "draft"] });
  });
});

describe("removing", () => {
  test("leads the focus to the next chip, then to the button that adds", async () => {
    const { user } = setUp({ defaultValue: [open, ada, more] });
    button("Remove filter: Status").focus();
    await user.keyboard("{Enter}");
    expect(button("Remove filter: Customer")).toHaveFocus();
    await user.click(button("Remove filter: Total"));
    expect(button("Filter")).toHaveFocus();
    await user.click(button("Remove filter: Customer"));
    expect(button("Filter")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });

  test("takes all away at once", async () => {
    const { user, onValueChange } = setUp({ defaultValue: [open, ada] });
    await user.click(button("Clear all"));
    expect(onValueChange).toHaveBeenLastCalledWith([], { reason: "clear" });
    expect(button("Filter")).toHaveFocus();
  });

  test("leaves the focus where people have gone when a chip goes later, or never", async () => {
    const bar = (value: QueryCondition[]) => (
      <>
        <FilterBar fields={fields} value={value} />
        <input aria-label="Elsewhere" />
      </>
    );
    const { rerender } = render(bar([open, ada, more]));
    const user = userEvent.setup();
    const elsewhere = screen.getByRole("textbox", { name: "Elsewhere" });
    // The owner keeps it, and changes another one afterwards.
    await user.click(button("Remove filter: Status"));
    await user.click(elsewhere);
    rerender(bar([open, { ...ada, value: "Eva" }, more]));
    expect(elsewhere).toHaveFocus();
    // The owner asks a server first.
    await user.click(button("Remove filter: Status"));
    await user.click(elsewhere);
    rerender(bar([ada, more]));
    expect(elsewhere).toHaveFocus();
    // Nobody has gone anywhere meanwhile.
    await user.click(button("Remove filter: Customer"));
    rerender(bar([{ ...ada, value: "Eva" }, more]));
    rerender(bar([more]));
    expect(button("Remove filter: Total")).toHaveFocus();
  });

  test("writes names and values by their own direction, whichever way the page goes", () => {
    setUp({ defaultValue: [{ ...open, value: ["open", "paid", "late"] }] });
    // Else "3 chosen" is read as "chosen 3" on a page from right to left.
    for (const words of ["Status", "is any of", "3 chosen"]) {
      expect(screen.getByText(words)).toHaveAttribute("dir", "auto");
    }
  });

  test("is up to an owner who keeps the conditions", async () => {
    const { user, onValueChange } = setUp({ value: [open] });
    await user.click(button("Remove filter: Status"));
    expect(onValueChange).toHaveBeenLastCalledWith([], { reason: "remove", condition: open });
    expect(group("Status is Open")).toBeInTheDocument();
    expect(button("Remove filter: Status")).toHaveFocus();
  });
});

describe("pinned fields", () => {
  test("always show, are filled in from their own chip and go back to their name", async () => {
    const { user, last } = setUp({ pinned: ["gift", "status"], defaultValue: [ada] });
    const names = () =>
      [...document.querySelectorAll("[data-slot=filter-chip]")].map((chip) => chip.textContent);
    expect(names()).toEqual(["Gift", "Status", "CustomercontainsAda"]);
    await user.click(button("Filter by Status"));
    await user.click(await screen.findByRole("option", { name: "Paid" }));
    expect(names()).toEqual(["Gift", "StatusisPaid", "CustomercontainsAda"]);
    // The popup is still that of the chip.
    await user.click(screen.getByRole("option", { name: "Late" }));
    expect(last()?.[1]).toMatchObject({ value: ["paid", "late"] });
    await user.keyboard("{Escape}");
    await gone();
    expect(button("Change value: Paid or Late")).toHaveFocus();

    await user.click(button("Remove filter: Status"));
    expect(names()).toEqual(["Gift", "Status", "CustomercontainsAda"]);
    expect(button("Filter by Status")).toHaveFocus();
  });
});

describe("other ways", () => {
  test("an owner may keep them without their ids, as an address does", async () => {
    const user = userEvent.setup();
    render(<AddressPage />);
    const said = () => screen.getByTestId("search").textContent;
    await choose(user, "Status");
    await user.click(screen.getByRole("option", { name: "Open" }));
    await user.click(screen.getByRole("option", { name: "Paid" }));
    expect(said()).toBe("gift:true customer:ada status:open,paid");
    // Both ticks taken off again: the chip goes with the popup.
    await user.click(screen.getByRole("option", { name: "Open" }));
    await user.click(screen.getByRole("option", { name: "Paid" }));
    await user.keyboard("{Escape}");
    await gone();
    expect(said()).toBe("gift:true customer:ada");
    expect(button("Filter")).toHaveFocus();
  });

  test("a field's own editor gets the value, and closes the popup", async () => {
    const own: QueryField = {
      id: "created",
      label: "Created",
      kind: "date",
      operators: [{ value: "last", label: "in the last", needsValue: true }],
      describe: ({ value }) => `in the last ${value} days`,
      editor: Editor,
    };
    const { user, last } = setUp({ fields: [own] });
    await choose(user, "Created");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(button("Created undefined")).toHaveFocus();
    await user.keyboard("{Enter}");
    await gone();
    expect(last()).toEqual([{ field: "created", operator: "last", value: 7 }]);
    expect(group("Created in the last 7 days")).toHaveTextContent("Createdin the last 7 days");
    await user.click(button("Change value: in the last 7 days"));
    await user.click(await screen.findByRole("button", { name: "Created 7" }));
    expect(last()).toEqual([{ field: "created", operator: "last", value: 14 }]);
  });

  test("read-only shows the conditions alone, disabled nothing that can be pressed", () => {
    const { rerender } = setUp({ readOnly: true, pinned: ["gift"], defaultValue: [open] });
    expect(group("Status is Open")).toHaveTextContent("StatusisOpen");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText("Gift")).toBeNull();
    rerender(<FilterBar fields={fields} disabled pinned={["gift"]} value={[open]} />);
    for (const one of screen.getAllByRole("button")) expect(one).toBeDisabled();
  });

  test("a long list is searched, and only its beginning is drawn", async () => {
    const options = Array.from({ length: 1000 }, (_, i) => ({ value: `${i}`, label: `Town ${i}` }));
    const { user } = setUp({ fields: [{ id: "town", label: "Town", kind: "choice", options }] });
    await choose(user, "Town");
    expect(screen.getAllByRole("option")).toHaveLength(200);
    expect(screen.getByText("200 of 1,000 shown. Search for the others.")).toBeInTheDocument();
    const search = screen.getByRole("combobox", { name: "Search Town" });
    expect(search).toHaveFocus();
    await user.type(search, "999");
    await user.keyboard("{Enter}");
    expect(group("Town is Town 999")).toBeInTheDocument();
    await user.type(search, "x");
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });

  test("says what has changed, with the number of filters", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setUp({ defaultValue: [open] });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const says = async (text: string) => {
      act(() => vi.advanceTimersByTime(700));
      await waitFor(() =>
        expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent(text),
      );
    };
    await choose(user, "Customer");
    await user.keyboard("Ada{Enter}");
    await says("Filter added: Customer contains Ada. 2 filters.");
    await user.click(button("Change value: Open"));
    await user.click(await screen.findByRole("option", { name: "Paid" }));
    await user.keyboard("{Escape}");
    await says("Filter changed: Status is Open or Paid. 2 filters.");
    await user.click(button("Remove filter: Customer"));
    await says("Filter removed: Customer contains Ada. 1 filter.");
    await user.click(button("Clear all"));
    await says("All filters removed");
  });

  test("speaks another language", async () => {
    const { user } = setUp({
      defaultValue: [open],
      addLabel: "Filtern",
      labels: { remove: (name) => `${name} entfernen` },
      words: { operators: { is: "ist" } },
    });
    expect(group("Status ist Open")).toBeInTheDocument();
    expect(button("Status entfernen")).toBeInTheDocument();
    await user.click(button("Filtern"));
    expect(await screen.findByRole("listbox", { name: "Filtern" })).toBeInTheDocument();
  });

  test("the parts can be arranged, and need a bar around them", () => {
    render(
      <FilterBar fields={fields} value={[open]}>
        <FilterClear>None</FilterClear>
        <FilterChip condition={open} className="mine" />
        <FilterAdd>More</FilterAdd>
      </FilterBar>,
    );
    expect(screen.getAllByRole("button").map((one) => one.textContent)).toEqual([
      "None",
      "is",
      "Open",
      "",
      "More",
    ]);
    expect(group("Status is Open")).toHaveClass("mine");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FilterAdd />)).toThrow("FilterAdd must be used inside FilterBar");
    vi.restoreAllMocks();
  });

  test("typing draws no chip again", async () => {
    const user = userEvent.setup();
    render(<CountedPage />);
    await choose(user, "Total");
    draws = 0;
    await user.keyboard("12345");
    expect(draws).toBe(0);
  });
});
