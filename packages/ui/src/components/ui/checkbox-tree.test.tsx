import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type RefAttributes, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { CheckboxTree, type CheckboxTreeProps } from "./checkbox-tree.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const options = [
  {
    value: "money",
    label: "Money",
    children: [
      { value: "invoices", label: "Invoices" },
      { value: "payouts", label: "Payouts" },
      { value: "audit", label: "Audit log", disabled: true },
    ],
  },
  { value: "members", label: "Members" },
];
const levels = [
  { value: "read", label: "Read" },
  { value: "write", label: "Write" },
];
const draw = (props: Partial<CheckboxTreeProps> & RefAttributes<HTMLDivElement> = {}) =>
  render(<CheckboxTree aria-label="Rights" options={options} {...props} />);
const box = (name: string) => screen.getByRole("checkbox", { name });
const press = (name: string) => userEvent.click(box(name));
const sent = () =>
  [...new FormData(document.querySelector("form") as HTMLFormElement)].map((pair) =>
    pair.join("="),
  );
const spoken = (text: string) =>
  waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(text));

/** Holds the value itself, and never lets Payouts in. */
function Owner() {
  const [value, setValue] = useState<string[]>(["members"]);
  return (
    <CheckboxTree
      aria-label="Rights"
      options={options}
      value={value}
      onValueChange={(next, details) => {
        if (next.includes("payouts")) details.cancel();
        else setValue(next);
      }}
    />
  );
}

