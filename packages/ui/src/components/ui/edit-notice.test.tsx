import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  EditConflictDialog,
  type EditConflictDialogProps,
  type EditConflictField,
  EditNotice,
  type EditNoticeProps,
} from "./edit-notice.js";

const ana = { id: "1", name: "Ana Silva" };
const ben = { id: "2", name: "Ben Okoro" };
const cleo = { id: "3", name: "Cleo Diaz" };
const dora = { id: "4", name: "Dora Lind" };

const notice = () => document.querySelector("[data-slot=edit-notice]") as HTMLElement;
const text = () => document.querySelector("[data-slot=edit-notice-text]")?.textContent ?? null;
const button = (name: string) => screen.getByRole("button", { name });

function Answered() {
  const [status, setStatus] = useState<"changed" | null>("changed");
  return <EditNotice status={status} onReload={() => setStatus(null)} />;
}

function Taken() {
  const [status, setStatus] = useState<"locked" | null>("locked");
  return <EditNotice status={status} people={[ana]} onTakeOver={() => setStatus(null)} />;
}

const fields: EditConflictField[] = [
  { name: "title", label: "Title", base: "Plan", mine: "Summer plan", theirs: "Plan 2027" },
  { name: "price", label: "Price", base: 10, mine: 12, theirs: 14, render: (v) => `${v} euros` },
  { name: "note", label: "Note", base: "", mine: "Call first", theirs: "" },
  { name: "tags", label: "Tags", base: ["a"], mine: ["a"], theirs: ["a", "b"] },
  { name: "place", label: "Place", base: "A", mine: "B", theirs: "B" },
  { name: "owner", label: "Owner", base: "Ana", mine: "Ana", theirs: "Ana" },
];

const dialog = () => screen.getByRole("dialog");
const group = (name: string) => within(dialog()).getByRole("radiogroup", { name });
const pick = (user: ReturnType<typeof userEvent.setup>, name: string, side: string) =>
  user.click(within(group(name)).getByRole("radio", { name: side }));
const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(within(dialog()).getByRole("button", { name: "Save" }));

function setupDialog(props: Partial<EditConflictDialogProps> = {}) {
  const user = userEvent.setup();
  render(<EditConflictDialog fields={fields} defaultOpen theirName="Ana" {...props} />);
  return user;
}

