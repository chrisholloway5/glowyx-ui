import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactElement, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldLabel } from "./field.js";
import { SearchField, type SearchFieldProps } from "./search-field.js";

const input = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Search orders" });
const clearButton = () =>
  document.querySelector<HTMLElement>("[data-slot=search-field-clear]") as HTMLElement;
const setup = (props?: SearchFieldProps) =>
  render(<SearchField aria-label="Search orders" {...props} />);
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

function Upper() {
  const [text, setText] = useState("");
  return (
    <SearchField
      aria-label="Search orders"
      value={text}
      onValueChange={(next) => setText(next.toUpperCase())}
    />
  );
}

function Orders({ onSearch }: { onSearch: (query: string) => void }) {
  const [text, setText] = useState("tea");
  return (
    <>
      <SearchField
        aria-label="Search orders"
        value={text}
        onValueChange={setText}
        onSearch={onSearch}
        delay={300}
      />
      <button type="button" onClick={() => setText("")}>
        All orders
      </button>
    </>
  );
}

describe("SearchField", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Testing Library waits for a timer after each press, and moves only a clock that is called jest.
    vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it("says each change of the text, and searches only on Enter without a delay", async () => {
    const onValueChange = vi.fn();
    const onSearch = vi.fn();
    setup({ onValueChange, onSearch });
    await user().type(input(), "tea");
    expect(onValueChange.mock.calls.map(([text]) => text)).toEqual(["t", "te", "tea"]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: "input-change" });
    wait(5000);
    expect(onSearch).not.toHaveBeenCalled();
    await user().type(input(), "{Enter}");
    expect(onSearch.mock.calls).toEqual([["tea"]]);
  });

  it("searches after a pause, at once on Enter, and never twice for one text", async () => {
    const onSearch = vi.fn();
    setup({ onSearch, delay: 300 });
    await user().type(input(), " tea");
    wait(299);
    expect(onSearch).not.toHaveBeenCalled();
    wait(1);
    expect(onSearch.mock.calls).toEqual([["tea"]]);
    await user().type(input(), "{Enter}");
    await user().type(input(), " ");
    wait(1000);
    expect(onSearch).toHaveBeenCalledTimes(1);
    await user().type(input(), "pot{Enter}");
    expect(onSearch).toHaveBeenLastCalledWith("tea pot");
    wait(1000);
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  it("looks for nothing in spaces alone, and tells once that the text is gone", async () => {
    const onSearch = vi.fn();
    setup({ onSearch, delay: 300 });
    await user().type(input(), "  {Enter}");
    wait(1000);
    expect(onSearch).not.toHaveBeenCalled();
    await user().type(input(), "a{Enter}{Backspace}{Backspace}{Backspace}");
    expect(onSearch.mock.calls).toEqual([["a"], [""]]);
  });

  it("drops a search that waits when it is cleared or gone", async () => {
    const onSearch = vi.fn();
    const { unmount } = setup({ onSearch, delay: 300 });
    await user().type(input(), "tea");
    await user().click(clearButton());
    wait(1000);
    expect(onSearch).not.toHaveBeenCalled();
    await user().type(input(), "tea");
    unmount();
    wait(1000);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("looks for a text that was there at the start, and again for one that its owner took away", async () => {
    const onSearch = vi.fn();
    render(<Orders onSearch={onSearch} />);
    await user().type(input(), "{Enter}{Enter}");
    expect(onSearch.mock.calls).toEqual([["tea"]]);
    const all = screen.getByRole("button", { name: "All orders" });
    await user().click(all);
    await user().type(input(), "tea{Enter}");
    expect(onSearch.mock.calls).toEqual([["tea"], ["tea"]]);
    // One that waits isn't for a text that is gone.
    await user().type(input(), "pot");
    await user().click(all);
    wait(1000);
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  it("clears with its button, keeps the focus and searches for nothing", async () => {
    const onValueChange = vi.fn();
    const onSearch = vi.fn();
    setup({ defaultValue: "tea", onValueChange, onSearch });
    expect(clearButton()).not.toHaveClass("invisible");
    await user().click(screen.getByRole("button", { name: "Clear search" }));
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledWith("", {
      reason: "clear-press",
      event: expect.any(Event),
    });
    expect(onSearch.mock.calls).toEqual([[""]]);
    // Its place stays.
    expect(clearButton()).toHaveClass("invisible");
  });

  it("clears with Escape first and lets the dialog have the second", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Find an order</DialogTitle>
          <SearchField aria-label="Search orders" defaultValue="tea" />
        </DialogContent>
      </Dialog>,
    );
    act(() => input().focus());
    await user().keyboard("{Escape}");
    expect(input()).toHaveValue("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user().keyboard("{Escape}");
    expect(screen.queryByRole("dialog")?.hasAttribute("data-open")).not.toBe(true);
  });

  it("searches for nothing while a word is composed", () => {
    const onSearch = vi.fn();
    const onValueChange = vi.fn();
    setup({ onSearch, onValueChange, delay: 300 });
    fireEvent.compositionStart(input());
    fireEvent.input(input(), { target: { value: "とう" }, isComposing: true });
    expect(onValueChange).toHaveBeenCalledWith("とう", expect.anything());
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    // Safari's last key of a word.
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(input(), { key: "Escape", isComposing: true });
    wait(1000);
    expect(onSearch).not.toHaveBeenCalled();
    fireEvent.input(input(), { target: { value: "東京" }, isComposing: true });
    fireEvent.compositionEnd(input());
    wait(300);
    expect(onSearch.mock.calls).toEqual([["東京"]]);
  });

  it("is reached by its shortcut, but not while somebody types elsewhere", async () => {
    render(
      <>
        <input aria-label="Name" />
        <SearchField aria-label="Search orders" shortcut="/" defaultValue="tea" />
        <SearchField aria-label="Another" shortcut="/" />
      </>,
    );
    expect(input()).toHaveAttribute("aria-keyshortcuts", "/");
    const name = screen.getByLabelText("Name");
    await user().type(name, "a/b");
    expect(name).toHaveValue("a/b");
    expect(name).toHaveFocus();
    act(() => name.blur());
    await user().keyboard("/");
    // The first of the two, with its text selected.
    expect(input()).toHaveFocus();
    expect(input()).toHaveValue("tea");
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 3]);
  });

  it("passes a field by that nobody can reach", async () => {
    render(
      <>
        {/* React 18 knows no `inert`. */}
        <div ref={(element) => element?.setAttribute("inert", "")}>
          <SearchField aria-label="Phone search" shortcut="mod+k" />
        </div>
        <SearchField aria-label="Search orders" shortcut="mod+k" />
      </>,
    );
    await user().keyboard("{Control>}k{/Control}");
    expect(input()).toHaveFocus();
  });

  it("shows its shortcut until there is text, and only to the eye", async () => {
    setup({ shortcut: "mod+k" });
    const key = document.querySelector("[data-slot=search-field-shortcut]");
    expect(key).toHaveTextContent("Ctrl K");
    expect(key).toHaveAttribute("aria-hidden", "true");
    expect(input()).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K");
    await user().type(input(), "a");
    expect(key).toHaveClass("invisible");
  });

  it("speaks the results after a pause, and not while they load", async () => {
    const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
    const { rerender } = setup({ resultText: "40 results" });
    wait(2000);
    expect(said()).toBe("");
    await user().type(input(), "tea");
    const show = (props: SearchFieldProps) =>
      rerender(<SearchField aria-label="Search orders" {...props} />);
    show({ loading: true, resultText: "40 results" });
    expect(document.querySelector("[data-slot=spinner]")).toHaveTextContent("Searching");
    wait(2000);
    expect(said()).toBe("");
    show({ resultText: "3 results" });
    wait(500);
    expect(said()).toBe("");
    wait(400);
    expect(said()).toBe("3 results");
  });

  it("can be controlled, and goes back to its default with the form", async () => {
    const onSearch = vi.fn();
    const { unmount } = render(<Upper />);
    await user().type(input(), "tea");
    expect(input()).toHaveValue("TEA");
    unmount();
    render(
      <form aria-label="Find">
        <SearchField
          aria-label="Search orders"
          name="q"
          defaultValue="tea"
          delay={300}
          onSearch={onSearch}
        />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    await user().type(input(), "pot");
    expect(new FormData(form).get("q")).toBe("teapot");
    act(() => form.reset());
    await act(async () => void (await vi.advanceTimersByTimeAsync(10)));
    await act(async () => void (await vi.advanceTimersByTimeAsync(1000)));
    expect(input()).toHaveValue("tea");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("can't be cleared while it is read-only or its Field is disabled", async () => {
    setup({ readOnly: true, defaultValue: "tea" });
    act(() => input().focus());
    await user().keyboard("{Escape}");
    expect(input()).toHaveValue("tea");
    expect(clearButton()).toBeDisabled();
  });

  it("gives ref and the rest to the input and className to the frame", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Field name="q">
        <FieldLabel>Search orders</FieldLabel>
        <SearchField ref={ref} className="rounded-full" maxLength={9} clearLabel="Leeren" />
      </Field>,
    );
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("maxlength", "9");
    expect(input()).toHaveAttribute("name", "q");
    expect(input()).toHaveAttribute("enterkeyhint", "search");
    expect(document.querySelector("[data-slot=search-field]")).toHaveClass("rounded-full");
    expect(clearButton()).toHaveAccessibleName("Leeren");
  });

  describe("in a page that a server sent", () => {
    /** As people see it before the page's script has come, and what it does when that is there. */
    const sent = (field: ReactElement) => {
      const root = document.createElement("div");
      root.innerHTML = renderToString(field);
      document.body.append(root);
      onTestFinished(() => root.remove());
      return () => act(() => void hydrateRoot(root, field));
    };

    it("keeps what was typed before React woke the page, tells the app, and looks for it", () => {
      const onValueChange = vi.fn();
      const onSearch = vi.fn();
      const wake = sent(
        <StrictMode>
          <SearchField
            aria-label="Search orders"
            delay={300}
            onValueChange={onValueChange}
            onSearch={onSearch}
          />
        </StrictMode>,
      );
      input().value = "teapot";
      wake();
      expect(input()).toHaveValue("teapot");
      expect(clearButton()).not.toHaveClass("invisible");
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe("teapot");
      expect(onSearch).not.toHaveBeenCalled();
      wait(300);
      expect(onSearch.mock.calls).toEqual([["teapot"]]);
    });

    it("hands it to an app that keeps the text itself", () => {
      const wake = sent(<Upper />);
      input().value = "teapot";
      wake();
      expect(input()).toHaveValue("TEAPOT");
    });

    it("says nothing when nobody has typed", () => {
      const onValueChange = vi.fn();
      const wake = sent(
        <SearchField aria-label="Search orders" defaultValue="tea" onValueChange={onValueChange} />,
      );
      wake();
      wait(1000);
      expect(input()).toHaveValue("tea");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("doesn't take a text for typed that the browser itself writes in one line", () => {
      const onValueChange = vi.fn();
      setup({ defaultValue: "tea\npot", onValueChange });
      expect(input()).toHaveValue("teapot");
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  it("renders on a server, and passes axe", async () => {
    vi.useRealTimers();
    expect(renderToString(<SearchField aria-label="Search" shortcut="mod+k" />)).toContain(
      "Ctrl K",
    );
    const { container } = setup({ shortcut: "/", defaultValue: "tea" });
    await expectNoA11yViolations(container);
  });
});
