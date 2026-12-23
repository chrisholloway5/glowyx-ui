import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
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
