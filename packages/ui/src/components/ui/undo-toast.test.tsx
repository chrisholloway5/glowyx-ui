import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Toaster, toast } from "./toast.js";
import {
  toastUndo,
  type UndoToastHandle,
  type UndoToastOptions,
  type UseUndoableOptions,
  useUndoable,
} from "./undo-toast.js";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  act(() => toast.dismiss());
  vi.useRealTimers();
});

const calls: string[] = [];
beforeEach(() => {
  calls.length = 0;
});

function show(name: string, options: Partial<UndoToastOptions> = {}): UndoToastHandle {
  let handle: UndoToastHandle | undefined;
  act(() => {
    handle = toastUndo({
      title: `${name} archived`,
      onUndo: () => calls.push(`undo ${name}`),
      onCommit: ({ keepalive }) => calls.push(`commit ${name}${keepalive ? " late" : ""}`),
      ...options,
    });
  });
  if (!handle) throw new Error("No toast");
  return handle;
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const undoButton = () => screen.findByRole("button", { name: "Undo" });
const toasts = () => document.querySelectorAll("[data-slot=toast]:not([data-ending-style])");

describe("toastUndo", () => {
  it("commits when its time is over, and not before", async () => {
    render(<Toaster />);
    const { undo, commit } = show("A");
    await screen.findByText("A archived");
    pass(7800);
    expect(calls).toEqual([]);
    pass(300);
    expect(calls).toEqual(["commit A"]);
    act(() => {
      undo();
      commit();
    });
    expect(calls).toEqual(["commit A"]);
  });

  it("undoes once, and says so in the same toast for a moment", async () => {
    render(<Toaster />);
    show("A");
    const button = await undoButton();
    act(() => {
      button.click();
      button.click();
    });
    expect(calls).toEqual(["undo A"]);
    expect(screen.getByText("Restored")).toBeInTheDocument();
    expect(toasts()).toHaveLength(1);
    pass(2100);
    await waitFor(() => expect(screen.queryByText("Restored")).toBeNull());
    expect(calls).toEqual(["undo A"]);
  });

  it("commits when it is closed, or told to", async () => {
    render(<Toaster />);
    show("A");
    fireEvent.click(await screen.findByLabelText("Close"));
    expect(calls).toEqual(["commit A"]);
    const { commit } = show("B");
    act(() => commit());
    expect(calls).toEqual(["commit A", "commit B"]);
    await waitFor(() => expect(toasts()).toHaveLength(0));
  });

  it("waits until it is closed with a timeout of 0", async () => {
    render(<Toaster />);
    show("A", { timeout: 0 });
    await screen.findByText("A archived");
    pass(600_000);
    expect(calls).toEqual([]);
  });

  it("stands still while the focus is on it", async () => {
    render(<Toaster />);
    show("A");
    await undoButton();
    fireEvent.keyDown(window, { key: "F6" });
    pass(60_000);
    expect(calls).toEqual([]);
  });

  it("says that it can be undone, and passes axe", async () => {
    render(<Toaster />);
    show("A");
    expect(
      await screen.findByRole("dialog", { name: /^A archived\s*Undo available$/ }),
    ).toBeInTheDocument();
    await expectNoA11yViolations(document.body);
  });

  it("joins a group, starts its time anew, and undoes the last one first", async () => {
    render(<Toaster />);
    const title = (count: number) => `${count} archived`;
    show("A", { group: "archive", title });
    pass(6000);
    show("B", { group: "archive", title });
    show("C", { group: "archive", title });
    expect(await screen.findByText("3 archived")).toBeInTheDocument();
    expect(toasts()).toHaveLength(1);
    pass(6000);
    expect(calls).toEqual([]);
    fireEvent.click(await undoButton());
    expect(calls).toEqual(["undo C", "undo B", "undo A"]);
    // The next one begins a group of its own.
    show("D", { group: "archive", title });
    expect(await screen.findByText("1 archived")).toBeInTheDocument();
  });

  it("keeps the calls of two toasts apart", async () => {
    render(<Toaster />);
    const first = show("A");
    show("B");
    act(() => first.undo());
    pass(8100);
    expect(calls).toEqual(["undo A", "commit B"]);
  });

  it("commits one that the limit has hidden at its own time", async () => {
    render(<Toaster limit={1} />);
    show("A");
    pass(3000);
    act(() => {
      toast("Newer", { timeout: 0 });
    });
    pass(4000);
    expect(calls).toEqual([]);
    pass(1200);
    expect(calls).toEqual(["commit A"]);
  });

  it("commits what waits when the page is left, once", async () => {
    render(<Toaster />);
    show("A");
    show("B");
    await screen.findByText("B archived");
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(calls).toEqual(["commit A late", "commit B late"]);
    await waitFor(() => expect(toasts()).toHaveLength(0));
  });

  it("survives a change of layout", async () => {
    const { unmount } = render(<Toaster />);
    show("A");
    await screen.findByText("A archived");
    unmount();
    expect(calls).toEqual([]);
    render(<Toaster />);
    fireEvent.click(await undoButton());
    expect(calls).toEqual(["undo A"]);
  });

  it("answers to Ctrl+Z when it is told to, but not in a text field", async () => {
    render(
      <>
        <input aria-label="Name" />
        <Toaster limit={5} />
      </>,
    );
    show("A", { shortcut: true });
    show("B", { shortcut: true });
    show("C");
    await screen.findByText("C archived");
    const press = (target: Element) =>
      act(() => {
        fireEvent.keyDown(target, { key: "z", code: "KeyZ", ctrlKey: true });
      });
    press(screen.getByLabelText("Name"));
    expect(calls).toEqual([]);
    press(document.body);
    expect(calls).toEqual(["undo B"]);
    press(document.body);
    expect(calls).toEqual(["undo B", "undo A"]);
    press(document.body);
    expect(calls).toHaveLength(2);
  });

  it("waits for a promise, and says when undoing fails", async () => {
    let fail: (error: Error) => void = () => {};
    render(<Toaster />);
    show("A", {
      onUndo: () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    });
    fireEvent.click(await undoButton());
    expect(await screen.findByText("Undoing…")).toBeInTheDocument();
    await act(async () => fail(new Error("The server didn't answer.")));
    expect(
      await screen.findByRole("alertdialog", { name: "This couldn't be undone" }),
    ).toHaveTextContent("The server didn't answer.");
  });

  it("takes its words from labels", async () => {
    render(<Toaster />);
    show("A", { labels: { undo: "Annuler", restored: "Rétabli" } });
    fireEvent.click(await screen.findByRole("button", { name: "Annuler" }));
    expect(await screen.findByText("Rétabli")).toBeInTheDocument();
  });
});

type Save = UseUndoableOptions<string>["commit"];

function Mail({ save, group }: { save: Save; group?: string }) {
  const [mails, setMails] = useState(["A", "B", "C"]);
  const { run, pending } = useUndoable<string>({
    apply: (mail) => setMails((all) => all.filter((other) => other !== mail)),
    revert: (mail) => setMails((all) => [...all, mail].sort()),
    commit: save,
    group,
  });
  return (
    <>
      <output>
        {mails.join()} waiting: {pending.join()}
      </output>
      {mails.map((mail) => (
        <button key={mail} type="button" onClick={() => run(mail, `${mail} archived`)}>
          Archive {mail}
        </button>
      ))}
    </>
  );
}

const archive = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name: `Archive ${name}` }));

