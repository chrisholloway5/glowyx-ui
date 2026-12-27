import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AccessEntry, AccessListLabels } from "../../lib/access-list-rules.js";
import { AccessList, type AccessListProps } from "./access-list.js";
import { Field, FieldLabel } from "./field.js";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
  { id: "own", label: "Owner" },
];
const entries: AccessEntry[] = [
  { id: "ana", kind: "person", name: "Ana Silva", right: "own" },
  { id: "ben", kind: "person", name: "Ben Okoro", right: "view", until: "2027-05-03" },
  { id: "lea", kind: "guest", name: "Lea Novak", right: "own", pending: true },
  {
    id: "mkt",
    kind: "group",
    name: "Marketing",
    right: "view",
    inherited: { from: "Company", href: "/company" },
  },
];

const list = (props: Partial<AccessListProps> = {}) => (
  <AccessList
    entries={entries}
    rights={rights}
    owner="own"
    locale="en-US"
    onRightChange={() => {}}
    {...props}
  />
);
const select = (name: string) => screen.getByRole("combobox", { name: `Right of ${name}` });
const choose = async (name: string, right: string) => {
  await userEvent.click(select(name));
  await userEvent.click(await screen.findByRole("option", { name: right }));
};

function Removing() {
  const [shown, setShown] = useState(entries.slice(0, 3));
  return (
    <AccessList
      entries={shown}
      rights={rights}
      onRightChange={() => {}}
      onRemove={(id) => setShown((all) => all.filter((entry) => entry.id !== id))}
    />
  );
}

function Own() {
  const [shown, setShown] = useState(entries.slice(0, 3));
  return (
    <AccessList
      entries={shown}
      rights={rights}
      self="ben"
      onRightChange={() => {}}
      onRemove={(id) => setShown((all) => all.filter((entry) => entry.id !== id))}
    />
  );
}

