import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  PreferenceMatrix,
  type PreferenceMatrixProps,
  type PreferenceMatrixValue,
} from "./preference-matrix.js";

const columns = [
  { id: "email", label: "Email" },
  { id: "push", label: "Push" },
];
const groups = [
  {
    id: "work",
    label: "My work",
    rows: [
      { id: "comments", label: "Comments", description: "On tasks that are yours" },
      { id: "due", label: "Due dates" },
    ],
  },
  { id: "news", label: "News", rows: [{ id: "tips", label: "Tips", without: ["push"] }] },
];
const some: PreferenceMatrixValue = { comments: { email: true } };

const show = (props: Partial<PreferenceMatrixProps> = {}) =>
  render(<PreferenceMatrix label="Notifications" columns={columns} groups={groups} {...props} />);
const box = (name: string) => screen.getByRole("checkbox", { name });

/** Its server refuses one cell. */
function Saved() {
  const [value, setValue] = useState<PreferenceMatrixValue>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <PreferenceMatrix
      label="Notifications"
      columns={columns}
      groups={groups}
      value={value}
      errors={errors}
      onValueChange={async (next, { cells, checked }) => {
        setValue(next);
        await Promise.resolve();
        if (!cells.includes("due:email")) return;
        setErrors({ due: "Not saved." });
        setValue((now) => ({ ...now, due: { ...now.due, email: !checked } }));
      }}
    />
  );
}

