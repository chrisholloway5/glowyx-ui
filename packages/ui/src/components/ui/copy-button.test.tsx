import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type CopySource, copyText } from "../../lib/copy-text.js";
import { CopyButton } from "./copy-button.js";

vi.mock("../../lib/copy-text.js", () => ({ copyText: vi.fn() }));

/** What stands on the made-up clipboard, and whether it takes anything. */
let clipboard: string | undefined;
let refuses = false;

const button = (name = "Copy") => screen.getByRole("button", { name });
const press = (name?: string) => act(async () => void fireEvent.click(button(name)));
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const said = () => screen.getByRole("status").textContent;
const icon = () => button().querySelector("svg");

describe("CopyButton", () => {
  beforeEach(() => {
    clipboard = undefined;
    refuses = false;
    vi.mocked(copyText)
      .mockReset()
      .mockImplementation(async (source: CopySource) => {
        try {
          const found = typeof source === "function" ? await source() : source;
          if (refuses) return false;
          clipboard = typeof found === "string" ? found : found.text;
          return true;
        } catch {
          return false;
        }
      });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("copies the value, shows the tick for two seconds and says it", async () => {
    vi.useFakeTimers();
    const onCopied = vi.fn();
    render(<CopyButton value="npm test" onCopied={onCopied} />, { wrapper: StrictMode });
    expect(icon()).toHaveAttribute("data-off");
    await press();
    expect(clipboard).toBe("npm test");
    expect(vi.mocked(copyText).mock.lastCall?.[1]).toEqual({ near: button() });
    expect(onCopied).toHaveBeenCalledExactlyOnceWith("npm test");
    expect(icon()).toHaveAttribute("data-on");
    expect(button()).toHaveAttribute("data-copied");
    await pass(100);
    expect(said()).toBe("Copied");
    await pass(1900);
    expect(icon()).toHaveAttribute("data-off");
    expect(button()).not.toHaveAttribute("data-copied");
  });

  it("shows and says it when the browser refuses, and calls onCopyError", async () => {
    vi.useFakeTimers();
    refuses = true;
    const [onCopied, onCopyError] = [vi.fn(), vi.fn()];
    render(<CopyButton value="x" {...{ onCopied, onCopyError }} />);
    await press();
    expect(button()).toHaveAttribute("data-failed");
    expect(document.querySelector("[data-slot=copy-check-icon]")).toBeNull();
    expect(onCopied).not.toHaveBeenCalled();
    expect(onCopyError.mock.lastCall?.[0]).toBeInstanceOf(Error);
    await pass(100);
    expect(said()).toBe("Not copied");
  });

  it("copies an empty text", async () => {
    const onCopied = vi.fn();
    render(<CopyButton value="" onCopied={onCopied} />);
    await press();
    expect(clipboard).toBe("");
    expect(onCopied).toHaveBeenCalledWith("");
  });

  it("shows and says a second copy again, for another two seconds", async () => {
    vi.useFakeTimers();
    render(<CopyButton value="x" />);
    await press();
    await pass(1500);
    const heard: (string | null)[] = [];
    const watch = new MutationObserver(() => heard.push(said()));
    watch.observe(screen.getByRole("status"), { childList: true });
    await press();
    await pass(1500);
    expect(heard).toEqual(["", "Copied"]);
    expect(icon()).toHaveAttribute("data-on");
    await pass(500);
    expect(icon()).toHaveAttribute("data-off");
    watch.disconnect();
  });

  it("fetches a value, is busy meanwhile and ignores a second press", async () => {
    let arrive = (_: string) => {};
    const value = vi.fn(() => new Promise<string>((resolve) => (arrive = resolve)));
    const onCopied = vi.fn();
    render(<CopyButton value={value} onCopied={onCopied} />);
    act(() => button().focus());
    await press();
    expect(button()).toHaveAttribute("aria-busy", "true");
    await press();
    expect(value).toHaveBeenCalledOnce();
    await act(async () => arrive("https://example.com/a"));
    expect(clipboard).toBe("https://example.com/a");
    expect(onCopied).toHaveBeenCalledWith("https://example.com/a");
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(button()).toHaveFocus();
  });

  it("is never busy for a function that has the text at once", async () => {
    render(<CopyButton value={() => "now"} />);
    await press();
    expect(clipboard).toBe("now");
    expect(vi.mocked(copyText).mock.lastCall?.[0]).toBe("now");
  });

  it.each([
    ["rejects", () => Promise.reject("offline")],
    [
      "throws",
      () => {
        throw "offline";
      },
    ],
  ])("hands on the error when the function %s", async (_, value) => {
    const onCopyError = vi.fn();
    render(<CopyButton value={value} onCopyError={onCopyError} />);
    await press();
    expect(button()).toHaveAttribute("data-failed");
    expect(onCopyError).toHaveBeenCalledExactlyOnceWith("offline");
  });

  it("doesn't take a mistake in onCopied for a copy that failed", async () => {
    const onCopyError = vi.fn();
    const onCopied = () => {
      throw new Error("a mistake of the caller's");
    };
    // Vitest listens too, and would fail the test for the error that has to come out.
    const listeners = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    const thrown = new Promise((resolve) => process.once("unhandledRejection", resolve));
    try {
      render(<CopyButton value="x" {...{ onCopied, onCopyError }} />);
      await press();
      expect(onCopyError).not.toHaveBeenCalled();
      expect(await thrown).toEqual(new Error("a mistake of the caller's"));
    } finally {
      for (const listener of listeners) process.on("unhandledRejection", listener);
    }
  });

  it("takes the same word twice", async () => {
    const error = vi.spyOn(console, "error");
    render(<CopyButton value="x" copiedLabel="Done" errorLabel="Copy" showLabel />);
    await press();
    expect(button("Done")).toBeInTheDocument();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("shows its word on the button, which is its name, and holds the width of all three", async () => {
    render(<CopyButton value="x" label="Copy link" showLabel />);
    expect(button("Copy link")).not.toHaveAttribute("aria-label");
    // The name leaves out what only holds the width.
    const all = (name: string) =>
      [...button(name).querySelectorAll(".grid > *")].map((el) => el.textContent).sort();
    expect(all("Copy link")).toEqual(["Copied", "Copy link", "Not copied"]);
    await press("Copy link");
    expect(all("Copied")).toEqual(["Copied", "Copy link", "Not copied"]);
  });

  it("stays one icon with a word, so that its tick is drawn", async () => {
    render(<CopyButton value="x" showLabel />);
    const drawing = icon();
    await press();
    expect(button("Copied").querySelector("svg")).toBe(drawing);
  });

  it("shows an icon of the caller's until there is a tick", async () => {
    render(
      <CopyButton value="x">
        <svg data-testid="own" aria-hidden="true" />
      </CopyButton>,
    );
    expect(screen.getByTestId("own")).toBeInTheDocument();
    await press();
    expect(screen.queryByTestId("own")).toBeNull();
    expect(icon()).toHaveClass("text-success");
  });

  it("changes the words of its tooltip, which stays open after the press", async () => {
    render(<CopyButton value="x" label="Copy the key" />);
    await userEvent.tab();
    const tooltip = () => document.querySelector("[data-slot=tooltip-content]");
    await waitFor(() => expect(tooltip()).toHaveTextContent("Copy the key"));
    await press("Copy the key");
    expect(tooltip()).toHaveTextContent("Copied");
    expect(button("Copy the key")).toHaveFocus();
  });

  it.each([false, true])(
    "passes on props, classes and a ref, with showLabel %s",
    async (showLabel) => {
      const ref = createRef<HTMLElement>();
      const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      render(
        <CopyButton
          ref={ref}
          value="x"
          id="copy"
          className="absolute"
          size="xs"
          {...{ onClick, showLabel }}
        />,
      );
      expect(ref.current).toBe(button());
      expect(button()).toHaveAttribute("id", "copy");
      expect(button()).toHaveAttribute("type", "button");
      expect(button()).toHaveAttribute("data-slot", "copy-button");
      expect(button()).toHaveAttribute("data-size", "xs");
      expect(button()).toHaveClass("absolute");
      // A handler that prevents the default takes the press for itself.
      await press();
      expect(onClick).toHaveBeenCalledOnce();
      expect(copyText).not.toHaveBeenCalled();
    },
  );

  it.each([false, true])("does nothing while disabled, with showLabel %s", async (showLabel) => {
    render(<CopyButton value="x" disabled showLabel={showLabel} />);
    expect(button()).toBeDisabled();
    await press();
    expect(copyText).not.toHaveBeenCalled();
  });

  it("says nothing more once it is gone, and still reports the copy", async () => {
    let arrive = (_: string) => {};
    const onCopied = vi.fn();
    const error = vi.spyOn(console, "error");
    const { unmount } = render(
      <CopyButton value={() => new Promise((resolve) => (arrive = resolve))} onCopied={onCopied} />,
    );
    await press();
    unmount();
    await act(async () => arrive("late"));
    expect(onCopied).toHaveBeenCalledWith("late");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("has a region for its words from the server on, outside the button and out of the row", async () => {
    const html = renderToString(<CopyButton value="x" />);
    expect(html).toMatch(/<\/button><span data-slot="copy-button-status" style="position:fixed">/);
    const { container } = render(<CopyButton value="x" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await expectNoA11yViolations(container);
  });
});
