import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Message, MessageContent, MessageFooter } from "./message.js";
import { MessageEditor, type MessageEditorProps } from "./message-editor.js";

const box = () => screen.getByRole("textbox", { name: "Edit message" });
const send = () => screen.getByRole("button", { name: "Send" });

function setup(props: Partial<MessageEditorProps> = {}) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(
    <MessageEditor defaultValue="A day in Porto" onSave={onSave} onCancel={onCancel} {...props} />,
  );
  return { user: userEvent.setup(), onSave, onCancel };
}

/** A chat as an app has it: the text gives way to the editor, and the footer may too. */
function Chat({ keepFooter = true }: { keepFooter?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("A day in Porto");
  const close = () => setEditing(false);
  return (
    <Message from="user">
      {editing ? (
        <MessageEditor
          defaultValue={text}
          onCancel={close}
          onSave={(next) => {
            setText(next);
            close();
          }}
        />
      ) : (
        <MessageContent>{text}</MessageContent>
      )}
      {(keepFooter || !editing) && (
        <MessageFooter>
          <button type="button" onClick={() => setEditing(true)}>
            Edit
          </button>
        </MessageFooter>
      )}
    </Message>
  );
}

describe("MessageEditor", () => {
  it("opens with the caret at the end and nothing selected, unless told not to", () => {
    setup();
    const area = box() as HTMLTextAreaElement;
    expect(area).toHaveFocus();
    expect([area.selectionStart, area.selectionEnd]).toEqual([14, 14]);
    document.body.innerHTML = "";
    setup({ autoFocus: false });
    expect(box()).not.toHaveFocus();
  });

  it("can't send an unchanged or a blank text, by the button or by Enter", async () => {
    const { user, onSave } = setup();
    expect(send()).toHaveAttribute("aria-disabled", "true");
    await user.type(box(), "  {Enter}");
    expect(onSave).not.toHaveBeenCalled();
    await user.clear(box());
    await user.type(box(), "  {Enter}");
    expect(send()).toHaveAttribute("aria-disabled", "true");
    expect(onSave).not.toHaveBeenCalled();
    await user.type(box(), "Two days{Enter}");
    expect(onSave).toHaveBeenCalledExactlyOnceWith("  Two days");
  });

  it("sends the old text when something else has changed, and an empty one when it may", async () => {
    const { user, onSave } = setup({ changed: true, allowEmpty: true });
    await user.click(send());
    expect(onSave).toHaveBeenLastCalledWith("A day in Porto");
    await user.clear(box());
    await user.click(send());
    expect(onSave).toHaveBeenLastCalledWith("");
  });

  it("leaves the Enter alone that confirms a composed word", () => {
    const { onSave, onCancel } = setup({ defaultValue: "東" });
    fireEvent.change(box(), { target: { value: "東京" } });
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(box(), { key: "Escape", isComposing: true });
    expect(onSave).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSave).toHaveBeenCalledOnce();
  });

  it("closes on Escape when nothing has changed, and asks first when something has", async () => {
    const { user, onCancel } = setup({ hint: "The answers below will be replaced." });
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    await user.type(box(), "!");
    outside.mockClear();
    await user.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
    expect(box()).toHaveAccessibleDescription(/^Press Escape again to discard your changes\./);
    expect(screen.queryByText("The answers below will be replaced.")).toBeNull();
    // Typing on is an answer too.
    await user.keyboard("?");
    expect(screen.getByText("The answers below will be replaced.")).toBeInTheDocument();
    await user.keyboard("{Escape}{Escape}");
    expect(onCancel).toHaveBeenCalledOnce();
    expect(outside.mock.calls.some(([event]) => event.key === "Escape")).toBe(false);
    document.removeEventListener("keydown", outside);
    document.body.innerHTML = "";
    const second = setup();
    await second.user.keyboard("{Escape}");
    expect(second.onCancel).toHaveBeenCalledOnce();
  });

  it("forgets the question when the focus leaves", async () => {
    const { user, onCancel } = setup();
    await user.type(box(), "!{Escape}");
    act(() => box().blur());
    await user.click(box());
    await user.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("waits for a promise, and keeps the text and says why when it fails", async () => {
    let fail: (error: Error) => void = () => {};
    const onSaveError = vi.fn();
    const onSave = vi.fn(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    );
    const { user, onCancel } = setup({
      onSave,
      onSaveError,
      errorLabel: (error) => `Not sent: ${(error as Error).message}.`,
    });
    await user.type(box(), " and Braga{Enter}");
    expect(send()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("aria-disabled", "true");
    expect(box()).toHaveAttribute("readonly");
    expect(box()).toHaveFocus();
    await user.keyboard("{Enter}{Escape}{Escape}");
    expect(onSave).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();

    const error = new Error("the chat is full");
    await act(async () => fail(error));
    expect(screen.getByRole("alert")).toHaveTextContent("Not sent: the chat is full.");
    expect(box()).toHaveValue("A day in Porto and Braga");
    expect(box()).toHaveAccessibleDescription(/Not sent: the chat is full\./);
    expect(onSaveError).toHaveBeenCalledExactlyOnceWith(error, "A day in Porto and Braga");
    await user.keyboard("{Enter}");
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("takes a saved text as the one to compare with, when it stays open", async () => {
    const { user } = setup();
    await user.type(box(), "!{Enter}");
    expect(send()).toHaveAttribute("aria-disabled", "true");
  });

  it("shows what the app knows of the saving", () => {
    setup({ loading: true, error: "No connection." });
    expect(send()).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("alert")).toBeNull();
    document.body.innerHTML = "";
    setup({ error: "No connection." });
    expect(screen.getByRole("alert")).toHaveTextContent("No connection.");
  });

  it("sends again after a failure that only the app knows of, and asks before it is lost", async () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const props = { defaultValue: "A day", hint: "Replaces the answer.", onSave, onCancel };
    const { rerender } = render(<MessageEditor {...props} />);
    const user = userEvent.setup();
    await user.type(box(), "!{Enter}");
    rerender(<MessageEditor {...props} loading />);
    const hint = screen.getByText("Replaces the answer.");
    rerender(<MessageEditor {...props} error="No connection." />);
    // A new element: screen readers may miss a role that comes to an old one.
    expect(screen.getByRole("alert")).not.toBe(hint);
    await user.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(send());
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it("can be held by the app", async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ value: "Porto", onValueChange });
    await user.type(box(), "!");
    expect(onValueChange).toHaveBeenLastCalledWith("Porto!");
    expect(box()).toHaveValue("Porto");
  });

  it("gives the focus back to the button that opened it, after saving and after cancelling", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    const edit = screen.getByRole("button", { name: "Edit" });
    await user.click(edit);
    await user.type(box(), "!{Enter}");
    expect(screen.getByText("A day in Porto!")).toBeInTheDocument();
    expect(edit).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(edit).toHaveFocus();
  });

  it("gives it to the message when that button has gone meanwhile", async () => {
    const user = userEvent.setup();
    render(<Chat keepFooter={false} />);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("article")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus();
    expect(screen.getByRole("article")).not.toHaveAttribute("tabindex");
  });

  it("takes the focus from nobody who has gone on", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <>
        <input aria-label="Other" />
        <MessageEditor defaultValue="A" onSave={() => {}} />
      </>,
    );
    await user.click(screen.getByRole("textbox", { name: "Other" }));
    rerender(<input aria-label="Other" />);
    expect(document.activeElement?.tagName).not.toBe("ARTICLE");
  });

  it("puts what is inside between the text and the buttons, and renders on a server", () => {
    const html = renderToString(
      <MessageEditor defaultValue="A" onSave={() => {}}>
        <span>plan.pdf</span>
      </MessageEditor>,
    );
    expect(html.indexOf("plan.pdf")).toBeGreaterThan(html.indexOf("</textarea>"));
    expect(html.indexOf("plan.pdf")).toBeLessThan(html.indexOf("Cancel"));
  });
});
