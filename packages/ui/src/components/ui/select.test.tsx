import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, useRef, useState, version } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import * as ui from "../../index.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldDescription } from "./field.js";
import { Input } from "./input.js";
import {
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  type SelectProps,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "./select.js";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

function Demo(props: Partial<SelectProps<string>>) {
  return (
    <Select items={fruits} {...props}>
      <SelectFieldLabel>Fruit</SelectFieldLabel>
      <SelectTrigger>
        <SelectValue placeholder="Pick a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A Select in someone's own component, which passes both of its types on. */
function Wrapped<Value, Multiple extends boolean | undefined = false>(
  props: SelectProps<Value, Multiple>,
) {
  return <Select {...props} />;
}

function ControlledDemo(props: Partial<SelectProps<string>>) {
  const [value, setValue] = useState<string | null>(null);
  return <Demo value={value} onValueChange={setValue} {...props} />;
}

/** Holds the open state itself. */
function Owned() {
  const [open, setOpen] = useState(false);
  return <Demo name="fruit" open={open} onOpenChange={setOpen} />;
}

function Form({ children, ...props }: ComponentPropsWithoutRef<"form">) {
  return (
    <form aria-label="Order" {...props}>
      {children}
      <button type="reset">Reset</button>
    </form>
  );
}

/** Says that it has saved as it resets, and moves the focus to that. */
function Saving() {
  const [saved, setSaved] = useState(false);
  return (
    // In one update with the reset, as a form action does it.
    <Form onReset={() => queueMicrotask(() => setSaved(true))}>
      {saved ? (
        <p tabIndex={-1} ref={(message) => message?.focus()}>
          Saved
        </p>
      ) : null}
      <Demo name="fruit" />
    </Form>
  );
}

/** Its button resets the form and takes itself and the second Select away. */
function Shrinking() {
  const [whole, setWhole] = useState(true);
  const form = useRef<HTMLFormElement>(null);
  const shrink = () => {
    form.current?.reset();
    // In one update with the reset, as a browser does it: act() would run this one first.
    queueMicrotask(() => setWhole(false));
  };
  return (
    <form ref={form} aria-label="Order">
      <Several />
      {whole ? <Several label="Dessert" name="dessert" /> : null}
      <Several label="Drink" name="drink" />
      {whole ? (
        <button type="button" onClick={shrink}>
          Cancel
        </button>
      ) : null}
      <button type="button">Delete</button>
    </form>
  );
}

/** Takes several values, and submits a hidden input for each one. */
function Several({
  label = "Fruit",
  ...props
}: Partial<SelectProps<string, true>> & { label?: string }) {
  return (
    <Select items={fruits} multiple name="fruit" {...props}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="pear">Pear</SelectItem>
      </SelectContent>
    </Select>
  );
}

const fruitTrigger = () => screen.getByRole("combobox", { name: /Fruit/ });
const submitted = () =>
  new FormData(screen.getByRole<HTMLFormElement>("form", { name: "Order" })).getAll("fruit");

async function choose(option: string) {
  await userEvent.click(fruitTrigger());
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

describe("Select", () => {
  it("opens from its trigger and shows the chosen option's label", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("combobox", { name: /Fruit/ });
    expect(trigger).toHaveTextContent("Pick a fruit");
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Pear" }));
    expect(trigger).toHaveTextContent("Pear");
  });

  it("opens and chooses with the keyboard", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("combobox", { name: /Fruit/ });
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await waitFor(() => expect(screen.getByRole("option", { name: "Apple" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Pear" })).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(trigger).toHaveTextContent("Pear");
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Demo value="apple" onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox", { name: /Fruit/ });
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Pear" }));
    expect(onValueChange).toHaveBeenCalledWith("pear", expect.anything());
    expect(trigger).toHaveTextContent("Apple");
  });

  // Checked by `npm run typecheck`: these assertions do nothing when the test runs.
  it("types its value as one, several, an object or null", () => {
    interface Person {
      id: number;
      name: string;
    }
    type Handed<Props extends { onValueChange?: unknown }> = Parameters<
      Extract<Props["onValueChange"], (...args: never[]) => unknown>
    >[0];

    expectTypeOf<SelectProps<string>["value"]>().toEqualTypeOf<string | null | undefined>();
    expectTypeOf<SelectProps<string, true>["value"]>().toEqualTypeOf<
      readonly string[] | null | undefined
    >();
    expectTypeOf<Handed<SelectProps<string>>>().toEqualTypeOf<string | null>();
    expectTypeOf<Handed<SelectProps<Person>>>().toEqualTypeOf<Person | null>();
    expectTypeOf<Handed<SelectProps<string, true>>>().toEqualTypeOf<string[]>();
    expectTypeOf<Handed<SelectProps<Person, true>>>().toEqualTypeOf<Person[]>();
    expectTypeOf<Handed<SelectProps>>().toEqualTypeOf<unknown>();

    const ada: Person = { id: 1, name: "Ada" };
    expect([
      <Wrapped key="1" multiple value={["a"]} onValueChange={(value) => value.join()} />,
      <Wrapped<Person> key="2" value={ada} itemToStringLabel={(person) => person.name} />,
      <Select<string> key="3" value={null} onValueChange={(value) => value?.trim()} />,
      // @ts-expect-error several values need `multiple`
      <Select<string> key="4" value={["a"]} />,
      // @ts-expect-error nothing is chosen until someone chooses, so the value can be null
      <Select<string> key="5" onValueChange={(value) => value.trim()} />,
    ]).toHaveLength(5);
  });

  // In shadcn/ui, SelectLabel is the label of a group. A field's label under that name would rename
  // the whole field without a word, so markup written for shadcn/ui must fail to compile instead.
  it("exports nothing as SelectLabel", () => {
    // @ts-expect-error the field's label is SelectFieldLabel, and a group's is SelectGroupLabel
    expect(ui.SelectLabel).toBeUndefined();
  });

  it("names a group by its label, and leaves the field's own name alone", async () => {
    render(
      <Select items={fruits}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectGroupLabel>Fruits</SelectGroupLabel>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectItem value="pear">Pear</SelectItem>
        </SelectContent>
      </Select>,
    );
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.click(trigger);
    expect(await screen.findByRole("group", { name: "Fruits" })).toBeInTheDocument();
    expect(trigger).toHaveAccessibleName("Fruit");
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Demo name="fruit" defaultValue="pear" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("fruit")).toBe("pear");
  });

  it("goes back to its default when its form resets, and submits that", async () => {
    render(
      <Form>
        <Demo name="fruit" defaultValue="apple" />
      </Form>,
    );
    await choose("Pear");
    expect(submitted()).toEqual(["pear"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent("Apple");
    expect(submitted()).toEqual(["apple"]);
  });

  it("without a default, goes back to its placeholder when its form resets", async () => {
    render(
      <Form>
        <Demo name="fruit" />
      </Form>,
    );
    await choose("Pear");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent("Pick a fruit");
    expect(submitted()).toEqual([""]);
    // It still works: the new choice is shown and submitted.
    await choose("Apple");
    expect(fruitTrigger()).toHaveTextContent("Apple");
    expect(submitted()).toEqual(["apple"]);
  });

  it("goes back to all of its defaults when it takes several values", async () => {
    render(
      <Form>
        <Several defaultValue={["apple"]} />
      </Form>,
    );
    await choose("Pear");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(fruitTrigger()).toHaveTextContent("Apple, Pear");
    expect(submitted()).toEqual(["apple", "pear"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent(/^Apple$/);
    expect(submitted()).toEqual(["apple"]);
  });

  it("keeps showing and submitting a controlled value when its form resets", async () => {
    render(
      <Form>
        <ControlledDemo name="fruit" />
      </Form>,
    );
    await choose("Pear");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent("Pear");
    expect(submitted()).toEqual(["pear"]);
  });

  it("keeps its value when the page calls the reset off", async () => {
    render(
      <Form onReset={(event) => event.preventDefault()}>
        <Demo name="fruit" defaultValue="apple" />
      </Form>,
    );
    await choose("Pear");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent("Pear");
    expect(submitted()).toEqual(["pear"]);
  });

  // Only React 19 runs a function given as a form's action.
  it.skipIf(Number(version.split(".")[0]) < 19)(
    "starts again after a form action, and the focus stays on it",
    async () => {
      const saved: unknown[] = [];
      render(
        <Form action={(data: FormData) => void saved.push(data.get("fruit"))}>
          <Demo name="fruit" defaultValue="apple" />
        </Form>,
      );
      await choose("Pear");
      await waitFor(() => expect(fruitTrigger()).toHaveFocus());
      const form = screen.getByRole<HTMLFormElement>("form", { name: "Order" });
      await act(async () => form.requestSubmit());
      await waitFor(() => expect(fruitTrigger()).toHaveTextContent("Apple"));
      expect(fruitTrigger()).toHaveFocus();
      await act(async () => form.requestSubmit());
      expect(saved).toEqual(["pear", "apple"]);
    },
  );

  it("doesn't take the focus on a reset, though its trigger has autoFocus", async () => {
    render(
      <Form>
        <Select items={fruits}>
          <SelectTrigger aria-label="Fruit" autoFocus>
            <SelectValue />
          </SelectTrigger>
        </Select>
      </Form>,
    );
    const before = fruitTrigger();
    expect(before).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).not.toBe(before);
    expect(screen.getByRole("button", { name: "Reset" })).toHaveFocus();
  });

  it("leaves the focus on a message that the page focuses as the form resets", async () => {
    render(<Saving />);
    const before = fruitTrigger();
    act(() => before.focus());
    await act(async () => screen.getByRole<HTMLFormElement>("form", { name: "Order" }).reset());
    expect(fruitTrigger()).not.toBe(before);
    expect(screen.getByText("Saved")).toHaveFocus();
  });

  // The hidden inputs it submits stand beside it, and a reset changes how many there are.
  it("leaves the focus on the control beside it when a reset takes values away", async () => {
    render(
      <Form>
        <Several />
        <Input aria-label="Note" />
        <Input aria-label="Name" />
        <button type="button">Save</button>
        <button type="button">Delete</button>
      </Form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Order" });
    for (const beside of [
      screen.getByRole("button", { name: "Save" }),
      screen.getByRole("textbox", { name: "Note" }),
    ]) {
      await choose("Apple");
      await userEvent.click(screen.getByRole("option", { name: "Pear" }));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      act(() => beside.focus());
      await act(async () => form.reset());
      expect(submitted()).toEqual([]);
      expect(beside).toHaveFocus();
    }
  });

  it("keeps the focus when the Select before it loses values in the same reset", async () => {
    render(
      <Form>
        <Several />
        <Several label="Dessert" name="dessert" />
      </Form>,
    );
    await choose("Apple");
    await userEvent.click(screen.getByRole("option", { name: "Pear" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    const dessert = () => screen.getByRole("combobox", { name: "Dessert" });
    const before = dessert();
    act(() => before.focus());
    await act(async () => screen.getByRole<HTMLFormElement>("form", { name: "Order" }).reset());
    expect(dessert()).not.toBe(before);
    expect(dessert()).toHaveFocus();
  });

  it("gives the focus to nothing else when the page takes the focused control away with the reset", async () => {
    for (const focused of [
      () => screen.getByRole("button", { name: "Cancel" }),
      () => screen.getByRole("combobox", { name: "Dessert" }),
    ]) {
      const { unmount } = render(<Shrinking />);
      const cancel = screen.getByRole("button", { name: "Cancel" });
      act(() => focused().focus());
      await act(async () => cancel.click());
      expect(cancel).not.toBeInTheDocument();
      expect(document.body).toHaveFocus();
      unmount();
    }
  });

  // Where Base UI puts the focus when a list without a chosen option is opened with the mouse.
  it("takes the focus back from the list's own frame", async () => {
    render(
      <Form>
        <Demo name="fruit" />
      </Form>,
    );
    await userEvent.click(fruitTrigger());
    const frame = (await screen.findByRole("listbox")).closest<HTMLElement>(
      "[data-slot=select-content]",
    );
    act(() => frame?.focus());
    expect(frame).toHaveFocus();
    await act(async () => screen.getByRole<HTMLFormElement>("form", { name: "Order" }).reset());
    expect(fruitTrigger()).toHaveFocus();
  });

  it("closes an open list when its form resets, says so, and takes the focus back", async () => {
    const onOpenChange = vi.fn();
    render(
      <Form>
        <Demo name="fruit" onOpenChange={(open) => onOpenChange(open)} />
      </Form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Order" });
    act(() => fruitTrigger().focus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Apple" })).toHaveFocus());
    await act(async () => form.reset());
    await waitFor(() => expect(fruitTrigger()).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    // The next reset finds it closed, and has nothing to say.
    await act(async () => form.reset());
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("asks its owner to close a list that the owner holds open, when its form resets", async () => {
    render(
      <Form>
        <Owned />
      </Form>,
    );
    act(() => fruitTrigger().focus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Apple" })).toHaveFocus());
    await act(async () => screen.getByRole<HTMLFormElement>("form", { name: "Order" }).reset());
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await waitFor(() => expect(fruitTrigger()).toHaveFocus());
  });

  // A text input more in the form would stop Enter from submitting it, and password managers would
  // look at every Select on the page.
  it("adds no text input to the page while it has no name", () => {
    const { container } = render(<Demo />);
    const types = [...container.querySelectorAll("input")].map((input) => input.type);
    expect(new Set(types)).toEqual(new Set(["hidden"]));
  });

  it("follows the form that its form prop names, without a name of its own", async () => {
    render(
      <>
        <form id="elsewhere" aria-label="Order" />
        <Demo form="elsewhere" />
      </>,
    );
    await choose("Pear");
    await act(async () => screen.getByRole<HTMLFormElement>("form", { name: "Order" }).reset());
    expect(fruitTrigger()).toHaveTextContent("Pick a fruit");
  });

  it("stays closed after a reset when it started open", async () => {
    render(
      <Form>
        <Demo name="fruit" defaultOpen />
      </Form>,
    );
    await userEvent.click(await screen.findByRole("option", { name: "Pear" }));
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(fruitTrigger()).toHaveTextContent("Pick a fruit");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("hands its hidden input to the caller's inputRef, after a reset too", async () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <Form>
        <Demo name="fruit" defaultValue="apple" inputRef={inputRef} />
      </Form>,
    );
    expect(inputRef.current).toHaveValue("apple");
    await choose("Pear");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(inputRef.current?.isConnected).toBe(true);
    expect(inputRef.current).toHaveValue("apple");
  });

  it("shows, marks and submits objects, by the caller's functions or by their value and label", async () => {
    const people = [
      { id: 1, name: "Ada" },
      { id: 2, name: "Grace" },
    ];
    render(
      <Form>
        <Select<{ id: number; name: string }>
          name="fruit"
          defaultValue={{ id: 2, name: "Grace" }}
          itemToStringLabel={(person) => person.name}
          itemToStringValue={(person) => String(person.id)}
          isItemEqualToValue={(person, value) => person.id === value.id}
        >
          <SelectTrigger aria-label="Person">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {people.map((person) => (
              <SelectItem key={person.id} value={person}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select name="fruit" defaultValue={fruits[1]}>
          <SelectTrigger aria-label="Fruit">
            <SelectValue />
          </SelectTrigger>
        </Select>
      </Form>,
    );
    const person = screen.getByRole("combobox", { name: "Person" });
    expect(person).toHaveTextContent(/^Grace$/);
    expect(fruitTrigger()).toHaveTextContent(/^Pear$/);
    expect(submitted()).toEqual(["2", "pear"]);
    await userEvent.click(person);
    expect(await screen.findByRole("option", { selected: true })).toHaveTextContent("Grace");
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <Demo />
        <FieldDescription>We ship it fresh.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("combobox", { name: /Fruit/ })).toHaveAccessibleDescription(
      "We ship it fresh.",
    );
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
    await userEvent.click(await screen.findByRole("combobox", { name: /Fruit/ }));
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    render(
      <Select items={fruits}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent
          container={host}
          side="top"
          alignItemWithTrigger={false}
          collisionPadding={12}
        >
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Fruit" }));
    const listbox = await screen.findByRole("listbox");
    expect(host).toContainElement(listbox);
    expect(host.querySelector("[data-slot=select-positioner]")).toHaveAttribute("data-side", "top");
    host.remove();
  });

  it("renders no options on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Pear");
  });

  it("merges className last and forwards ref", async () => {
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <Select items={fruits}>
        <SelectTrigger ref={triggerRef} aria-label="Fruit" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent ref={contentRef} className="w-64">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    );
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    expect(triggerRef.current).toBe(trigger);
    expect(trigger.className).toContain("w-48");
    await userEvent.click(trigger);
    const content = await screen.findByRole("listbox");
    expect(contentRef.current).not.toBeNull();
    expect(contentRef.current).toHaveAttribute("data-slot", "select-content");
    expect(contentRef.current?.className).toContain("w-64");
    expect(contentRef.current?.contains(content)).toBe(true);
  });

  it("takes a size, and the caller's own height, padding and corner over it", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Plain" size="sm" />
        <SelectTrigger aria-label="Own" size="sm" className="h-24 w-24 rounded-none px-8" />
      </Select>,
    );
    const plain = screen.getByRole("combobox", { name: "Plain" });
    expect(defaultClasses(plain)).toEqual(
      expect.arrayContaining(["h-8", "w-full", "rounded-md", "px-2.5"]),
    );
    expect(plain).not.toHaveAttribute("size");
    const own = screen.getByRole("combobox", { name: "Own" });
    expect(own).toHaveClass("h-24", "w-24", "rounded-none", "px-8");
    expect(own).not.toHaveClass("h-8");
    expect(own).not.toHaveClass("w-full");
    expect(own).not.toHaveClass("rounded-md");
    expect(own).not.toHaveClass("px-2.5");
  });

  it("takes shadcn/ui's name for the middle size", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Middle" size="md" />
        <SelectTrigger aria-label="Default" size="default" />
      </Select>,
    );
    const classes = (name: string) => screen.getByRole("combobox", { name }).className;
    expect(classes("Default")).toBe(classes("Middle"));
  });

  it("keeps the value of a read-only Select, whatever is pressed", async () => {
    const onValueChange = vi.fn();
    render(<Demo readOnly defaultValue="apple" onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox", { name: /Fruit/ });
    expect(trigger).toHaveAttribute("aria-readonly", "true");
    trigger.focus();
    await userEvent.keyboard("p");
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Apple" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await userEvent.click(screen.getByRole("option", { name: "Pear" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger).toHaveTextContent("Apple");
  });

  it("puts data-slot on every part", async () => {
    render(
      <Select items={fruits} defaultValue="apple">
        <SelectFieldLabel>Fruit</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectGroupLabel>Fruits</SelectGroupLabel>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectItem value="pear">Pear</SelectItem>
        </SelectContent>
      </Select>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: /Fruit/ }));
    await screen.findByRole("listbox");
    for (const slot of [
      "select-field-label",
      "select-trigger",
      "select-value",
      "select-icon",
      "select-positioner",
      "select-content",
      "select-scroll-up-arrow",
      "select-list",
      "select-scroll-down-arrow",
      "select-group",
      "select-group-label",
      "select-item",
      "select-item-text",
      "select-item-indicator",
      "select-separator",
    ]) {
      expect(document.querySelector(`[data-slot=${slot}]`), slot).not.toBeNull();
    }
  });

  it("has no axe violations", async () => {
    render(
      <>
        <Demo />
        <Demo disabled />
      </>,
    );
    await expectNoA11yViolations(document.body);
    await userEvent.click(screen.getAllByRole("combobox", { name: /Fruit/ })[0] as HTMLElement);
    await screen.findByRole("listbox");
    await expectNoA11yViolations(document.body);
  });
});
