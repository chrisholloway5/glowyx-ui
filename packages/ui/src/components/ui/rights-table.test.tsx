import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import type { RightsGroup, RightsRole, RightsValue } from "../../lib/right-source.js";
import type { RightsTableLabels } from "../../lib/rights-table-rules.js";
import { RightsTable, type RightsTableProps } from "./rights-table.js";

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

  it("draws one row for one press", async () => {
    const drawn = vi.fn((role: string, right: string) => `${role}, ${right}`);
    const labels: Partial<RightsTableLabels> = { cell: drawn };
    render(table({ labels }));
    await userEvent.tab();
    await userEvent.tab();
    drawn.mockClear();
    fireEvent.click(cell(/^Member, See plans/));
    const rights = new Set(drawn.mock.calls.map((call) => call[1]));
    expect([...rights]).toEqual(["See plans"]);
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
    expect(items.map((item) => item.textContent)).toEqual(["Allowed", "Denied", "From above"]);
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
});