describe("AccessList", () => {
  it("lists people with a select named after them, inherited ones as text", () => {
    render(list());
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(select("Ben Okoro")).toHaveTextContent("Can view");
    expect(screen.getByText("until May 3, 2027")).toBeInTheDocument();
    expect(screen.getByText("Guest")).toBeInTheDocument();
    expect(screen.getByText("Invited")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Right of Marketing" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Company" })).toHaveAttribute("href", "/company");
  });

  it("draws no link to an address that runs a script, and keeps its words", () => {
    const [, , , group] = entries as [AccessEntry, AccessEntry, AccessEntry, AccessEntry];
    const inherited = { from: "Company", href: " java\tscript:alert(1)" };
    render(list({ entries: [{ ...group, inherited }] }));
    expect(document.querySelector("a")).toBeNull();
    expect(screen.getByText("Company")).toBeInTheDocument();
  });

  it("shows of each what it is, and offers each right with its hint", async () => {
    const rows: AccessEntry[] = [
      {
        id: "ana",
        kind: "person",
        name: "Ana Silva",
        right: "own",
        detail: "ana@x",
        until: "2027-05-03",
      },
      { id: "ben", kind: "person", name: "Ben Okoro", right: "gone", pending: true },
      { id: "mkt", kind: "group", name: "Marketing", right: "view" },
    ];
    render(
      list({
        entries: rows,
        self: "ana",
        owner: "own",
        rights: [...rights.slice(0, 2), { id: "own", label: "Owner", hint: "Also who gets in" }],
      }),
    );
    const [ana, ben, group] = screen.getAllByRole("listitem") as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    expect(ana).toHaveTextContent("Ana Silva(you)");
    expect(ana).toHaveTextContent("ana@x, until May 3, 2027");
    expect(ana).not.toHaveTextContent("Group");
    expect(ana).not.toHaveAttribute("data-pending");
    expect(ana).not.toHaveAttribute("aria-busy");
    expect(ben).toHaveAttribute("data-pending", "");
    expect(ben).not.toHaveTextContent("(you)");
    expect(ben).not.toHaveTextContent(",");
    expect(select("Ben Okoro")).toHaveTextContent("gone");
    expect(group).toHaveTextContent("Group");
    expect(group.querySelector("[data-slot=access-list-icon]")).not.toBeNull();
    expect(ana.querySelector("[data-slot=avatar]")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(select("Ana Silva"));
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Can view",
      "Can edit",
      "OwnerAlso who gets in",
    ]);
    expect(options[2]).not.toHaveAttribute("aria-disabled", "true");
  });

  it("marks only the row that waits as busy", async () => {
    render(list({ onRightChange: () => new Promise(() => {}) }));
    await choose("Ben Okoro", "Can edit");
    const busy = screen.getAllByRole("listitem").filter((row) => row.getAttribute("aria-busy"));
    expect(busy).toHaveLength(1);
    expect(busy[0]).toHaveTextContent("Ben Okoro");
  });

  it("says a change, and a refused one goes back with words in its row", async () => {
    let fail = false;
    const onRightChange = vi.fn(async () => {
      if (fail) throw new Error("Only owners can do that");
    });
    render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    expect(onRightChange).toHaveBeenCalledWith("ben", "edit");
    expect(select("Ben Okoro")).toHaveTextContent("Can edit");
    await waitFor(() =>
      expect(screen.getByText("Ben Okoro now has: Can edit")).toBeInTheDocument(),
    );
    fail = true;
    await choose("Ben Okoro", "Owner");
    expect(await screen.findByRole("alert")).toHaveTextContent("Only owners can do that");
    expect(select("Ben Okoro")).toHaveTextContent("Can view");
  });

  it("shows what the app says once it has moved on, and nothing that was not asked", async () => {
    const onRightChange = vi.fn(async () => {});
    const { rerender } = render(list({ onRightChange }));
    await choose("Ben Okoro", "Can view");
    expect(onRightChange).not.toHaveBeenCalled();
    await choose("Ben Okoro", "Can edit");
    const ben = () => select("Ben Okoro").closest("li");
    await waitFor(() => expect(ben()).not.toHaveAttribute("aria-busy"));
    rerender(
      list({
        onRightChange,
        entries: entries.map((entry) => (entry.id === "ben" ? { ...entry, right: "own" } : entry)),
      }),
    );
    expect(select("Ben Okoro")).toHaveTextContent("Owner");
  });

  it("takes an old refusal away at the next try, and has words for one without", async () => {
    let answer: Promise<void> = Promise.reject();
    answer.catch(() => {});
    render(list({ onRightChange: () => answer }));
    await choose("Ben Okoro", "Can edit");
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work");
    answer = new Promise(() => {});
    await choose("Ben Okoro", "Can edit");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says a removal, keeps what was chosen while it runs, and nothing of an answer outdated", async () => {
    const answers: (() => void)[] = [];
    const wait = () =>
      new Promise<void>((done) => {
        answers.push(done);
      });
    render(list({ onRightChange: wait, onRemove: wait }));
    await choose("Ben Okoro", "Can edit");
    await userEvent.click(screen.getByRole("button", { name: "Remove Ben Okoro" }));
    expect(select("Ben Okoro")).toHaveTextContent("Can edit");
    await act(async () => answers[0]?.());
    await new Promise((done) => setTimeout(done, 700));
    expect(screen.queryByText("Ben Okoro now has: Can edit")).not.toBeInTheDocument();
    await act(async () => answers[1]?.());
    await waitFor(() => expect(screen.getByText("Ben Okoro was removed")).toBeInTheDocument());
  });

  it("says that nobody has access, only then", () => {
    const { rerender } = render(list());
    expect(screen.queryByText("Nobody has access yet")).not.toBeInTheDocument();
    rerender(list({ entries: [] }));
    expect(screen.getByText("Nobody has access yet")).toBeInTheDocument();
  });

  it("has no button to remove without onRemove, no hint for an owner read only, and plain sources", () => {
    const { rerender } = render(
      list({
        entries: [
          { id: "a", kind: "person", name: "Ana Silva", right: "own", detail: "ana@x" },
          { id: "m", kind: "group", name: "All", right: "view", inherited: { from: "Company" } },
        ],
      }),
    );
    expect(screen.queryByRole("button", { name: /^Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Company")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[0]).not.toHaveTextContent(",");
    expect(screen.getByText("Make somebody else an owner first")).toBeInTheDocument();
    rerender(list({ readOnly: true }));
    expect(screen.queryByText("Make somebody else an owner first")).not.toBeInTheDocument();
  });

  it("lets the later of two quick changes win", async () => {
    const answers: { done: () => void; fail: () => void }[] = [];
    const onRightChange = () =>
      new Promise<void>((done, fail) => {
        answers.push({ done, fail: () => fail(new Error("late")) });
      });
    render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    await choose("Ben Okoro", "Owner");
    await act(async () => answers[0]?.fail());
    expect(select("Ben Okoro")).toHaveTextContent("Owner");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => answers[1]?.done());
    expect(select("Ben Okoro")).toHaveTextContent("Owner");
  });

  it("keeps the last owner, counted over people who are in", async () => {
    const onRemove = vi.fn();
    const { rerender } = render(list({ onRemove }));
    const remove = screen.getByRole("button", { name: "Remove Ana Silva" });
    expect(remove).toHaveAttribute("aria-disabled", "true");
    expect(remove).toHaveAccessibleDescription("Make somebody else an owner first");
    await userEvent.click(remove);
    expect(onRemove).not.toHaveBeenCalled();
    await userEvent.click(select("Ana Silva"));
    expect(await screen.findByRole("option", { name: "Can view" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.keyboard("{Escape}");
    rerender(
      list({
        onRemove,
        entries: [...entries, { id: "o", kind: "person", name: "Omar Haddad", right: "own" }],
      }),
    );
    expect(screen.queryByText("Make somebody else an owner first")).not.toBeInTheDocument();
  });

  it("asks before one takes away their own right", async () => {
    const onRightChange = vi.fn();
    render(list({ onRightChange, self: "ben" }));
    await choose("Ben Okoro", "Can edit");
    expect(screen.getByRole("alertdialog")).toHaveAccessibleName("Change your own access?");
    expect(onRightChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Change my access" }));
    expect(onRightChange).toHaveBeenCalledWith("ben", "edit");
  });

  it("moves the focus to the next entry after a removal", async () => {
    render(<Removing />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Ben Okoro" }));
    await waitFor(() => expect(select("Lea Novak")).toHaveFocus());
    await userEvent.click(screen.getByRole("button", { name: "Remove Lea Novak" }));
    await waitFor(() => expect(select("Ana Silva")).toHaveFocus());
  });

  it("goes to the field that adds after the last row, and to the list without one", () => {
    const one = entries.slice(1, 2);
    for (const withAdd of [true, false]) {
      const content = (shown: AccessEntry[]) => (
        <div>
          <AccessList entries={shown} rights={rights} onRightChange={() => {}} />
          {withAdd && (
            <form data-slot="access-list-add">
              <input aria-label="Who" />
            </form>
          )}
        </div>
      );
      const view = render(content(one));
      act(() => select("Ben Okoro").focus());
      view.rerender(content([]));
      expect(document.activeElement).toBe(
        withAdd ? screen.getByRole("textbox") : screen.getByRole("list"),
      );
      view.unmount();
    }
  });

  it("moves the focus when the app takes a row away, also with its list of rights open", async () => {
    const { rerender } = render(list());
    await userEvent.click(select("Ben Okoro"));
    await screen.findByRole("listbox");
    rerender(list({ entries: entries.filter((entry) => entry.id !== "ben") }));
    await waitFor(() => expect(select("Lea Novak")).toHaveFocus());
  });

  it("leaves the focus alone when it has left the row that goes", async () => {
    const { rerender } = render(list());
    act(() => select("Ben Okoro").focus());
    await act(async () => select("Ben Okoro").blur());
    rerender(list({ entries: entries.filter((entry) => entry.id !== "ben") }));
    expect(document.body).toHaveFocus();
  });

  it("moves the focus on after one removed their own entry through the question", async () => {
    render(<Own />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Ben Okoro" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove my access" }));
    await waitFor(() => expect(select("Lea Novak")).toHaveFocus());
  });

  it("draws one row of 300 for one change", async () => {
    const many: AccessEntry[] = Array.from({ length: 300 }, (_, at) => ({
      id: `p${at}`,
      kind: "person",
      name: `Person ${at}`,
      right: "view",
    }));
    const drawn = vi.fn((name: string) => `Right of ${name}`);
    const labels: Partial<AccessListLabels> = { rightOf: drawn };
    const onRightChange = async () => {};
    render(
      <AccessList entries={many} rights={rights} labels={labels} onRightChange={onRightChange} />,
    );
    drawn.mockClear();
    await choose("Person 7", "Can edit");
    expect(new Set(drawn.mock.calls.map((call) => call[0]))).toEqual(new Set(["Person 7"]));
  }, 30_000);

  it("writes days for a German reader without the server and the browser telling apart", async () => {
    const Real = Intl.DateTimeFormat;
    const page = <AccessList entries={entries} rights={rights} />;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    expect(host).toHaveTextContent("until May 3");
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function german(
      locale?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions,
    ) {
      return new Real(locale ?? "de-DE", options);
    } as never);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(host).toHaveTextContent("until 3. Mai 2027");
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  it("shows text in place of selects when read only", () => {
    render(list({ readOnly: true, onRemove: () => {} }));
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    expect(renderToString(list())).toContain("Ana Silva");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      list({ ref, className: "opacity-90", onRemove: () => {} } as never),
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  const said = async () => {
    await act(() => new Promise((done) => setTimeout(done, 700)));
    return document.querySelector("[data-slot=announcer]")?.textContent;
  };
  const changed = (id: string, right: string) =>
    entries.map((entry) => (entry.id === id ? { ...entry, right } : entry));

  it("says nothing of a right that somebody else has changed meanwhile", async () => {
    let done: () => void = () => {};
    const onRightChange = () =>
      new Promise<void>((resolve) => {
        done = resolve;
      });
    const { rerender } = render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    rerender(list({ onRightChange, entries: changed("ben", "own") }));
    await act(async () => done());
    expect(select("Ben Okoro")).toHaveTextContent("Owner");
    expect(await said()).toBe("");
  });

  it("keeps the later of two quick changes when the first is taken", async () => {
    const answers: (() => void)[] = [];
    const onRightChange = () =>
      new Promise<void>((done) => {
        answers.push(done);
      });
    render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    await choose("Ben Okoro", "Owner");
    await act(async () => answers[0]?.());
    expect(select("Ben Okoro")).toHaveTextContent("Owner");
  });

  it("doesn't say a refused change when somebody else makes it later", async () => {
    const onRightChange = () => Promise.reject(new Error("No"));
    const { rerender } = render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    await screen.findByRole("alert");
    rerender(list({ onRightChange, entries: changed("ben", "edit") }));
    expect(await said()).toBe("");
  });

  it("drops a refusal once somebody else has changed the right", async () => {
    const onRightChange = () => Promise.reject(new Error("Not yours"));
    const { rerender } = render(list({ onRightChange }));
    await choose("Ben Okoro", "Can edit");
    expect(screen.getByRole("alert")).toHaveTextContent("Not yours");
    rerender(list({ onRightChange, entries: changed("ben", "edit") }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["has gone", entries.filter((entry) => entry.id !== "ben")],
    ["has another right", changed("ben", "edit")],
    [
      "is inherited from now on",
      entries.map((entry) =>
        entry.id === "ben" ? { ...entry, inherited: { from: "Company" } } : entry,
      ),
    ],
  ])("takes its question back when the entry %s", async (_, next) => {
    const onRemove = vi.fn();
    const { rerender } = render(list({ self: "ben", onRemove }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Ben Okoro" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    rerender(list({ self: "ben", onRemove, entries: next }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(onRemove).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
  });

  it("is text without handlers, and keeps the focus when the controls go", () => {
    const onRightChange = () => {};
    const { rerender, container } = render(list({ onRightChange }));
    select("Ben Okoro").focus();
    rerender(list({ onRightChange: undefined, onRemove: () => {} }));
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getAllByText("Can view")).toHaveLength(2);
    expect(container.querySelector("ul")).toHaveFocus();
    rerender(list({ onRightChange: undefined }));
    expect(screen.queryByText("Make somebody else an owner first")).not.toBeInTheDocument();
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      list({ onFocus, onKeyDown, onKeyDownCapture, "aria-label": "Ours" }),
    );
    const part = container.querySelector("[data-slot=access-list]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  it("removes one row for a double press or a held key", () => {
    const onRemove = vi.fn();
    render(list({ onRemove }));
    const button = screen.getByRole("button", { name: "Remove Ben Okoro" });
    fireEvent.click(button, { detail: 2 });
    expect(fireEvent.keyDown(button, { key: "Enter", repeat: true })).toBe(false);
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(button, { detail: 1 });
    expect(onRemove).toHaveBeenCalledWith("ben");
  });

  const owners: AccessEntry[] = [
    { id: "ana", kind: "person", name: "Ana Silva", right: "own" },
    { id: "ben", kind: "person", name: "Ben Okoro", right: "own" },
    { id: "lea", kind: "guest", name: "Lea Novak", right: "view" },
  ];
  const withOwners = (props: Partial<AccessListProps> = {}) =>
    list({ entries: owners, onRemove: () => {}, ...props });
  const remove = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });

  it("counts an owner who is being removed no longer as an owner", async () => {
    const onRemove = vi.fn(() => new Promise(() => {}));
    render(withOwners({ onRemove }));
    await userEvent.click(remove("Ben Okoro"));
    fireEvent.click(remove("Ana Silva"), { detail: 1 });
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("removes once for two presses", async () => {
    const onRemove = vi.fn(() => new Promise(() => {}));
    render(withOwners({ onRemove }));
    fireEvent.click(remove("Lea Novak"), { detail: 1 });
    fireEvent.click(remove("Lea Novak"), { detail: 1 });
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("shows that a row waits", async () => {
    render(withOwners({ onRemove: () => new Promise(() => {}) }));
    const before = remove("Lea Novak").closest("li")?.textContent;
    await userEvent.click(remove("Lea Novak"));
    expect(remove("Lea Novak").closest("li")?.textContent).not.toBe(before);
  });

  it("takes a text as a refusal's words", async () => {
    render(withOwners({ onRemove: () => Promise.reject("Only owners") }));
    await userEvent.click(remove("Lea Novak"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Only owners");
  });

  it("has words for every button of the question", async () => {
    render(
      withOwners({
        self: "lea",
        labels: {
          ownTitle: "Eigenes?",
          ownText: "Text",
          ownAction: "Ja",
          ownCancel: "Nein",
        } as never,
      }),
    );
    await userEvent.click(remove("Lea Novak"));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).queryByRole("button", { name: "Cancel" })).toBeNull();
  });

  it("says the year of an end that isn't this year's", () => {
    render(
      withOwners({
        entries: [{ id: "x", kind: "guest", name: "X", right: "view", until: "2031-05-03" }],
      }),
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("2031");
  });

  it("says an end that is over as over", () => {
    render(
      withOwners({
        entries: [{ id: "x", kind: "guest", name: "X", right: "view", until: "2020-05-03" }],
      }),
    );
    expect(screen.getByRole("listitem")).not.toHaveTextContent("until");
  });

  it("tells two people of one name apart", () => {
    render(
      withOwners({
        entries: [
          { id: "1", kind: "person", name: "Ana Silva", detail: "ana@a.example", right: "view" },
          { id: "2", kind: "person", name: "Ana Silva", detail: "ana@b.example", right: "view" },
        ],
      }),
    );
    const [first, second] = screen.getAllByRole("button", { name: "Remove Ana Silva" });
    expect(first).toHaveAccessibleDescription("ana@a.example");
    expect(second).toHaveAccessibleDescription("ana@b.example");
    expect(screen.getAllByRole("combobox")[1]).toHaveAccessibleDescription("ana@b.example");
  });

  it("believes the app again once it has given the entry anew", async () => {
    const { rerender } = render(withOwners({ onRightChange: async () => {} }));
    await choose("Lea Novak", "Can edit");
    await act(async () => {});
    // The list is fetched again: somebody has taken it back meanwhile.
    rerender(
      withOwners({ onRightChange: async () => {}, entries: owners.map((entry) => ({ ...entry })) }),
    );
    expect(select("Lea Novak")).toHaveTextContent("Can view");
  });

  it("keeps showing what waits while the app gives the same list anew", async () => {
    const onRightChange = () => new Promise(() => {});
    const { rerender } = render(withOwners({ onRightChange }));
    await choose("Lea Novak", "Can edit");
    rerender(withOwners({ onRightChange, entries: owners.map((entry) => ({ ...entry })) }));
    expect(select("Lea Novak")).toHaveTextContent("Can edit");
  });

  it("takes the question back when nobody may change anything any more", async () => {
    const { rerender } = render(withOwners({ self: "lea" }));
    await userEvent.click(remove("Lea Novak"));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    rerender(withOwners({ self: "lea", readOnly: true }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("gives the focus back to the button after Cancel, whatever went before", async () => {
    const { rerender } = render(
      <>
        {withOwners({ self: "ana" })}
        <button type="button">Out</button>
      </>,
    );
    act(() => select("Lea Novak").focus());
    act(() => screen.getByRole("button", { name: "Out" }).focus());
    rerender(
      <>
        {withOwners({ self: "ana", entries: owners.slice(0, 2) })}
        <button type="button">Out</button>
      </>,
    );
    await userEvent.click(remove("Ana Silva"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(remove("Ana Silva")).toHaveFocus());
  });

  it("the question about leaving says that one leaves", async () => {
    render(withOwners({ self: "lea" }));
    await userEvent.click(remove("Lea Novak"));
    expect(screen.getByRole("alertdialog")).toHaveAccessibleName(/remove/i);
  });

  it("writes a moment in the zone of the reader after hydration", async () => {
    const page = withOwners({
      entries: [
        { id: "x", kind: "guest", name: "X", right: "view", until: "2031-05-03T23:30:00Z" },
      ],
    });
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    const Real = Intl.DateTimeFormat;
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function auckland(
      locale?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions,
    ) {
      return new Real(locale, { ...options, timeZone: options?.timeZone ?? "Pacific/Auckland" });
    } as never);
    const root = await act(async () => hydrateRoot(host, page));
    const text = host.textContent;
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    expect(text).toContain("May 4");
  });

  it("keeps the focus when it is removed under the own question by somebody else, near gone", async () => {
    const { rerender } = render(withOwners({ self: "lea" }));
    await userEvent.click(remove("Lea Novak"));
    rerender(withOwners({ self: "lea", entries: owners.slice(0, 2) }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(document.body).not.toHaveFocus());
  });

  it("draws the initials like every other avatar", () => {
    render(
      withOwners({
        entries: [{ id: "x", kind: "person", name: "ana maría lópez (Sales)", right: "view" }],
      }),
    );
    expect(screen.getByText("AL")).toBeInTheDocument();
  });

  it("does nothing to a row that is being removed", async () => {
    const onRightChange = vi.fn();
    render(withOwners({ onRightChange, onRemove: () => new Promise(() => {}) }));
    await userEvent.click(remove("Lea Novak"));
    await userEvent.click(select("Lea Novak"));
    const option = screen.queryByRole("option", { name: "Can edit" });
    if (option) await userEvent.click(option);
    expect(onRightChange).not.toHaveBeenCalled();
  });

  it("counts one who is being made an owner only once the app has agreed", async () => {
    let agree = () => {};
    const onRightChange = () =>
      new Promise<void>((done) => {
        agree = done;
      });
    const one = [owners[0], { ...owners[1], right: "view" }] as AccessEntry[];
    render(withOwners({ entries: one, onRightChange }));
    await choose("Ben Okoro", "Owner");
    expect(remove("Ana Silva")).toHaveAttribute("aria-disabled", "true");
    await act(async () => agree());
    expect(remove("Ana Silva")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("shows what the app has when its handler gives no promise", async () => {
    render(withOwners());
    await choose("Lea Novak", "Can edit");
    expect(select("Lea Novak")).toHaveTextContent("Can view");
    expect(await said()).toBe("");
  });

  it("says what somebody else's data name, also in a language written the other way", () => {
    const from = (name: ReactNode) => <>{name} (oben)</>;
    render(list({ labels: { from } }));
    expect(screen.getByText("Marketing").closest("li")).toHaveTextContent("Company (oben)");
  });

  it("keeps the names of its selects, and posts none of them, inside a field of a form", () => {
    const { container } = render(
      <form>
        <Field name="sharing">
          <FieldLabel>Sharing</FieldLabel>
          {withOwners()}
        </Field>
      </form>,
    );
    expect(screen.getAllByRole("combobox", { name: /^Right of / })).toHaveLength(3);
    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
  });
});
