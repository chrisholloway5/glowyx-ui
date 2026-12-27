import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import type { RightsGroup, RightsRole, RightsValue } from "../../lib/right-source.js";
import { cellClasses } from "../../lib/rights-table-rules.js";
import { Field, FieldLabel } from "./field.js";
import { RightsTable, type RightsTableProps } from "./rights-table.js";

// How often a cell is drawn.
vi.mock("../../lib/rights-table-rules.js", async (real) => {
  const rules = await real<typeof import("../../lib/rights-table-rules.js")>();
  return { ...rules, cellClasses: vi.fn(rules.cellClasses) };
});

const roles: RightsRole[] = [
  { id: "member", label: "Member" },
  { id: "editor", label: "Editor", above: "member" },
  { id: "owner", label: "Owner", fixed: "The owner has everything" },
];
const groups: RightsGroup[] = [
  {
    id: "plans",
    label: "Plans",
    rights: [
      { id: "see", label: "See plans" },
      { id: "delete", label: "Delete plans", needs: ["see"] },
      { id: "export", label: "Export plans", states: [] },
    ],
  },
];
const value: RightsValue = { member: { see: "allow" }, owner: { see: "allow", delete: "allow" } };

const table = (props: Partial<RightsTableProps> = {}) => (
  <RightsTable roles={roles} groups={groups} defaultValue={value} {...props} />
);
const cell = (name: RegExp) => screen.getByRole("button", { name });

function App() {
  const [now, setNow] = useState(value);
  return table({ value: now, onValueChange: setNow, labels: { also: String } });
}

