import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FieldVariantProvider } from "../../hooks/field-variant-provider.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { ResizableTextarea } from "./resizable-textarea.js";

const handle = () => screen.getByRole("separator", { name: "Resize" });
const box = () => screen.getByRole("textbox");
const rowsOf = () => box().style.getPropertyValue("--glowyx-resizable-textarea-rows");

/** jsdom lays nothing out: a line is 1.5 times its 16px text. */
const LINE = 24;
function drag(way: number, end: "up" | "cancel" | "escape" = "up") {
  const at = { pointerId: 1, pointerType: "mouse", buttons: 1, clientX: 0 };
  fireEvent.pointerDown(handle(), { ...at, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { ...at, clientY: 100 + way / 2 });
  fireEvent.pointerMove(window, { ...at, clientY: 100 + way });
  if (end === "escape") fireEvent.keyDown(window, { key: "Escape" });
  else
    fireEvent[end === "up" ? "pointerUp" : "pointerCancel"](window, { ...at, clientY: 100 + way });
}

afterEach(() => vi.restoreAllMocks());

describe("ResizableTextarea", () => {
  it("is a text box with a handle that says how many lines it shows", () => {
    render(<ResizableTextarea aria-label="Message" minRows={2} maxRows={9} defaultRows={4} />);
    expect(box()).toBeInstanceOf(HTMLTextAreaElement);
    expect(box()).toHaveAccessibleName("Message");
    expect(handle()).toHaveAttribute("aria-valuenow", "4");
    expect(handle()).toHaveAttribute("aria-valuemin", "2");
    expect(handle()).toHaveAttribute("aria-valuemax", "9");
    expect(handle()).toHaveAttribute("aria-orientation", "horizontal");
    expect(handle()).toHaveAttribute("aria-controls", box().id);
  });

  it("changes its height with the keys, between its limits", async () => {
    const onRowsChange = vi.fn();
    render(
      <ResizableTextarea
        aria-label="Message"
        minRows={2}
        maxRows={9}
        onRowsChange={onRowsChange}
      />,
    );
    await userEvent.tab();
    expect(box()).toHaveFocus();
    await userEvent.tab();
    expect(handle()).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onRowsChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowDown}");
    expect(onRowsChange).toHaveBeenLastCalledWith(
      3,
      expect.objectContaining({ reason: "keyboard", event: expect.any(KeyboardEvent) }),
    );
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(rowsOf()).toBe("8");
    await userEvent.keyboard("{PageDown}");
    expect(rowsOf()).toBe("9");
    await userEvent.keyboard("{Home}");
    expect(rowsOf()).toBe("2");
    await userEvent.keyboard("{End}");
    expect(handle()).toHaveAttribute("aria-valuenow", "9");
  });

  it("is dragged by whole lines, and not by a hand that trembles", () => {
    const onRowsChange = vi.fn();
    render(<ResizableTextarea aria-label="Message" onRowsChange={onRowsChange} />);
    drag(2);
    expect(onRowsChange).not.toHaveBeenCalled();
    drag(LINE * 4 + 5);
    expect(rowsOf()).toBe("7");
    expect(onRowsChange).toHaveBeenLastCalledWith(7, expect.objectContaining({ reason: "drag" }));
    drag(-2000);
    expect(rowsOf()).toBe("3");
    drag(5000);
    expect(rowsOf()).toBe("20");
  });

  it("goes back when a drag is broken off", () => {
    render(<ResizableTextarea aria-label="Message" defaultRows={5} />);
    drag(LINE * 4, "escape");
    expect(rowsOf()).toBe("5");
    drag(LINE * 4, "cancel");
    expect(rowsOf()).toBe("5");
  });

  it("never gets higher than most of the window", () => {
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(300);
    render(<ResizableTextarea aria-label="Message" />);
    drag(5000);
    expect(rowsOf()).toBe("10");
  });

  it("grows until somebody takes the handle, and again after a double click or Enter", async () => {
    render(<ResizableTextarea aria-label="Message" autoGrow defaultValue="Hello" />);
    expect(box()).toHaveAttribute("data-auto-grow");
    drag(LINE * 3);
    expect(box()).not.toHaveAttribute("data-auto-grow");
    expect(rowsOf()).toBe("6");
    await userEvent.dblClick(handle());
    expect(box()).toHaveAttribute("data-auto-grow");
    act(() => handle().focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(box()).not.toHaveAttribute("data-auto-grow");
    await userEvent.keyboard("{Enter}");
    expect(box()).toHaveAttribute("data-auto-grow");
  });

  it("goes back to the height it began with when it doesn't grow", async () => {
    render(<ResizableTextarea aria-label="Message" defaultRows={5} />);
    drag(LINE * 3);
    await userEvent.dblClick(handle());
    expect(rowsOf()).toBe("5");
  });

  it("leaves the height to its owner", async () => {
    const onRowsChange = vi.fn();
    const { rerender } = render(
      <ResizableTextarea aria-label="Message" rows={6} onRowsChange={onRowsChange} />,
    );
    drag(LINE * 2);
    expect(onRowsChange).toHaveBeenLastCalledWith(8, expect.anything());
    expect(rowsOf()).toBe("6");
    rerender(<ResizableTextarea aria-label="Message" rows={400} onRowsChange={onRowsChange} />);
    expect(rowsOf()).toBe("20");
    rerender(<ResizableTextarea aria-label="Message" rows={null} onRowsChange={onRowsChange} />);
    expect(rowsOf()).toBe("3");
  });

  it("has no handle with resize none", () => {
    render(<ResizableTextarea aria-label="Message" resize="none" />);
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("holds a toolbar and a footer, and a press on their texts goes to the text", async () => {
    const send = vi.fn();
    render(
      <ResizableTextarea
        aria-label="Message"
        toolbar={<button type="button">Bold</button>}
        footer={
          <>
            <span>12 words</span>
            <button type="button" onClick={send}>
              Send
            </button>
          </>
        }
      />,
    );
    await userEvent.click(screen.getByText("12 words"));
    expect(box()).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Send" })).toHaveFocus();
  });

  it("belongs to its Field, and submits its text", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="message">
          <FieldLabel>Message</FieldLabel>
          <ResizableTextarea required />
          <FieldDescription>Two or three sentences.</FieldDescription>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const field = screen.getByRole("textbox", { name: "Message" });
    expect(field).toHaveAccessibleDescription("Two or three sentences.");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field, "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).toHaveBeenCalledWith({ message: "Hello" }, expect.anything());
  });

  it("knows that its Field is disabled", () => {
    render(
      <Field disabled>
        <FieldLabel>Message</FieldLabel>
        <ResizableTextarea footer="0 of 200" />
      </Field>,
    );
    expect(box()).toBeDisabled();
    expect(box().parentElement).toHaveAttribute("data-disabled");
    expect(screen.getByText("0 of 200")).toHaveAttribute("aria-disabled", "true");
  });

  it("gives className and style to the frame, and the rest to the text box", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <ResizableTextarea
        ref={ref}
        id="note"
        aria-label="Message"
        className="shadow-none"
        style={{ width: 300 }}
        data-testid="own"
        readOnly
      />,
    );
    expect(ref.current).toBe(box());
    expect(screen.getByTestId("own")).toBe(box());
    expect(box().id).toBe("note");
    const frame = box().parentElement as HTMLElement;
    expect(frame).toHaveStyle({ width: "300px" });
    expect(frame).toHaveClass("shadow-none");
    expect(frame.className).not.toMatch(/shadow-\[/);
    expect(frame).toHaveAttribute("data-readonly");
  });

  it("takes its look from a FieldVariantProvider", () => {
    render(
      <FieldVariantProvider variant="soft">
        <ResizableTextarea aria-label="Message" />
      </FieldVariantProvider>,
    );
    expect(box().parentElement).toHaveAttribute("data-variant", "soft");
  });

  it("measures the text where the browser can't size a box by it", () => {
    vi.spyOn(CSS, "supports").mockReturnValue(false);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
      return ((this as HTMLTextAreaElement).value ?? "").split("\n").length * LINE;
    });
    const { rerender } = render(<ResizableTextarea aria-label="Message" autoGrow />);
    fireEvent.input(box(), { target: { value: "1\n2\n3\n4\n5" } });
    expect(box().style.height).toBe(`${LINE * 5}px`);
    rerender(<ResizableTextarea aria-label="Message" autoGrow rows={4} />);
    expect(box().style.height).toBe("");
  });

  it("renders on a server with its height", () => {
    const html = renderToString(<ResizableTextarea aria-label="Message" defaultRows={6} />);
    expect(html).toContain("--glowyx-resizable-textarea-rows:6");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <ResizableTextarea aria-label="Normal" footer="0 of 200" />
        <ResizableTextarea aria-label="Disabled" disabled />
        <ResizableTextarea aria-label="Invalid" aria-invalid />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
