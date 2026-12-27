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
});