describe("EditConflictDialog", () => {
  it("asks only about fields that both changed, and counts the others", () => {
    setupDialog();
    expect(dialog()).toHaveAccessibleName("Choose what to keep");
    expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    const title = within(group("Title")).getAllByRole("radio");
    expect(title.map((one) => one.getAttribute("aria-checked"))).toEqual(["false", "false"]);
    expect(
      within(group("Title")).getByRole("radio", { name: "Yours" }),
    ).toHaveAccessibleDescription("Summer plan");
    expect(
      within(group("Price")).getByRole("radio", { name: "Ana’s" }),
    ).toHaveAccessibleDescription("14 euros");
    expect(dialog()).toHaveTextContent("3 other changes fit in, and are kept.");
  });

  it("says which choice is missing, and goes there", async () => {
    const onResolve = vi.fn();
    const user = setupDialog({ onResolve });
    await pick(user, "Title", "Yours");
    await save(user);
    expect(onResolve).not.toHaveBeenCalled();
    expect(dialog()).toHaveTextContent("Still to choose: Price");
    const first = within(group("Price")).getByRole("radio", { name: "Yours" });
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute("aria-invalid", "true");
    await waitFor(() =>
      expect(within(dialog()).getByRole("alert")).toHaveTextContent("Still to choose: Price"),
    );
    await user.click(first);
    expect(first).not.toHaveAttribute("aria-invalid");
    expect(document.querySelector("[data-slot=edit-conflict-missing]")).toBeNull();
  });

  it("hands over a value for every field, and closes", async () => {
    const onResolve = vi.fn();
    const user = setupDialog({ onResolve });
    await pick(user, "Title", "Yours");
    await pick(user, "Price", "Ana’s");
    await save(user);
    expect(onResolve).toHaveBeenCalledWith({
      title: "Summer plan",
      price: 14,
      note: "Call first",
      tags: ["a", "b"],
      place: "B",
      owner: "Ana",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays open while it saves, and when that fails", async () => {
    let fail: (error: Error) => void = () => {};
    const onOpenChange = vi.fn();
    const user = setupDialog({
      onOpenChange,
      defaultValue: { title: "mine", price: "mine" },
      onResolve: () => new Promise((_, reject) => (fail = reject)),
    });
    await save(user);
    await user.keyboard("{Escape}");
    expect(dialog()).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => fail(new Error("Somebody was faster.")));
    expect(await within(dialog()).findByText("Somebody was faster.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("has words of its own when it can't be saved and gives no reason", async () => {
    const user = setupDialog({
      defaultValue: { title: "mine", price: "mine" },
      onResolve: () => Promise.reject(),
    });
    await save(user);
    expect(await within(dialog()).findByText("That didn’t work. Try again.")).toBeInTheDocument();
  });

  it("can be held by the app", async () => {
    const onValueChange = vi.fn();
    const user = setupDialog({ value: { title: "theirs" }, onValueChange });
    await pick(user, "Price", "Yours");
    expect(onValueChange).toHaveBeenCalledWith({ title: "theirs", price: "mine" });
    expect(within(group("Title")).getByRole("radio", { name: "Ana’s" })).toBeChecked();
    expect(within(group("Price")).getByRole("radio", { name: "Yours" })).not.toBeChecked();
  });

  it("shows an empty value as a word", () => {
    setupDialog({
      theirName: undefined,
      fields: [{ name: "note", label: "Note", base: "a", mine: "b", theirs: " " }],
    });
    expect(
      within(group("Note")).getByRole("radio", { name: "Theirs" }),
    ).toHaveAccessibleDescription("Empty");
    expect(dialog()).not.toHaveTextContent("kept");
  });

  it("saves right away when nothing collides", async () => {
    const onResolve = vi.fn();
    const user = setupDialog({ onResolve, fields: fields.slice(2) });
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(dialog()).toHaveAccessibleDescription(/fit together/);
    await save(user);
    expect(onResolve).toHaveBeenCalledTimes(1);
  });

  it("opens from its button, and starts anew each time", async () => {
    const user = userEvent.setup();
    render(
      <EditConflictDialog fields={fields}>
        <button type="button">Compare</button>
      </EditConflictDialog>,
    );
    await user.click(button("Compare"));
    await pick(user, "Title", "Yours");
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(button("Compare"));
    expect(within(group("Title")).getByRole("radio", { name: "Yours" })).not.toBeChecked();
  });

  it("doesn't send a form around it", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <EditConflictDialog fields={fields.slice(2)} defaultOpen />
      </form>,
    );
    await save(user);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("has no accessibility violations", async () => {
    setupDialog();
    await expectNoA11yViolations(document.body);
  });
});

describe("EditNotice", () => {
  beforeEach(() => {
    // Not requestAnimationFrame: Base UI keeps one for all of its parts, and would wait for it for ever.
    // Nor does the clock go on by itself, or a slow computer would see a second pass that it shouldn't.
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
    });
    // Testing Library waits for a timer after each press, and moves only a clock that is called jest.
    vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  /** Presses a button, and lets what it calls come to its end. */
  const press = async (user: ReturnType<typeof setup>, target: HTMLElement) => {
    await user.click(target);
    await wait(0);
  };

  it.each([
    ["viewing", "Ana Silva is looking at this too"],
    ["editing", "Ana Silva is editing this"],
    ["locked", "Ana Silva is editing this, so you can only read it"],
    ["changed", "Ana Silva saved a newer version"],
    ["deleted", "Ana Silva deleted this"],
  ] as const)("says what is going on: %s", (status, words) => {
    render(<EditNotice status={status} people={[ana]} />);
    expect(text()).toBe(words);
    expect(notice()).toHaveAttribute("data-status", status);
  });

  it("names two or three people, and counts more", () => {
    const { rerender } = render(<EditNotice status="viewing" people={[ana, ben]} />);
    expect(text()).toBe("Ana Silva and Ben Okoro are looking at this too");
    rerender(<EditNotice key="3" status="viewing" people={[ana, ben, cleo]} />);
    expect(text()).toBe("Ana Silva, Ben Okoro and Cleo Diaz are looking at this too");
    rerender(<EditNotice key="4" status="viewing" people={[ana, ben, cleo, dora]} />);
    expect(text()).toBe("Ana Silva, Ben Okoro and 2 others are looking at this too");
    expect(document.querySelectorAll("[data-slot=avatar]")).toHaveLength(3);
    rerender(<EditNotice key="0" status="viewing" />);
    expect(text()).toBe("Somebody is looking at this too");
    rerender(<EditNotice key="nameless" status="deleted" people={[{ id: "x", name: "" }]} />);
    expect(text()).toBe("Somebody deleted this");
  });

  it("says since when", () => {
    const now = Date.parse("2026-12-24T12:00:00Z");
    vi.setSystemTime(now);
    const five = "2026-12-24T11:55:00Z";
    const { rerender } = render(
      <EditNotice status="editing" people={[ana]} since={five} now={now} locale="en" />,
    );
    expect(text()).toBe("Ana Silva is editing this · started 5 minutes ago");
    rerender(
      <EditNotice key="b" status="changed" people={[ana]} since={five} now={now} locale="en" />,
    );
    expect(text()).toBe("Ana Silva saved a newer version · 5 minutes ago");
  });

  it("shows nothing for null, and stays for screen readers out of the way", () => {
    render(<EditNotice status={null} className="mt-4" />);
    expect(text()).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(notice()).toHaveClass("absolute");
    expect(notice()).not.toHaveClass("mt-4");
  });

  it("doesn't draw a status that flips within a second", async () => {
    const { rerender } = render(<EditNotice status="editing" people={[ana]} />);
    rerender(<EditNotice status={null} />);
    await wait(700);
    expect(text()).toBe("Ana Silva is editing this");
    rerender(<EditNotice status="editing" people={[ana]} />);
    await wait(2000);
    expect(text()).toBe("Ana Silva is editing this");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<EditNotice status="changed" people={[ana]} />);
    await wait(700);
    expect(text()).toBe("Ana Silva is editing this");
    await wait(400);
    expect(text()).toBe("Ana Silva saved a newer version");
  });

  it("draws and says locked and deleted at once", async () => {
    const { rerender } = render(<EditNotice status="editing" people={[ana]} />);
    rerender(<EditNotice status="locked" people={[ana]} />);
    expect(text()).toContain("only read it");
    await wait(0);
    expect(screen.getByRole("alert")).toHaveTextContent("only read it");
    rerender(<EditNotice status="deleted" people={[ana]} />);
    expect(text()).toBe("Ana Silva deleted this");
  });

  it("says a change once and politely, and not what the page begins with", async () => {
    const { rerender } = render(<EditNotice status="viewing" people={[ana]} />);
    const status = screen.getByRole("status");
    await wait(500);
    expect(status).toBeEmptyDOMElement();
    rerender(<EditNotice status="changed" people={[ana]} />);
    await wait(1000);
    await wait(200);
    expect(status).toHaveTextContent("Ana Silva saved a newer version");
    await wait(6000);
    rerender(<EditNotice status="changed" people={[ana]} />);
    await wait(2000);
    expect(status).toBeEmptyDOMElement();
    expect(notice()).not.toHaveFocus();
  });

  it("shows only the actions that have a handler, and those of the status", () => {
    const none = () => {};
    const all: Partial<EditNoticeProps> = {
      onRequest: none,
      onTakeOver: none,
      onReload: none,
      onCompare: none,
      onKeep: none,
      onCopy: none,
    };
    const names = () => screen.queryAllByRole("button").map((one) => one.textContent);
    const { rerender } = render(<EditNotice status="editing" {...all} />);
    expect(names()).toEqual([]);
    rerender(<EditNotice key="b" status="locked" {...all} />);
    expect(names()).toEqual(["Ask for it", "Take over"]);
    rerender(<EditNotice key="c" status="changed" {...all} />);
    expect(names()).toEqual(["Load new version", "Compare", "Keep mine"]);
    rerender(<EditNotice key="d" status="deleted" {...all} />);
    expect(names()).toEqual(["Copy my work"]);
    rerender(<EditNotice key="e" status="changed" onCompare={none} />);
    expect(names()).toEqual(["Compare"]);
    rerender(<EditNotice key="f" status="changed" />);
    expect(document.querySelector("[data-slot=edit-notice-actions]")).toBeNull();
  });

  it("asks before it takes over", async () => {
    const onTakeOver = vi.fn();
    const user = setup();
    render(<EditNotice status="locked" people={[ana]} onTakeOver={onTakeOver} />);
    await press(user, button("Take over"));
    const question = screen.getByRole("alertdialog", {
      name: "Take over from Ana Silva?",
    });
    expect(onTakeOver).not.toHaveBeenCalled();
    await press(user, within(question).getByRole("button", { name: "Take over" }));
    expect(onTakeOver).toHaveBeenCalledTimes(1);
  });

  it("goes at once when somebody has taken over", async () => {
    const user = setup();
    render(<Taken />);
    await press(user, button("Take over"));
    const question = screen.getByRole("alertdialog");
    await press(user, within(question).getByRole("button", { name: "Take over" }));
    expect(text()).toBeNull();
  });

  it("asks once, and says that it did", async () => {
    const onRequest = vi.fn();
    const user = setup();
    render(<EditNotice status="locked" people={[ana]} onRequest={onRequest} />);
    await press(user, button("Ask for it"));
    expect(button("Asked")).toHaveFocus();
    await press(user, button("Asked"));
    expect(onRequest).toHaveBeenCalledTimes(1);
    await wait(200);
    expect(screen.getByRole("status")).toHaveTextContent("Asked");
  });

  it("loads while a promise is on its way, and says what went wrong", async () => {
    let fail: (error: Error) => void = () => {};
    const user = setup();
    render(
      <EditNotice
        status="changed"
        onReload={() => new Promise((_, reject) => (fail = reject))}
        onKeep={() => {}}
      />,
    );
    await press(user, button("Load new version"));
    expect(button("Load new version")).toHaveAttribute("aria-busy", "true");
    expect(button("Keep mine")).toHaveAttribute("aria-disabled", "true");
    await act(async () => fail(new Error("You are offline.")));
    expect(text()).toContain("You are offline.");
    expect(button("Load new version")).not.toHaveAttribute("aria-busy");
    await wait(0);
    expect(screen.getByRole("alert")).toHaveTextContent("You are offline.");
  });

  it("goes at once after an answer, and keeps the focus in its place", async () => {
    const user = setup();
    render(<Answered />);
    await press(user, button("Load new version"));
    expect(text()).toBeNull();
    expect(notice()).toHaveFocus();
  });

  it("never touches what is typed when a newer version is there", async () => {
    const page = (status: "changed" | null) => (
      <>
        <EditNotice status={status} onReload={() => {}} />
        <input aria-label="Title" />
      </>
    );
    const user = setup();
    const { rerender } = render(page(null));
    await user.type(screen.getByRole("textbox"), "Summer pl");
    rerender(page("changed"));
    await wait(1500);
    expect(button("Load new version")).toBeInTheDocument();
    await user.keyboard("an");
    expect(screen.getByRole("textbox")).toHaveValue("Summer plan");
  });

  it("takes other words, props, a ref and another element", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <EditNotice
        ref={ref}
        status="locked"
        people={[ana]}
        onRequest={() => {}}
        labels={{ locked: (who) => `${who} écrit ici`, request: "Demander" }}
        className="mt-4"
        render={<section aria-label="Notice" />}
      />,
    );
    expect(text()).toBe("Ana Silva écrit ici");
    expect(button("Demander")).toBeInTheDocument();
    expect(ref.current).toBe(screen.getByRole("region", { name: "Notice" }));
    expect(ref.current).toHaveClass("mt-4");
  });

  it("is in the server's HTML", () => {
    expect(renderToString(<EditNotice status="locked" people={[ana]} />)).toContain("only read it");
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(
      <EditNotice
        status="changed"
        people={[ana]}
        since={Date.now()}
        onReload={() => {}}
        onKeep={() => {}}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
