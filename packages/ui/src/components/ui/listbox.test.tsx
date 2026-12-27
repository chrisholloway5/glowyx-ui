import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  Listbox,
  ListboxEmpty,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
  type ListboxMultiple,
  type ListboxProps,
  ListboxSearch,
} from "./listbox.js";

const cities = ["Amsterdam", "Antwerp", "Berlin", "Bern", "New Delhi", "New York", "Ålesund"];

function Cities({
  names = cities,
  off = [],
  ...props
}: Partial<ListboxProps<string, ListboxMultiple>> & { names?: string[]; off?: string[] }) {
  return (
    <Listbox aria-label="City" {...props}>
      {names.map((name) => (
        <ListboxItem key={name} value={name} disabled={off.includes(name)}>
          {name}
        </ListboxItem>
      ))}
    </Listbox>
  );
}

function Chosen() {
  const [value, setValue] = useState(["Bern"]);
  return (
    <Listbox
      aria-label="City"
      multiple
      value={value}
      onValueChange={setValue}
      search={<ListboxSearch />}
    >
      <ListboxItem value="Bern">Bern</ListboxItem>
      <ListboxItem value="Berlin" disabled>
        Berlin
      </ListboxItem>
    </Listbox>
  );
}

function Emptied({ sorted = false }: { sorted?: boolean }) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <>
      <Cities
        multiple={sorted ? "extended" : true}
        value={value}
        onValueChange={(next) =>
          setValue(sorted ? [...(next as string[])].sort() : (next as string[]))
        }
      />
      <button type="button" onClick={() => setValue([])}>
        Clear
      </button>
    </>
  );
}

const list = () => screen.getByRole("listbox");
const option = (name: string) => screen.getByRole("option", { name });
/** What the keys are at, as a screen reader hears it. */
const activeOf = (element: HTMLElement) => {
  const id = element.getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};
const active = () => activeOf(list());
const chosen = () =>
  screen
    .queryAllByRole("option")
    .filter((each) => each.getAttribute("aria-selected") === "true")
    .map((each) => each.textContent);
const highlighted = () =>
  screen
    .getAllByRole("option")
    .filter((each) => each.hasAttribute("data-highlighted"))
    .map((each) => each.textContent);

