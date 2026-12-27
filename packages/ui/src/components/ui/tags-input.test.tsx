import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { TagsInput, type TagsInputProps, TagsInputTag } from "./tags-input.js";

const isEmail = (tag: string) => (/^\S+@\S+\.\S+$/.test(tag) ? null : "No address");

const box = () => document.querySelector("[data-slot=tags-input-input]") as HTMLInputElement;
const frame = () => document.querySelector("[data-slot=tags-input]") as HTMLElement;
const tags = () =>
  [...document.querySelectorAll("[data-slot=tags-input-label]")].map((el) => el.textContent);
const tag = (name: string) => screen.getByRole("button", { name });

/** A form that notes what each submit would send. */
function Article({ onSend, ...props }: TagsInputProps & { onSend?: (all: unknown[]) => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend?.(new FormData(event.currentTarget).getAll("tags"));
      }}
    >
      <TagsInput aria-label="Tags" name="tags" {...props} />
      <button type="submit">Send</button>
      <button type="reset">Reset</button>
    </form>
  );
}

function paste(text: string) {
  const event = createEvent.paste(box(), { clipboardData: { getData: () => text } });
  fireEvent(box(), event);
  return event;
}

describe("TagsInput", () => {
  it("makes a tag at Enter and at a comma, and tidies it", async () => {
    const onValueChange = vi.fn();
    render(<Article onValueChange={onValueChange} />);
    await userEvent.type(box(), "  sourdough {Enter}rye, ");
    expect(tags()).toEqual(["sourdough", "rye"]);
    expect(box()).toHaveValue("");
    expect(onValueChange).toHaveBeenLastCalledWith(["sourdough", "rye"], {
      reason: "add",
      event: expect.any(Event),
    });
  });

  it("reads the comma from the text, as Android tells no key", () => {
    render(<Article />);
    fireEvent.change(box(), { target: { value: "rye," } });
    expect(tags()).toEqual(["rye"]);
  });

  it("splits nothing while an input method composes", () => {
    render(<Article />);
    const input = box();
    fireEvent.compositionStart(input);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "x,y");
    fireEvent(input, new InputEvent("input", { bubbles: true, isComposing: true }));
    expect(input).toHaveValue("x,y");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(tags()).toEqual([]);
    fireEvent.compositionEnd(input);
    expect(tags()).toEqual(["x"]);
    expect(input).toHaveValue("y");
  });

  it("makes tags of a pasted list, and keeps the wrong ones, marked", async () => {
    const onSend = vi.fn();
    render(<Article onSend={onSend} validate={isEmail} />);
    paste("ann@example.com; bob@\ncy@example.com\tdan@example.com, ");
    expect(tags()).toEqual(["ann@example.com", "bob@", "cy@example.com", "dan@example.com"]);
    expect(tag("bob@")).toHaveAttribute("aria-invalid", "true");
    expect(tag("bob@")).toHaveAccessibleDescription(/^No address/);
    expect(tag("ann@example.com")).not.toHaveAttribute("aria-invalid");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Remove bob@" }));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith([
      "ann@example.com",
      "cy@example.com",
      "dan@example.com",
    ]);
  });

  it("leaves one pasted word to the box, and commas to separators without one", () => {
    render(<Article separators={[";", "Enter"]} />);
    expect(paste("rye").defaultPrevented).toBe(false);
    paste("Paris, Texas; Bath");
    expect(tags()).toEqual(["Paris, Texas", "Bath"]);
  });

  it("makes a tag of what is left on blur, and before the form is sent", async () => {
    const onSend = vi.fn();
    render(<Article onSend={onSend} />);
    await userEvent.type(box(), "rye");
    await userEvent.tab();
    expect(tags()).toEqual(["rye"]);
    await userEvent.type(box(), "spelt");
    act(() => box().form?.requestSubmit());
    expect(onSend).toHaveBeenCalledExactlyOnceWith(["rye", "spelt"]);
    expect(box()).toHaveValue("");
  });

  it("waits with it until a press is over, so that what is pressed stays in its place", async () => {
    render(<Article />);
    await userEvent.type(box(), "rye");
    const user = userEvent.setup();
    const send = screen.getByRole("button", { name: "Send" });
    await user.pointer({ keys: "[MouseLeft>]", target: send });
    expect(box()).not.toHaveFocus();
    expect(tags()).toEqual([]);
    // Let go of elsewhere: no click comes.
    await user.pointer({ keys: "[/MouseLeft]", target: document.body });
    await waitFor(() => expect(tags()).toEqual(["rye"]));
  });

  it.each(["drop", "dragEnd"] as const)(
    "takes it after a %s, which no click follows, and the next text at once",
    async (end) => {
      render(<Article />);
      const send = screen.getByRole("button", { name: "Send" });
      await userEvent.type(box(), "rye");
      fireEvent.mouseDown(send);
      act(() => send.focus());
      expect(tags()).toEqual([]);
      fireEvent[end](send);
      await waitFor(() => expect(tags()).toEqual(["rye"]));
      act(() => box().focus());
      fireEvent.change(box(), { target: { value: "spelt" } });
      act(() => send.focus());
      expect(tags()).toEqual(["rye", "spelt"]);
    },
  );

  it("keeps the text on blur without addOnBlur", async () => {
    render(<Article addOnBlur={false} />);
    await userEvent.type(box(), "rye");
    await userEvent.tab();
    expect(tags()).toEqual([]);
    expect(box()).toHaveValue("rye");
  });

  it("submits at Enter only from an empty box", async () => {
    const onSend = vi.fn();
    render(<Article onSend={onSend} />);
    await userEvent.type(box(), "rye{Enter}");
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledExactlyOnceWith(["rye"]);
  });

  it("lights up a tag that is there already, and says so", async () => {
    render(<Article defaultValue={["Rye", "spelt"]} />);
    await userEvent.type(box(), "rye{Enter}");
    expect(tags()).toEqual(["Rye", "spelt"]);
    expect(box()).toHaveValue("");
    expect(document.querySelector("[data-flashing]")).toHaveTextContent("Rye");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("rye is there already"),
    );
    await waitFor(() => expect(document.querySelector("[data-flashing]")).toBeNull());
  });

  it("adds it all the same with duplicates allow", async () => {
    render(<Article defaultValue={["rye"]} duplicates="allow" />);
    await userEvent.type(box(), "rye{Enter}");
    expect(tags()).toEqual(["rye", "rye"]);
  });

  it("marks the last tag at Backspace, and removes it at the next", async () => {
    render(<Article defaultValue={["a", "b", "c"]} />);
    await userEvent.click(box());
    await userEvent.keyboard("{Backspace}");
    expect(tags()).toHaveLength(3);
    expect(tag("c")).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(tags()).toEqual(["a", "b"]);
    expect(box()).toHaveFocus();
  });

  it("goes through the tags with the arrow keys, and to the next one after Delete", async () => {
    render(<Article defaultValue={["a", "b", "c"]} />);
    await userEvent.tab();
    expect(box()).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(tag("b")).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(tags()).toEqual(["a", "c"]);
    expect(tag("c")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(tag("a")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(box()).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}x");
    expect(box()).toHaveFocus();
    expect(box()).toHaveValue("x");
    await userEvent.clear(box());
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Send" })).toHaveFocus();
  });

  it("keeps the focus in the field after the cross, and what is being typed", async () => {
    render(<Article defaultValue={["a", "b"]} />);
    screen.getByRole("button", { name: "Remove a" }).click();
    await waitFor(() => expect(tag("b")).toHaveFocus());
    await userEvent.type(box(), "ry");
    await userEvent.click(screen.getByRole("button", { name: "Remove b" }));
    expect(box()).toHaveFocus();
    expect(box()).toHaveValue("ry");
    expect(tags()).toEqual([]);
  });

  it("edits a tag in its place, and Escape gives it back", async () => {
    const onValueChange = vi.fn();
    render(<Article defaultValue={["rey", "oat"]} onValueChange={onValueChange} />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{Enter}");
    const edit = screen.getByRole("textbox", { name: "Edit rey" });
    expect(edit).toHaveFocus();
    await userEvent.keyboard("nothing{Escape}");
    expect(tags()).toEqual(["rey", "oat"]);
    expect(tag("rey")).toHaveFocus();
    await userEvent.keyboard("{Enter}rye{Enter}");
    expect(tags()).toEqual(["rye", "oat"]);
    expect(tag("rye")).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["rye", "oat"], {
      reason: "edit",
      event: expect.any(Event),
    });
  });

  it("edits with a second press, and keeps the change on blur", async () => {
    render(<Article defaultValue={["rey", "oat"]} />);
    await userEvent.click(tag("rey"));
    expect(screen.queryByRole("textbox", { name: "Edit rey" })).toBeNull();
    await userEvent.click(tag("rey"));
    await userEvent.clear(screen.getByRole("textbox", { name: "Edit rey" }));
    await userEvent.keyboard("rye");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(tags()).toEqual(["rye", "oat"]);
  });

  it("takes no more than max, and marks what a paste brought beyond it", async () => {
    render(<Article defaultValue={["a"]} max={2} />);
    await userEvent.type(box(), "b{Enter}");
    expect(box()).toHaveAttribute("readonly");
    expect(box()).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("b added. 2 of 2"));
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(box()).not.toHaveAttribute("readonly");
    paste("b, c, d");
    expect(tags()).toEqual(["a", "b", "c", "d"]);
    expect(tag("c")).toHaveAccessibleDescription(/^At most 2/);
    expect(tag("b")).not.toHaveAttribute("aria-invalid");
  });

  it("goes back to the default with its form", async () => {
    render(<Article defaultValue={["a"]} />);
    await userEvent.type(box(), "b{Enter}half", {});
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(tags()).toEqual(["a"]));
    expect(box()).toHaveValue("");
  });

  it("can be controlled, and an owner may refuse", async () => {
    render(<Few />);
    await userEvent.type(box(), "rye,2,oat,");
    expect(tags()).toEqual(["rye", "oat"]);
  });

  it("goes on from the owner's tags when a removal is refused", async () => {
    const onValueChange = vi.fn();
    render(<TagsInput aria-label="Tags" value={["a", "b"]} onValueChange={onValueChange} />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowLeft}{Delete}");
    expect(tag("b")).toHaveFocus();
    act(() => box().focus());
    paste("c, d");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["a", "b", "c", "d"]);
    await userEvent.keyboard("x");
    expect(box()).toHaveFocus();
    expect(box()).toHaveValue("x");
  });

  it("says that a tag is gone when it was edited to nothing", async () => {
    render(<Article defaultValue={["a", "b"]} />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowLeft}{Enter}{Backspace}{Enter}");
    expect(tags()).toEqual(["a"]);
    expect(box()).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("b removed"));
  });

  it("belongs to its Field: label, required, the reason, and the focus on the wrong tag", async () => {
    const onFormSubmit = vi.fn();
    const { container } = render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="to">
          <FieldLabel>To</FieldLabel>
          <TagsInput required validate={isEmail} />
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "To" })).toBe(box());
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(box()).toHaveFocus());
    expect(box()).toHaveAttribute("aria-invalid", "true");

    await userEvent.type(box(), "ann@{Enter}");
    await waitFor(() => expect(screen.getByText("ann@: No address")).toBeInTheDocument());
    expect(within(screen.getByRole("list", { name: "To" })).getAllByRole("listitem")).toHaveLength(
      1,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(tag("ann@")).toHaveFocus());
    expect(onFormSubmit).not.toHaveBeenCalled();
    await expectNoA11yViolations(container);

    await userEvent.keyboard("{Enter}ann@example.com{Enter}");
    await waitFor(() => expect(box()).not.toHaveAttribute("aria-invalid"));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it("offers suggestions that aren't chosen yet, and Enter takes the marked one", async () => {
    const onSend = vi.fn();
    render(
      <Article
        onSend={onSend}
        defaultValue={["rye"]}
        suggestions={["rye", "rye flour", "spelt"]}
      />,
    );
    await userEvent.type(box(), "ry");
    expect((await screen.findAllByRole("option")).map((el) => el.textContent)).toEqual([
      "rye flour",
    ]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(tags()).toEqual(["rye", "rye flour"]);
    expect(box()).toHaveValue("");
    // Without a mark it is what was typed. An exact one can be taken too.
    await userEvent.type(box(), "spel{Enter}");
    expect(tags()).toEqual(["rye", "rye flour", "spel"]);
    await userEvent.type(box(), "spelt");
    await userEvent.click(await screen.findByRole("option", { name: "spelt" }));
    expect(tags()).toEqual(["rye", "rye flour", "spel", "spelt"]);
    act(() => box().form?.requestSubmit());
    expect(onSend).toHaveBeenLastCalledWith(["rye", "rye flour", "spel", "spelt"]);
  });

  it("keeps the text at Escape when no suggestion is there", async () => {
    render(<Article suggestions={["spelt"]} />);
    await userEvent.type(box(), "spe");
    expect(await screen.findAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryAllByRole("option")).toEqual([]));
    expect(box()).toHaveValue("spe");
    await userEvent.keyboard("{Escape}");
    expect(box()).toHaveValue("spe");
  });

  it("is a Field's own control with suggestions too", async () => {
    render(
      <Form>
        <Field name="labels">
          <FieldLabel>Labels</FieldLabel>
          <TagsInput required suggestions={["bug"]} />
          <FieldError>Add a label</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const combobox = screen.getByRole("combobox", { name: "Labels" });
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Add a label")).toBeInTheDocument();
    await waitFor(() => expect(combobox).toHaveFocus());
    await userEvent.type(combobox, "bug{Enter}");
    await waitFor(() => expect(screen.queryByText("Add a label")).toBeNull());
  });

  it("changes nothing while it is disabled or read-only", async () => {
    const { rerender } = render(<Article defaultValue={["a"]} disabled />);
    expect(box()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Remove a" })).toBeNull();
    rerender(<Article defaultValue={["a"]} readOnly />);
    await userEvent.type(box(), "b{Enter}{Backspace}{Backspace}");
    expect(tags()).toEqual(["a"]);
    expect(frame()).toHaveAttribute("data-readonly");
  });

  it("removes with the cross alone when tags can't be edited", async () => {
    render(<Article defaultValue={["a", "b"]} editable={false} />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Remove b" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(tags()).toEqual(["a"]);
    expect(box()).toHaveFocus();
  });

  it("clears all, and draws tags of your own", async () => {
    render(
      <Article defaultValue={["a", "b"]} showClear>
        {(name, { index }) => <TagsInputTag tone="primary">{`${index + 1} ${name}`}</TagsInputTag>}
      </Article>,
    );
    expect(tags()).toEqual(["1 a", "2 b"]);
    await userEvent.click(screen.getByRole("button", { name: "Remove all" }));
    expect(tags()).toEqual([]);
    expect(box()).toHaveFocus();
  });

  it("hands its ref and other props to the box, and draws on a server", () => {
    const ref = createRef<HTMLInputElement>();
    render(<TagsInput ref={ref} aria-label="Tags" inputMode="email" className="mt-2" />);
    expect(ref.current).toBe(box());
    expect(box()).toHaveAttribute("inputmode", "email");
    expect(frame()).toHaveClass("mt-2");
    expect(renderToString(<TagsInput defaultValue={["rye"]} />)).toContain("rye");
  });
});

/** Takes no numbers. */
function Few() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <TagsInput
      aria-label="Tags"
      value={value}
      onValueChange={(next) => setValue(next.filter((each) => !/\d/.test(each)))}
    />
  );
}
