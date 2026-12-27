import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AccessEntry, AccessListLabels } from "../../lib/access-list-rules.js";
import { AccessList, type AccessListProps } from "./access-list.js";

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
  <AccessList entries={entries} rights={rights} owner="own" locale="en-US" {...props} />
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
      onRemove={(id) => setShown((all) => all.filter((entry) => entry.id !== id))}
    />
  );
}

describe("AccessList", () => {
  it("lists people with a select named after them, inherited ones as text", () => {
    render(list());
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(select("Ben Okoro")).toHaveTextContent("Can view");
    expect(screen.getByText("until May 3")).toBeInTheDocument();
    expect(screen.getByText("Guest")).toBeInTheDocument();
    expect(screen.getByText("Invited")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Right of Marketing" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Company" })).toHaveAttribute("href", "/company");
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
    await userEvent.click(screen.getByRole("button", { name: "Change my access" }));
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
    render(<AccessList entries={many} rights={rights} labels={labels} onRightChange={() => {}} />);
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
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function german(locale, options) {
      return new Real(locale ?? "de-DE", options);
    } as never);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(host).toHaveTextContent("until 3. Mai");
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
});