describe("Listbox with one choice", () => {
  it("takes the focus at the chosen item, or at the first one that can be used", async () => {
    const { unmount } = render(<Cities defaultValue="Bern" />);
    await userEvent.tab();
    expect(list()).toHaveFocus();
    expect(active()).toBe("Bern");
    expect(highlighted()).toEqual(["Bern"]);
    unmount();

    render(<Cities off={["Amsterdam"]} />);
    await userEvent.tab();
    expect(active()).toBe("Antwerp");
  });

  it("moves with the arrows past disabled items, and stops at the ends", async () => {
    render(<Cities off={["Antwerp", "Ålesund"]} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}{ArrowDown}");
    expect(active()).toBe("Berlin");
    await userEvent.keyboard("{End}{ArrowDown}");
    expect(active()).toBe("New York");
    await userEvent.keyboard("{Home}");
    expect(active()).toBe("Amsterdam");
    await userEvent.keyboard("{PageDown}");
    expect(active()).toBe("New York");
    await userEvent.keyboard("{PageUp}");
    expect(active()).toBe("Amsterdam");
    expect(chosen()).toEqual([]);
  });

  it("chooses with Space, Enter and a click, and says how", async () => {
    const onValueChange = vi.fn();
    render(<Cities onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown} ");
    expect(onValueChange).toHaveBeenLastCalledWith("Antwerp", {
      reason: "keyboard",
      event: expect.any(Event),
    });
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(chosen()).toEqual(["Berlin"]);
    await userEvent.click(option("Bern"));
    expect(onValueChange).toHaveBeenLastCalledWith("Bern", {
      reason: "item-press",
      event: expect.any(Event),
    });
    expect(chosen()).toEqual(["Bern"]);
    // The mouse shows where it is by itself.
    expect(highlighted()).toEqual([]);
    expect(active()).toBe("Bern");
  });

  it("keeps the choice at a second press, unless it is clearable", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Cities defaultValue="Bern" onValueChange={onValueChange} />);
    await userEvent.click(option("Bern"));
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(<Cities clearable onValueChange={onValueChange} />);
    await userEvent.click(option("Bern"));
    expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());
    expect(chosen()).toEqual([]);
  });

  it("chooses as it moves with selectOnFocus", async () => {
    render(<Cities selectOnFocus />);
    await userEvent.tab();
    expect(chosen()).toEqual([]);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(chosen()).toEqual(["Berlin"]);
  });

  it("follows a value from outside", async () => {
    const { rerender } = render(<Cities value="Bern" />);
    await userEvent.click(option("Berlin"));
    expect(chosen()).toEqual(["Bern"]);
    rerender(<Cities value={null} />);
    expect(chosen()).toEqual([]);
  });

  it("finds the item of an object from another answer of the server", async () => {
    const onValueChange = vi.fn();
    const people = [
      { id: 1, name: "Ada" },
      { id: 2, name: "Grace" },
    ];
    render(
      <Listbox
        aria-label="Person"
        defaultValue={{ id: 2, name: "Grace (old)" }}
        isItemEqualToValue={(a, b) => a.id === b.id}
        onValueChange={onValueChange}
      >
        {people.map((person) => (
          <ListboxItem key={person.id} value={person}>
            {person.name}
          </ListboxItem>
        ))}
      </Listbox>,
    );
    expect(chosen()).toEqual(["Grace"]);
    await userEvent.click(option("Ada"));
    expect(onValueChange).toHaveBeenCalledWith(people[0], expect.anything());
  });

  it("opens an item with Enter and a double click, when there is something to open", async () => {
    const onItemAction = vi.fn();
    render(<Cities onItemAction={onItemAction} off={["Bern"]} />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(onItemAction).toHaveBeenLastCalledWith("Amsterdam", { event: expect.any(Event) });
    expect(chosen()).toEqual([]);
    await userEvent.dblClick(option("Berlin"));
    expect(onItemAction).toHaveBeenLastCalledWith("Berlin", { event: expect.any(Event) });
    await userEvent.dblClick(option("Bern"));
    expect(onItemAction).toHaveBeenCalledTimes(2);
  });
});

describe("Listbox while typing", () => {
  it("finds items by their first letters, in any case and without accents", async () => {
    render(<Cities />);
    await userEvent.tab();
    await userEvent.keyboard("bern");
    expect(active()).toBe("Bern");
    expect(chosen()).toEqual([]);
  });

  it("goes on typing with Space during a word", async () => {
    render(<Cities />);
    await userEvent.tab();
    await userEvent.keyboard("new y");
    expect(active()).toBe("New York");
    expect(chosen()).toEqual([]);
  });

  it("goes round the items of one letter when it is typed again", async () => {
    render(<Cities />);
    await userEvent.tab();
    await userEvent.keyboard("a");
    expect(active()).toBe("Antwerp");
    await userEvent.keyboard("a");
    expect(active()).toBe("Ålesund");
    await userEvent.keyboard("a");
    expect(active()).toBe("Amsterdam");
  });

  it("stays out of a composed word", () => {
    render(<Cities />);
    act(() => list().focus());
    fireEvent.keyDown(list(), { key: "b", isComposing: true });
    fireEvent.keyDown(list(), { key: "Enter", keyCode: 229 });
    expect(active()).toBe("Amsterdam");
    expect(chosen()).toEqual([]);
  });
});

