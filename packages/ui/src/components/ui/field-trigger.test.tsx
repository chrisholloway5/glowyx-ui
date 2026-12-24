import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { FieldVariantProvider } from "../../hooks/field-variant-provider.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { FieldTrigger, type FieldTriggerProps, FieldTriggerValue } from "./field-trigger.js";
import { Form } from "./form.js";
import { FormValue } from "./form-value.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

/** A colour out of a popover. */
function Color({
  start = null,
  name,
  required = false,
  ...props
}: FieldTriggerProps & { start?: string | null }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const { key, ref } = useFormReset<HTMLDivElement>();
  const [value, setValue] = useResetValue<string | null>(key, undefined, start);
  const [open, setOpen] = useState(false);
  return (
    <div ref={ref}>
      <FormValue value={value} name={name} required={required} focusRef={trigger}>
        {(field) => (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              ref={trigger}
              render={
                <FieldTrigger
                  placeholder="Choose a color"
                  showClear
                  onClear={() => setValue(null)}
                  {...field}
                  {...props}
                >
                  <FieldTriggerValue>{value}</FieldTriggerValue>
                </FieldTrigger>
              }
            />
            <PopoverContent>
              <PopoverTitle>Colors</PopoverTitle>
              {["Violet", "Amber"].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setValue(color);
                    setOpen(false);
                  }}
                >
                  {color}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        )}
      </FormValue>
    </div>
  );
}

const trigger = () => screen.getByRole("combobox");
const frame = () => trigger().parentElement as HTMLElement;

describe("FieldTrigger", () => {
  it("is a combobox with a popup, named by its label, with the value as its text", async () => {
    const { container } = render(
      <Field name="color">
        <FieldLabel>Color</FieldLabel>
        <Color start="Violet" />
        <FieldDescription>For the charts.</FieldDescription>
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName("Color");
    expect(trigger()).toHaveTextContent("Violet");
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAccessibleDescription("For the charts.");
    await expectNoA11yViolations(container);
  });

  it("reads the placeholder as a hint and never as the value", async () => {
    const user = userEvent.setup();
    render(<Color aria-label="Color" />);
    expect(screen.getByText("Choose a color")).toHaveAttribute("aria-hidden", "true");
    expect(trigger()).toHaveAccessibleDescription("Choose a color");
    await user.click(trigger());
    await user.click(await screen.findByRole("button", { name: "Amber" }));
    expect(trigger()).toHaveTextContent("Amber");
    expect(trigger()).not.toHaveAccessibleDescription();
    expect(trigger()).not.toHaveAttribute("aria-describedby");
  });

  it.each([null, undefined, false, "", [null, ""]])("shows the placeholder for %j", (value) => {
    render(
      <FieldTrigger aria-label="Color" placeholder="Choose">
        <FieldTriggerValue>{value}</FieldTriggerValue>
      </FieldTrigger>,
    );
    expect(screen.getByText("Choose")).toBeInTheDocument();
  });

  it("shows 0, and the placeholder without a FieldTriggerValue", () => {
    render(
      <>
        <FieldTrigger aria-label="Guests" placeholder="How many">
          <FieldTriggerValue>{0}</FieldTriggerValue>
        </FieldTrigger>
        <FieldTrigger aria-label="Color" placeholder="Choose" />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "Guests" })).toHaveTextContent("0");
    expect(screen.getByText("Choose")).toBeInTheDocument();
    expect(screen.queryByText("How many")).toBeNull();
  });

  it.each(["{ArrowDown}", "{Enter}", " "])("opens with %j", async (key) => {
    const user = userEvent.setup();
    render(<Color aria-label="Color" />);
    await user.tab();
    await user.keyboard(key);
    expect(await screen.findByRole("dialog", { name: "Colors" })).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("clears without opening, and keeps the focus", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <FieldLabel>Color</FieldLabel>
        <Color start="Violet" />
      </Field>,
    );
    const clear = screen.getByRole("button", { name: "Clear Color" });
    // A button in a button would be invalid.
    expect(trigger()).not.toContainElement(clear);
    await user.click(clear);
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent("Choose a color");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names the clear button after an aria-label too", () => {
    render(<Color aria-label="Color" start="Violet" clearLabel="Remove" />);
    expect(screen.getByRole("button", { name: "Remove Color" })).toBeInTheDocument();
  });

  it("opens nothing while it is read-only, and can still have the focus", async () => {
    const user = userEvent.setup();
    render(<Color aria-label="Color" start="Violet" readOnly />);
    await user.click(trigger());
    await user.keyboard("{Enter} {ArrowDown}");
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute("aria-readonly", "true");
    expect(frame()).toHaveAttribute("data-readonly");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens nothing while it is disabled", async () => {
    const user = userEvent.setup();
    render(<Color aria-label="Color" start="Violet" disabled />);
    await user.click(trigger());
    expect(trigger()).toBeDisabled();
    expect(frame()).toHaveAttribute("data-disabled");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is marked by an error, takes the focus for it, and submits its value", async () => {
    const onFormSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="color">
          <FieldLabel>Color</FieldLabel>
          <Color required />
          <FieldError>Choose a color.</FieldError>
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    expect(trigger()).toHaveAttribute("aria-required", "true");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(trigger()).toBeInvalid();
    expect(frame()).toHaveAttribute("data-invalid");
    expect(trigger()).toHaveAccessibleDescription("Choose a color. Choose a color");
    await user.keyboard("{ArrowDown}");
    await user.click(await screen.findByRole("button", { name: "Amber" }));
    expect(trigger()).not.toBeInvalid();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ color: "Amber" });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(trigger()).toHaveTextContent("Choose a color"));
  });

  it("opens a dialog as well", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger render={<FieldTrigger aria-label="Customer" popup="grid" />} />
        <DialogContent>
          <DialogTitle>Customers</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "grid");
    await user.click(trigger());
    expect(await screen.findByRole("dialog", { name: "Customers" })).toBeInTheDocument();
  });

  it("reads every chip once, also those without room", () => {
    render(
      <FieldTrigger aria-label="Labels">
        <FieldTriggerValue chips={["Design", "Research", "Design"]} />
      </FieldTrigger>,
    );
    expect(screen.getByText("Design, Research, Design")).toHaveClass("sr-only");
    expect(document.querySelector("[data-slot=field-trigger-chips]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("takes its look from its props or from around it", () => {
    render(
      <FieldVariantProvider variant="soft">
        <FieldTrigger aria-label="One" />
        <FieldTrigger aria-label="Two" variant="outline" size="lg" className="w-40" />
      </FieldVariantProvider>,
    );
    const [one, two] = screen.getAllByRole("combobox").map((each) => each.parentElement);
    expect(defaultClasses(one)).toEqual(
      expect.arrayContaining(["[--field-bg:var(--muted)]", "h-10"]),
    );
    expect(defaultClasses(two)).toEqual(expect.arrayContaining(["h-11", "w-40"]));
    expect(two).not.toHaveClass("w-full");
  });

  it("gives its ref the button, and renders the same on a server", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const ref = createRef<HTMLButtonElement>();
    const tree = (
      <FieldTrigger ref={ref} aria-label="Labels" showClear>
        <FieldTriggerValue chips={["Design", "Research"]} />
      </FieldTrigger>
    );
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(tree);
    const root = await waitFor(() => hydrateRoot(container, tree));
    await waitFor(() => expect(ref.current).toBe(container.querySelector("[role=combobox]")));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    root.unmount();
    container.remove();
  });
});