describe("useUndoable", () => {
  const output = () => document.querySelector("output");

  it("applies at once, commits later, and takes back", async () => {
    const save = vi.fn();
    render(
      <>
        <Mail save={save} />
        <Toaster />
      </>,
    );
    archive("A");
    expect(output()).toHaveTextContent("B,C waiting: A");
    expect(save).not.toHaveBeenCalled();
    pass(8100);
    expect(save).toHaveBeenCalledExactlyOnceWith("A", { keepalive: false });
    expect(output()).toHaveTextContent(/^B,C waiting:$/);
    archive("B");
    fireEvent.click(await undoButton());
    expect(output()).toHaveTextContent(/^B,C waiting:$/);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("takes back what the server refuses, in one toast that tries again", async () => {
    let works = false;
    const save = vi.fn(async () => {
      if (!works) throw new Error("The server didn't answer.");
    });
    render(
      <>
        <Mail save={save} group="archive" />
        <Toaster />
      </>,
    );
    archive("A");
    archive("B");
    expect(output()).toHaveTextContent("C waiting: A,B");
    pass(8100);
    const failed = await screen.findByRole("alertdialog", {
      name: "2 changes couldn't be saved",
    });
    expect(failed).toHaveTextContent("The server didn't answer.");
    expect(output()).toHaveTextContent(/^A,B,C waiting:$/);
    works = true;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });
    expect(save).toHaveBeenCalledTimes(4);
    expect(output()).toHaveTextContent(/^C waiting:$/);
  });

  it("still shares one toast when a second try fails at once", async () => {
    const save = vi.fn(() => {
      throw new Error("No connection.");
    });
    render(
      <>
        <Mail save={save} />
        <Toaster limit={5} />
      </>,
    );
    archive("A");
    pass(8100);
    await screen.findByRole("alertdialog", { name: "The change couldn't be saved" });
    act(() => screen.getByRole("button", { name: "Try again" }).click());
    archive("B");
    pass(8100);
    expect(
      await screen.findByRole("alertdialog", { name: "2 changes couldn't be saved" }),
    ).toBeInTheDocument();
  });

  it("goes on when the component has gone", async () => {
    const save = vi.fn();
    const { rerender } = render(
      <>
        <Mail save={save} />
        <Toaster />
      </>,
    );
    archive("A");
    rerender(
      <>
        {null}
        <Toaster />
      </>,
    );
    pass(8100);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
