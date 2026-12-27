import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type Ref, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  InlineAssist,
  type InlineAssistCommand,
  type InlineAssistProps,
  type InlineAssistRequest,
  InlineAssistTrigger,
} from "./inline-assist.js";

const pass = (ms = 50) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = async (element: HTMLElement) => {
  act(() => element.focus());
  fireEvent.click(element, { detail: 1 });
  await pass();
};
const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Note" });
const line = () => screen.getByRole<HTMLInputElement>("combobox");
const popup = () => screen.queryByRole("dialog", { name: "Assistant" });
const suggestion = () => screen.queryByRole("region", { name: "Suggestion" });
const key = async (element: HTMLElement, name: string, more = {}) => {
  fireEvent.keyDown(element, { key: name, ...more });
  await pass();
};
const ask = async (text: string) => {
  fireEvent.change(line(), { target: { value: text } });
  await key(line(), "Enter");
};
const open = () => press(button("Assistant"));

const commands: InlineAssistCommand[] = [
  { value: "shorter", label: "Shorter" },
  { value: "spelling", label: "Fix spelling" },
  { value: "draft", label: "Write a first draft", when: "empty" },
  { value: "idea", label: "Give me ideas", when: "always" },
];

/** React 18 gives a function no `ref`, so it takes that of the part as `partRef`. */
function Note({
  start = "One two three",
  partRef,
  ...props
}: Partial<InlineAssistProps> & { start?: string; partRef?: Ref<HTMLDivElement> }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(start);
  return (
    <>
      <textarea
        ref={box}
        aria-label="Note"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <InlineAssist
        ref={partRef}
        field={box}
        onRequest={() => "Two"}
        commands={commands}
        {...props}
      >
        <InlineAssistTrigger />
      </InlineAssist>
      <button type="button" onClick={() => setText("Another one wrote this")}>
        Change it
      </button>
    </>
  );
}