describe("CheckboxTree", () => {
  it("draws named lists of real checkboxes, and no tree widget", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = draw({ ref, className: "mt-4", defaultValue: ["invoices"] });
    expect(ref.current).toHaveClass("mt-4");
    expect(screen.getByRole("group", { name: "Rights" })).toBeInTheDocument();
    const below = screen.getByRole("list", { name: "Money" });
    expect(within(below).getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.queryByRole("tree")).toBeNull();
    expect(box("Money")).toHaveAttribute("aria-checked", "mixed");
    expect(box("Money")).toHaveAccessibleDescription("1 of 3");
    await expectNoA11yViolations(container);
  });

  it("ticks all below a mixed branch, then none, and leaves what is disabled", async () => {
    const onValueChange = vi.fn();
    draw({ defaultValue: ["payouts"], onValueChange });
    await press("Money");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["invoices", "payouts"]);
    expect(box("Money")).toHaveAttribute("aria-checked", "true");
    expect(box("Money")).toHaveAccessibleDescription("2 of 3");
    expect(box("Audit log")).not.toBeChecked();
    await press("Money");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
    await userEvent.click(screen.getByText("Members"));
    expect(box("Members")).toBeChecked();
  });

  it("disables a branch of only disabled options, and gives an empty one no box", async () => {
    const onValueChange = vi.fn();
    draw({
      onValueChange,
      defaultValue: ["a"],
      options: [
        { value: "off", label: "Off", children: [{ value: "a", label: "A", disabled: true }] },
        { value: "shut", label: "Shut", disabled: true, children: [{ value: "b", label: "B" }] },
        { value: "none", label: "Nothing here", children: [] },
      ],
    });
    for (const name of ["Off", "A", "Shut", "B"]) {
      expect(box(name)).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(screen.getByText(name));
    }
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box("A")).toBeChecked();
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Nothing here" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Parts of Nothing here" })).toBeNull();
  });

  it("closes a branch without losing what is ticked in it", async () => {
    const onExpandedChange = vi.fn();
    render(
      <form>
        <CheckboxTree
          aria-label="Rights"
          name="right"
          options={options}
          defaultValue={["invoices"]}
          onExpandedChange={onExpandedChange}
        />
      </form>,
    );
    const arrow = screen.getByRole("button", { name: "Parts of Money", expanded: true });
    await userEvent.click(arrow);
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole("checkbox", { name: "Invoices" })).toBeNull();
    expect(box("Money")).toHaveAccessibleDescription("1 of 3");
    expect(sent()).toEqual(["right=invoices"]);
    await userEvent.click(arrow);
    expect(onExpandedChange).toHaveBeenLastCalledWith(["money"]);
    expect(box("Invoices")).toBeChecked();
  });

  it("starts with the branches it is told, follows its owner, and has no arrows when it is fixed", () => {
    const { rerender } = draw({ defaultExpanded: [] });
    expect(screen.queryByRole("checkbox", { name: "Invoices" })).toBeNull();
    rerender(<CheckboxTree aria-label="Rights" options={options} expanded={["money"]} />);
    expect(box("Invoices")).toBeInTheDocument();
    rerender(
      <CheckboxTree aria-label="Rights" options={options} expanded={[]} expandable={false} />,
    );
    expect(box("Invoices")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("hands out leaves, top entries or all, and takes any of them", async () => {
    const onValueChange = vi.fn();
    const plain = [
      {
        value: "eu",
        label: "Europe",
        children: [
          { value: "no", label: "Norway" },
          { value: "se", label: "Sweden" },
        ],
      },
      { value: "jp", label: "Japan" },
    ];
    const all = { leaves: ["no", "se", "jp"], top: ["eu", "jp"], all: ["eu", "no", "se", "jp"] };
    for (const returns of ["leaves", "top", "all"] as const) {
      const { unmount } = render(
        <form>
          <CheckboxTree
            aria-label="Places"
            name="place"
            options={plain}
            returns={returns}
            defaultValue={["eu", "gone"]}
            onValueChange={onValueChange}
          />
        </form>,
      );
      expect(box("Norway")).toBeChecked();
      await press("Japan");
      // What isn't among the options is kept.
      expect(onValueChange.mock.lastCall?.[0]).toEqual([...all[returns], "gone"]);
      expect(sent()).toEqual([...all[returns], "gone"].map((each) => `place=${each}`));
      unmount();
    }
  });

  it("makes a branch mixed when it gets another option later", async () => {
    const { rerender } = draw({ returns: "top" });
    await press("Money");
    const [money, ...rest] = options;
    const more = [{ value: "taxes", label: "Taxes" }, ...(money?.children ?? [])];
    rerender(
      <CheckboxTree
        aria-label="Rights"
        returns="top"
        options={[{ value: "money", label: "Money", children: more }, ...rest]}
      />,
    );
    expect(box("Taxes")).not.toBeChecked();
    expect(box("Money")).toHaveAttribute("aria-checked", "mixed");
  });

  it("ticks what a right needs and says so, and unticks what needs it", async () => {
    const onValueChange = vi.fn();
    draw({
      onValueChange,
      options: ["See", "Edit", "Share"].map((name) => ({ value: name, label: name })),
      requires: { Edit: "See", Share: ["Edit"] },
    });
    await press("Share");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["See", "Edit", "Share"]);
    await spoken("Edit, See were ticked too");
    await press("Edit");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["See"]);
    await spoken("Share was unticked too");
  });

  it("doesn't give a right whose need can't be given, nor take one that a locked right needs", () => {
    draw({
      options: [
        { value: "a", label: "A", disabled: true },
        { value: "b", label: "B" },
        { value: "c", label: "C" },
        { value: "d", label: "D", disabled: true },
      ],
      requires: { b: "a", d: "c" },
      defaultValue: ["c", "d"],
    });
    expect(box("B")).toHaveAttribute("aria-disabled", "true");
    expect(box("C")).toHaveAttribute("aria-disabled", "true");
    expect(box("C")).toBeChecked();
  });

  it("is a grid with levels, in which each box has a whole name", async () => {
    const onValueChange = vi.fn();
    const { container } = draw({
      levels,
      requires: { write: "read" },
      onValueChange,
      options: [
        {
          value: "money",
          label: "Money",
          children: [
            { value: "invoices", label: "Invoices" },
            { value: "audit", label: "Audit log", levels: ["read"] },
          ],
        },
        { value: "members", label: "Members" },
      ],
    });
    expect(screen.getAllByRole("checkbox").map((each) => each.getAttribute("aria-label"))).toEqual([
      "All, Read",
      "All, Write",
      "Money, Read",
      "Money, Write",
      "Invoices, Read",
      "Invoices, Write",
      "Audit log, Read",
      "Members, Read",
      "Members, Write",
    ]);
    await press("Money, Write");
    expect(onValueChange.mock.lastCall?.[0]).toEqual(["invoices:read", "invoices:write"]);
    await spoken("Invoices, Read was ticked too");
    expect(box("Money, Read")).toHaveAttribute("aria-checked", "mixed");
    expect(box("Money, Write")).toBeChecked();
    await press("All, Read");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([
      "invoices:read",
      "invoices:write",
      "audit:read",
      "members:read",
    ]);
    await press("All, Read");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
    await expectNoA11yViolations(container);
  });

  it("reads and hands out whole branches in the grid, and keeps what it doesn't know", async () => {
    const onValueChange = vi.fn();
    draw({
      levels,
      returns: "top",
      defaultValue: ["money:read", "other", "gone:write"],
      onValueChange,
      options: [
        { value: "money", label: "Money", children: [{ value: "in:out", label: "In and out" }] },
      ],
    });
    expect(box("In and out, Read")).toBeChecked();
    await press("In and out, Write");
    expect(onValueChange.mock.lastCall?.[0].sort()).toEqual([
      "gone:write",
      "money:read",
      "money:write",
      "other",
    ]);
  });

  it("follows its owner, who may refuse a change", async () => {
    render(<Owner />);
    await press("Invoices");
    expect(box("Invoices")).toBeChecked();
    await press("Payouts");
    expect(box("Payouts")).not.toBeChecked();
  });

  it("shows a role that can't be changed, and submits it", async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <CheckboxTree
          aria-label="Rights"
          name="right"
          readOnly
          options={options}
          value={["money"]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    await press("Members");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box("Members")).toHaveAttribute("aria-readonly", "true");
    expect(sent()).toEqual(["right=invoices", "right=payouts", "right=audit"]);
  });

  it("takes its name, its error and its reset from the form around it", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="right">
          <FieldLabel>What may they do?</FieldLabel>
          <CheckboxTree options={options} required />
          <FieldError match="valueMissing">Tick at least one.</FieldError>
        </Field>
        <button type="submit">Send</button>
        <button type="reset">Start again</button>
      </Form>,
    );
    const group = screen.getByRole("group", { name: "What may they do?" });
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(group).toHaveAccessibleDescription("Tick at least one.");
    await waitFor(() => expect(box("Money")).toHaveFocus());
    expect(box("Members")).toHaveAttribute("aria-invalid", "true");
    await press("Members");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(sent()).toEqual(["right=members"]);
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(box("Members")).not.toBeChecked());
  });

  it("is out of use as a whole", () => {
    render(
      <form>
        <CheckboxTree
          aria-label="Rights"
          name="right"
          disabled
          options={options}
          value={["money"]}
        />
      </form>,
    );
    for (const each of screen.getAllByRole("checkbox")) {
      expect(each).toHaveAttribute("aria-disabled", "true");
    }
    expect(sent()).toEqual([]);
  });

  it("draws labels of your own, and speaks another language", async () => {
    draw({
      options: [{ value: "a", label: "Geld", children: [{ value: "b", label: "Rechnungen" }] }],
      renderLabel: ({ label }, { ticked, total }) => `${label} (${ticked}/${total})`,
      labels: { count: (some, all) => `${some} von ${all}`, toggle: (name) => `Teile: ${name}` },
      defaultValue: ["b"],
    });
    expect(box("Geld (1/1)")).toHaveAccessibleDescription("1 von 1");
    expect(screen.getByRole("button", { name: "Teile: Geld" })).toBeInTheDocument();
  });

  it("is whole on a server, and empty without options", () => {
    const html = renderToString(
      <CheckboxTree aria-label="Rights" options={options} levels={levels} value={["money:read"]} />,
    );
    expect(html).toContain("Audit log");
    draw({ options: [] });
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