describe("RightsTable", () => {
  it("is a table whose cells are buttons that say role, right, state and source", () => {
    render(table());
    expect(screen.getByRole("columnheader", { name: /^Editor/ })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: /^Delete plans/ })).toHaveTextContent(
      "Also on: See plans",
    );
    expect(cell(/^Editor, See plans: allowed, from Member$/)).toHaveAttribute("data-inherited", "");
    expect(cell(/^Member, Delete plans: denied$/)).toBeInTheDocument();
    expect(screen.getAllByText("Not possible")).toHaveLength(3);
  });

  it("keeps a search that was typed before a server's page woke up, and looks for it", async () => {
    const page = <StrictMode>{table({ search: true })}</StrictMode>;
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    onTestFinished(() => host.remove());
    (screen.getByRole("searchbox") as HTMLInputElement).value = "delete";
    const root = await act(async () => hydrateRoot(host, page));
    expect(screen.getByRole("searchbox")).toHaveValue("delete");
    expect(screen.queryByRole("rowheader", { name: /^See plans/ })).not.toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: /^Delete plans/ })).toBeInTheDocument();
    act(() => root.unmount());
  });

  it("takes the next allowed state at a press and switches on what it needs", async () => {
    const onValueChange = vi.fn();
    render(table({ onValueChange }));
    await userEvent.click(cell(/^Editor, Delete plans/));
    expect(cell(/^Editor, Delete plans: allowed$/)).toBeInTheDocument();
    expect(onValueChange.mock.lastCall?.[1]).toEqual({
      role: "editor",
      right: "delete",
      state: "allow",
      also: [],
    });
    await userEvent.click(cell(/^Member, Delete plans/));
    await userEvent.click(cell(/^Member, Delete plans/));
    await userEvent.click(cell(/^Member, See plans/));
    expect(cell(/^Member, See plans: denied$/)).toBeInTheDocument();
    await userEvent.click(cell(/^Member, Delete plans/));
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ state: "allow", also: ["see"] });
    expect(cell(/^Member, See plans: allowed$/)).toBeInTheDocument();
  });

  it("draws one row for one press, also with words written in place", async () => {
    render(<App />);
    act(() => cell(/^Member, See plans/).focus());
    vi.mocked(cellClasses).mockClear();
    fireEvent.click(cell(/^Member, See plans/));
    expect(cellClasses).toHaveBeenCalledTimes(roles.length);
  });

  it("marks and counts what is not saved, and filters without losing the row one stands on", async () => {
    render(table({ saved: value }));
    await userEvent.click(cell(/^Editor, Delete plans/));
    expect(screen.getByText("1 change not saved")).toBeInTheDocument();
    expect(cell(/^Editor, Delete plans: allowed, not saved yet$/)).toHaveAttribute(
      "data-changed",
      "",
    );
    await userEvent.click(screen.getByRole("button", { name: "Show only what changed" }));
    expect(screen.queryByRole("rowheader", { name: /^See plans/ })).not.toBeInTheDocument();
    const button = cell(/^Editor, Delete plans/);
    act(() => button.focus());
    // Own is not offered here, so: denied, then from above, which is what was saved.
    await userEvent.click(button);
    await userEvent.click(button);
    expect(screen.getByText("0 changes not saved")).toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("has one tab stop, moves with the arrows and offers all states at the context menu key", async () => {
    render(table({ search: false }));
    await userEvent.tab();
    expect(cell(/^Member, See plans/)).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    expect(cell(/^Editor, Delete plans/)).toHaveFocus();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    fireEvent.contextMenu(cell(/^Editor, Delete plans/));
    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Allowed",
      "Denied",
      "From aboveDenied, not given",
    ]);
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Allowed" }));
    expect(cell(/^Editor, Delete plans: allowed$/)).toBeInTheDocument();
  });

  it("changes nothing for a fixed role, nor when read only or disabled", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(table({ onValueChange }));
    const owner = cell(/^Owner, See plans/);
    expect(owner).toHaveAccessibleDescription("The owner has everything");
    await userEvent.click(owner);
    rerender(table({ onValueChange, readOnly: true }));
    await userEvent.click(cell(/^Member, See plans/));
    rerender(table({ onValueChange, disabled: true }));
    await userEvent.click(cell(/^Member, See plans/));
    fireEvent.contextMenu(cell(/^Member, See plans/));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows one role on a narrow box, chosen above", async () => {
    render(table());
    act(() =>
      triggerResize(screen.getByRole("grid").closest("[data-slot=rights-table]") as Element, 320),
    );
    const chooser = await screen.findByRole("combobox", { name: "Role" });
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    await userEvent.selectOptions(chooser, "editor");
    expect(screen.getByRole("columnheader", { name: "Editor" })).toBeInTheDocument();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    expect(renderToString(table())).toContain("Delete plans");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(table({ ref, className: "opacity-90", dir: "rtl" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  it.each([
    [
      "the right goes",
      { groups: [{ id: "plans", label: "Plans", rights: [{ id: "see", label: "See plans" }] }] },
    ],
    ["the role goes", { roles: roles.filter((role) => role.id !== "editor") }],
    ["the role becomes fixed", { roles: roles.map((role) => ({ ...role, fixed: "Set" })) }],
    ["it is to be read only", { readOnly: true }],
  ] as const)("closes the menu when %s, and keeps the focus", async (_, next) => {
    const { rerender, container } = render(table());
    fireEvent.contextMenu(cell(/^Editor, Delete plans/));
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    rerender(table(next));
    await vi.waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await vi.waitFor(() =>
      expect(container).toContainElement(document.activeElement as HTMLElement),
    );
  });

  const more = {
    roles: [
      { id: "member", label: "Member", detail: "3 people" },
      { id: "editor", label: "Editor", above: "member" },
      { id: "owner", label: "Owner", fixed: "The owner has everything" },
    ],
    groups: [
      {
        id: "plans",
        label: "Plans",
        rights: [
          { id: "see", label: "See plans", hint: "Read only" },
          { id: "delete", label: "Delete plans", needs: ["see"] },
        ],
      },
    ],
  };
  const part = (within: Element, slot: string) =>
    within.querySelector(`[data-slot=rights-table-${slot}]`);

  it("shows hints, details and needs only where there are any", () => {
    const { container } = render(table(more));
    expect(container.querySelectorAll("[data-slot=rights-table-hint]")).toHaveLength(2);
    expect(screen.getByRole("rowheader", { name: /^See plans/ })).toHaveTextContent("Read only");
    expect(screen.getByRole("columnheader", { name: /^Member/ })).toHaveTextContent("3 people");
    expect(container.querySelectorAll("[data-slot=rights-table-needs]")).toHaveLength(1);
    expect(container.querySelectorAll("[data-slot=rights-table-fixed]")).toHaveLength(1);
    expect(container.querySelector("[data-slot=rights-table-empty]")).toBeNull();
    for (const icon of container.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("says in each cell what it is, with words only where there is room", () => {
    const { rerender } = render(table(more));
    const inherited = () => cell(/^Editor, See plans/);
    const own = () => cell(/^Member, See plans/);
    expect(part(inherited(), "from")).toHaveTextContent("from Member");
    expect(part(own(), "from")).toBeNull();
    expect(part(own(), "state")).toHaveTextContent("Allowed");
    expect(own()).not.toHaveAttribute("data-inherited");
    expect(own()).not.toHaveAttribute("data-changed");
    expect(part(own(), "mark")).toBeNull();
    expect(own()).not.toHaveAttribute("aria-disabled");
    expect(own()).not.toHaveAttribute("aria-describedby");
    expect(cell(/^Owner, See plans/)).toHaveAttribute("aria-disabled", "true");
    rerender(table({ ...more, size: "sm" }));
    expect(part(inherited(), "from")).toBeNull();
    expect(part(own(), "state")).toHaveTextContent("");
    rerender(table({ ...more, readOnly: true }));
    expect(own()).toHaveAttribute("aria-disabled", "true");
  });

  it("marks a change, draws new words and says what a press did", async () => {
    const { rerender } = render(table({ saved: {} }));
    const member = cell(/^Member, See plans/);
    expect(member).toHaveAttribute("data-changed", "");
    expect(part(member, "mark")).not.toBeNull();
    rerender(table({ labels: { allow: "Yes" } }));
    expect(part(cell(/^Member, See plans/), "state")).toHaveTextContent("Yes");
    await userEvent.click(cell(/^Member, Delete plans/));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent(
      "Member, Delete plans: allowed",
    );
    expect(fireEvent.contextMenu(cell(/^Member, See plans/))).toBe(false);
  });

  it("opens no menu for a fixed role, and does nothing for a held key", () => {
    render(table());
    fireEvent.contextMenu(cell(/^Owner, See plans/));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    const member = cell(/^Member, See plans/);
    expect(fireEvent.keyDown(member, { key: "Enter", repeat: true })).toBe(false);
  });

  it.each([{ key: "F10", shiftKey: true }, { key: "ContextMenu" }])(
    "opens the menu itself at $key, in browsers that don't",
    async (press) => {
      render(table());
      fireEvent.keyDown(cell(/^Member, See plans/), { key: "F10" });
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(fireEvent.keyDown(cell(/^Member, See plans/), press)).toBe(false);
      expect(await screen.findByRole("menu")).toBeInTheDocument();
    },
  );

  it("closes the menu with Escape, goes back to its cell, and opens another", async () => {
    render(table());
    const member = cell(/^Member, See plans/);
    act(() => member.focus());
    fireEvent.contextMenu(member);
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await vi.waitFor(() => expect(member).toHaveFocus());
  });

  it("searches, and says when nothing is left", async () => {
    const { container, rerender } = render(table({ saved: value }));
    const empty = () => container.querySelector("[data-slot=rights-table-empty]");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search rights" }), "delete");
    expect(screen.queryByRole("rowheader", { name: /^See plans/ })).toBeNull();
    await userEvent.type(screen.getByRole("searchbox"), "zz");
    const none = empty()?.textContent;
    await userEvent.clear(screen.getByRole("searchbox"));
    const only = screen.getByRole("button", { name: "Show only what changed" });
    expect(only).toHaveAttribute("aria-pressed", "false");
    expect(only.querySelector("svg")).toBeNull();
    await userEvent.click(only);
    expect(only).toHaveAttribute("aria-pressed", "true");
    expect(only.querySelector("svg")).not.toBeNull();
    const nothing = empty()?.textContent;
    expect(nothing).not.toBe(none);
    await userEvent.type(screen.getByRole("searchbox"), "zz");
    expect(empty()?.textContent).toBe(nothing);
    // Without anything stored there is nothing to filter by.
    await userEvent.clear(screen.getByRole("searchbox"));
    rerender(table());
    expect(screen.getByRole("rowheader", { name: /^See plans/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show only what changed" })).toBeNull();
    rerender(table({ search: false }));
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("forgets the row somebody stood on when the filter is put on anew", async () => {
    render(table({ saved: value }));
    const only = () => screen.getByRole("button", { name: "Show only what changed" });
    await userEvent.click(cell(/^Editor, Delete plans/));
    await userEvent.click(only());
    act(() => cell(/^Editor, Delete plans/).focus());
    await userEvent.click(cell(/^Editor, Delete plans/));
    await userEvent.click(cell(/^Editor, Delete plans/));
    await userEvent.click(only());
    await userEvent.click(only());
    expect(screen.queryByRole("rowheader")).toBeNull();
  });

  it("keeps all roles on a wide box and one without a chooser when there is one", () => {
    const { container, rerender } = render(table());
    const root = container.firstElementChild as Element;
    const columns = () => screen.getAllByRole("columnheader").length;
    act(() => triggerResize(root, 0));
    expect(columns()).toBe(4);
    act(() => triggerResize(root, 800));
    expect(columns()).toBe(4);
    act(() => triggerResize(root, 320));
    expect(columns()).toBe(2);
    rerender(table({ roles: roles.slice(0, 1) }));
    expect(screen.queryByRole("combobox")).toBeNull();
    rerender(table({ roles: [] }));
    expect(columns()).toBe(1);
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      table({ onFocus, onKeyDown, onKeyDownCapture, "aria-label": "Ours" }),
    );
    const part = container.querySelector("[data-slot=rights-table]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  const three: RightsRole[] = [
    { id: "member", label: "Member" },
    { id: "editor", label: "Editor", above: "member" },
    { id: "admin", label: "Admin", above: "editor" },
  ];
  const right = (id: string, label: string) => ({ id, label });
  const plans: RightsGroup = {
    id: "plans",
    label: "Plans",
    rights: [
      right("see", "See plans"),
      right("delete", "Delete plans"),
      right("copy", "Copy plans"),
    ],
  };
  const given: RightsValue = { member: { see: "allow" } };
  const chain = (props: Partial<RightsTableProps> = {}) => (
    <RightsTable roles={three} groups={[plans]} defaultValue={given} {...props} />
  );
  const at = () => document.activeElement?.getAttribute("aria-label");

  it("keeps the focus on the right and role when somebody adds another before it", () => {
    const { rerender } = render(chain());
    act(() => cell(/^Editor, Delete plans/).focus());
    rerender(chain({ roles: [{ id: "guest", label: "Guest" }, ...roles] }));
    expect(at()).toMatch(/^Editor, Delete plans/);
    rerender(
      chain({ roles, groups: [{ ...plans, rights: [right("new", "New"), ...plans.rights] }] }),
    );
    expect(at()).toMatch(/^Editor, Delete plans/);
  });

  it("goes to a named cell when its right goes, and its role", () => {
    const { rerender } = render(chain());
    act(() => cell(/^Editor, Delete plans/).focus());
    rerender(
      chain({ groups: [{ ...plans, rights: plans.rights.filter((r) => r.id !== "delete") }] }),
    );
    // The one that has come to its place, not the first of all.
    expect(at()).toMatch(/^Editor, Copy plans/);
    rerender(
      chain({
        roles: roles.filter((r) => r.id !== "editor"),
        groups: [{ ...plans, rights: plans.rights.filter((r) => r.id !== "delete") }],
      }),
    );
    expect(at()).toMatch(/^Owner, Copy plans/);
  });

  it("keeps the focus when the last right goes", () => {
    const { rerender } = render(chain());
    act(() => cell(/^Editor, Delete plans/).focus());
    rerender(chain({ groups: [] }));
    expect(document.body).not.toHaveFocus();
  });

  it("says of a denied right whether it is denied here or only given by nobody", () => {
    render(chain({ defaultValue: { editor: { see: "deny" } } }));
    const own = cell(/^Editor, See plans/)
      .getAttribute("aria-label")
      ?.replace("See", "X");
    const none = cell(/^Editor, Delete plans/)
      .getAttribute("aria-label")
      ?.replace("Delete", "X");
    expect(own).not.toBe(none);
    expect(cell(/^Editor, See plans/).textContent).not.toBe(
      cell(/^Editor, Delete plans/).textContent,
    );
  });

  it("marks an inherited one by more than its colour when it is small", () => {
    render(
      chain({ size: "sm", defaultValue: { member: { see: "allow" }, editor: { see: "allow" } } }),
    );
    const strip = (el: HTMLElement) => el.innerHTML;
    expect(strip(cell(/^Admin, See plans/))).not.toBe(strip(cell(/^Editor, See plans/)));
  });

  it("says nothing of a choice that the app doesn't take", async () => {
    const { container } = render(chain({ value: given, onValueChange: () => {} }));
    fireEvent.click(cell(/^Member, See plans/));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent("");
  });

  it("doesn't send the form round it by Enter in the search", () => {
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        {chain()}
        <button type="submit">Save</button>
      </form>,
    );
    expect(fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" })).toBe(false);
  });

  it("tells the app nothing when there is nothing else to choose", () => {
    const onValueChange = vi.fn();
    render(
      chain({
        onValueChange,
        groups: [
          { id: "g", label: "G", rights: [{ id: "see", label: "See plans", states: ["allow"] }] },
        ],
      }),
    );
    fireEvent.click(cell(/^Member, See plans/));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says on a narrow box in which roles something has changed", () => {
    const { container } = render(
      chain({ saved: given, defaultValue: { ...given, admin: { copy: "allow" } } }),
    );
    act(() => triggerResize(container.firstElementChild as Element, 320));
    expect(screen.getByRole("option", { name: /^Admin/ })).toHaveTextContent(/1/);
  });

  it("the open menu offers what the app offers now", async () => {
    const { rerender } = render(chain());
    fireEvent.contextMenu(cell(/^Editor, Delete plans/));
    await screen.findByRole("menu");
    rerender(
      chain({
        groups: [
          {
            ...plans,
            rights: [
              right("see", "See plans"),
              { id: "delete", label: "Delete plans", states: ["deny", "inherit"] },
            ],
          },
        ],
      }),
    );
    expect(screen.queryByRole("menuitemradio", { name: "Allowed" })).toBeNull();
  });

  it("doesn't open the menu again when the right that had gone comes back", async () => {
    const { rerender } = render(chain());
    fireEvent.contextMenu(cell(/^Editor, Delete plans/));
    await screen.findByRole("menu");
    rerender(chain({ groups: [] }));
    await vi.waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    rerender(chain());
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("a press after a filter doesn't change another", async () => {
    const onValueChange = vi.fn();
    render(chain({ onValueChange }));
    act(() => cell(/^Editor, Copy plans/).focus());
    await userEvent.type(screen.getByRole("searchbox"), "See");
    await userEvent.clear(screen.getByRole("searchbox"));
    await userEvent.tab();
    expect(at()).toMatch(/^Editor, Copy plans/);
  });

  it("says what 'From above' would give in the menu", async () => {
    render(chain({ defaultValue: { member: { see: "allow" }, editor: { see: "deny" } } }));
    fireEvent.contextMenu(cell(/^Editor, See plans/));
    expect(await screen.findByRole("menuitemradio", { name: /^From above/ })).toHaveTextContent(
      /Member/,
    );
  });

  it("says that nobody gives a right, and nothing of that where the role itself denies it", () => {
    render(chain({ defaultValue: { editor: { see: "deny" } } }));
    expect(cell(/^Editor, See plans: denied$/)).toHaveTextContent(/^Denied$/);
    expect(cell(/^Editor, Copy plans: denied, not given$/)).toHaveTextContent("Denied not given");
    expect(cell(/^Admin, See plans: denied, from Editor$/)).toHaveTextContent("from Editor");
  });

  it("stays at the role somebody stands on when the box gets narrow", () => {
    const { container } = render(chain());
    act(() => cell(/^Admin, Copy plans/).focus());
    act(() => triggerResize(container.firstElementChild as Element, 320));
    expect(at()).toMatch(/^Admin, Copy plans/);
    act(() => triggerResize(container.firstElementChild as Element, 900));
    expect(at()).toMatch(/^Admin, Copy plans/);
  });

  it("keeps the focus when the choice of a role goes, or the filter", async () => {
    const { container, rerender } = render(chain({ saved: given, search: false }));
    act(() => triggerResize(container.firstElementChild as Element, 320));
    act(() => screen.getByRole("combobox").focus());
    act(() => triggerResize(container.firstElementChild as Element, 900));
    expect(at()).toMatch(/^Member, See plans/);
    act(() => screen.getByRole("button", { name: "Show only what changed" }).focus());
    rerender(chain({ search: false }));
    expect(at()).toMatch(/^Member, See plans/);
  });

  it("opens no second menu when the key that opened ours lets go in it", async () => {
    render(chain());
    fireEvent.keyDown(cell(/^Member, See plans/), { key: "ContextMenu" });
    expect(fireEvent.contextMenu(await screen.findByRole("menu"))).toBe(false);
  });

  it("says a choice once an app that answers late has taken it", async () => {
    const { container, rerender } = render(chain({ value: given }));
    fireEvent.click(cell(/^Member, See plans/));
    rerender(chain({ value: given, className: "waiting" }));
    rerender(chain({ value: { member: { see: "deny" } } }));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent(
      /^Member, See plans: denied/,
    );
  });

  it("says a choice only once, and not one that others have made since", async () => {
    const { container, rerender } = render(chain({ value: given }));
    const said = async () => {
      await act(() => new Promise((done) => setTimeout(done, 700)));
      return container.querySelector("[data-slot=announcer]")?.textContent;
    };
    fireEvent.click(cell(/^Member, See plans/));
    rerender(chain({ value: { member: { see: "allow" }, admin: { copy: "allow" } } }));
    rerender(chain({ value: { member: { see: "deny" } } }));
    expect(await said()).toBe("");
  });

  it("keeps the focus in the second of two groups that hold one right", async () => {
    render(chain({ groups: [plans, { ...plans, id: "again", label: "Again" }] }));
    const [first, second] = screen.getAllByRole("button", { name: /^Editor, See plans/ });
    act(() => second?.focus());
    expect(second).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(at()).toMatch(/^Editor, Copy plans/);
    act(() => first?.focus());
    expect(first).toHaveFocus();
  });

  it("keeps the names of its tools, and posts nothing, inside a field of a form", () => {
    const { container } = render(
      <form>
        <Field name="rights">
          <FieldLabel>Rights</FieldLabel>
          {chain()}
        </Field>
      </form>,
    );
    const part = container.querySelector("[data-slot=rights-table]") as HTMLElement;
    act(() => triggerResize(part, 320));
    expect(screen.getByRole("searchbox", { name: "Search rights" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Role" })).toBeInTheDocument();
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
  });
});
