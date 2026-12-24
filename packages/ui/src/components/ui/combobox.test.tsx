import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, type ReactNode, useState, version } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxList,
  type ComboboxProps,
  ComboboxSeparator,
} from "./combobox.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { Label } from "./label.js";

const fruits = ["Apple", "Apricot", "Banana"];

function Demo(props: Partial<ComboboxProps<string>>) {
  return (
    <Combobox items={fruits} {...props}>
      <Label htmlFor="fruit">Fruit</Label>
      <ComboboxInput id="fruit" showClear />
      <ComboboxContent>
        <ComboboxEmpty>No fruit found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

/** A form that notes what each submit would send. */
function Order({
  onSend,
  ...props
}: Partial<ComboboxProps<string>> & { onSend: (fruit: unknown) => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend(new FormData(event.currentTarget).get("fruit"));
      }}
    >
      <Demo name="fruit" {...props} />
      <button type="submit">Order</button>
    </form>
  );
}

/** Takes whatever items it is given, of one kind or in groups. */
function Items(props: Partial<ComboboxProps<string>>) {
  return (
    <Combobox {...props}>
      <ComboboxInput aria-label="Place" />
      <ComboboxContent>
        <ComboboxList>
          {(entry: string | { label: string; items: string[] }) =>
            typeof entry === "string" ? (
              <ComboboxItem key={entry} value={entry}>
                {entry}
              </ComboboxItem>
            ) : (
              <ComboboxGroup key={entry.label} items={entry.items}>
                <ComboboxGroupLabel>{entry.label}</ComboboxGroupLabel>
                {entry.items.map((item) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                ))}
              </ComboboxGroup>
            )
          }
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

const options = () => screen.getAllByRole("option").map((option) => option.textContent);

describe("Combobox", () => {
  it("filters the options as the user types, and the arrow keys go on from the first match", async () => {
    render(<Demo />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "ap");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(input).toHaveValue("Apricot");
  });

  it("highlights the first match while the user types, and Enter takes it without submitting", async () => {
    const onSend = vi.fn();
    render(<Order onSend={onSend} />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "ban");
    expect(await screen.findByRole("option", { name: "Banana" })).toHaveAttribute(
      "data-highlighted",
    );
    await userEvent.keyboard("{Enter}");
    expect(input).toHaveValue("Banana");
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledWith("Banana");
  });

  it("takes the option whose whole name was typed, before others that contain it", async () => {
    const states = ["Alaska", "Arkansas", "Kansas", "Kentucky"];
    render(<Items items={states} />);
    const input = screen.getByRole("combobox", { name: "Place" });
    await userEvent.type(input, "kansa");
    await screen.findAllByRole("option");
    expect(options()).toEqual(["Arkansas", "Kansas"]);
    await userEvent.type(input, "s ");
    expect(options()).toEqual(["Kansas", "Arkansas"]);
    expect(screen.getByRole("option", { name: "Kansas" })).toHaveAttribute("data-highlighted");
    await userEvent.keyboard("{Enter}");
    expect(input).toHaveValue("Kansas");
    // The whole list is back in its own order.
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.keyboard("{ArrowDown}");
    await screen.findAllByRole("option");
    expect(options()).toEqual(states);
    expect(screen.getByRole("option", { name: "Kansas" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows no more options than limit, and typing finds the others", async () => {
    render(<Demo limit={2} items={["Apple", "Apricot", "Pineapple", "Banana", "Grape"]} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox"));
    const shown = () => screen.getAllByRole("option").map((option) => option.textContent);
    expect(shown()).toEqual(["Apple", "Apricot"]);
    await user.keyboard("grape");
    expect(shown()).toEqual(["Grape"]);
  });

  it("knows a whole name without its accents, but takes the one with them when they are typed", async () => {
    render(<Items items={["Curaçao Island", "Muller", "Müller", "Curaçao"]} />);
    const input = screen.getByRole("combobox", { name: "Place" });
    await userEvent.type(input, "CURACAO{Enter}");
    expect(input).toHaveValue("Curaçao");
    await userEvent.clear(input);
    await userEvent.type(input, "Müller{Enter}");
    expect(input).toHaveValue("Müller");
  });

  it("takes a whole name from a later group, and from objects by their label", async () => {
    const groups = [
      { label: "South", items: ["Arkansas", "Texas"] },
      { label: "Midwest", items: ["Ohio", "Kansas"] },
    ];
    const { unmount } = render(<Items items={groups as never} />);
    await userEvent.type(screen.getByRole("combobox", { name: "Place" }), "Kansas{Enter}");
    expect(screen.getByRole("combobox", { name: "Place" })).toHaveValue("Kansas");
    unmount();

    const states = [
      { id: "AR", name: "Arkansas" },
      { id: "KS", name: "Kansas" },
    ];
    render(
      <Combobox<(typeof states)[number]> items={states} itemToStringLabel={(state) => state.name}>
        <ComboboxInput aria-label="Place" />
        <ComboboxContent>
          <ComboboxList>
            {(state: (typeof states)[number]) => (
              <ComboboxItem key={state.id} value={state}>
                {state.name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    await userEvent.type(screen.getByRole("combobox", { name: "Place" }), "Kansas{Enter}");
    expect(screen.getByRole("combobox", { name: "Place" })).toHaveValue("Kansas");
  });

  it("takes the option that has just come first when Enter follows without a pause", async () => {
    render(<Items items={["Arkansas", "Kansas"]} />);
    const input = screen.getByRole("combobox", { name: "Place" });
    // Base UI hears of options that changed places only after a pause, which this one doesn't make.
    const hasty = userEvent.setup({ delay: null });
    await userEvent.type(input, "Kansa");
    await hasty.keyboard("s{Enter}");
    expect(input).toHaveValue("Kansas");
    await userEvent.clear(input);
    await userEvent.type(input, "Kansas");
    await hasty.keyboard("{Backspace}{Enter}");
    expect(input).toHaveValue("Arkansas");
  });

  it("submits no value on Enter when nothing matches the text", async () => {
    const onSend = vi.fn();
    render(<Order onSend={onSend} />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "kiwi");
    await screen.findByText("No fruit found.");
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledWith("");
    await waitFor(() => expect(input).toHaveValue(""));
  });

  it("clears text that wasn't chosen when Tab leaves the field", async () => {
    render(<Order onSend={vi.fn()} />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "Banana");
    await screen.findByRole("option", { name: "Banana" });
    await userEvent.tab();
    await waitFor(() => expect(input).toHaveValue(""));
  });

  it("ignores a space typed into an empty field, which would hide the placeholder", async () => {
    const onInputValueChange = vi.fn();
    render(<Demo onInputValueChange={onInputValueChange} />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    // By keyboard: a click would open the list, where a space does something else.
    await userEvent.tab();
    await userEvent.keyboard("  ");
    expect(input).toHaveValue("");
    expect(onInputValueChange).not.toHaveBeenCalled();
    await userEvent.type(input, "a p");
    expect(input).toHaveValue("a p");
    expect(onInputValueChange).toHaveBeenLastCalledWith("a p", expect.anything());
  });

  it("goes back to the earlier choice when the text changed and nothing was chosen", async () => {
    const onSend = vi.fn();
    render(<Order onSend={onSend} defaultValue="Apple" />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "x");
    await screen.findByText("No fruit found.");
    await userEvent.tab();
    await waitFor(() => expect(input).toHaveValue("Apple"));
    await userEvent.type(input, "x");
    await screen.findByText("No fruit found.");
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledWith("Apple");
    await waitFor(() => expect(input).toHaveValue("Apple"));
  });

  it("highlights nothing by itself with autoHighlight={false}", async () => {
    render(<Demo autoHighlight={false} />);
    await userEvent.type(screen.getByRole("combobox", { name: "Fruit" }), "ban");
    expect(await screen.findByRole("option", { name: "Banana" })).not.toHaveAttribute(
      "data-highlighted",
    );
  });

  it("closes the list with Escape, and clears the choice when Escape is pressed again", async () => {
    render(<Demo defaultValue="Banana" />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.click(input);
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(input).toHaveValue("Banana");
    await userEvent.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("says so when nothing matches", async () => {
    render(<Demo />);
    await userEvent.type(screen.getByRole("combobox", { name: "Fruit" }), "kiwi");
    expect(await screen.findByText("No fruit found.")).toBeVisible();
  });

  it("opens from its trigger button", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    expect(await screen.findAllByRole("option")).toHaveLength(3);
  });

  it("clears the choice with its clear button", async () => {
    render(<Demo defaultValue="Banana" />);
    const input = screen.getByRole("combobox", { name: "Fruit" });
    expect(input).toHaveValue("Banana");
    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(input).toHaveValue("");
  });

  it("clears every choice with its clear button when it takes several values", async () => {
    render(
      <form aria-label="Order">
        <Combobox items={fruits} multiple name="fruit">
          <ComboboxInput aria-label="Fruit" showClear />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </form>,
    );
    const clear = () => screen.queryByRole("button", { name: "Clear selection" });
    expect(clear()).toBeNull();
    const input = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "apple{Enter}");
    await userEvent.type(input, "banana{Enter}");
    expect(submitted()).toEqual(["Apple", "Banana"]);
    await userEvent.click(clear() as HTMLElement);
    expect(submitted()).toEqual([]);
    await waitFor(() => expect(clear()).toBeNull());
  });

  it("names its buttons with triggerLabel and clearLabel", () => {
    render(
      <Combobox items={fruits} defaultValue="Banana">
        <ComboboxInput aria-label="Fruit" showClear triggerLabel="Afficher" clearLabel="Effacer" />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    expect(screen.getByRole("button", { name: "Afficher" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Effacer" })).toBeInTheDocument();
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Demo value="Apple" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    await userEvent.click(await screen.findByRole("option", { name: "Banana" }));
    expect(onValueChange).toHaveBeenCalledWith("Banana", expect.anything());
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    expect(await screen.findByRole("option", { name: "Apple" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Demo name="fruit" defaultValue="Banana" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("fruit")).toBe("Banana");
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <FieldLabel>Fruit</FieldLabel>
        <Combobox items={fruits}>
          <ComboboxInput />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription>Pick one.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("combobox", { name: "Fruit" })).toHaveAccessibleDescription(
      "Pick one.",
    );
  });

  it("keeps the names of its buttons inside a Field, where the label names the input", () => {
    const country = (props: ComboboxInputProps) => (
      <Field>
        <FieldLabel>Country</FieldLabel>
        <Combobox items={fruits} defaultValue="Banana">
          <ComboboxInput showClear {...props} />
        </Combobox>
      </Field>
    );
    const { rerender } = render(country({}));
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show options" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear selection" })).toBeInTheDocument();
    rerender(country({ triggerLabel: "Afficher" }));
    expect(screen.getByRole("button", { name: "Afficher" })).toBeInTheDocument();
  });

  it("merges className onto the frame and forwards ref to the input", async () => {
    const inputRef = createRef<HTMLInputElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <Combobox items={fruits}>
        <ComboboxInput ref={inputRef} aria-label="Fruit" className="w-48" />
        <ComboboxContent ref={contentRef} className="w-64">
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    const input = screen.getByRole("combobox", { name: "Fruit" });
    expect(inputRef.current).toBe(input);
    const frame = input.closest("[data-slot=combobox-frame]");
    expect(frame).not.toBeNull();
    expect(frame?.className).toContain("w-48");
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    await screen.findByRole("listbox");
    expect(contentRef.current).toHaveAttribute("data-slot", "combobox-content");
    expect(contentRef.current?.className).toContain("w-64");
  });

  it("puts data-slot on every part", async () => {
    render(
      <Combobox items={fruits} defaultValue="Banana">
        <ComboboxInput aria-label="Fruit" showClear />
        <ComboboxContent>
          <ComboboxEmpty>No fruit found.</ComboboxEmpty>
          <ComboboxList>
            <ComboboxGroup>
              <ComboboxGroupLabel>Fruits</ComboboxGroupLabel>
              <ComboboxItem value="Apple">Apple</ComboboxItem>
            </ComboboxGroup>
            <ComboboxSeparator />
            <ComboboxItem value="Banana">Banana</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    await screen.findByRole("listbox");
    for (const slot of [
      "combobox-frame",
      "combobox-input",
      "combobox-clear",
      "combobox-trigger",
      "combobox-positioner",
      "combobox-content",
      "combobox-list",
      "combobox-group",
      "combobox-group-label",
      "combobox-item",
      "combobox-item-indicator",
      "combobox-separator",
    ]) {
      expect(document.querySelector(`[data-slot=${slot}]`), slot).not.toBeNull();
    }
  });

  it("puts data-slot on the empty message", async () => {
    render(<Demo />);
    await userEvent.type(screen.getByRole("combobox", { name: "Fruit" }), "kiwi");
    await screen.findByText("No fruit found.");
    expect(document.querySelector("[data-slot=combobox-empty]")).not.toBeNull();
  });

  it("Escape inside a Dialog closes the list but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Demo />
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Show options" }));
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    render(
      <Combobox items={fruits}>
        <ComboboxInput aria-label="Fruit" />
        <ComboboxContent container={host} side="top" collisionPadding={12}>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    const listbox = await screen.findByRole("listbox");
    expect(host).toContainElement(listbox);
    expect(host.querySelector("[data-slot=combobox-positioner]")).toHaveAttribute(
      "data-side",
      "top",
    );
    host.remove();
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Demo />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(<Demo defaultValue="Banana" />);
    await expectNoA11yViolations(document.body);
    await userEvent.click(screen.getByRole("button", { name: "Show options" }));
    await screen.findByRole("listbox");
    await expectNoA11yViolations(document.body);
  });
});

const form = () => screen.getByRole<HTMLFormElement>("form", { name: "Order" });
const fruitInput = () => screen.getByRole("combobox", { name: "Fruit" });
const submitted = () => new FormData(form()).getAll("fruit");
const reset = () => userEvent.click(screen.getByRole("button", { name: "Reset" }));

async function choose(option: string) {
  await userEvent.click(fruitInput());
  await userEvent.click(await screen.findByRole("option", { name: option }));
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

function Resettable({ children, ...props }: ComponentPropsWithoutRef<"form">) {
  return (
    <form aria-label="Order" {...props}>
      {children}
      <button type="reset">Reset</button>
    </form>
  );
}

/** Resets its form and shows something new in one step, as a page does after it has saved. */
function Saving({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(false);
  return (
    <form
      aria-label="Order"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        // React draws both changes at once only after the event.
        await Promise.resolve();
        form.reset();
        setSaved(true);
      }}
    >
      {saved && children}
      <Demo name="fruit" />
      <button type="submit">Save</button>
    </form>
  );
}

function Controlled(props: Partial<ComboboxProps<string>>) {
  const [value, setValue] = useState<string | null>(null);
  return <Demo value={value} onValueChange={setValue} {...props} />;
}

describe("Combobox in a form that resets", () => {
  it("goes back to its default, and submits that", async () => {
    render(
      <Resettable>
        <Demo name="fruit" defaultValue="Apple" />
      </Resettable>,
    );
    await choose("Banana");
    expect(submitted()).toEqual(["Banana"]);
    await reset();
    expect(fruitInput()).toHaveValue("Apple");
    expect(submitted()).toEqual(["Apple"]);
  });

  it("is empty again without a default, and still works", async () => {
    render(
      <Resettable>
        <Demo name="fruit" />
      </Resettable>,
    );
    await choose("Banana");
    await reset();
    expect(fruitInput()).toHaveValue("");
    expect(submitted()).toEqual([""]);
    await choose("Apple");
    expect(fruitInput()).toHaveValue("Apple");
    expect(submitted()).toEqual(["Apple"]);
  });

  it("goes back to all of its defaults when it takes several values", async () => {
    render(
      <Resettable>
        <Combobox items={fruits} multiple name="fruit" defaultValue={["Apple"]}>
          <ComboboxInput aria-label="Fruit" />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Resettable>,
    );
    await userEvent.click(fruitInput());
    await userEvent.click(await screen.findByRole("option", { name: "Banana" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(submitted()).toEqual(["Apple", "Banana"]);
    await reset();
    expect(submitted()).toEqual(["Apple"]);
    await userEvent.click(fruitInput());
    expect(await screen.findByRole("option", { selected: true })).toHaveTextContent("Apple");
  });

  it("keeps showing and submitting a controlled value", async () => {
    render(
      <Resettable>
        <Controlled name="fruit" />
      </Resettable>,
    );
    await choose("Banana");
    await reset();
    expect(fruitInput()).toHaveValue("Banana");
    expect(submitted()).toEqual(["Banana"]);
  });

  it("keeps its value when the page calls the reset off", async () => {
    render(
      <Resettable onReset={(event) => event.preventDefault()}>
        <Demo name="fruit" defaultValue="Apple" />
      </Resettable>,
    );
    await choose("Banana");
    await reset();
    expect(fruitInput()).toHaveValue("Banana");
    expect(submitted()).toEqual(["Banana"]);
  });

  // Only React 19 runs a function given as a form's action.
  it.skipIf(Number(version.split(".")[0]) < 19)(
    "starts again after a form action, and the focus stays on it",
    async () => {
      const saved: unknown[] = [];
      render(
        <Resettable action={(data: FormData) => void saved.push(data.get("fruit"))}>
          <Demo name="fruit" defaultValue="Apple" />
        </Resettable>,
      );
      await choose("Banana");
      expect(fruitInput()).toHaveFocus();
      await act(async () => form().requestSubmit());
      await waitFor(() => expect(fruitInput()).toHaveValue("Apple"));
      expect(fruitInput()).toHaveFocus();
      await act(async () => form().requestSubmit());
      expect(saved).toEqual(["Banana", "Apple"]);
    },
  );

  it("leaves the focus in the field after it, though fewer values are submitted", async () => {
    render(
      <Resettable>
        <Combobox items={fruits} multiple name="fruit">
          <ComboboxInput aria-label="Fruit" />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <input aria-label="Note" />
        <input aria-label="City" />
      </Resettable>,
    );
    await userEvent.type(fruitInput(), "apple{Enter}");
    await userEvent.click(screen.getByRole("textbox", { name: "Note" }));
    await act(async () => form().reset());
    expect(submitted()).toEqual([]);
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveFocus();
  });

  it("doesn't take the focus on a reset, though its input has autoFocus", async () => {
    render(
      <Resettable>
        <div>
          <Combobox items={fruits} name="fruit">
            <ComboboxInput aria-label="Fruit" autoFocus />
          </Combobox>
        </div>
        <input aria-label="Note" />
      </Resettable>,
    );
    expect(fruitInput()).toHaveFocus();
    await reset();
    expect(screen.getByRole("button", { name: "Reset" })).toHaveFocus();
    await userEvent.click(screen.getByRole("textbox", { name: "Note" }));
    await act(async () => form().reset());
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveFocus();
    // With the focus nowhere, it stays nowhere.
    await act(async () => screen.getByRole("textbox", { name: "Note" }).blur());
    await act(async () => form().reset());
    expect(document.body).toHaveFocus();
  });

  it("keeps the focus that it had when another one has autoFocus, before or after it", async () => {
    const fruit = (name: string, autoFocus = false) => (
      <div>
        <Combobox items={fruits}>
          <ComboboxInput aria-label={name} autoFocus={autoFocus} />
        </Combobox>
      </div>
    );
    render(
      <Resettable>
        {fruit("First")}
        {fruit("Second", true)}
        {fruit("Third")}
      </Resettable>,
    );
    for (const name of ["First", "Third"]) {
      const before = screen.getByRole("combobox", { name });
      await userEvent.click(before);
      await act(async () => form().reset());
      const after = screen.getByRole("combobox", { name });
      expect(after).not.toBe(before);
      expect(after).toHaveFocus();
    }
  });

  it.each([
    [
      "a message focused by its ref",
      <p key="new" data-testid="new" tabIndex={-1} ref={(element) => element?.focus()} />,
    ],
    // biome-ignore lint/a11y/noAutofocus: it is what this tests
    ["a field with autoFocus", <input key="new" data-testid="new" autoFocus />],
    [
      "another Combobox with autoFocus",
      <Combobox key="new" items={fruits}>
        <ComboboxInput data-testid="new" autoFocus />
      </Combobox>,
    ],
  ])("leaves the focus in %s that appears as the form resets", async (_, added) => {
    render(<Saving>{added}</Saving>);
    const before = fruitInput();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(fruitInput()).not.toBe(before);
    expect(screen.getByTestId("new")).toHaveFocus();
  });

  // One more would stop Enter from submitting a form that has no submit button.
  it("adds no text input beside the one people type in while it has no name", () => {
    const { container } = render(<Demo />);
    const types = [...container.querySelectorAll("input")].map((input) => input.type);
    expect(types.filter((type) => type !== "hidden")).toEqual(["text"]);
  });

  it("follows the form that its form prop names, without a name of its own", async () => {
    render(
      <>
        <form id="elsewhere" aria-label="Order" />
        <Demo form="elsewhere" />
      </>,
    );
    await choose("Banana");
    await act(async () => form().reset());
    expect(fruitInput()).toHaveValue("");
  });

  it("stays closed when it started open", async () => {
    render(
      <Resettable>
        <Demo name="fruit" defaultOpen />
      </Resettable>,
    );
    await userEvent.click(await screen.findByRole("option", { name: "Banana" }));
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await reset();
    expect(fruitInput()).toHaveValue("");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("closes its open list on a reset, and the focus stays in its input", async () => {
    render(
      <Resettable>
        <Demo name="fruit" defaultValue="Apple" />
      </Resettable>,
    );
    await userEvent.clear(fruitInput());
    await userEvent.type(fruitInput(), "ban");
    await screen.findByRole("option", { name: "Banana" });
    await act(async () => form().reset());
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(fruitInput()).toHaveValue("Apple");
    expect(fruitInput()).toHaveFocus();
  });

  it("hands its hidden input to the caller's inputRef, after a reset too", async () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <Resettable>
        <Demo name="fruit" defaultValue="Apple" inputRef={inputRef} />
      </Resettable>,
    );
    expect(inputRef.current).toHaveValue("Apple");
    await choose("Banana");
    await reset();
    expect(inputRef.current?.isConnected).toBe(true);
    expect(inputRef.current).toHaveValue("Apple");
  });
});

interface Person {
  id: number;
  name: string;
}

const people: Person[] = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Grace" },
];

/** Someone's own component around Combobox, typed with ComboboxProps. */
function Wrapped<Value, Multiple extends boolean | undefined = false, Item = Value>(
  props: ComboboxProps<Value, Multiple, Item>,
) {
  return <Combobox {...props} />;
}

// Never rendered: the compiler checks it.
export function types() {
  const one: ComboboxProps<string> = {
    items: fruits,
    value: "Apple",
    onValueChange: (value) => value satisfies string | null,
  };
  const cleared: ComboboxProps<string> = { value: null, defaultValue: null };
  const several: ComboboxProps<string, true> = {
    multiple: true,
    value: ["Apple"],
    onValueChange: (value) => value satisfies string[],
  };
  const person: ComboboxProps<Person> = {
    items: people,
    defaultValue: people[0],
    itemToStringLabel: (item) => item.name,
    itemToStringValue: (item) => String(item.id),
    isItemEqualToValue: (item, value) => item.id === value.id,
  };
  // The value is an id, the items are people.
  const byId: ComboboxProps<number, false, Person> = {
    value: 1,
    filteredItems: people,
    filter: (item, query) => item.name.includes(query),
  };
  // @ts-expect-error one value is not a list
  const wrongOne: ComboboxProps<string> = { value: ["Apple"] };
  // @ts-expect-error several values are a list
  const wrongSeveral: ComboboxProps<string, true> = { value: "Apple" };
  // @ts-expect-error multiple needs its type argument
  const wrongMultiple: ComboboxProps<string> = { multiple: true };
  // @ts-expect-error disabled goes on Combobox, which passes it to the buttons too
  const wrongDisabled: ComboboxInputProps = { disabled: true };
  // @ts-expect-error so does readOnly
  const wrongReadOnly: ComboboxInputProps = { readOnly: true };
  // @ts-expect-error and required
  const wrongRequired: ComboboxInputProps = { required: true };
  return (
    <>
      <Combobox {...one} />
      <Combobox {...cleared} />
      <Combobox {...several} />
      <Combobox {...person} />
      <Combobox {...byId} />
      <Combobox items={fruits} value="Apple" onValueChange={(value) => value?.toUpperCase()} />
      <Combobox multiple defaultValue={["Apple"]} onValueChange={(value) => value.join()} />
      <Combobox<Person> items={people} itemToStringLabel={(item) => item.name} />
      <Combobox<Person, true> multiple onValueChange={(value) => value.map((item) => item.id)} />
      <Wrapped<string, true> multiple value={["Apple"]} />
      <Wrapped<string> value={null} onValueChange={(value) => value?.length} />
      {/* @ts-expect-error a number is not a fruit */}
      <Combobox<string> value={1} />
      {[wrongOne, wrongSeveral, wrongMultiple].length}
      {[wrongDisabled, wrongReadOnly, wrongRequired].length}
    </>
  );
}
