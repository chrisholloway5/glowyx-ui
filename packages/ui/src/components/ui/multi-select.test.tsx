import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  MultiSelect,
  MultiSelectChip,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectField,
  type MultiSelectFieldProps,
  MultiSelectList,
  type MultiSelectProps,
  MultiSelectSelectAll,
  MultiSelectStatus,
} from "./multi-select.js";

const cities = ["Berlin", "Paris", "Rome", "Oslo", "Madrid"];
const field = () => screen.getByRole<HTMLInputElement>("combobox");
const option = (name: string) => screen.getByRole("option", { name });
const options = () => screen.queryAllByRole("option").map((one) => one.textContent);
const chips = () =>
  [...document.querySelectorAll("[data-slot=multi-select-chip]")].map((chip) => chip.textContent);
const chosen = () =>
  screen.queryAllByRole("option", { selected: true }).map((one) => one.textContent);

function Cities({
  size,
  placeholder,
  display,
  maxChips,
  showClear,
  withAll,
  ...props
}: Partial<MultiSelectProps<string>> &
  Pick<MultiSelectFieldProps, "size" | "placeholder" | "display" | "maxChips" | "showClear"> & {
    withAll?: boolean;
  }) {
  return (
    <Field>
      <FieldLabel>Cities</FieldLabel>
      <MultiSelect<string> items={cities} {...props}>
        <MultiSelectField
          size={size}
          placeholder={placeholder}
          display={display}
          maxChips={maxChips}
          showClear={showClear}
        />
        <MultiSelectContent>
          {withAll && <MultiSelectSelectAll label="All cities" />}
          <MultiSelectEmpty />
          <MultiSelectList />
        </MultiSelectContent>
      </MultiSelect>
      <FieldDescription>Where you have been.</FieldDescription>
      <FieldError />
    </Field>
  );
}

/** What was last given to the live region. It is there for a moment only. */
async function heard(text: string) {
  const region = document.querySelector("[data-slot=announcer]");
  expect(region).not.toHaveAttribute("aria-hidden");
  await waitFor(() => expect(region).toHaveTextContent(text), { timeout: 2000 });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("choosing", () => {
  it("adds and removes with the list open, and marks the typed text", async () => {
    const onValueChange = vi.fn();
    render(<Cities onValueChange={onValueChange} />);
    await userEvent.type(field(), "ro");
    expect(options()).toEqual(["Rome"]);
    await userEvent.keyboard("{Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Rome"]);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(field()).toHaveValue("ro");
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 2]);
    // So the next word replaces it.
    await userEvent.keyboard("os{Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Rome", "Oslo"]);
    expect(chips()).toEqual(["Rome", "Oslo"]);
    await heard("Oslo added, 2 chosen");
  });

  it("keeps the places while the list is open, and puts what is chosen first the next time", async () => {
    render(<Cities defaultValue={["Rome"]} />);
    await userEvent.click(field());
    expect(options()).toEqual(["Rome", "Berlin", "Paris", "Oslo", "Madrid"]);
    await userEvent.click(option("Oslo"));
    expect(options()).toEqual(["Rome", "Berlin", "Paris", "Oslo", "Madrid"]);
    expect(chosen()).toEqual(["Rome", "Oslo"]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(chips()).toEqual(["Rome", "Oslo"]);
    await userEvent.keyboard("{ArrowDown}");
    expect(options()).toEqual(["Rome", "Oslo", "Berlin", "Paris", "Madrid"]);
  });

  it("takes the option with exactly that name first", async () => {
    const onValueChange = vi.fn();
    render(<Cities items={["Arkansas", "Kansas"]} onValueChange={onValueChange} />);
    await userEvent.type(field(), "kansas{Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Kansas"]);
  });

  it("takes the option that has just come first when Enter follows without a pause", async () => {
    const onValueChange = vi.fn();
    render(<Cities items={["Arkansas", "Kansas"]} onValueChange={onValueChange} />);
    await userEvent.type(field(), "kansa");
    await userEvent.setup({ delay: null }).keyboard("s{Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["Kansas"]);
  });

  it("can be told no", async () => {
    render(<Cities onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(field());
    await userEvent.click(option("Rome"));
    expect(chips()).toEqual([]);
  });

  it("leaves the choice alone when Escape is pressed on a closed list, and closes the dialog", async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Trip</DialogTitle>
          <Cities defaultValue={["Rome"]} />
        </DialogContent>
      </Dialog>,
    );
    act(() => field().focus());
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
  });

  it("shows a value that isn't among the items", () => {
    render(<Cities value={["Atlantis"]} />);
    expect(chips()).toEqual(["Atlantis"]);
  });
});

