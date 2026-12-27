import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { DraftNotice, type DraftNoticeProps } from "./draft-notice.js";

const draft = { savedAt: "2026-05-05T14:20:00Z" };
const other = { savedAt: "2026-05-06T09:00:00Z" };
const props = { locale: "en-GB", timeZone: "UTC", now: "2026-05-07T10:00:00Z" };

function App(over: Partial<DraftNoticeProps>) {
  return (
    <form>
      <input aria-label="Full" defaultValue="x" />
      <DraftNotice draft={draft} onContinue={() => {}} onDiscard={() => {}} {...props} {...over} />
      <input aria-label="Empty" />
    </form>
  );
}

const root = () => document.querySelector("[data-slot=draft-notice]") as HTMLElement | null;
const go = () => screen.getByRole("button", { name: /^Go on with it/ });
const throwAway = () => screen.getByRole("button", { name: /^Throw it away/ });
const undo = () => screen.getByRole("button", { name: /^Undo/ });
const empty = () => screen.getByRole("textbox", { name: "Empty" });

afterEach(() => vi.useRealTimers());

describe("DraftNotice", () => {
  it("draws nothing without a draft", () => {
    const { container } = render(
      <DraftNotice draft={null} onContinue={() => {}} onDiscard={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("says when the draft was saved, and its buttons name that time", () => {
    render(<App onCompare={() => {}} />);
    expect(screen.getByRole("region", { name: "Unfinished draft" })).toHaveTextContent(
      "You have an unfinished draft from Tuesday, 14:20",
    );
    expect(go()).toHaveAccessibleName("Go on with it, draft from Tuesday, 14:20");
    expect(screen.getByRole("button", { name: /^See what differs/ })).toBeInTheDocument();
  });

  it("writes the date of an older draft, and a draft of somebody else", () => {
    render(<App draft={{ savedAt: "2026-03-02T08:00:00Z", by: "Ben" }} />);
    expect(root()).toHaveTextContent("Ben’s draft from 2 Mar, 08:00");
  });

  it("outdated is said in words, with a warning", () => {
    render(<App draft={{ ...draft, outdated: true, changes: 3 }} />);
    expect(root()).toHaveTextContent("The record has changed since this draft was begun");
    expect(root()).toHaveTextContent("3 changes");
    expect(root()).toHaveAttribute("data-tone", "warning");
  });

  it("draws only the buttons it has a handler for", () => {
    render(<App onCompare={undefined} onDiscard={undefined as never} />);
    expect(screen.queryByRole("button", { name: /differs/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Throw/ })).toBeNull();
  });

  it("goes on once for two presses, shows it is busy, and then the focus is on the first empty field", async () => {
    const user = userEvent.setup();
    let done: () => void = () => {};
    const onContinue = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    render(<App onContinue={onContinue} />);
    await user.click(go());
    await user.click(go());
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(go()).toHaveAttribute("aria-busy", "true");
    await act(async () => done());
    await waitFor(() => expect(empty()).toHaveFocus());
  });

  it("finalFocus takes the focus in place of the first empty field", async () => {
    const user = userEvent.setup();
    const target = createRef<HTMLInputElement>();
    render(
      <>
        <App finalFocus={target} />
        <input ref={target} aria-label="Target" />
      </>,
    );
    await user.click(go());
    await waitFor(() => expect(target.current).toHaveFocus());
  });

  it("shows a refusal, and offers to go on again", async () => {
    const user = userEvent.setup();
    render(<App onContinue={() => Promise.reject(new Error("It is locked."))} />);
    await user.click(go());
    await waitFor(() => expect(root()).toHaveTextContent("It is locked."));
    expect(go()).toBeEnabled();
  });

  it("a late answer says nothing about another draft, and does not move the focus", async () => {
    const user = userEvent.setup();
    let fail: (error: Error) => void = () => {};
    const onContinue = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const { rerender } = render(<App onContinue={onContinue} />);
    await user.click(go());
    rerender(<App onContinue={onContinue} draft={other} />);
    expect(go()).not.toHaveAttribute("aria-busy", "true");
    act(() => screen.getByRole("textbox", { name: "Full" }).focus());
    await act(async () => fail(new Error("Old trouble")));
    expect(root()).not.toHaveTextContent("Old trouble");
    expect(screen.getByRole("textbox", { name: "Full" })).toHaveFocus();
  });

  it("discard can be undone, and calls nothing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDiscard = vi.fn();
    render(<App onDiscard={onDiscard} />);
    await user.click(throwAway());
    expect(undo()).toHaveFocus();
    expect(root()).toHaveTextContent("Draft from Tuesday, 14:20 thrown away");
    expect(screen.queryByRole("button", { name: /Go on/ })).toBeNull();
    await user.click(undo());
    expect(go()).toBeInTheDocument();
    expect(throwAway()).toHaveFocus();
    await passTime(20_000, 1000);
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("discards once when the time is over, and then the focus goes where the notice stood", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDiscard = vi.fn();
    render(<App onDiscard={onDiscard} undoMs={3000} />);
    await user.click(throwAway());
    act(() => undo().blur());
    fireEvent.pointerLeave(root() as HTMLElement);
    await passTime(2500, 500);
    expect(onDiscard).not.toHaveBeenCalled();
    await passTime(1000, 500);
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(root()).toBeNull();
  });

  it("the time stands still while the pointer or the keyboard's focus is on it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDiscard = vi.fn();
    render(<App onDiscard={onDiscard} undoMs={3000} />);
    act(() => throwAway().focus());
    await user.keyboard("{Enter}");
    expect(undo()).toHaveFocus();
    await passTime(10_000, 500);
    expect(onDiscard).not.toHaveBeenCalled();
    await user.hover(root() as HTMLElement);
    await user.tab();
    await passTime(10_000, 500);
    expect(onDiscard).not.toHaveBeenCalled();
    await user.unhover(root() as HTMLElement);
    await passTime(4000, 500);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("discards once on leaving the page, also in strict mode", async () => {
    const user = userEvent.setup();
    const onDiscard = vi.fn();
    const view = render(
      <StrictMode>
        <App onDiscard={onDiscard} />
      </StrictMode>,
    );
    expect(onDiscard).not.toHaveBeenCalled();
    await user.click(throwAway());
    act(() => void window.dispatchEvent(new Event("pagehide")));
    view.unmount();
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("discards once on unmount", async () => {
    const user = userEvent.setup();
    const onDiscard = vi.fn();
    const view = render(<App onDiscard={onDiscard} />);
    await user.click(throwAway());
    view.unmount();
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("a draft that somebody else removes is discarded with the old handler, and the focus stays off the page", async () => {
    const user = userEvent.setup();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<App onDiscard={first} />);
    await user.click(throwAway());
    rerender(<App onDiscard={second} draft={null} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    await waitFor(() => expect(empty()).toHaveFocus());
  });

  it("a draft saved anew during the undo is not thrown away", async () => {
    const user = userEvent.setup();
    const onDiscard = vi.fn();
    const { rerender, unmount } = render(<App onDiscard={onDiscard} />);
    await user.click(throwAway());
    rerender(<App onDiscard={onDiscard} draft={other} />);
    expect(go()).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    unmount();
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("a draft that goes while a button has the focus leaves it on the form", async () => {
    const { rerender } = render(<App />);
    act(() => go().focus());
    rerender(<App draft={null} />);
    await waitFor(() => expect(empty()).toHaveFocus());
  });

  it("a failed discard says so and brings the draft back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<App onDiscard={() => Promise.reject(new Error("No connection."))} undoMs={100} />);
    await user.click(throwAway());
    act(() => undo().blur());
    fireEvent.pointerLeave(root() as HTMLElement);
    await passTime(500);
    await waitFor(() => expect(root()).toHaveTextContent("No connection."));
    expect(throwAway()).toBeInTheDocument();
  });

  it("with several drafts a menu chooses which one the buttons act on", async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    const drafts = [
      { id: "a", title: "Spring", savedAt: "2026-05-05T14:20:00Z" },
      { id: "b", title: "Autumn", savedAt: "2026-05-06T09:00:00Z" },
    ];
    const { rerender } = render(<App draft={null} drafts={drafts} onContinue={onContinue} />);
    expect(root()).toHaveTextContent("2 unfinished drafts");
    expect(root()).toHaveTextContent("Autumn");
    await user.click(screen.getByRole("button", { name: "Choose a draft" }));
    await user.click(await screen.findByRole("menuitemradio", { name: /Spring/ }));
    await user.click(go());
    expect(onContinue).toHaveBeenCalledWith("a");
    rerender(<App draft={null} drafts={drafts.slice(1)} onContinue={onContinue} />);
    expect(root()).toHaveTextContent("Autumn");
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
  });

  it("uses its words", () => {
    render(<App labels={{ found: (when) => `Entwurf ${when}` }} />);
    expect(root()).toHaveTextContent("Entwurf Tuesday, 14:20");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<App ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<App />)).toContain("unfinished draft");
  });

  it("has no axe violations", async () => {
    render(<App onCompare={() => {}} />);
    await expectNoA11yViolations(document.body);
  });
});
