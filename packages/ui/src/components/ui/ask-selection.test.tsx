import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AskSelection,
  AskSelectionAction,
  type AskSelectionDetails,
  type AskSelectionProps,
  PromptQuote,
} from "./ask-selection.js";
import { ToolbarButton } from "./toolbar.js";

const actions = [
  { value: "quote", label: "Quote", icon: <svg data-testid="icon" /> },
  { value: "explain", label: "Explain" },
];

const Area = ({ children, ...props }: Partial<AskSelectionProps>) => (
  <AskSelection actions={actions} {...props}>
    {children ?? (
      <>
        <p data-message-id="a" id="a">
          The boat leaves at 9:30.
        </p>
        <p data-message-id="b" id="b">
          Bring a coat.
        </p>
      </>
    )}
  </AskSelection>
);

/** An answer of which a part is replaced, and one that still grows. */
function Answer() {
  const [words, setWords] = useState("The boat leaves at 9:30.");
  const [more, setMore] = useState("");
  return (
    <>
      <Area>
        <p id="a">{words}</p>
        <p>{more}</p>
      </Area>
      <button type="button" onClick={() => setWords("The boat has gone.")}>
        Replace
      </button>
      <button type="button" onClick={() => setMore("Bring a coat.")}>
        More
      </button>
    </>
  );
}

function Prompt() {
  const [quote, setQuote] = useState("The boat");
  return (
    <>
      {quote && <PromptQuote text={quote} onRemove={() => setQuote("")} />}
      <textarea aria-label="Prompt" />
    </>
  );
}

const bar = () => screen.queryByRole("toolbar");
const button = (name: string) => screen.getByRole("button", { name });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** jsdom says nothing of it by itself. */
const changed = () => fireEvent(document, new Event("selectionchange"));
const text = (id: string) => document.getElementById(id)?.firstChild as Text;

function select(id: string, from: number, to: number, toId = id) {
  getSelection()?.setBaseAndExtent(text(id), from, text(toId), to);
  changed();
}
/** As somebody does it with a mouse. */
function mark(id: string, from: number, to: number, toId = id) {
  fireEvent.pointerDown(text(id).parentElement as Element, { pointerType: "mouse" });
  select(id, from, to, toId);
  fireEvent.pointerUp(document);
  wait(1);
}

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no layout: a window, and a line of words in its middle.
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  Range.prototype.getClientRects = () => [new DOMRect(200, 300, 100, 20)] as unknown as DOMRectList;
});
afterEach(() => {
  getSelection()?.removeAllRanges();
  vi.useRealTimers();
  Reflect.deleteProperty(Range.prototype, "getClientRects");
  vi.restoreAllMocks();
});