describe("PreferenceMatrix", () => {
  it("is a table with a caption, and headers for columns, rows and groups", async () => {
    const { container } = show({ defaultValue: some });
    const table = screen.getByRole("table", { name: "Notifications" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(2);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((head) => head.getAttribute("scope")),
    ).toEqual(expect.arrayContaining(["row"]));
    expect(screen.getByText("My work").closest("th")).toHaveAttribute("scope", "rowgroup");
    await expectNoA11yViolations(container);
  });

  it.each(["table", "list"] as const)("names each control by row and column: %s", (layout) => {
    show({ layout, defaultValue: some });
    expect(screen.getAllByRole("checkbox").map((el) => el.getAttribute("aria-label"))).toEqual([
      "Email: Comments",
      "Push: Comments",
      "Email: Due dates",
      "Push: Due dates",
      "Email: Tips",
    ]);
    expect(box("Email: Comments")).toBeChecked();
    expect(box("Push: Comments")).not.toBeChecked();
    expect(screen.getByText("Not available")).toBeInTheDocument();
  });

  it("is headings in the list, and no table", async () => {
    const { container } = show({ layout: "list" });
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("row")).toBeNull();
    expect(screen.getByRole("group", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "My work", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Comments", level: 4 })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("changes one cell and leaves the others, also those it doesn't know", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const defaultValue = { comments: { email: true, fax: true }, old: { email: true } };
    show({ defaultValue, onValueChange });
    await user.click(box("Push: Comments"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      { comments: { email: true, fax: true, push: true }, old: { email: true } },
      { row: "comments", column: "push", checked: true, cells: ["comments:push"] },
    );
    expect(box("Push: Comments")).toBeChecked();
    expect(defaultValue).toEqual({ comments: { email: true, fax: true }, old: { email: true } });
  });

  it("takes the whole cell as its target", () => {
    show();
    const cell = box("Email: Tips").closest("td")?.firstElementChild as HTMLElement;
    fireEvent.click(cell);
    expect(box("Email: Tips")).toBeChecked();
  });

  it("keeps to the value of its owner", async () => {
    const user = userEvent.setup();
    show({ value: some });
    await user.click(box("Push: Comments"));
    expect(box("Push: Comments")).not.toBeChecked();
  });

  it("changes a column but for its locked, saving and missing cells, and says how many", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    show({
      toggleColumn: true,
      defaultValue: { comments: { email: true } },
      locks: { "comments:email": "We always tell you about these." },
      onValueChange,
    });
    const all = box("Email: all");
    expect(all).toHaveAttribute("aria-checked", "mixed");
    expect(all).toHaveAccessibleDescription("Changes 2 settings");
    await user.click(all);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { comments: { email: true }, due: { email: true }, tips: { email: true } },
      { row: null, column: "email", checked: true, cells: ["due:email", "tips:email"] },
    );
    expect(all).toBeChecked();
    await user.click(all);
    expect(onValueChange.mock.lastCall?.[0]).toEqual({
      comments: { email: true },
      due: { email: false },
      tips: { email: false },
    });
    expect(all).toHaveAttribute("aria-checked", "mixed");
  });

  it("changes a row", async () => {
    const user = userEvent.setup();
    show({ toggleRow: true, pending: ["due:push"] });
    await user.click(box("All: Due dates"));
    expect(box("Email: Due dates")).toBeChecked();
    expect(box("Push: Due dates")).not.toBeChecked();
    expect(box("All: Due dates")).toHaveAccessibleDescription("Changes 1 setting");
  });

  it("shows a locked cell with its reason, which takes the focus and no change", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const reason = "We always tell you about these.";
    show({ defaultValue: some, locks: { "comments:email": reason }, onValueChange });
    const locked = box("Email: Comments");
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).toBeChecked();
    expect(locked).toHaveAccessibleDescription(reason);
    await user.tab();
    expect(locked).toHaveFocus();
    await user.keyboard(" ");
    await user.click(locked);
    expect(onValueChange).not.toHaveBeenCalled();
    // On a phone nothing hovers: a press shows the reason too.
    expect(document.querySelector("[data-slot=tooltip-content]")).toHaveTextContent(reason);
  });

  it("shows the reason of a press that comes before the tooltip, and keeps the focus there", async () => {
    vi.resetModules();
    const { PreferenceMatrix: Fresh } = await import("./preference-matrix.js");
    const reason = "We always tell you about these.";
    render(
      <Fresh
        label="Notifications"
        columns={columns}
        groups={groups}
        locks={{ "comments:email": reason }}
      />,
    );
    const early = box("Email: Comments");
    expect(early).toHaveAccessibleDescription(reason);
    early.focus();
    early.click();
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).toHaveTextContent(reason),
    );
    expect(early.isConnected).toBe(false);
    expect(box("Email: Comments")).toHaveFocus();
  });

  it("takes a column out of use, and says why at each control", () => {
    show({
      defaultValue: some,
      columns: [{ id: "email", label: "Email", disabled: true, reason: "Add an address first." }],
    });
    const email = box("Email: Comments");
    expect(email).toHaveAttribute("aria-disabled", "true");
    expect(email).toBeChecked();
    expect(email).toHaveAccessibleDescription("Add an address first.");
  });

  it("shows what is being saved, and keeps the focus on it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = show({ onValueChange });
    await user.click(box("Email: Due dates"));
    rerender(
      <PreferenceMatrix
        label="Notifications"
        columns={columns}
        groups={groups}
        pending={["due:email"]}
        onValueChange={onValueChange}
      />,
    );
    const saving = box("Email: Due dates");
    expect(saving).toHaveFocus();
    expect(saving).toHaveAttribute("aria-busy", "true");
    await user.keyboard(" ");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the tick for all in use while everything it changed is being saved", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    show({
      toggleColumn: true,
      pending: ["comments:email", "due:email", "tips:email"],
      onValueChange,
    });
    const all = box("Email: all");
    expect(all).not.toHaveAttribute("aria-disabled");
    expect(all).toHaveAttribute("aria-busy", "true");
    await user.click(all);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box("Push: all")).not.toHaveAttribute("aria-busy");
  });

  it("puts one failed cell back beside its error, and leaves the others", async () => {
    const user = userEvent.setup();
    render(<Saved />);
    await user.click(box("Push: Due dates"));
    await user.click(box("Email: Due dates"));
    expect(await screen.findByText("Not saved.")).toBeVisible();
    expect(box("Email: Due dates")).not.toBeChecked();
    expect(box("Push: Due dates")).toBeChecked();
    expect(box("Email: Due dates")).toHaveAccessibleDescription("Not saved.");
    expect(document.querySelector("[aria-live]")).toHaveTextContent("Due dates: Not saved.");
  });

  it("has signs in place of controls when it is read-only", () => {
    show({ readOnly: true, defaultValue: some, toggleColumn: true, toggleRow: true });
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getAllByText("On")).toHaveLength(1);
    expect(screen.getAllByText("Off")).toHaveLength(4);
  });

  it("is made of switches on demand, and out of use as a whole", () => {
    show({ control: "switch", disabled: true });
    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(5);
    for (const each of switches) expect(each).toHaveAttribute("aria-disabled", "true");
  });

  it("speaks another language, and copes with ids that hold spaces", () => {
    show({
      groups: [],
      rows: [{ id: "my tasks", label: "Aufgaben" }],
      locks: { "my tasks:email": "Immer an." },
      toggleColumn: true,
      labels: { cell: (column, row) => `${row} per ${column}`, toggleColumn: (c) => `${c}: alle` },
    });
    expect(box("Aufgaben per Email")).toHaveAccessibleDescription("Immer an.");
    expect(box("Email: alle")).toHaveAttribute("aria-disabled", "true");
  });

  it("draws a head without rows, and leaves out an empty group", () => {
    show({ groups: [{ id: "none", label: "Nothing here", rows: [] }] });
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(screen.queryByText("Nothing here")).toBeNull();
  });

  it("passes on className, ref and the rest", () => {
    const ref = createRef<HTMLDivElement>();
    show({ ref, className: "max-w-md", id: "prefs" } as Partial<PreferenceMatrixProps>);
    expect(ref.current).toHaveClass("max-w-md", "w-full");
    expect(ref.current).toHaveAttribute("id", "prefs");
    expect(ref.current).toHaveAttribute("data-slot", "preference-matrix");
  });
});