describe("the chips", () => {
  it("are reached with the arrow keys, and removing one moves the focus to its neighbour", async () => {
    render(<Cities defaultValue={["Berlin", "Paris", "Rome"]} />);
    act(() => field().focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Remove Rome" })).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{Delete}");
    expect(chips()).toEqual(["Berlin", "Rome"]);
    expect(screen.getByRole("button", { name: "Remove Rome" })).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(screen.getByRole("button", { name: "Remove Berlin" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(chips()).toEqual([]);
    expect(field()).toHaveFocus();
  });

  it("mark the last one before Backspace removes it", async () => {
    render(<Cities defaultValue={["Berlin", "Paris"]} />);
    await userEvent.type(field(), "x{Backspace}");
    expect(field()).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(chips()).toEqual(["Berlin", "Paris"]);
    expect(screen.getByRole("button", { name: "Remove Paris" })).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(chips()).toEqual(["Berlin"]);
    await heard("Paris removed, 1 chosen");
  });

  it("send a letter to the input", async () => {
    render(<Cities defaultValue={["Berlin"]} />);
    act(() => field().focus());
    await userEvent.keyboard("{ArrowLeft}o");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("o");
  });

  it("go behind a button past maxChips, which has their names and opens the list", async () => {
    render(<Cities defaultValue={["Berlin", "Paris", "Rome"]} maxChips={1} />);
    expect(chips()).toEqual(["Berlin"]);
    const more = screen.getByRole("button", { name: "+2 more: Paris, Rome" });
    // From right to left a page would write "2+".
    expect(within(more).getByText("+2")).toHaveAttribute("dir", "ltr");
    await userEvent.click(more);
    expect(options().slice(0, 3)).toEqual(["Berlin", "Paris", "Rome"]);
  });

  it("can be drawn by the page", () => {
    render(
      <MultiSelect items={cities} defaultValue={["Rome"]}>
        <MultiSelectField aria-label="Cities">
          {(city: string) => (
            <MultiSelectChip tone="primary" media={<i data-testid="flag" />}>
              {city.toUpperCase()}
            </MultiSelectChip>
          )}
        </MultiSelectField>
      </MultiSelect>,
    );
    expect(chips()).toEqual(["ROME"]);
    expect(screen.getByTestId("flag")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Rome" })).toBeInTheDocument();
  });

  it("can all go at once", async () => {
    render(<Cities defaultValue={["Berlin", "Paris"]} showClear />);
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(chips()).toEqual([]);
    await heard("2 removed, 0 chosen");
  });

  it("can be a number or a line of text instead", () => {
    const { rerender } = render(<Cities value={["Berlin", "Paris"]} display="count" />);
    const text = () => document.querySelector("[data-slot=multi-select-text]");
    expect(text()).toHaveTextContent("2 chosen");
    expect(chips()).toEqual([]);
    rerender(<Cities value={["Berlin", "Paris"]} display="text" />);
    expect(text()).toHaveTextContent("Berlin, Paris");
  });
});

describe("max", () => {
  it("disables the rest and says why", async () => {
    const onValueChange = vi.fn();
    render(<Cities max={2} defaultValue={["Rome"]} onValueChange={onValueChange} />);
    await userEvent.click(field());
    await userEvent.click(option("Oslo"));
    expect(option("Berlin")).toHaveAttribute("aria-disabled", "true");
    expect(option("Oslo")).not.toHaveAttribute("aria-disabled", "true");
    expect(document.querySelector("[data-slot=multi-select-note]")).toHaveTextContent(
      "You can choose 2 at most.",
    );
    await userEvent.type(field(), "berlin{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await userEvent.clear(field());
    await userEvent.click(option("Oslo"));
    expect(option("Berlin")).not.toHaveAttribute("aria-disabled", "true");
  });
});

const people = [
  { value: 1, label: "Ada" },
  { value: 2, label: "Alan", disabled: true },
  { value: 3, label: "Anna" },
  { value: 4, label: "Grace" },
];
const People = (props: Partial<MultiSelectProps<(typeof people)[number]>>) => (
  <MultiSelect items={people} {...props}>
    <MultiSelectField aria-label="People" />
    <MultiSelectContent>
      <MultiSelectSelectAll />
      <MultiSelectEmpty />
      <MultiSelectList />
    </MultiSelectContent>
  </MultiSelect>
);

describe("select all", () => {
  it("respects the filter and what is disabled", async () => {
    render(<People defaultValue={people.slice(3)} />);
    await userEvent.type(field(), "a");
    expect(options()).toEqual(["Ada", "Alan", "Anna", "Grace", "Select all"]);
    await userEvent.clear(field());
    await userEvent.type(field(), "an");
    expect(options()).toEqual(["Alan", "Anna", "Select all"]);
    await userEvent.click(option("Select all"));
    expect(chips()).toEqual(["Grace", "Anna"]);
    expect(option("Select all")).toHaveAttribute("aria-selected", "true");
    // Again: what the filter hides stays.
    await userEvent.click(option("Select all"));
    expect(chips()).toEqual(["Grace"]);
  });

  it("is reached with the keys, and gone when nothing fits", async () => {
    render(<People />);
    await userEvent.click(field());
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(chips()).toEqual(["Ada", "Anna", "Grace"]);
    await heard("3 added, 3 chosen");
    await userEvent.type(field(), "xyz");
    expect(options()).toEqual([]);
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });

  it("follows its props", async () => {
    const onClick = vi.fn();
    const draw = (step: number) => (
      <MultiSelect items={cities}>
        <MultiSelectField aria-label="Cities" />
        <MultiSelectContent>
          <MultiSelectSelectAll onClick={() => onClick(step)} />
          <MultiSelectList />
        </MultiSelectContent>
      </MultiSelect>
    );
    const { rerender } = render(draw(1));
    await userEvent.click(field());
    rerender(draw(2));
    await userEvent.click(option("Select all"));
    expect(onClick.mock.calls).toEqual([[2]]);
  });

  it("isn't offered when max leaves too little room", async () => {
    render(<People max={2} />);
    await userEvent.click(field());
    expect(screen.queryByRole("option", { name: "Select all" })).not.toBeInTheDocument();
  });
});

describe("creating", () => {
  it("adds the text itself, but not a name that is there", async () => {
    const onValueChange = vi.fn();
    render(<Cities creatable onValueChange={onValueChange} />);
    await userEvent.type(field(), "rom");
    expect(options()).toEqual(["Rome", "Add “rom”"]);
    await userEvent.type(field(), "e");
    expect(options()).toEqual(["Rome"]);
    await userEvent.clear(field());
    await userEvent.type(field(), "Hamburg{Enter}");
    await waitFor(() => expect(onValueChange.mock.lastCall?.[0]).toEqual(["Hamburg"]));
    expect(chips()).toEqual(["Hamburg"]);
    // It is an option from now on.
    expect(options()).toEqual(["Hamburg"]);
  });

  it("waits for a promise, and keeps the text when it fails", async () => {
    let settle: { resolve: (city: string) => void; reject: (error: Error) => void } | undefined;
    const onCreate = vi.fn(
      () => new Promise<string>((resolve, reject) => (settle = { resolve, reject })),
    );
    render(<Cities creatable onCreate={onCreate} />);
    await userEvent.type(field(), "Ulm{Enter}");
    expect(options()).toEqual(["Adding “Ulm”"]);
    await userEvent.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledTimes(1);
    await act(async () => settle?.reject(new Error("offline")));
    expect(field()).toHaveValue("Ulm");
    expect(
      screen.getByText("“Ulm” couldn't be added. Try again.", { selector: "p" }),
    ).toBeVisible();
    expect(chips()).toEqual([]);

    await userEvent.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledTimes(2);
    await act(async () => settle?.resolve("Ulm"));
    expect(chips()).toEqual(["Ulm"]);
    expect(document.querySelector("[data-slot=multi-select-note]")).not.toBeInTheDocument();
  });
});

describe("creating, while other things happen", () => {
  /** Adds Ulm, and hands back what ends it. */
  async function addUlm(props: Partial<MultiSelectProps<string>> = {}) {
    let done: (city: string) => void = () => {};
    const onCreate = () => new Promise<string>((resolve) => (done = resolve));
    render(<Cities creatable onCreate={onCreate} {...props} />);
    await userEvent.type(field(), "Ulm{Enter}");
    return (city: string) => act(async () => done(city));
  }

  it("names only what is being added", async () => {
    const finish = await addUlm();
    await userEvent.clear(field());
    await userEvent.type(field(), "Bonn");
    expect(options()).toEqual(["Add “Bonn”"]);
    expect(option("Add “Bonn”")).toHaveAttribute("aria-disabled", "true");
    await finish("Ulm");
    expect(field()).toHaveValue("Bonn");
    expect(option("Add “Bonn”")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("doesn't go past max, and offers the new one all the same", async () => {
    const finish = await addUlm({ max: 1 });
    await userEvent.clear(field());
    await userEvent.click(option("Rome"));
    await finish("Ulm");
    expect(chips()).toEqual(["Rome"]);
    expect(options()).toContain("Ulm");
  });

  it("chooses nothing twice when it was there under another name", async () => {
    const finish = await addUlm({ defaultValue: ["Rome"] });
    await finish("Rome");
    expect(chips()).toEqual(["Rome"]);
  });
});

describe("a list from a server", () => {
  it("is shown as it comes, with a line about what it waits for", async () => {
    const onInputValueChange = vi.fn();
    render(
      <MultiSelect items={["Zürich"]} filter={null} onInputValueChange={onInputValueChange}>
        <MultiSelectField aria-label="City" />
        <MultiSelectContent>
          <MultiSelectStatus>Loading more</MultiSelectStatus>
          <MultiSelectList />
        </MultiSelectContent>
      </MultiSelect>,
    );
    await userEvent.type(field(), "geneva");
    expect(onInputValueChange.mock.lastCall?.[0]).toBe("geneva");
    expect(options()).toEqual(["Zürich"]);
    expect(await screen.findByText(/Loading more/)).toHaveAttribute("role", "status");
  });
});

describe("groups", () => {
  it("are drawn with their label, and filtered", async () => {
    render(
      <Cities
        items={[
          { label: "North", items: ["Oslo", "Bergen"] },
          { label: "South", items: ["Rome"] },
        ]}
        withAll
      />,
    );
    await userEvent.click(field());
    const north = screen.getByRole("group", { name: "North" });
    expect(within(north).getAllByRole("option")).toHaveLength(2);
    await userEvent.type(field(), "rom");
    expect(screen.queryByRole("group", { name: "North" })).not.toBeInTheDocument();
    expect(options()).toEqual(["Rome", "All cities"]);
  });

  it("have none with a made-up name for what was added", async () => {
    render(<Cities items={[{ label: "North", items: ["Oslo"] }]} creatable />);
    await userEvent.type(field(), "Ulm{Enter}");
    await waitFor(() => expect(chips()).toEqual(["Ulm"]));
    await userEvent.clear(field());
    expect(screen.getByRole("listbox")).toHaveTextContent(/^NorthOsloUlm$/);
  });
});

describe("in a form", () => {
  it("sends each value under one name, and required works", async () => {
    const onFormSubmit = vi.fn();
    const { container } = render(
      <Form onFormSubmit={onFormSubmit}>
        <Cities name="city" required />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(field()).toBeInvalid();
    await userEvent.click(field());
    await userEvent.click(option("Rome"));
    await userEvent.click(option("Oslo"));
    await userEvent.keyboard("{Escape}");
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).getAll("city")).toEqual(["Rome", "Oslo"]);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(chips()).toEqual([]));
  });

  it("is described by its hint and by what is chosen", async () => {
    const { container } = render(<Cities defaultValue={["Rome", "Oslo"]} showClear />);
    expect(screen.getByRole("combobox", { name: "Cities" })).toHaveAccessibleDescription(
      /2 chosen: Rome, Oslo/,
    );
    expect(field()).toHaveAccessibleDescription(/Where you have been/);
    await userEvent.click(field());
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    await expectNoA11yViolations(container);
  });

  it("has no buttons to remove when it can't be changed", async () => {
    const { rerender } = render(<Cities value={["Rome"]} disabled showClear />);
    expect(field()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Remove Rome" })).not.toBeInTheDocument();
    rerender(<Cities value={["Rome"]} readOnly showClear />);
    expect(field()).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Remove Rome" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
    act(() => field().focus());
    await userEvent.keyboard("{Backspace}{Escape}");
    expect(chips()).toEqual(["Rome"]);
  });
});

function Counted() {
  const [value, setValue] = useState<number[]>([]);
  return (
    <>
      <MultiSelect
        items={Array.from({ length: 5000 }, (_, index) => index + 1)}
        itemToStringLabel={(row) => `Row ${row}`}
        value={value}
        onValueChange={setValue}
        virtualized
      >
        <MultiSelectField aria-label="Rows" />
        <MultiSelectContent />
      </MultiSelect>
      <output>{value.join()}</output>
    </>
  );
}

it("draws thousands of options a few at a time", async () => {
  render(<Counted />);
  await userEvent.click(field());
  expect(options().length).toBeLessThan(100);
  expect(options()[0]).toBe("Row 1");
  expect(option("Row 1")).toHaveAttribute("aria-setsize", "5000");
  await userEvent.type(field(), "4321{Enter}");
  expect(document.querySelector("output")).toHaveTextContent("4321");
});

it("renders on a server and says when a part stands alone", () => {
  expect(renderToString(<Cities defaultValue={["Rome"]} />)).toContain("1 chosen: Rome");
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<MultiSelectField />)).toThrow("must stand inside a MultiSelect");
});