describe("AskSelection", () => {
  it("shows its actions once the mouse is let go, and hands on the words", () => {
    const onAction = vi.fn<(value: string, details: AskSelectionDetails) => void>();
    render(<Area onAction={onAction} />);
    expect(bar()).toBeNull();
    fireEvent.pointerDown(text("a").parentElement as Element, { pointerType: "mouse" });
    select("a", 4, 15);
    wait(1000);
    expect(bar()).toBeNull();
    fireEvent.pointerUp(document);
    wait(1);
    expect(bar()).toHaveAccessibleName("Selected text");
    expect(screen.getAllByRole("button").map(({ textContent }) => textContent)).toEqual([
      "Quote",
      "Explain",
    ]);
    fireEvent.click(button("Quote"));
    expect(onAction).toHaveBeenCalledOnce();
    const [value, details] = onAction.mock.calls[0] ?? [];
    expect(value).toBe("quote");
    expect(details).toMatchObject({ text: "boat leaves", messageId: "a" });
    expect(details?.range.toString()).toBe("boat leaves");
    expect(bar()).toBeNull();
    // Nothing new was marked.
    changed();
    fireEvent.pointerDown(document.body, { pointerType: "mouse" });
    fireEvent.pointerUp(document);
    wait(1000);
    expect(bar()).toBeNull();
  });

  it("waits after the last key, and says then which keys lead to it", () => {
    render(<Area />);
    for (const to of [5, 6, 7]) {
      fireEvent.keyDown(document.body, { key: "ArrowRight", shiftKey: true });
      select("a", 4, to);
      wait(200);
      expect(bar()).toBeNull();
    }
    wait(50);
    expect(bar()).not.toBeNull();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");
    wait(500);
    expect(status).toHaveTextContent("Actions for the selected text: press Control J");
    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(button("Quote")).toHaveFocus();
  });

  it("says it in other words, and nothing to a mouse", () => {
    render(<Area label="Markierter Text" hintLabel={(keys) => `Aktionen: ${keys}`} />);
    fireEvent.keyDown(document.body, { key: "Shift" });
    select("a", 4, 8);
    wait(1000);
    expect(bar()).toHaveAccessibleName("Markierter Text");
    expect(screen.getByRole("status")).toHaveTextContent("Aktionen: Control J");
    mark("a", 0, 8);
    wait(1000);
    expect(bar()).not.toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("goes with the selection", () => {
    render(<Area />);
    mark("a", 4, 8);
    expect(bar()).not.toBeNull();
    getSelection()?.collapseToEnd();
    changed();
    expect(bar()).toBeNull();
  });

  it("closes with Escape, comes back with its keys and leaves Escape alone after that", () => {
    const heard = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands for a dialog around the area.
      <div onKeyDown={({ key }) => heard(key)}>
        <Area />
      </div>,
    );
    mark("a", 4, 8);
    const press = () => fireEvent.keyDown(text("a").parentElement as Element, { key: "Escape" });
    expect(press()).toBe(false);
    expect(heard).not.toHaveBeenCalled();
    expect(bar()).toBeNull();
    expect(String(getSelection())).toBe("boat");
    expect(press()).toBe(true);
    expect(heard).toHaveBeenCalledWith("Escape");
    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(button("Quote")).toHaveFocus();
  });

  it("leaves Escape to a popup over it", () => {
    render(
      <>
        <Area />
        <div role="dialog" aria-label="Over it">
          <button type="button">In it</button>
        </div>
      </>,
    );
    mark("a", 4, 8);
    act(() => button("In it").focus());
    expect(fireEvent.keyDown(button("In it"), { key: "Escape" })).toBe(true);
    expect(bar()).not.toBeNull();
  });

  it("gives the focus back to where it was, and the words with it", () => {
    render(
      <>
        <button type="button">Before</button>
        <Area />
      </>,
    );
    act(() => button("Before").focus());
    mark("a", 4, 8);
    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(button("Quote")).toHaveFocus();
    // As a browser does that loses it with the focus.
    getSelection()?.removeAllRanges();
    changed();
    expect(bar()).not.toBeNull();
    fireEvent.keyDown(button("Quote"), { key: "Escape" });
    expect(button("Before")).toHaveFocus();
    expect(String(getSelection())).toBe("boat");
    changed();
    wait(1000);
    expect(bar()).toBeNull();
  });

  it("leaves the focus where the action has put it", () => {
    render(
      <>
        <Area onAction={() => document.querySelector("textarea")?.focus()} />
        <textarea aria-label="Prompt" />
      </>,
    );
    mark("a", 4, 8);
    act(() => button("Quote").focus());
    fireEvent.click(button("Quote"));
    expect(bar()).toBeNull();
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("stays when the action says so", () => {
    render(<Area onAction={(value, { keepOpen }) => value === "quote" && keepOpen()} />);
    mark("a", 4, 8);
    fireEvent.click(button("Quote"));
    expect(bar()).not.toBeNull();
    fireEvent.click(button("Explain"));
    expect(bar()).toBeNull();
  });

  it("stays while a promise works, and goes with its end", async () => {
    let settle = () => {};
    const onAction = vi.fn(() => new Promise<void>((resolve) => (settle = resolve)));
    render(<Area onAction={onAction} />);
    mark("a", 4, 8);
    fireEvent.click(button("Quote"));
    expect(button("Quote")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByTestId("icon")).toBeNull();
    expect(button("Explain")).not.toHaveAttribute("aria-busy");
    fireEvent.click(button("Explain"));
    expect(onAction).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(bar()).toBeNull();
    mark("a", 0, 8);
    expect(button("Quote")).not.toHaveAttribute("aria-busy");
  });

  it("stays when the promise fails, and hands the error on", async () => {
    const caught = vi.fn();
    process.on("unhandledRejection", caught);
    render(<Area onAction={() => Promise.reject(new Error("offline"))} />);
    mark("a", 4, 8);
    await act(async () => void fireEvent.click(button("Quote")));
    vi.useRealTimers();
    await vi.waitFor(() => expect(caught).toHaveBeenCalled());
    process.off("unhandledRejection", caught);
    expect(button("Quote")).not.toHaveAttribute("aria-busy");
    expect(button("Quote")).toBeEnabled();
  });

  it("leaves other words alone while a promise works for the first ones", async () => {
    let settle = () => {};
    render(<Area onAction={() => new Promise<void>((resolve) => (settle = resolve))} />);
    mark("a", 4, 8);
    fireEvent.click(button("Quote"));
    mark("b", 0, 5);
    expect(bar()).not.toBeNull();
    await act(async () => settle());
    expect(bar()).not.toBeNull();
  });

  it("asks for as many letters as it is told, and nothing while it is disabled", () => {
    const { rerender } = render(<Area />);
    mark("a", 4, 5);
    expect(bar()).toBeNull();
    mark("a", 4, 6);
    expect(bar()).not.toBeNull();
    rerender(<Area disabled />);
    expect(bar()).toBeNull();
    mark("a", 4, 8);
    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(bar()).toBeNull();
    rerender(<Area minLength={6} />);
    mark("a", 4, 9);
    expect(bar()).toBeNull();
    mark("a", 4, 15);
    expect(bar()).not.toBeNull();
  });

  it("doesn't come back for old words when it is no longer disabled", () => {
    const { rerender } = render(<Area />);
    mark("a", 4, 8);
    expect(bar()).not.toBeNull();
    rerender(<Area disabled />);
    getSelection()?.removeAllRanges();
    changed();
    rerender(<Area />);
    expect(bar()).toBeNull();
    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(bar()).toBeNull();
  });

  it("keeps to the message in which the marking began, and to its own area", () => {
    const onAction = vi.fn<(value: string, details: AskSelectionDetails) => void>();
    render(
      <>
        <p id="outside">Somewhere else</p>
        <Area onAction={onAction} />
      </>,
    );
    mark("a", 9, 5, "b");
    fireEvent.click(button("Quote"));
    expect(onAction.mock.calls[0]?.[1]).toMatchObject({ text: "leaves at 9:30.", messageId: "a" });
    mark("outside", 0, 9);
    expect(bar()).toBeNull();
  });

  it("takes the words of all of it without those of the bar", () => {
    const onAction = vi.fn<(value: string, details: AskSelectionDetails) => void>();
    render(
      <Area onAction={onAction} data-testid="area">
        <p id="one">One</p>
        <p id="two">Two</p>
      </Area>,
    );
    mark("one", 0, 2);
    getSelection()?.selectAllChildren(screen.getByTestId("area"));
    changed();
    wait(250);
    fireEvent.click(button("Quote"));
    const details = onAction.mock.calls[0]?.[1];
    expect(details?.text).toBe("One\n\nTwo");
    expect(details?.range.toString()).toBe("OneTwo");
    expect(details?.messageId).toBeNull();
  });

  it("goes when its words are replaced, and not for others", async () => {
    render(<Answer />);
    mark("a", 4, 15);
    // The observer answers in a task of its own.
    await act(async () => void button("More").click());
    wait(50);
    expect(bar()).not.toBeNull();
    await act(async () => void button("Replace").click());
    wait(50);
    expect(bar()).toBeNull();
  });

  it("takes actions and other tools as elements", () => {
    const onAction = vi.fn();
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onOwn = vi.fn();
    render(
      <Area
        size="sm"
        onAction={onAction}
        actions={
          <>
            <AskSelectionAction value="quote" label="Quote" className="font-bold" />
            <AskSelectionAction value="look" label="Look" onClick={onClick} />
            <ToolbarButton onClick={onOwn}>Own</ToolbarButton>
          </>
        }
      />,
    );
    mark("a", 4, 8);
    expect(bar()).toHaveClass("p-0");
    expect(button("Quote")).toHaveClass("font-bold");
    fireEvent.click(button("Look"));
    fireEvent.click(button("Own"));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onOwn).toHaveBeenCalledOnce();
    expect(onAction).not.toHaveBeenCalled();
    fireEvent.click(button("Quote"));
    expect(onAction).toHaveBeenCalledWith("quote", expect.anything());
  });

  it("says where an action belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AskSelectionAction value="quote" label="Quote" />)).toThrow(
      "Glowyx UI: AskSelectionAction must be used inside an AskSelection.",
    );
  });

  it("passes props, className, ref and render on, and comes from a server", () => {
    const ref = createRef<HTMLElement>();
    const area = (
      <AskSelection ref={ref} actions={actions} render={<article />} id="page" className="mt-4">
        Words
      </AskSelection>
    );
    expect(renderToString(area)).toMatch(/<article[^>]*data-slot="ask-selection"[^>]*>Words/);
    render(<StrictMode>{area}</StrictMode>);
    expect(ref.current).toBe(screen.getByRole("article"));
    expect(ref.current).toHaveAttribute("id", "page");
    expect(ref.current).toHaveClass("relative", "mt-4");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <>
        <Area />
        <PromptQuote text="The boat" from="Assistant" onJump={() => {}} onRemove={() => {}} />
      </>,
    );
    mark("a", 4, 8);
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});

describe("PromptQuote", () => {
  it("shows words as words, and whose they are", () => {
    const ref = createRef<HTMLElement>();
    render(
      <PromptQuote
        ref={ref}
        text="<img src=x onerror=alert(1)>"
        from="Assistant"
        size="sm"
        id="q"
      />,
    );
    expect(screen.getByRole("blockquote")).toHaveTextContent("<img src=x onerror=alert(1)>");
    // A quote in Arabic on an English page has its full stop where it belongs.
    expect(screen.getByRole("blockquote")).toHaveAttribute("dir", "auto");
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("Assistant")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(ref.current).toHaveAttribute("id", "q");
    expect(ref.current).toHaveClass("text-xs/4");
  });

  it("leads to the words and takes the quote away, each by a button of its own", () => {
    const onJump = vi.fn();
    const onRemove = vi.fn();
    const { rerender } = render(<PromptQuote text="The boat" {...{ onJump, onRemove }} />);
    fireEvent.click(button("Go to the quoted words"));
    expect(onJump).toHaveBeenCalledOnce();
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(button("Remove quote"));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onJump).toHaveBeenCalledOnce();
    rerender(
      <PromptQuote
        text="The boat"
        {...{ onJump, onRemove }}
        jumpLabel="Zeigen"
        removeLabel="Weg"
      />,
    );
    expect(button("Zeigen")).toBeInTheDocument();
    expect(button("Weg")).toBeInTheDocument();
  });

  it("waits for a promise to take it away", async () => {
    let settle = () => {};
    render(
      <PromptQuote
        text="The boat"
        onRemove={() => new Promise<void>((resolve) => (settle = resolve))}
      />,
    );
    fireEvent.click(button("Remove quote"));
    expect(button("Remove quote")).toHaveAttribute("aria-busy", "true");
    await act(async () => settle());
    expect(button("Remove quote")).not.toHaveAttribute("aria-busy", "true");
  });

  it("hands the focus on to the text when the keyboard takes it away", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(<Prompt />);
    await user.tab();
    expect(button("Remove quote")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("blockquote")).toBeNull();
    expect(screen.getByRole("textbox")).toHaveFocus();
  });
});
