import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type CopySource, copyText } from "../../lib/copy-text.js";
import { Menu, MenuItem, MenuTrigger } from "./menu.js";
import {
  MessageAction,
  MessageActionCopy,
  MessageActionRating,
  MessageActionRetry,
  MessageActions,
  type MessageActionsProps,
} from "./message-actions.js";

vi.mock("../../lib/copy-text.js", () => ({ copyText: vi.fn() }));

/** What stands on the made-up clipboard, and whether it takes anything. */
let clipboard: { text: string; html?: string | undefined } | undefined;
let refuses = false;

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(async () => void fireEvent.click(button(name)));
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const said = () => screen.getByRole("status").textContent;

const Actions = forwardRef<HTMLDivElement, MessageActionsProps>(function Actions(props, ref) {
  return (
    <MessageActions ref={ref} {...props}>
      <MessageActionCopy text="Two eggs." />
      <MessageActionRetry onRetry={() => {}} />
      <MessageActionRating />
      <MessageAction label="Share" icon={<svg />} />
    </MessageActions>
  );
});

describe("MessageActions", () => {
  beforeEach(() => {
    clipboard = undefined;
    refuses = false;
    vi.mocked(copyText)
      .mockReset()
      .mockImplementation(async (source: CopySource) => {
        try {
          const found = typeof source === "function" ? await source() : source;
          if (refuses) return false;
          clipboard = typeof found === "string" ? { text: found } : found;
          return true;
        } catch {
          return false;
        }
      });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is a toolbar with a name, one Tab stop and arrow keys", async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLDivElement>();
    render(<Actions ref={ref} className="ms-2" />, { wrapper: StrictMode });
    const bar = screen.getByRole("toolbar", { name: "Message actions" });
    expect(ref.current).toBe(bar);
    expect(bar).toHaveClass("ms-2");
    const names = ["Copy", "Try again", "Good answer", "Bad answer", "Share"];
    expect(within(bar).getAllByRole("button")).toHaveLength(names.length);
    await user.tab();
    for (const name of names) {
      expect(button(name)).toHaveFocus();
      await user.keyboard("{ArrowRight}");
    }
    expect(button("Copy")).toHaveFocus();
    await user.keyboard("{End}");
    expect(button("Share")).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(document.body);
  });

  it("draws the same on a server", () => {
    const html = renderToString(<Actions label="Actions for the second answer" />);
    expect(html).toContain('aria-label="Actions for the second answer"');
    expect(html).toContain('aria-label="Good answer"');
  });

  it("copies, shows a tick for two seconds and says it once", async () => {
    vi.useFakeTimers();
    const onCopied = vi.fn();
    render(
      <MessageActions>
        <MessageActionCopy text="Two eggs." onCopied={onCopied} />
      </MessageActions>,
      { wrapper: StrictMode },
    );
    const log: string[] = [];
    const observer = new MutationObserver(() => {
      const text = said();
      if (text) log.push(text);
    });
    observer.observe(screen.getByRole("status"), { childList: true, subtree: true });
    await press("Copy");
    expect(clipboard).toEqual({ text: "Two eggs.", html: undefined });
    expect(vi.mocked(copyText).mock.lastCall?.[1]).toEqual({ near: button("Copy") });
    expect(onCopied).toHaveBeenCalledExactlyOnceWith("Two eggs.");
    expect(button("Copy")).toHaveAttribute("data-copied");
    await pass(1999);
    expect(button("Copy")).toHaveAttribute("data-copied");
    await pass(1);
    expect(button("Copy")).not.toHaveAttribute("data-copied");
    await pass(5000);
    expect(log).toEqual(["Copied"]);
    observer.disconnect();
  });

  it("shows a cross and says so when the browser refuses", async () => {
    vi.useFakeTimers();
    refuses = true;
    const onCopied = vi.fn();
    const onCopyError = vi.fn();
    render(
      <MessageActions>
        <MessageActionCopy text="Two eggs." onCopied={onCopied} onCopyError={onCopyError} />
      </MessageActions>,
    );
    await press("Copy");
    expect(button("Copy")).toHaveAttribute("data-failed");
    expect(button("Copy")).not.toHaveAttribute("data-copied");
    expect(button("Copy").querySelector("[data-on]")).toBeNull();
    await pass(100);
    expect(said()).toBe("Not copied");
    expect(onCopied).not.toHaveBeenCalled();
    expect(onCopyError).toHaveBeenCalledOnce();
  });

  it("copies the formatting too, and is busy while a text is fetched", async () => {
    let arrive: (text: string) => void = () => {};
    const { rerender } = render(
      <MessageActions>
        <MessageActionCopy text={() => "Two eggs."} html={() => "<b>Two</b> eggs."} />
      </MessageActions>,
    );
    await press("Copy");
    expect(clipboard).toEqual({ text: "Two eggs.", html: "<b>Two</b> eggs." });
    rerender(
      <MessageActions>
        <MessageActionCopy
          text={() =>
            new Promise((resolve) => {
              arrive = resolve;
            })
          }
        />
      </MessageActions>,
    );
    await press("Copy");
    expect(button("Copy")).toHaveAttribute("aria-busy", "true");
    expect(button("Copy")).toHaveAttribute("aria-disabled", "true");
    await act(async () => arrive("Three eggs."));
    expect(clipboard).toEqual({ text: "Three eggs." });
    expect(button("Copy")).toHaveAttribute("data-copied");
    expect(button("Copy")).not.toHaveAttribute("aria-busy");
  });

  it("hands on what the text threw", async () => {
    const onCopyError = vi.fn();
    const error = new Error("offline");
    render(
      <MessageActions>
        <MessageActionCopy
          text={() => {
            throw error;
          }}
          onCopyError={onCopyError}
        />
      </MessageActions>,
    );
    await press("Copy");
    expect(onCopyError).toHaveBeenCalledExactlyOnceWith(error);
    expect(button("Copy")).toHaveAttribute("data-failed");
  });

  it("rates with one thumb, and takes it back", async () => {
    const onValueChange = vi.fn();
    render(
      <MessageActions>
        <MessageActionRating onValueChange={onValueChange} />
      </MessageActions>,
      { wrapper: StrictMode },
    );
    expect(screen.getByRole("group", { name: "Rate this answer" })).toBeVisible();
    const states = () =>
      ["Good answer", "Bad answer"].map((name) => button(name).getAttribute("aria-pressed"));
    expect(states()).toEqual(["false", "false"]);
    await press("Good answer");
    expect(states()).toEqual(["true", "false"]);
    await press("Bad answer");
    expect(states()).toEqual(["false", "true"]);
    await press("Bad answer");
    expect(states()).toEqual(["false", "false"]);
    expect(onValueChange.mock.calls).toEqual([["up"], ["down"], [null]]);
  });

  it("leaves the thumbs to whoever holds the value", async () => {
    const onValueChange = vi.fn();
    render(
      <MessageActions>
        <MessageActionRating value="up" onValueChange={onValueChange} />
      </MessageActions>,
    );
    await press("Bad answer");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("down");
    expect(button("Good answer")).toHaveAttribute("aria-pressed", "true");
  });

  it("is busy for as long as a new answer takes to begin", async () => {
    let begin: () => void = () => {};
    const onRetry = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          begin = resolve;
        }),
    );
    render(
      <MessageActions>
        <MessageActionRetry onRetry={onRetry} />
      </MessageActions>,
    );
    await press("Try again");
    expect(button("Try again")).toHaveAttribute("aria-busy", "true");
    await press("Try again");
    expect(onRetry).toHaveBeenCalledOnce();
    await act(async () => begin());
    expect(button("Try again")).not.toHaveAttribute("aria-busy");
  });

  it("opens a menu with other ways to try again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onOther = vi.fn();
    render(
      <MessageActions>
        <MessageActionRetry onRetry={onRetry}>
          <MenuItem onClick={onOther}>With the large model</MenuItem>
        </MessageActionRetry>
      </MessageActions>,
    );
    await user.click(button("Try again"));
    expect(onRetry).not.toHaveBeenCalled();
    const items = await screen.findAllByRole("menuitem");
    expect(items.map(({ textContent }) => textContent)).toEqual([
      "Try again",
      "With the large model",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await user.click(button("Try again"));
    await user.click(await screen.findByRole("menuitem", { name: "With the large model" }));
    expect(onOther).toHaveBeenCalledOnce();
  });

  it("has actions of the caller's own: a word, a toggle, a menu", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <MessageActions>
        <MessageAction label="Sources" icon={<svg />} showLabel />
        <MessageAction label="Save" icon={<svg />} defaultPressed {...{ onPressedChange }} />
        <Menu>
          <MessageAction label="More" icon={<svg />} render={<MenuTrigger />} disabled />
        </Menu>
        <MessageAction label="Read aloud" icon={<svg data-testid="icon" />} loading />
      </MessageActions>,
    );
    expect(button("Sources")).toHaveTextContent("Sources");
    await user.click(button("Save"));
    expect(onPressedChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(button("Save")).toHaveAttribute("aria-pressed", "false");
    expect(button("More")).toHaveAttribute("aria-disabled", "true");
    expect(button("Read aloud")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByTestId("icon")).toBeNull();
    // What is out of use is reached with the arrow keys all the same.
    act(() => button("Save").focus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(button("Read aloud")).toHaveFocus();
  });

  it("needs its row", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<MessageActionCopy text="" />)).toThrow(
      "Glowyx UI: MessageActionCopy must be used inside MessageActions.",
    );
    quiet.mockRestore();
  });
});