describe("Listbox with several choices", () => {
  it("adds and takes away with each press", async () => {
    const onValueChange = vi.fn();
    render(<Cities multiple onValueChange={onValueChange} />);
    expect(list()).toHaveAttribute("aria-multiselectable", "true");
    await userEvent.click(option("Bern"));
    await userEvent.click(option("Berlin"));
    expect(onValueChange).toHaveBeenLastCalledWith(["Bern", "Berlin"], expect.anything());
    await userEvent.click(option("Bern"));
    expect(chosen()).toEqual(["Berlin"]);
  });

  it("takes a range with Shift by mouse, without the disabled ones", async () => {
    const user = userEvent.setup();
    render(<Cities multiple off={["Berlin"]} />);
    await user.click(option("New York"));
    await user.click(option("Antwerp"));
    await user.keyboard("{Shift>}");
    await user.click(option("New Delhi"));
    expect(chosen()).toEqual(["Antwerp", "Bern", "New Delhi", "New York"]);
    // The same range again, now shorter. What was chosen before it stays.
    await user.click(option("Bern"));
    await user.keyboard("{/Shift}");
    expect(chosen()).toEqual(["Antwerp", "Bern", "New York"]);
  });

  it("takes a range with Shift and the arrows, without the disabled ones", async () => {
    render(<Cities multiple off={["Berlin"]} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(chosen()).toEqual(["Antwerp", "Bern", "New Delhi"]);
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(chosen()).toEqual(["Antwerp", "Bern"]);
    // From somewhere else a new one begins.
    await userEvent.keyboard("{End}{Shift>}{ArrowUp}{/Shift}");
    expect(chosen()).toEqual(["Antwerp", "Bern", "New York", "Ålesund"]);
  });

  it("takes all with Ctrl+A but the disabled ones, and keeps what the data no longer holds", async () => {
    const onValueChange = vi.fn();
    render(
      <Cities
        multiple
        names={["Berlin", "Bern", "Bonn"]}
        off={["Bonn"]}
        defaultValue={["Prague"]}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.tab();
    await userEvent.keyboard("{Control>}a{/Control}");
    expect(onValueChange).toHaveBeenLastCalledWith(["Prague", "Berlin", "Bern"], expect.anything());
  });

  it("takes all with Ctrl and the A of a Russian keyboard, whose letter alone still finds a name", () => {
    const onValueChange = vi.fn();
    render(<Cities multiple names={["Берлин", "Флоренция"]} onValueChange={onValueChange} />);
    const list = screen.getByRole("listbox");
    act(() => list.focus());
    const key = { key: "ф", code: "KeyA" };
    fireEvent.keyDown(list, key);
    expect(list).toHaveAttribute("aria-activedescendant", option("Флоренция").id);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(list, { ...key, ctrlKey: true })).toBe(false);
    expect(onValueChange).toHaveBeenCalledWith(["Берлин", "Флоренция"], expect.anything());
  });
});

describe("Listbox with a range after the choice was changed from outside", () => {
  it("doesn't bring back what was taken out", async () => {
    const user = userEvent.setup();
    render(<Emptied />);
    await user.click(option("New York"));
    await user.click(option("Amsterdam"));
    await user.click(screen.getByText("Clear"));
    await user.keyboard("{Shift>}");
    await user.click(option("Berlin"));
    await user.keyboard("{/Shift}");
    expect(chosen()).toEqual(["Amsterdam", "Antwerp", "Berlin"]);
  });

  it("goes on from the same place when the owner only sorts the values", async () => {
    render(<Emptied sorted />);
    await userEvent.tab();
    await userEvent.keyboard("{End}{Shift>}{ArrowUp}{ArrowUp}{/Shift}");
    expect(chosen()).toEqual(["New Delhi", "New York", "Ålesund"]);
  });
});

describe("Listbox like a file manager", () => {
  it("chooses one by click, adds with Ctrl and takes a range with Shift", async () => {
    const user = userEvent.setup();
    render(<Cities multiple="extended" />);
    await user.click(option("Berlin"));
    await user.click(option("Bern"));
    expect(chosen()).toEqual(["Bern"]);
    await user.keyboard("{Control>}");
    await user.click(option("Amsterdam"));
    await user.keyboard("{/Control}");
    expect(chosen()).toEqual(["Amsterdam", "Bern"]);
    await user.keyboard("{Shift>}");
    await user.click(option("Berlin"));
    await user.keyboard("{/Shift}");
    expect(chosen()).toEqual(["Amsterdam", "Antwerp", "Berlin"]);
  });

  it("chooses with the arrows, and only moves while Ctrl is held", async () => {
    render(<Cities multiple="extended" />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(chosen()).toEqual(["Antwerp"]);
    await userEvent.keyboard("{Control>}{ArrowDown}{ArrowDown}{/Control}");
    expect(chosen()).toEqual(["Antwerp"]);
    expect(active()).toBe("Bern");
    await userEvent.keyboard(" ");
    expect(chosen()).toEqual(["Antwerp", "Bern"]);
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(chosen()).toEqual(["Bern", "New Delhi"]);
  });

  it("toggles by finger and by a screen reader's press, which have no Ctrl", async () => {
    const user = userEvent.setup();
    render(<Cities multiple="extended" />);
    await user.pointer([{ keys: "[TouchA]", target: option("Berlin") }]);
    await user.pointer([{ keys: "[TouchA]", target: option("Bern") }]);
    expect(chosen()).toEqual(["Berlin", "Bern"]);
    act(() => option("Berlin").click());
    expect(chosen()).toEqual(["Bern"]);
  });

  it("describes its keys once", () => {
    render(<Cities multiple="extended" keysLabel="Umschalt nimmt mehrere." />);
    expect(list()).toHaveAccessibleDescription("Umschalt nimmt mehrere.");
  });
});

describe("Listbox when its items change", () => {
  const change = (ui: React.ReactElement, rerender: (ui: React.ReactElement) => void) =>
    act(async () => rerender(ui));

  it("keeps the focus when the item with it goes: on to the next one, or back from the last", async () => {
    const { rerender } = render(
      <StrictMode>
        <Cities />
      </StrictMode>,
    );
    await userEvent.tab();
    await userEvent.keyboard("berlin");
    await change(
      <StrictMode>
        <Cities names={["Amsterdam", "Antwerp", "Bern", "New York"]} />
      </StrictMode>,
      rerender,
    );
    expect(list()).toHaveFocus();
    expect(active()).toBe("Bern");
    await userEvent.keyboard("{End}");
    // Two go at once.
    await change(
      <StrictMode>
        <Cities names={["Amsterdam", "Antwerp"]} />
      </StrictMode>,
      rerender,
    );
    expect(active()).toBe("Antwerp");
  });

  it("keeps the focus and the choice in another order", async () => {
    const { rerender } = render(<Cities defaultValue="Bern" />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await change(<Cities names={[...cities].reverse()} />, rerender);
    expect(active()).toBe("New Delhi");
    expect(chosen()).toEqual(["Bern"]);
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe("Bern");
  });

  it("keeps a value that the data no longer holds", async () => {
    const onValueChange = vi.fn();
    const all = { multiple: true, defaultValue: ["Bern", "Berlin"], onValueChange };
    const { rerender } = render(<Cities {...all} />);
    await change(<Cities {...all} names={["Berlin", "Bonn"]} />, rerender);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(option("Bonn"));
    expect(onValueChange).toHaveBeenCalledWith(["Bern", "Berlin", "Bonn"], expect.anything());
  });

  it("says that there is nothing, outside the list", async () => {
    render(<Cities names={[]} empty={<ListboxEmpty>No cities yet</ListboxEmpty>} />);
    expect(screen.getByText("No cities yet")).toBeInTheDocument();
    expect(within(list()).queryByText("No cities yet")).toBeNull();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{Enter} a");
    expect(list()).toHaveFocus();
  });
});

describe("Listbox with a search", () => {
  const searchable = { search: <ListboxSearch aria-label="Search cities" /> };
  const search = () => screen.getByRole("combobox", { name: "Search cities" });

  it("shows what has every word, and chooses the first of them with Enter", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Cities {...searchable} />
      </form>,
    );
    await userEvent.click(search());
    expect(activeOf(search())).toBeUndefined();
    await userEvent.keyboard("york NEW");
    expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual(["New York"]);
    expect(activeOf(search())).toBe("New York");
    await userEvent.keyboard("{Enter}");
    expect(chosen()).toEqual(["New York"]);
    expect(search()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("moves in the list from the field, where Space, Home and the letters stay text", async () => {
    render(<Cities {...searchable} multiple="extended" />);
    await userEvent.click(search());
    await userEvent.keyboard("new {ArrowDown}");
    expect(search()).toHaveValue("new ");
    expect(activeOf(search())).toBe("New York");
    expect(chosen()).toEqual([]);
    await userEvent.keyboard("{Enter}{ArrowUp}{Enter}");
    expect(chosen()).toEqual(["New Delhi", "New York"]);
  });

  it("keeps the choice of what it hides", async () => {
    const onValueChange = vi.fn();
    render(
      <Cities {...searchable} multiple defaultValue={["Bern"]} onValueChange={onValueChange} />,
    );
    await userEvent.type(search(), "york{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(["Bern", "New York"], expect.anything());
  });

  it("leaves the search to a server with filter={null}", async () => {
    const onQueryChange = vi.fn();
    render(<Cities {...searchable} filter={null} onQueryChange={onQueryChange} />);
    await userEvent.type(search(), "zz");
    expect(onQueryChange).toHaveBeenLastCalledWith("zz");
    expect(screen.getAllByRole("option")).toHaveLength(cities.length);
  });

  it("chooses the first result with Enter that a server sends later", async () => {
    const { rerender } = render(<Cities {...searchable} filter={null} names={["Bern", "Bonn"]} />);
    await userEvent.type(search(), "new");
    // None while it looks, and then others.
    await act(async () => rerender(<Cities {...searchable} filter={null} names={[]} />));
    expect(activeOf(search())).toBeUndefined();
    const names = ["Newark", "New York"];
    await act(async () =>
      rerender(<Cities {...searchable} filter={null} names={names} off={["Newark"]} />),
    );
    expect(activeOf(search())).toBe("New York");
    expect(highlighted()).toEqual(["New York"]);
    await userEvent.keyboard("{Enter}");
    expect(chosen()).toEqual(["New York"]);
  });

  it("takes neither the label nor the error of the Field", async () => {
    render(
      <Field name="city" invalid>
        <FieldLabel>City</FieldLabel>
        <Cities aria-label={undefined} {...searchable} />
        <FieldError match>Choose one.</FieldError>
      </Field>,
    );
    expect(list()).toHaveAccessibleName("City");
    expect(list()).toBeInvalid();
    expect(search()).toBeValid();
  });
});

describe("Listbox in a form", () => {
  it("sends each value by itself, and goes back with a reset", async () => {
    render(
      <form data-testid="form">
        <Cities name="city" multiple defaultValue={["Bern"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const sent = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll("city");
    await userEvent.click(option("Berlin"));
    expect(sent()).toEqual(["Bern", "Berlin"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(() => new Promise((done) => setTimeout(done, 5)));
    expect(sent()).toEqual(["Bern"]);
    expect(chosen()).toEqual(["Bern"]);
  });

  it("is checked, named and described by its Field", async () => {
    render(
      <Form>
        <Field name="city">
          <FieldLabel>City</FieldLabel>
          <Cities aria-label={undefined} required />
          <FieldDescription>Where you live.</FieldDescription>
          <FieldError match="valueMissing">Choose a city.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(list()).toHaveAccessibleName("City");
    expect(list()).toHaveAccessibleDescription("Where you live.");
    expect(list()).toBeRequired();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText("Choose a city.")).toBeInTheDocument();
    expect(list()).toHaveFocus();
    await userEvent.keyboard(" ");
    await waitFor(() => expect(screen.queryByText("Choose a city.")).toBeNull());
  });

  it("doesn't change while it is disabled or read-only", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Cities disabled onValueChange={onValueChange} />);
    await userEvent.click(option("Bern"));
    await userEvent.tab();
    expect(list()).not.toHaveFocus();
    expect(list()).toHaveAttribute("aria-disabled", "true");
    rerender(<Cities readOnly onValueChange={onValueChange} />);
    await userEvent.click(option("Bern"));
    await userEvent.keyboard("{ArrowDown} ");
    expect(active()).toBe("New Delhi");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Listbox's types", () => {
  it("knows from `multiple` whether there is one value or a list", () => {
    render(
      <>
        <Listbox
          aria-label="One"
          defaultValue="a"
          onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<string | null>()}
        />
        <Listbox
          aria-label="Several"
          multiple
          defaultValue={["a"]}
          onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<string[]>()}
        />
        <Listbox
          aria-label="Files"
          multiple="extended"
          value={[{ id: 1 }]}
          isItemEqualToValue={(a, b) => a.id === b.id}
          onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<{ id: number }[]>()}
        />
      </>,
    );
  });
});

describe("Listbox's parts", () => {
  it("names an item by its text and its description, without its icon or tick", () => {
    render(
      <Listbox aria-label="Plan" defaultValue="team">
        <ListboxGroup>
          <ListboxGroupLabel>Paid</ListboxGroupLabel>
          <ListboxItem value="team" icon={<svg />} description="Up to ten people">
            Team
          </ListboxItem>
        </ListboxGroup>
      </Listbox>,
    );
    const team = option("Team Up to ten people");
    expect(screen.getByRole("group", { name: "Paid" })).toContainElement(team);
  });

  it("draws a tick, a box or a fill, or an indicator of yours", () => {
    const marks = () => document.querySelectorAll("[data-slot=listbox-item-indicator]").length;
    const { rerender } = render(<Cities />);
    expect(marks()).toBe(cities.length);
    rerender(<Cities mark="fill" />);
    expect(marks()).toBe(0);
    rerender(
      <Listbox aria-label="City" value="a">
        <ListboxItem value="a" indicator={<ListboxItemIndicator>yes</ListboxItemIndicator>}>
          A
        </ListboxItem>
        <ListboxItem value="b" indicator={<ListboxItemIndicator>yes</ListboxItemIndicator>}>
          B
        </ListboxItem>
      </Listbox>,
    );
    expect(screen.getAllByText("yes")).toHaveLength(1);
  });

  it("hands the ref and other props to the list, and className to the box", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Listbox ref={ref} aria-label="City" id="cities" data-test="yes" className="w-40">
        <ListboxItem value="Bern">Bern</ListboxItem>
      </Listbox>,
    );
    expect(ref.current).toBe(list());
    expect(list()).toHaveAttribute("id", "cities");
    expect(list()).toHaveAttribute("data-test", "yes");
    expect(list().closest("[data-slot=listbox]")).toHaveClass("w-40");
  });

  it("can be marked as wrong without a Field", () => {
    render(<Cities aria-invalid />);
    expect(list()).toBeInvalid();
  });

  it("is drawn on a server with its choice", () => {
    const html = renderToString(<Cities defaultValue="Bern" />);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
  });

  it("goes across with the arrows of the direction", async () => {
    render(<Cities orientation="horizontal" />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(active()).toBe("Antwerp");
    await userEvent.keyboard("{ArrowLeft}");
    expect(active()).toBe("Amsterdam");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Chosen />);
    await expectNoA11yViolations(container);
  });
});
