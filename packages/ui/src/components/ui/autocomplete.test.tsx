import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactElement, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  type AutocompleteInputProps,
  AutocompleteItem,
  AutocompleteList,
  type AutocompleteProps,
  AutocompleteStatus,
} from "./autocomplete.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const cities = ["Bergen", "Berlin", "Bern", "Bernau", "Lisbon", "München"];

type Props = Partial<Omit<AutocompleteProps<string>, "items">> & {
  items?: readonly string[];
  input?: AutocompleteInputProps;
  highlightMatch?: boolean;
};

function City({ input, children, highlightMatch, ...props }: Props) {
  return (
    <Autocomplete items={cities} {...props}>
      <AutocompleteInput aria-label="City" {...input} />
      <AutocompleteContent>
        {children}
        <AutocompleteList>
          {(city: string) => (
            <AutocompleteItem key={city} value={city} highlightMatch={highlightMatch}>
              {city}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

/** Its owner keeps the text, and shows it. */
function Kept() {
  const [city, setCity] = useState("");
  return (
    <>
      <City value={city} onValueChange={setCity} />
      <output>{city}</output>
    </>
  );
}

/** A form that notes what each submit would send. */
function Trip({ onSend, ...props }: Props & { onSend: (city: unknown) => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend(new FormData(event.currentTarget).get("city"));
      }}
    >
      <City name="city" {...props} />
      <button type="submit">Go</button>
      <button type="reset">Start again</button>
    </form>
  );
}

interface Customer {
  id: number;
  name: string;
  street: string;
}
// Two of one name, whom the text alone can't tell apart.
const customers: Customer[] = [
  { id: 1, name: "Anna Schmidt", street: "Elm Street 1" },
  { id: 2, name: "Anna Schmidt", street: "Oak Road 2" },
];

/** Writes everything in capitals, and takes no digits. */
function Upper() {
  const [value, setValue] = useState("");
  return (
    <City
      value={value}
      onValueChange={(next, details) => {
        if (/\d/.test(next)) details.cancel();
        else setValue(next.toUpperCase());
      }}
    />
  );
}

const field = () => screen.getByRole<HTMLInputElement>("combobox");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const selected = () => {
  const { value, selectionStart, selectionEnd } = field();
  return value.slice(selectionStart ?? 0, selectionEnd ?? 0);
};

describe("Autocomplete", () => {
  it("offers what fits, and Enter submits the text as it was typed", async () => {
    const onSend = vi.fn();
    render(<Trip onSend={onSend} />);
    await userEvent.type(field(), "ber");
    await screen.findAllByRole("option");
    expect(options()).toEqual(["Bergen", "Berlin", "Bern", "Bernau"]);
    expect(document.querySelector("[data-highlighted]")).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledWith("ber");
    expect(field()).toHaveValue("ber");
  });

  it("keeps and submits a text that isn't in the list", async () => {
    const onSend = vi.fn();
    render(<Trip onSend={onSend} />);
    await userEvent.type(field(), "Timbuktu");
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onSend).toHaveBeenCalledWith("Timbuktu");
  });

  it("writes a choice into the field without submitting, and submits it with submitOnItemClick", async () => {
    for (const submitOnItemClick of [false, true]) {
      const onSend = vi.fn();
      const onValueChange = vi.fn();
      const { unmount } = render(
        <Trip
          onSend={onSend}
          onValueChange={onValueChange}
          submitOnItemClick={submitOnItemClick}
        />,
      );
      await userEvent.type(field(), "ber");
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(field()).toHaveValue("Berlin");
      expect(onValueChange).toHaveBeenLastCalledWith(
        "Berlin",
        expect.objectContaining({ reason: "item-press" }),
      );
      if (submitOnItemClick) expect(onSend).toHaveBeenCalledExactlyOnceWith("Berlin");
      else expect(onSend).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("gives onItemSelect the very item, also when two have one name", async () => {
    const onItemSelect = vi.fn();
    render(
      <Autocomplete
        items={customers}
        itemToStringValue={({ name }) => name}
        onItemSelect={onItemSelect}
      >
        <AutocompleteInput aria-label="Customer" />
        <AutocompleteContent>
          <AutocompleteList>
            {(customer: Customer) => (
              <AutocompleteItem key={customer.id} value={customer}>
                {customer.name}, {customer.street}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>,
    );
    await userEvent.type(field(), "anna");
    await userEvent.click(await screen.findByRole("option", { name: "Anna Schmidt, Oak Road 2" }));
    expect(onItemSelect).toHaveBeenCalledExactlyOnceWith(customers[1], expect.anything());
    expect(field()).toHaveValue("Anna Schmidt");
    // A list that is still closing would open again with its highlight where the mouse left it.
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.keyboard("{ArrowDown}");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onItemSelect).toHaveBeenLastCalledWith(customers[0], expect.anything());
  });

  it("opens no empty box, and says that it is closed", async () => {
    render(<City />);
    await userEvent.type(field(), "ber");
    await screen.findAllByRole("option");
    expect(field()).toHaveAttribute("aria-expanded", "true");
    await userEvent.type(field(), "x");
    expect(document.querySelector("[data-slot=autocomplete-content]")).not.toBeVisible();
    expect(field()).toHaveAttribute("aria-expanded", "false");
    expect(field()).not.toHaveAttribute("aria-controls");
    await userEvent.keyboard("{Backspace}");
    expect(document.querySelector("[data-slot=autocomplete-content]")).toBeVisible();
  });

  it("shows AutocompleteEmpty when there is one", async () => {
    render(
      <City>
        <AutocompleteEmpty>New city</AutocompleteEmpty>
      </City>,
    );
    await userEvent.type(field(), "xyz");
    expect(await screen.findByText("New city")).toBeVisible();
    expect(field()).toHaveAttribute("aria-expanded", "true");
  });

  it("says how many suggestions there are, and nothing for none", async () => {
    const { container } = render(<City />);
    const line = () => container.querySelector("[data-slot=autocomplete-announcement]");
    expect(line()).toHaveTextContent("");
    await userEvent.type(field(), "ber");
    await waitFor(() => expect(line()).toHaveTextContent("4 suggestions"));
    await userEvent.type(field(), "l");
    expect(line()).toHaveTextContent("1 suggestion");
    await userEvent.type(field(), "x");
    expect(line()).toHaveTextContent("");
  });

  it("leaves that to an AutocompleteStatus, and takes other words", async () => {
    const { container } = render(
      <Autocomplete items={cities}>
        <AutocompleteInput aria-label="City" />
        <AutocompleteStatus label={(count) => `${count} Orte`} />
        <AutocompleteContent />
      </Autocomplete>,
    );
    await userEvent.type(field(), "ber");
    expect(await screen.findByText("4 Orte")).toHaveAttribute("role", "status");
    expect(container.querySelector("[data-slot=autocomplete-announcement]")).toBeNull();
  });

  it("keeps the text when Escape closes the list, and clears it with a second one", async () => {
    render(<City />);
    await userEvent.type(field(), "ber");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(field()).toHaveValue("ber");
    await userEvent.keyboard("{Escape}");
    expect(field()).toHaveValue("");
  });

  it("doesn't close a dialog with the Escape that clears the field", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Trip</DialogTitle>
          <City defaultValue="Bern" />
        </DialogContent>
      </Dialog>,
    );
    act(() => field().focus());
    await userEvent.keyboard("{Escape}");
    expect(field()).toHaveValue("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows no more than limit, 50 by itself", async () => {
    const many = Array.from({ length: 80 }, (_, index) => `Room ${index + 1}`);
    const { rerender } = render(<City items={many} openOnInputClick />);
    await userEvent.click(field());
    await screen.findAllByRole("option");
    expect(options()).toHaveLength(50);
    rerender(<City items={many} openOnInputClick limit={3} />);
    expect(options()).toHaveLength(3);
  });

  it("finds a city without its accents, and marks what fits", async () => {
    render(<City highlightMatch />);
    await userEvent.type(field(), "munc");
    const option = await screen.findByRole("option", { name: "München" });
    expect(option.querySelector("mark")).toHaveTextContent("Münc");
  });

  it("clears the text and closes the list with the clear button", async () => {
    render(<City input={{ showClear: true }} />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await userEvent.type(field(), "ber");
    await screen.findAllByRole("option");
    // The page around an open list is hidden from screen readers, not from a mouse.
    await userEvent.click(screen.getByLabelText("Clear"));
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("offers groups, and leaves out one without a match", async () => {
    const groups = [
      { label: "Recent", items: ["Red shoes", "Blue coat"] },
      { label: "Popular", items: ["Red scarf"] },
    ];
    render(
      <Autocomplete items={groups}>
        <AutocompleteInput aria-label="Search" />
        <AutocompleteContent>
          <AutocompleteList>
            {(group: (typeof groups)[number]) => (
              <AutocompleteGroup key={group.label} items={group.items}>
                <AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel>
                {group.items.map((item) => (
                  <AutocompleteItem key={item} value={item}>
                    {item}
                  </AutocompleteItem>
                ))}
              </AutocompleteGroup>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>,
    );
    await userEvent.type(field(), "blue");
    expect(await screen.findByRole("group", { name: "Recent" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Popular" })).toBeNull();
    expect(options()).toEqual(["Blue coat"]);
  });

  it("works controlled, and a change can be refused", async () => {
    render(<Upper />);
    await userEvent.type(field(), "be1r");
    expect(field()).toHaveValue("BER");
  });

  it("goes back to defaultValue when its form resets", async () => {
    render(<Trip onSend={() => {}} defaultValue="Bern" />);
    await userEvent.clear(field());
    await userEvent.type(field(), "Lisbon");
    await userEvent.click(screen.getByText("Start again"));
    await waitFor(() => expect(field()).toHaveValue("Bern"));
  });

  it("takes its name, its label and its error from a Field in a Form", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="city">
          <FieldLabel>Destination</FieldLabel>
          <City required input={{ "aria-label": undefined }} />
          <FieldError />
        </Field>
        <button type="submit">Go</button>
      </Form>,
    );
    const input = screen.getByRole("combobox", { name: "Destination" });
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
    expect(input).toHaveFocus();
    await userEvent.type(input, "Oslo{Enter}");
    expect(onFormSubmit).toHaveBeenCalledWith({ city: "Oslo" }, expect.anything());
  });

  it("offers nothing while it is disabled or read-only", async () => {
    for (const props of [{ disabled: true }, { readOnly: true }]) {
      const { unmount } = render(<City defaultValue="Ber" {...props} />);
      await userEvent.type(field(), "l");
      expect(field()).toHaveValue("Ber");
      expect(options()).toEqual([]);
      unmount();
    }
  });

  it("turns the browser's own suggestions off, unless told otherwise", () => {
    const { rerender } = render(<City />);
    expect(field()).toHaveAttribute("autocomplete", "off");
    rerender(<City input={{ autoComplete: "address-level2" }} />);
    expect(field()).toHaveAttribute("autocomplete", "address-level2");
  });

  it("gives its ref the input, its class to the frame, and passes axe open and closed", async () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <City input={{ ref, className: "w-40", icon: <i />, loading: true }} />,
    );
    expect(ref.current).toBe(field());
    expect(container.querySelector("[data-slot=autocomplete-frame]")).toHaveClass("w-40");
    expect(field()).toHaveAttribute("aria-busy", "true");
    await expectNoA11yViolations(container);
    await userEvent.type(field(), "ber");
    await screen.findAllByRole("option");
    await expectNoA11yViolations(document.body);
  });

  it("renders on a server with its text", () => {
    expect(renderToString(<City defaultValue="Bern" />)).toContain('value="Bern"');
  });
});

describe("Autocomplete that completes", () => {
  it("writes the rest of the word selected, and typing on replaces it", async () => {
    const onValueChange = vi.fn();
    render(<City mode="both" onValueChange={onValueChange} />);
    expect(field()).toHaveAttribute("aria-autocomplete", "both");
    await userEvent.type(field(), "berl");
    expect(field()).toHaveValue("Berlin");
    expect(selected()).toBe("in");
    // The list is filtered by what was typed, not by what the field shows.
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(field()).toHaveValue("Ber");
    expect(options()).toHaveLength(4);
    await userEvent.keyboard("m");
    expect(field()).toHaveValue("Berm");
    expect(onValueChange.mock.calls.map(([text]) => text)).not.toContain("Berlin");
  });

  it("takes the word when Enter is pressed or the field is left", async () => {
    for (const leave of ["{Enter}", "{Tab}"]) {
      const onItemSelect = vi.fn();
      const onSend = vi.fn();
      const { unmount } = render(<Trip mode="both" onItemSelect={onItemSelect} onSend={onSend} />);
      await userEvent.type(field(), "lis");
      await userEvent.keyboard(leave);
      expect(field()).toHaveValue("Lisbon");
      expect(onItemSelect).toHaveBeenCalledExactlyOnceWith("Lisbon", expect.anything());
      if (leave === "{Enter}") expect(onSend).toHaveBeenCalledWith("Lisbon");
      unmount();
    }
  });

  it("keeps an item that the arrow keys have written into the field", async () => {
    const onValueChange = vi.fn();
    render(<City mode="both" onValueChange={onValueChange} />);
    await userEvent.type(field(), "be");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(field()).toHaveValue("Berlin");
    fireEvent.blur(field());
    expect(onValueChange).toHaveBeenLastCalledWith("Berlin", expect.anything());
    expect(field()).toHaveValue("Berlin");
  });

  it("adds nothing to a word that is one already, in the middle of a text or to a pasted one", async () => {
    render(<City mode="both" />);
    await userEvent.type(field(), "bern");
    expect(field()).toHaveValue("Bern");
    await userEvent.clear(field());
    await userEvent.type(field(), "Bin");
    await userEvent.type(field(), "e", { initialSelectionStart: 1, initialSelectionEnd: 2 });
    expect(field()).toHaveValue("Ben");
    await userEvent.clear(field());
    await userEvent.paste("lis");
    expect(field()).toHaveValue("lis");
  });

  it("takes a completion back with Escape and leaves what was typed", async () => {
    render(<City mode="both" />);
    await userEvent.type(field(), "lis");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{Escape}");
    expect(field().value.toLowerCase()).toBe("lis");
  });

  it("completes without a list", async () => {
    render(
      <Autocomplete items={cities} mode="inline">
        <AutocompleteInput aria-label="City" />
      </Autocomplete>,
    );
    await userEvent.type(field(), "lis");
    expect(field()).toHaveValue("Lisbon");
    expect(field()).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{Escape}");
    expect(field().value.toLowerCase()).toBe("lis");
    await userEvent.keyboard("{Escape}");
    expect(field()).toHaveValue("");
  });
});

describe("Autocomplete in a page that a server sent", () => {
  /** As people see it before the page's script has come, and what it does when that is there. */
  function sent(page: ReactElement) {
    const root = document.createElement("div");
    root.innerHTML = renderToString(page);
    document.body.append(root);
    onTestFinished(() => root.remove());
    return () => act(async () => void hydrateRoot(root, page));
  }

  it("keeps what was typed before React woke the page, and tells the app once", async () => {
    const onValueChange = vi.fn();
    const wake = sent(
      <StrictMode>
        <City onValueChange={onValueChange}>
          <AutocompleteEmpty>Nothing</AutocompleteEmpty>
        </City>
      </StrictMode>,
    );
    field().value = "lis";
    await wake();
    expect(field()).toHaveValue("lis");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe("lis");
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: "input-change" });
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findAllByRole("option")).toHaveLength(1);
  });

  it("hands it to an app that keeps the text itself", async () => {
    const wake = sent(<Kept />);
    field().value = "lis";
    await wake();
    expect(field()).toHaveValue("lis");
    expect(screen.getByText("lis", { selector: "output" })).toBeVisible();
  });

  it("completes only what is typed from then on", async () => {
    const wake = sent(<City mode="both" />);
    field().value = "li";
    await wake();
    expect(field()).toHaveValue("li");
    await userEvent.type(field(), "s");
    expect(field()).toHaveValue("Lisbon");
  });

  it("says nothing when nobody has typed", async () => {
    const onValueChange = vi.fn();
    const wake = sent(<City defaultValue="Bern" onValueChange={onValueChange} />);
    await wake();
    expect(field()).toHaveValue("Bern");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
