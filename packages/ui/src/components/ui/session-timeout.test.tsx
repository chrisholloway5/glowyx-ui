import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { SessionTimeout, type SessionTimeoutProps } from "./session-timeout.js";

const START = Date.parse("2026-12-24T12:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** Tabs that hear each other at once. jsdom has none. */
class Tabs {
  static all = new Set<Tabs>();
  onmessage: ((event: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) {
    Tabs.all.add(this);
  }
  postMessage(data: unknown) {
    for (const tab of Tabs.all)
      if (tab !== this && tab.name === this.name) tab.onmessage?.({ data });
  }
  close() {
    Tabs.all.delete(this);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  vi.stubGlobal("BroadcastChannel", Tabs);
  localStorage.clear();
});
afterEach(() => {
  Tabs.all.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** What a promise changes is drawn once the first step is over, and only then the window begins to go. */
const settle = async () => {
  for (let step = 0; step < 4; step++) await pass(100);
};
const dialog = () => screen.queryByRole("alertdialog");
const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) => {
  fireEvent.click(button(name));
  await pass(0);
};
const show = (props: SessionTimeoutProps) =>
  render(
    <StrictMode>
      <SessionTimeout locale="en-US" {...props} />
    </StrictMode>,
  );

function later<T>() {
  let resolve = (_: T) => {};
  let reject = (_: unknown) => {};
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function Owned() {
  const [end, setEnd] = useState(START + MINUTE);
  return <SessionTimeout expiresAt={end} onExtend={() => setEnd(START + 30 * MINUTE)} />;
}

/** An app that shows its own sign-in once somebody has signed out. */
function SigningOut() {
  const [end, setEnd] = useState<number | null>(START + MINUTE);
  return <SessionTimeout expiresAt={end} onSignOut={() => setEnd(null)} />;
}

describe("SessionTimeout", () => {
  it("warns two minutes before the end, and not earlier", async () => {
    show({ expiresAt: START + 10 * MINUTE });
    await pass(8 * MINUTE - SECOND);
    expect(dialog()).toBeNull();
    await pass(SECOND);
    await settle();
    expect(dialog()).toHaveAccessibleName("Are you still there?");
    expect(dialog()).toHaveAccessibleDescription(
      "To keep your account safe, you will be signed out in 2 minutes.",
    );
    expect(button("Stay signed in")).toHaveFocus();
    vi.useRealTimers();
    await expectNoA11yViolations(document.body);
  });

  it("draws nothing on a server, without an end and with a text that is no date", async () => {
    expect(renderToString(<SessionTimeout expiresAt={START - 1} />)).toBe("");
    const { rerender } = show({});
    rerender(<SessionTimeout expiresAt={null} />);
    rerender(<SessionTimeout expiresAt="soon" />);
    await pass(24 * 60 * MINUTE);
    expect(dialog()).toBeNull();
  });

  it("warns at least 20 seconds before", async () => {
    show({ expiresAt: START + MINUTE, warnBefore: 5 });
    await pass(40 * SECOND);
    expect(dialog()).not.toBeNull();
  });

  it("stays with the new end that the server gives", async () => {
    const answer = later<string>();
    const onExtend = vi.fn(() => answer.promise);
    show({ expiresAt: START + 2 * MINUTE, onExtend });
    await pass(0);
    await press("Stay signed in");
    expect(button("Stay signed in")).toHaveAttribute("aria-busy", "true");
    await press("Stay signed in");
    expect(onExtend).toHaveBeenCalledTimes(1);
    answer.resolve(new Date(START + 20 * MINUTE).toISOString());
    await settle();
    expect(dialog()).toBeNull();
    await pass(18 * MINUTE);
    expect(dialog()).not.toBeNull();
  });

  it("closes when a later end comes from outside", async () => {
    render(<Owned />);
    await pass(0);
    await press("Stay signed in");
    await settle();
    expect(dialog()).toBeNull();
  });

  it("doesn't warn at once again when a session is shorter than the warning", async () => {
    show({ expiresAt: START + MINUTE, onExtend: () => Date.now() + MINUTE });
    await pass(0);
    await press("Stay signed in");
    await pass(29 * SECOND);
    expect(dialog()).toBeNull();
    await pass(2 * SECOND);
    expect(dialog()).not.toBeNull();
  });

  it("warns at once when the end becomes known late, with little left", async () => {
    const { rerender } = render(<SessionTimeout expiresAt={null} />);
    await pass(SECOND);
    expect(dialog()).toBeNull();
    rerender(<SessionTimeout expiresAt={START + 90 * SECOND} />);
    await pass(0);
    expect(dialog()).not.toBeNull();
  });

  it("extends on Escape", async () => {
    const onExtend = vi.fn(() => Date.now() + 30 * MINUTE);
    const onKeyDown = vi.fn();
    render(<SessionTimeout expiresAt={START + MINUTE} onExtend={onExtend} />);
    document.addEventListener("keydown", onKeyDown);
    await pass(0);
    fireEvent.keyDown(button("Stay signed in"), { key: "Escape" });
    await settle();
    document.removeEventListener("keydown", onKeyDown);
    expect(onExtend).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeNull();
    // A dialog under it doesn't hear of it.
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("says when the server fails, and tries again", async () => {
    const onExtend = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error("500"))
      .mockResolvedValue(START + 30 * MINUTE);
    show({ expiresAt: START + 2 * MINUTE, onExtend });
    await pass(0);
    await press("Stay signed in");
    expect(document.querySelector("[data-slot=alert]")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
    await press("Stay signed in");
    await settle();
    expect(dialog()).toBeNull();
  });

  it("shows that it is over, calls onExpire once and stays", async () => {
    const onExpire = vi.fn();
    show({ expiresAt: START + MINUTE, onExpire });
    await pass(MINUTE);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(dialog()).toHaveAccessibleName("You were signed out");
    // The button that had the focus has gone.
    expect(button("Sign in again")).toHaveFocus();
    fireEvent.keyDown(button("Sign in again"), { key: "Escape" });
    await pass(MINUTE);
    expect(dialog()).not.toBeNull();
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("leaves the warning out when the computer slept past the end", async () => {
    const onExpire = vi.fn();
    show({ expiresAt: START + 30 * MINUTE, onExpire });
    await pass(MINUTE);
    vi.setSystemTime(START + 8 * 60 * MINUTE);
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(dialog()).toHaveAccessibleName("You were signed out");
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("waits for an answer that was asked for in the last second", async () => {
    const answer = later<number>();
    const onExpire = vi.fn();
    show({ expiresAt: START + MINUTE, onExtend: () => answer.promise, onExpire });
    await pass(59 * SECOND);
    await press("Stay signed in");
    await pass(3 * SECOND);
    expect(dialog()).toHaveAccessibleName("Are you still there?");
    answer.resolve(START + 30 * MINUTE);
    await settle();
    expect(dialog()).toBeNull();
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("goes on after signing in again, also when an extension never answered", async () => {
    const onSignIn = vi.fn(async () => Date.now() + 30 * MINUTE);
    show({ expiresAt: START + MINUTE, onExtend: () => new Promise<void>(() => {}), onSignIn });
    await pass(0);
    await press("Stay signed in");
    await pass(MINUTE + 10 * SECOND);
    expect(dialog()).toHaveAccessibleName("You were signed out");
    await press("Sign in again");
    await settle();
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeNull();
  });

  it("shows a form of the app's own afterwards, which renews the session", async () => {
    show({
      expiresAt: START + MINUTE,
      expired: (renew) => (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            renew(Date.now() + 30 * MINUTE);
          }}
        >
          <input aria-label="Password" />
          <button type="submit">Sign in</button>
        </form>
      ),
    });
    await pass(MINUTE);
    expect(screen.getByLabelText("Password")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Sign in again" })).toBeNull();
    await press("Sign in");
    await settle();
    expect(dialog()).toBeNull();
  });

  it("signs out at once, and tells the other tabs", async () => {
    const here = vi.fn();
    const there = vi.fn();
    const onSignOut = vi.fn();
    show({ expiresAt: START + MINUTE, onSignOut, onExpire: here });
    render(<SessionTimeout expiresAt={START + 30 * MINUTE} onExpire={there} />);
    await pass(0);
    await press("Sign out now");
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(here).not.toHaveBeenCalled();
    expect(there).toHaveBeenCalledTimes(1);
    expect(
      screen.getAllByRole("alertdialog", { hidden: true, name: "You were signed out" }),
    ).toHaveLength(2);
  });

  it("goes away when the app takes the end away in onSignOut", async () => {
    const there = vi.fn();
    render(<SigningOut />);
    render(<SessionTimeout expiresAt={START + 30 * MINUTE} onExpire={there} title="Other tab" />);
    await pass(0);
    await press("Sign out now");
    await settle();
    expect(there).toHaveBeenCalledTimes(1);
    // Only the other tab says it.
    expect(screen.getAllByRole("alertdialog", { hidden: true })).toHaveLength(1);
  });

  it("closes the other tabs' warning, but not that of another app", async () => {
    show({ expiresAt: START + MINUTE, onExtend: () => START + 30 * MINUTE });
    render(<SessionTimeout expiresAt={START + MINUTE} title="Second tab" />);
    render(<SessionTimeout expiresAt={START + MINUTE} title="Another app" channel="other" />);
    render(<SessionTimeout expiresAt={START + MINUTE} title="Alone" channel={null} />);
    await pass(0);
    fireEvent.click(screen.getAllByText("Stay signed in")[0] as HTMLElement);
    await settle();
    expect(screen.queryByText("Are you still there?")).toBeNull();
    expect(screen.queryByText("Second tab")).toBeNull();
    expect(screen.getByText("Another app")).toBeInTheDocument();
    expect(screen.getByText("Alone")).toBeInTheDocument();
  });

  it("goes on in every tab when one is opened anew after the end", async () => {
    show({ expiresAt: START + MINUTE });
    await pass(2 * MINUTE);
    expect(dialog()).not.toBeNull();
    render(<SessionTimeout expiresAt={START + 60 * MINUTE} />);
    await settle();
    expect(dialog()).toBeNull();
  });

  it("counts from the last sign of life without an end from the server", async () => {
    show({ idle: 10 });
    await pass(5 * MINUTE);
    fireEvent.keyDown(document.body, { key: "a" });
    await pass(7 * MINUTE);
    expect(dialog()).toBeNull();
    await pass(MINUTE + SECOND);
    expect(dialog()).toHaveAccessibleDescription(/2 minutes/);
    // Moving the mouse isn't an answer.
    fireEvent.pointerDown(document.body);
    await pass(SECOND);
    expect(dialog()).not.toBeNull();
    await press("Stay signed in");
    await settle();
    expect(dialog()).toBeNull();
    fireEvent.keyDown(document.body, { key: "a" });
    await pass(8 * MINUTE + SECOND);
    expect(dialog()).not.toBeNull();
    await pass(2 * MINUTE);
    expect(dialog()).toHaveAccessibleName("You were signed out");
  });

  it("takes an idle time of 0 for none", async () => {
    show({ idle: 0 });
    await pass(60 * MINUTE);
    expect(dialog()).toBeNull();
  });

  it("keeps the focus in the window when nothing in it can take it afterwards", async () => {
    show({ expiresAt: START + MINUTE, expired: <p>Ask the desk for a new code.</p> });
    await pass(MINUTE);
    expect(dialog()).toHaveTextContent("Ask the desk");
    expect(dialog()).toHaveFocus();
  });

  it("ends at whichever comes first", async () => {
    show({ idle: 60, expiresAt: START + 10 * MINUTE });
    await pass(10 * MINUTE);
    expect(dialog()).toHaveAccessibleName("You were signed out");
  });

  it("says the minutes, then every 20 seconds, the last one at once", async () => {
    show({ expiresAt: START + 3 * MINUTE, warnBefore: 180 });
    await pass(SECOND);
    // The ring has one too.
    const polite = () => document.querySelector('[role="alertdialog"] > [role="status"]');
    const atOnce = () => document.querySelector('[data-slot="announcer"][role="alert"]');
    // The window has just been read out.
    expect(polite()).toHaveTextContent("");
    const heard: string[] = [];
    for (let second = 1; second < 179; second++) {
      await pass(SECOND);
      const now = atOnce()?.textContent || polite()?.textContent;
      if (now && heard.at(-1) !== now) heard.push(now);
    }
    expect(heard).toEqual(
      ["2 minutes", "1 minute", "40 seconds", "20 seconds"].map(
        (time) => `${time} left before you are signed out`,
      ),
    );
    await passTime(500);
    expect(atOnce()).toHaveTextContent("");
    await passTime(SECOND);
    expect(atOnce()).toHaveTextContent("You were signed out");
  });

  it("says it in the tab's title while the tab is hidden", async () => {
    document.title = "Invoices";
    const visible = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const turn = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));
    show({ expiresAt: START + 10 * MINUTE });
    turn();
    expect(document.title).toBe("Invoices");
    await pass(8 * MINUTE);
    expect(document.title).toBe("Signing out soon");
    await pass(2 * MINUTE);
    expect(document.title).toBe("You were signed out");
    visible.mockReturnValue("visible");
    turn();
    expect(document.title).toBe("Invoices");
    visible.mockRestore();
  });

  it("takes other words, a function of the time, and no ring", async () => {
    show({
      expiresAt: START + MINUTE,
      locale: "de",
      timer: "text",
      title: "Noch da?",
      description: (time) => `Abmeldung in ${time}.`,
      labels: { extend: "Angemeldet bleiben" },
    });
    await pass(0);
    expect(dialog()).toHaveAccessibleDescription("Abmeldung in 1 Minute.");
    expect(button("Angemeldet bleiben")).toBeInTheDocument();
    // No way to sign out was given.
    expect(screen.queryByRole("button", { name: "Sign out now" })).toBeNull();
    expect(document.querySelector("[data-slot=circular-progress]")).toBeNull();
  });
});
