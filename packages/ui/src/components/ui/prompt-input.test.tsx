import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PromptInput,
  PromptInputAttach,
  PromptInputHeader,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputTextareaProps,
  PromptInputToolbar,
  usePromptInput,
} from "./prompt-input.js";

type Props = PromptInputProps & { text?: PromptInputTextareaProps; extra?: ReactNode };

function Prompt({ text, extra, ...props }: Props) {
  return (
    <PromptInput {...props}>
      <PromptInputTextarea {...text} />
      <PromptInputToolbar>
        {props.onFiles && <PromptInputAttach />}
        {extra}
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

/** Keeps its text when it sends, and runs from then until it is stopped. */
function Chat({ onSubmit }: { onSubmit: (message: { text: string }) => void }) {
  const [status, setStatus] = useState<"idle" | "submitted">("idle");
  return (
    <Prompt
      status={status}
      defaultValue="Hello"
      onStop={() => setStatus("idle")}
      onSubmit={(message) => {
        onSubmit(message);
        setStatus("submitted");
        return false;
      }}
    />
  );
}

let prompt: ReturnType<typeof usePromptInput>;
function Spy() {
  prompt = usePromptInput();
  return null;
}

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const button = (name: string) => screen.getByRole("button", { name });
const texts = (onSubmit: ReturnType<typeof vi.fn>) =>
  onSubmit.mock.calls.map(([sent]) => sent.text);
/** Lets promises settle. */
const settle = () => act(async () => {});

const file = (name: string, type: string, content = "x") => new File([content], name, { type });
type Data = { files?: File[]; text?: string; types?: string[] };
/** What jsdom has no class for. */
function transfer({ files = [], text = "", types = ["Files"] }: Data) {
  return {
    files,
    types,
    dropEffect: "none",
    items: files.map((each) => ({ getAsFile: () => each })),
    getData: (type: string) => (type === "text/plain" ? text : ""),
  };
}
/** Whether the browser is left to put the text in. */
const paste = (data: Data) => fireEvent.paste(box(), { clipboardData: transfer(data) });

afterEach(() => {
  sessionStorage.clear();
});

describe("sending", () => {
  it("sends with Enter, once, empties the box and keeps the focus", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(box(), "Hello{Enter}");
    expect(texts(onSubmit)).toEqual(["Hello"]);
    expect(box()).toHaveValue("");
    expect(box()).toHaveFocus();
    await userEvent.type(box(), "{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("makes a line with Shift+Enter", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(box(), "One{Shift>}{Enter}{/Shift}Two");
    expect(box()).toHaveValue("One\nTwo");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("with mod-enter makes a line with Enter and sends with Ctrl+Enter", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} submitOn="mod-enter" />);
    await userEvent.type(box(), "One{Enter}Two{Control>}{Enter}{/Control}");
    expect(texts(onSubmit)).toEqual(["One\nTwo"]);
  });

  it("doesn't send the Enter that confirms a word", () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} defaultValue="にほん" />);
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 13, isComposing: true });
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("doesn't fill the empty box with lines while the Enter that sent is held", () => {
    render(<Prompt defaultValue="Hello" />);
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 13 });
    const held = { key: "Enter", keyCode: 13, repeat: true };
    expect(fireEvent.keyDown(box(), held)).toBe(false);
    fireEvent.keyUp(box(), { key: "Enter" });
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 13, shiftKey: true });
    expect(fireEvent.keyDown(box(), { ...held, shiftKey: true })).toBe(true);
  });

  it("leaves an Enter alone that somebody else has taken", async () => {
    const onSubmit = vi.fn();
    const onKeyDown = (event: { preventDefault: () => void }) => event.preventDefault();
    render(<Prompt onSubmit={onSubmit} defaultValue="/sum" text={{ onKeyDown }} />);
    await userEvent.type(box(), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("sends by the button too, but nothing that is blank", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    expect(button("Send")).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(box(), " {Enter}");
    await userEvent.click(button("Send"));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.type(box(), "Hi");
    await userEvent.click(button("Send"));
    expect(texts(onSubmit)).toEqual([" Hi"]);
  });

  it("sends with neither Enter nor Send while its button is taken out of use", async () => {
    const onSubmit = vi.fn();
    const uploading = (disabled: boolean) => (
      <PromptInput onSubmit={onSubmit} defaultValue="Look at this">
        <PromptInputTextarea />
        <PromptInputSubmit disabled={disabled} />
      </PromptInput>
    );
    const { rerender } = render(uploading(true));
    await userEvent.type(box(), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Look at this");
    rerender(uploading(false));
    await userEvent.type(box(), "{Enter}");
    expect(texts(onSubmit)).toEqual(["Look at this"]);
  });

  it("sends without a text when it may", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} allowEmpty />);
    await userEvent.type(box(), "{Enter}");
    expect(texts(onSubmit)).toEqual([""]);
  });

  it("leaves out blank lines around the text, and keeps the first line's indent", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} defaultValue={"\n \n  if (x)\n    y\n\n "} />);
    await userEvent.type(box(), "{Enter}");
    expect(texts(onSubmit)).toEqual(["  if (x)\n    y"]);
  });

  it("isn't sent by a form in a dialog of its toolbar", () => {
    const onSubmit = vi.fn();
    const dialog = createPortal(<form data-testid="inner" />, document.body);
    render(<Prompt onSubmit={onSubmit} defaultValue="Hello" extra={dialog} />);
    fireEvent.submit(screen.getByTestId("inner"));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("when it couldn't be sent", () => {
  it("gives the text back", async () => {
    render(<Prompt onSubmit={async () => false} defaultValue="Hello" />);
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(box()).toHaveValue("");
    await settle();
    expect(box()).toHaveValue("Hello");
  });

  it("gives it back after a rejection, and hands the error on", async () => {
    const seen = vi.fn();
    const others = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    process.once("unhandledRejection", seen);
    try {
      render(<Prompt onSubmit={() => Promise.reject(new Error("offline"))} defaultValue="Hello" />);
      fireEvent.keyDown(box(), { key: "Enter" });
      await waitFor(() => expect(box()).toHaveValue("Hello"));
      await waitFor(() => expect(seen).toHaveBeenCalled());
      expect(seen.mock.calls[0]?.[0]).toEqual(new Error("offline"));
    } finally {
      for (const other of others) process.on("unhandledRejection", other);
    }
  });

  it("doesn't put it over something new", async () => {
    let answer = (_: unknown) => {};
    const onSubmit = () => new Promise((resolve) => (answer = resolve));
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(box(), "Hello{Enter}And");
    answer(false);
    await settle();
    expect(box()).toHaveValue("And");
  });

  it("doesn't empty the box at all for a plain false", () => {
    render(<Prompt onSubmit={() => false} defaultValue="Hello" />);
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(box()).toHaveValue("Hello");
  });
});

describe("while an answer runs", () => {
  it("stops with the button, and leaves the focus where it was", async () => {
    const onStop = vi.fn();
    const onSubmit = vi.fn();
    render(<Prompt status="streaming" onStop={onStop} onSubmit={onSubmit} defaultValue="Next" />);
    await userEvent.click(box());
    await userEvent.click(button("Stop"));
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(box()).toHaveFocus();
    await userEvent.type(box(), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Next");
  });

  it("keeps the focus on the button when its name changes, and doesn't send then", async () => {
    const onSubmit = vi.fn();
    render(<Chat onSubmit={onSubmit} />);
    button("Send").focus();
    await userEvent.keyboard("{Enter}");
    expect(button("Stop")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(button("Send")).toHaveFocus();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    // A double click sends, and its second half doesn't stop.
    await userEvent.dblClick(button("Send"));
    expect(button("Stop")).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("waits without onStop, and sends with canQueue", async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <Prompt status="submitted" onSubmit={onSubmit} defaultValue="Hi" />,
    );
    expect(button("Send")).toHaveAttribute("aria-disabled", "true");
    rerender(<Prompt status="submitted" onSubmit={onSubmit} canQueue onStop={() => {}} />);
    expect(button("Stop")).toBeEnabled();
    await userEvent.type(box(), "{Enter}");
    expect(texts(onSubmit)).toEqual(["Hi"]);
  });
});

describe("its value", () => {
  it("clears only when the owner clears it", async () => {
    const onValueChange = vi.fn();
    const onSubmit = vi.fn();
    const props = { onValueChange, onSubmit };
    const { rerender } = render(<Prompt value="Hello" {...props} />);
    await userEvent.type(box(), "{Enter}");
    expect(texts(onSubmit)).toEqual(["Hello"]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Hello");
    await userEvent.type(box(), "!");
    expect(onValueChange).toHaveBeenLastCalledWith("Hello!", { reason: "input" });
    rerender(<Prompt value="" {...props} />);
    expect(box()).toHaveValue("");
  });

  it("goes back with a reset of the form", async () => {
    const { container } = render(<Prompt defaultValue="Dear " />);
    await userEvent.type(box(), "Ana");
    fireEvent.reset(container.querySelector("form") as HTMLFormElement);
    expect(box()).toHaveValue("Dear ");
  });

  it("stays when the owner prevents the reset", async () => {
    const { container } = render(<Prompt onReset={(event) => event.preventDefault()} />);
    await userEvent.type(box(), "Ana");
    fireEvent.reset(container.querySelector("form") as HTMLFormElement);
    expect(box()).toHaveValue("Ana");
  });
});

describe("usePromptInput", () => {
  it("puts a text in at the caret, over what is selected", () => {
    render(<Prompt defaultValue="one two three" extra={<Spy />} />);
    box().setSelectionRange(4, 7);
    act(() => prompt.insertText("2"));
    expect(box()).toHaveValue("one 2 three");
    expect(box().selectionStart).toBe(5);
    act(() => prompt.insertText(""));
    expect(box()).toHaveValue("one 2 three");
  });

  it.each([
    ["Dear Ana", 8, "thank you", "Dear Ana thank you"],
    ["go home", 0, "please", "please go home"],
    ["(", 1, "maybe", "(maybe"],
    ["Ana ", 4, "came", "Ana came"],
    ["Yes", 3, ", please", "Yes, please"],
    ["今日は", 3, "晴れ", "今日は晴れ"],
  ])("puts spaces where words would touch: %j at %d", (text, at, added, all) => {
    render(<Prompt defaultValue={text} extra={<Spy />} />);
    box().setSelectionRange(at, at);
    act(() => prompt.insertText(added, { spaced: true }));
    expect(box()).toHaveValue(all);
  });

  it("puts another text in, with the caret at its end, and takes the focus", () => {
    render(<Prompt defaultValue="Hi" extra={<Spy />} />);
    act(() => prompt.setText("Summarise this"));
    act(() => prompt.focus());
    expect(box()).toHaveFocus();
    expect(prompt.text).toBe("Summarise this");
    expect(box().selectionStart).toBe(14);
  });

  it("puts in several texts in one go, each behind the last", () => {
    render(<Prompt defaultValue="Hi" extra={<Spy />} />);
    act(() => {
      prompt.setText("Translate:");
      prompt.insertText("good", { spaced: true });
      prompt.insertText("morning", { spaced: true });
    });
    expect(box()).toHaveValue("Translate: good morning");
    expect(box().selectionStart).toBe(23);
    act(() => {
      prompt.setText("No");
      prompt.setText("Translate: good morning");
    });
    expect(box()).toHaveValue("Translate: good morning");
  });

  it("goes on from what an owner kept, who refused a text", () => {
    render(<Prompt value="Hi" extra={<Spy />} />);
    act(() => prompt.setText("Something else"));
    act(() => prompt.insertText("!"));
    expect(box()).toHaveValue("Hi");
    expect(prompt.text).toBe("Hi");
  });

  it("says where it belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Spy />)).toThrow("usePromptInput must be used inside a PromptInput");
    vi.restoreAllMocks();
  });
});

describe("files", () => {
  const picture = file("image.png", "image/png");
  const choose = (files: File[]) => {
    const input = document.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) throw new Error("no input");
    fireEvent.change(input, { target: { files } });
  };

  it("takes the same file twice in a row, and says what isn't allowed", () => {
    const onFiles = vi.fn();
    render(<Prompt onFiles={onFiles} accept="image/*" />);
    const pdf = file("a.pdf", "application/pdf");
    // jsdom doesn't let a file input be emptied once its files were replaced, so look at the asking.
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    const emptied = vi.spyOn(input, "value", "set");
    choose([picture, pdf]);
    expect(emptied).toHaveBeenCalledWith("");
    expect(onFiles).toHaveBeenLastCalledWith([picture], { source: "dialog", rejected: [pdf] });
    choose([picture]);
    expect(onFiles).toHaveBeenCalledTimes(2);
  });

  it("opens the dialog with the button", async () => {
    render(<Prompt onFiles={() => {}} accept=".pdf" />);
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await userEvent.click(button("Attach files"));
    expect(click).toHaveBeenCalledTimes(1);
    expect((click.mock.contexts[0] as HTMLInputElement).accept).toBe(".pdf");
    click.mockRestore();
  });

  it("takes a pasted picture", () => {
    const onFiles = vi.fn();
    render(<Prompt onFiles={onFiles} />);
    expect(paste({ files: [picture] })).toBe(false);
    expect(onFiles).toHaveBeenCalledWith([picture], { source: "paste", rejected: [] });
  });

  it("takes cells of a spreadsheet as text, and a file by its name as a file", () => {
    const onFiles = vi.fn();
    render(<Prompt onFiles={onFiles} />);
    expect(paste({ files: [picture], text: "12\t40\n13\t41" })).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
    expect(paste({ files: [picture], text: "image.png" })).toBe(false);
    expect(onFiles).toHaveBeenCalledTimes(1);
  });

  it("makes a file of a long paste, and text of it again with Undo", async () => {
    const onFiles = vi.fn();
    const onPasteUndo = vi.fn();
    render(<Prompt {...{ onFiles, onPasteUndo }} pasteAsFileFrom={10} defaultValue="See: " />);
    box().setSelectionRange(5, 5);
    expect(paste({ text: "nine char" })).toBe(true);
    expect(paste({ text: "ten letters" })).toBe(false);
    const made = onFiles.mock.calls[0]?.[0][0] as File;
    expect(made).toMatchObject({ name: "Pasted text.txt", type: "text/plain", size: 11 });
    const undo = { key: "z", ctrlKey: true };
    expect(fireEvent.keyDown(box(), undo)).toBe(false);
    expect(onPasteUndo).toHaveBeenCalledWith(made);
    expect(box()).toHaveValue("See: ten letters");
    expect(fireEvent.keyDown(box(), undo)).toBe(true);
  });

  it("makes text of such a file with Ctrl and the Z of a Russian keyboard too", () => {
    const onPasteUndo = vi.fn();
    render(<Prompt {...{ onFiles: () => {}, onPasteUndo }} pasteAsFileFrom={10} />);
    paste({ text: "ten letters" });
    const key = { key: "я", code: "KeyZ" };
    expect(fireEvent.keyDown(box(), key)).toBe(true);
    expect(fireEvent.keyDown(box(), { ...key, ctrlKey: true })).toBe(false);
    expect(onPasteUndo).toHaveBeenCalledTimes(1);
    expect(box()).toHaveValue("ten letters");
  });

  it("leaves Undo to the browser once another text was put in after such a paste", () => {
    const onPasteUndo = vi.fn();
    const props = { onFiles: () => {}, onPasteUndo, pasteAsFileFrom: 3, extra: <Spy /> };
    render(<Prompt {...props} />);
    paste({ text: "ten letters" });
    act(() => prompt.setText("Summarise this"));
    expect(fireEvent.keyDown(box(), { key: "z", ctrlKey: true })).toBe(true);
    expect(onPasteUndo).not.toHaveBeenCalled();
  });

  it("leaves a long paste a text where text files aren't allowed", () => {
    const onFiles = vi.fn();
    render(<Prompt onFiles={onFiles} accept="image/*" pasteAsFileFrom={3} />);
    expect(paste({ text: "ten letters" })).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("takes dropped files, and shows where", () => {
    const onFiles = vi.fn();
    const { container } = render(<Prompt onFiles={onFiles} accept=".png" />);
    const form = container.querySelector("form") as HTMLFormElement;
    const doc = file("a.doc", "application/msword");
    const dataTransfer = transfer({ files: [picture, doc] });
    fireEvent.dragEnter(form, { dataTransfer });
    fireEvent.dragEnter(box(), { dataTransfer });
    fireEvent.dragLeave(form, { dataTransfer });
    expect(form).toHaveAttribute("data-dragging");
    expect(fireEvent.dragOver(box(), { dataTransfer })).toBe(false);
    expect(fireEvent.drop(box(), { dataTransfer })).toBe(false);
    expect(form).not.toHaveAttribute("data-dragging");
    expect(onFiles).toHaveBeenCalledWith([picture], { source: "drop", rejected: [doc] });
  });

  it("leaves dragged text alone, a picture of the page, and what somebody else took", () => {
    const onFiles = vi.fn();
    render(<Prompt onFiles={onFiles} />);
    expect(
      fireEvent.drop(box(), { dataTransfer: transfer({ text: "Hi", types: ["text/plain"] }) }),
    ).toBe(true);
    const dataTransfer = transfer({ files: [picture] });
    fireEvent.dragStart(document.body, { dataTransfer });
    expect(fireEvent.drop(box(), { dataTransfer })).toBe(true);
    fireEvent.dragEnd(document.body, { dataTransfer });
    const taken = createEvent.drop(box(), { dataTransfer });
    taken.preventDefault();
    fireEvent(box(), taken);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("takes files from the whole page when asked, and none while it is disabled", () => {
    const onFiles = vi.fn();
    const { rerender } = render(<Prompt onFiles={onFiles} />);
    const drop = () =>
      fireEvent.drop(document.body, { dataTransfer: transfer({ files: [picture] }) });
    expect(drop()).toBe(true);
    rerender(<Prompt onFiles={onFiles} dropOnPage />);
    expect(drop()).toBe(false);
    expect(onFiles).toHaveBeenCalledTimes(1);
    rerender(<Prompt onFiles={onFiles} dropOnPage disabled />);
    expect(drop()).toBe(true);
  });
});

describe("a draft", () => {
  it.each([false, true])(
    "comes back after leaving, and goes when it is sent (strict: %s)",
    async (strict) => {
      const wrapper = strict ? { wrapper: StrictMode } : {};
      const first = render(<Prompt draftKey="a" />, wrapper);
      await userEvent.type(box(), "Half a thou");
      first.unmount();
      const second = render(<Prompt draftKey="a" />, wrapper);
      expect(box()).toHaveValue("Half a thou");
      await userEvent.type(box(), "ght{Enter}");
      second.unmount();
      render(<Prompt draftKey="a" />, wrapper);
      expect(box()).toHaveValue("");
    },
  );

  it("is each chat's own", async () => {
    const { rerender } = render(<Prompt draftKey="b" />);
    await userEvent.type(box(), "For B");
    rerender(<Prompt draftKey="c" />);
    expect(box()).toHaveValue("");
    await userEvent.type(box(), "For C");
    rerender(<Prompt draftKey="b" />);
    expect(box()).toHaveValue("For B");
    rerender(<Prompt />);
    expect(box()).toHaveValue("");
    rerender(<Prompt draftKey="c" />);
    expect(box()).toHaveValue("For C");
  });

  it("stays with a chat that gets its name while somebody types", async () => {
    const { rerender, unmount } = render(<Prompt />);
    await userEvent.type(box(), "New");
    rerender(<Prompt draftKey="d" />);
    expect(box()).toHaveValue("New");
    unmount();
    render(<Prompt draftKey="d" />);
    expect(box()).toHaveValue("New");
  });

  it("goes back to the chat it was written in when it couldn't be sent", async () => {
    let answer = (_: unknown) => {};
    const onSubmit = () => new Promise((resolve) => (answer = resolve));
    const { rerender } = render(<Prompt draftKey="e" onSubmit={onSubmit} />);
    await userEvent.type(box(), "For E{Enter}");
    rerender(<Prompt draftKey="f" onSubmit={onSubmit} />);
    answer(false);
    await settle();
    expect(box()).toHaveValue("");
    rerender(<Prompt draftKey="e" onSubmit={onSubmit} />);
    expect(box()).toHaveValue("For E");
  });

  it("tells an owner, who may refuse it without losing it", async () => {
    const first = render(<Prompt draftKey="g" />);
    await userEvent.type(box(), "Kept");
    first.unmount();
    const onValueChange = vi.fn();
    const second = render(<Prompt draftKey="g" value="" onValueChange={onValueChange} />);
    expect(onValueChange).toHaveBeenCalledWith("Kept", { reason: "draft" });
    second.rerender(<Prompt draftKey="g" value="" onValueChange={onValueChange} />);
    second.unmount();
    render(<Prompt draftKey="g" />);
    expect(box()).toHaveValue("Kept");
  });

  it("doesn't replace what was typed before the page was hydrated", async () => {
    const first = render(<Prompt draftKey="h" />);
    await userEvent.type(box(), "Old");
    first.unmount();
    const both = <Prompt draftKey="h" />;
    const page = document.createElement("div");
    document.body.append(page);
    page.innerHTML = renderToString(both);
    box().value = "New";
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(page, both);
    });
    expect(box()).toHaveValue("New");
    await userEvent.type(box(), "er");
    expect(box()).toHaveValue("Newer");
    act(() => root?.unmount());
    page.remove();
  });
});

describe("for everybody", () => {
  it("is a form with a name, and says what Enter does", () => {
    const { rerender } = render(<Prompt text={{ "aria-describedby": "more" }} />);
    expect(screen.getByRole("form", { name: "Prompt" })).toBeInTheDocument();
    expect(box()).toHaveAccessibleDescription("Enter sends, Shift+Enter makes a new line.");
    expect(box().getAttribute("aria-describedby")).toMatch(/^more /);
    rerender(<Prompt submitOn="mod-enter" />);
    expect(box()).toHaveAccessibleDescription("Control+Enter sends.");
    rerender(<Prompt text={{ submitHint: null }} />);
    expect(box()).not.toHaveAttribute("aria-describedby");
  });

  it("says on the button what else the box takes", () => {
    render(<Prompt onFiles={() => {}} />);
    expect(button("Attach files")).toHaveAccessibleDescription("Attach, drop or paste files");
  });

  it("neither clears nor stops with Escape", async () => {
    const onStop = vi.fn();
    render(<Prompt status="streaming" onStop={onStop} defaultValue="Hello" />);
    await userEvent.type(box(), "{Escape}");
    expect(onStop).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Hello");
  });

  it("takes everything out of use when it is disabled", () => {
    render(<Prompt disabled onFiles={() => {}} status="streaming" onStop={() => {}} />);
    expect(box()).toBeDisabled();
    expect(button("Attach files")).toBeDisabled();
    expect(button("Send")).toBeDisabled();
  });

  it("gives the focus to the text for a press on the empty frame, and not for one on a control", () => {
    render(
      <PromptInput>
        <PromptInputHeader data-testid="header">
          <span>Quote</span>
        </PromptInputHeader>
        <PromptInputTextarea />
        <PromptInputToolbar data-testid="toolbar">
          <button type="button">Tools</button>
        </PromptInputToolbar>
      </PromptInput>,
    );
    expect(fireEvent.mouseDown(button("Tools"))).toBe(true);
    expect(box()).not.toHaveFocus();
    expect(fireEvent.mouseDown(screen.getByTestId("toolbar"))).toBe(false);
    expect(box()).toHaveFocus();
  });
});