/** Answers that come when the test says so. */
function slow() {
  const calls: {
    request: InlineAssistRequest;
    push: (piece: string) => void;
    end: () => void;
    fail: () => void;
  }[] = [];
  const onRequest = (request: InlineAssistRequest) => {
    let tell = () => {};
    const pieces: string[] = [];
    let isDone = false;
    let isBroken = false;
    calls.push({
      request,
      push: (piece) => {
        pieces.push(piece);
        tell();
      },
      end: () => {
        isDone = true;
        tell();
      },
      fail: () => {
        isBroken = true;
        tell();
      },
    });
    return (async function* () {
      for (;;) {
        const piece = pieces.shift();
        if (piece !== undefined) yield piece;
        else if (isBroken) throw new Error("offline");
        else if (isDone) return;
        else await new Promise<void>((resolve) => (tell = resolve));
      }
    })();
  };
  const call = (at: number) => {
    const found = calls[at];
    if (!found) throw new Error(`There is no request ${at}`);
    return found;
  };
  return { calls, call, onRequest };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("InlineAssist", () => {
  it("opens with the focus in its line, and gives it back to the field", async () => {
    const onOpenChange = vi.fn();
    render(<Note onOpenChange={onOpenChange} />);
    act(() => field().focus());
    field().setSelectionRange(4, 7);
    await open();
    expect(popup()).toBeInTheDocument();
    expect(line()).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await key(line(), "Escape");
    expect(popup()).toBeNull();
    expect(field()).toHaveFocus();
    expect([field().selectionStart, field().selectionEnd]).toEqual([4, 7]);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("leaves the field alone until Accept", async () => {
    const onRequest = vi.fn((_: InlineAssistRequest) => "Brief");
    const onAccept = vi.fn();
    render(<Note onRequest={onRequest} onAccept={onAccept} />);
    await open();
    await ask("make it brief");
    expect(onRequest.mock.calls[0]?.[0]).toMatchObject({
      prompt: "make it brief",
      command: null,
      text: "One two three",
    });
    expect(suggestion()).toHaveTextContent("Brief");
    expect(field()).toHaveValue("One two three");
    expect(line()).toHaveValue("");
    await press(button(/^Accept/));
    expect(field()).toHaveValue("Brief");
    expect(onAccept).toHaveBeenCalledExactlyOnceWith("Brief", { mode: "replace" });
    expect(popup()).toBeNull();
    expect(field()).toHaveFocus();
  });

  it("changes what is marked, and nothing else", async () => {
    const onRequest = vi.fn((_: InlineAssistRequest) => "2");
    render(<Note onRequest={onRequest} />);
    act(() => field().focus());
    field().setSelectionRange(4, 7);
    await open();
    expect(line()).toHaveAccessibleName("What should change in the marked text?");
    await ask("as a number");
    expect(onRequest.mock.calls[0]?.[0].text).toBe("two");
    await key(line(), "Enter", { ctrlKey: true });
    expect(field()).toHaveValue("One 2 three");
  });

  it("chooses a command with the arrow keys while the focus stays in the line", async () => {
    const onRequest = vi.fn((_: InlineAssistRequest) => "Two");
    render(<Note onRequest={onRequest} />);
    await open();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Shorter",
      "Fix spelling",
      "Give me ideas",
    ]);
    // Nothing is sent by an Enter without a word.
    await key(line(), "Enter");
    expect(onRequest).not.toHaveBeenCalled();
    await key(line(), "ArrowDown");
    await key(line(), "ArrowDown");
    const option = screen.getByRole("option", { name: "Fix spelling" });
    expect(option).toHaveAttribute("aria-selected", "true");
    expect(line()).toHaveAttribute("aria-activedescendant", option.id);
    expect(line()).toHaveFocus();
    await key(line(), "Enter");
    expect(onRequest.mock.calls[0]?.[0]).toMatchObject({ prompt: "", command: "spelling" });
  });

  it("finds commands by what is written, and sends it when none is marked", async () => {
    const onRequest = vi.fn((_: InlineAssistRequest) => "Two");
    render(<Note onRequest={onRequest} />);
    await open();
    fireEvent.change(line(), { target: { value: "short" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await key(line(), "Enter");
    expect(onRequest.mock.calls[0]?.[0]).toMatchObject({ prompt: "short", command: null });
  });

  it("has only commands that write for an empty field", async () => {
    render(<Note start="" />);
    await open();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Write a first draft",
      "Give me ideas",
    ]);
    expect(line()).toHaveAccessibleName("What should it say?");
  });

  it("shows the pieces as they come, and stops with what is there", async () => {
    const { call, onRequest } = slow();
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("longer");
    expect(line()).toHaveAttribute("readonly");
    await act(async () => call(0).push("One, "));
    await pass(500);
    expect(suggestion()).toHaveTextContent("One,");
    expect(screen.queryByRole("button", { name: /^Accept/ })).toBeNull();
    await press(button("Stop"));
    expect(call(0).request.signal.aborted).toBe(true);
    await act(async () => call(0).push("two"));
    await pass(500);
    expect(suggestion()).toHaveTextContent(/^One,$/);
    expect(button(/^Accept/)).toBeInTheDocument();
  });

  it("stops the request when it is closed while it writes", async () => {
    const { call, onRequest } = slow();
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("longer");
    await key(line(), "Escape");
    expect(popup()).toBeNull();
    expect(call(0).request.signal.aborted).toBe(true);
  });

  it("drops a late piece of an old request", async () => {
    const { call, onRequest } = slow();
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("first");
    await press(button("Stop"));
    await ask("second");
    await act(async () => {
      call(0).push("late");
      call(1).push("right");
      call(1).end();
    });
    await pass(500);
    expect(suggestion()).toHaveTextContent(/^right$/);
  });

  it("keeps the request when it fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onRequest = vi
      .fn<(request: InlineAssistRequest) => Promise<string>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue("Two");
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("make it brief");
    expect(screen.getByText(/That didn't work/)).toBeInTheDocument();
    expect(line()).toHaveValue("make it brief");
    await press(button("Try again"));
    expect(onRequest.mock.calls[1]?.[0].prompt).toBe("make it brief");
    expect(suggestion()).toHaveTextContent("Two");
    expect(screen.queryByText(/That didn't work/)).toBeNull();
  });

  it("goes on from a suggestion, and back step by step", async () => {
    const onRequest = vi.fn(({ text }: InlineAssistRequest) => `${text}!`);
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("louder");
    expect(screen.queryByRole("button", { name: "One step back" })).toBeNull();
    await ask("and louder");
    expect(onRequest.mock.calls[1]?.[0].text).toBe("One two three!");
    expect(suggestion()).toHaveTextContent("One two three!!");
    // The same again, from the same text.
    await press(button("Try again"));
    expect(onRequest.mock.calls[2]?.[0]).toMatchObject({
      prompt: "and louder",
      text: "One two three!",
    });
    await press(button("One step back"));
    expect(suggestion()).toHaveTextContent(/^One two three!$/);
  });

  it("tries that request again whose suggestion is on the screen", async () => {
    const onRequest = vi.fn(({ text }: InlineAssistRequest) => `${text}!`);
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("louder");
    await ask("and friendlier");
    await press(button("One step back"));
    await press(button("Try again"));
    expect(onRequest.mock.calls[2]?.[0]).toMatchObject({ prompt: "louder", text: "One two three" });
  });

  it("keeps the space around a marked word, whatever the model puts round its own", async () => {
    render(<Note onRequest={() => "\nTwo\n"} />);
    field().setSelectionRange(4, 8);
    await open();
    await ask("bigger");
    await press(button(/^Accept/));
    expect(field()).toHaveValue("One Two three");
  });

  it("stays when somebody presses beside it while it writes", async () => {
    const { call, onRequest } = slow();
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("longer");
    await press(field());
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    await pass();
    expect(popup()).toBeInTheDocument();
    expect(call(0).request.signal.aborted).toBe(false);
  });

  it("only stops at Escape while it changes a suggestion", async () => {
    const { call, onRequest } = slow();
    render(<Note onRequest={onRequest} />);
    await open();
    await ask("longer");
    call(0).push("One two three four");
    call(0).end();
    await pass();
    await ask("and longer");
    await key(line(), "Escape");
    expect(call(1).request.signal.aborted).toBe(true);
    expect(suggestion()).toHaveTextContent("One two three four");
    expect(screen.queryByText("Drop this suggestion?")).toBeNull();
  });

  it("doesn't write over a text that has changed meanwhile", async () => {
    render(<Note />);
    await open();
    await ask("make it brief");
    fireEvent.change(field(), { target: { value: "Something else" } });
    await pass();
    expect(screen.getByText(/The text has changed meanwhile/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Accept/ })).toBeNull();
    expect(button("Copy")).toBeInTheDocument();
    await key(line(), "Enter", { ctrlKey: true });
    expect(field()).toHaveValue("Something else");
  });

  it("sees at Accept that the app has set another text", async () => {
    render(<Note />);
    await open();
    await ask("make it brief");
    // Set by the app, so that the field sends no event.
    await press(button("Change it"));
    if (popup() === null) throw new Error("It has gone");
    const accept = screen.queryByRole("button", { name: /^Accept/ });
    if (accept) await press(accept);
    expect(field()).toHaveValue("Another one wrote this");
    expect(button("Copy")).toBeInTheDocument();
  });

  it("asks at Escape before a suggestion is dropped", async () => {
    render(<Note />);
    await open();
    await ask("make it brief");
    await key(line(), "Escape");
    expect(screen.getByText("Drop this suggestion?")).toBeInTheDocument();
    expect(button("Keep it")).toHaveFocus();
    await press(button("Keep it"));
    expect(suggestion()).toHaveTextContent("Two");
    expect(line()).toHaveFocus();
    await key(line(), "Escape");
    await press(button("Drop it"));
    expect(popup()).toBeNull();
    expect(field()).toHaveValue("One two three");
    expect(field()).toHaveFocus();
  });

  it("puts it below the text", async () => {
    const onAccept = vi.fn();
    render(<Note insertable onAccept={onAccept} />);
    await open();
    await ask("go on");
    await press(button("Insert below"));
    expect(field()).toHaveValue("One two three\n\nTwo");
    expect(onAccept).toHaveBeenCalledExactlyOnceWith("Two", { mode: "insert" });
  });

  it("works for an editor of your own", async () => {
    const onAccept = vi.fn();
    const onRequest = vi.fn((_: InlineAssistRequest) => "Two");
    const both = { onAccept, onRequest, defaultOpen: true };
    const { rerender } = render(<InlineAssist value="One" {...both} />);
    await pass();
    await ask("another");
    expect(onRequest.mock.calls[0]?.[0].text).toBe("One");
    rerender(<InlineAssist value="Three" {...both} />);
    expect(screen.getByText(/The text has changed meanwhile/)).toBeInTheDocument();
    rerender(<InlineAssist value="One" {...both} />);
    await press(button(/^Accept/));
    expect(onAccept).toHaveBeenCalledExactlyOnceWith("Two", { mode: "replace" });
  });

  it("draws the suggestion your way", async () => {
    render(<Note renderSuggestion={(text, { before }) => <p>{`${before} became ${text}`}</p>} />);
    await open();
    await ask("make it brief");
    expect(suggestion()).toHaveTextContent("One two three became Two");
  });

  it("takes other words, a ref, a class and props", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Note
        partRef={ref}
        id="helper"
        className="extra"
        size="sm"
        labels={{ title: "Schreibhilfe", askText: "Was soll anders werden?" }}
      />,
    );
    await press(button("Schreibhilfe"));
    expect(ref.current).toHaveAttribute("id", "helper");
    expect(ref.current).toHaveClass("extra", "w-80");
    expect(line()).toHaveAttribute("placeholder", "Was soll anders werden?");
  });

  it("has no accessibility faults", async () => {
    vi.useRealTimers();
    const { baseElement } = render(<Note defaultOpen />);
    await screen.findByRole("combobox");
    await expectNoA11yViolations(baseElement);
  });
});
