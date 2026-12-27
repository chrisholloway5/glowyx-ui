import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { OptionNode } from "../../lib/option-tree.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  TreeSelect,
  TreeSelectContent,
  type TreeSelectContentProps,
  type TreeSelectProps,
  TreeSelectTrigger,
  type TreeSelectTriggerProps,
} from "./tree-select.js";

const world: OptionNode[] = [
  {
    value: "europe",
    label: "Europe",
    children: [
      {
        value: "norway",
        label: "Norway",
        children: [
          { value: "oslo", label: "Oslo" },
          { value: "bergen", label: "Bergen" },
        ],
      },
      { value: "malta", label: "Malta" },
    ],
  },
  {
    value: "asia",
    label: "Asia",
    children: [
      { value: "japan", label: "Japan" },
      { value: "nepal", label: "Nepal", disabled: true },
    ],
  },
  { value: "moon", label: "Moon" },
];

type Parts = { trigger?: TreeSelectTriggerProps; content?: TreeSelectContentProps };
const element = (props: Partial<TreeSelectProps> = {}, { trigger, content }: Parts = {}) => (
  <TreeSelect {...({ options: world, ...props } as TreeSelectProps)}>
    <TreeSelectTrigger aria-label="Place" placeholder="Choose a place" {...trigger} />
    <TreeSelectContent {...content} />
  </TreeSelect>
);
const draw = (props?: Partial<TreeSelectProps>, parts?: Parts) => render(element(props, parts));

const field = () => screen.getByRole("combobox", { name: "Place" });
const open = async () => {
  await userEvent.click(field());
  const tree = await screen.findByRole("tree", { name: "Place" });
  // The focus comes a moment after the list: a key that is quicker would go to the field.
  await waitFor(() =>
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement),
  );
  return tree;
};
const row = (name: string) => screen.getByRole("treeitem", { name });
const press = (name: string) => userEvent.click(row(name));
const names = () => screen.queryAllByRole("treeitem").map((one) => one.textContent);
const search = () => screen.getByRole("searchbox", { name: "Search" });
/** The arrow is for the mouse alone, so it has no name. */
const arrow = (name: string) =>
  row(name).querySelector("[data-slot=tree-select-arrow]") as HTMLElement;
const isClosed = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
const sent = (name = "place") =>
  new FormData(document.querySelector("form") as HTMLFormElement).getAll(name);

/** Holds the value itself, and gets branches. */
function Owner() {
  const [value, setValue] = useState<string[]>(["norway"]);
  return element({ multiple: true, value, onValueChange: setValue, returns: "top" });
}

describe("one choice", () => {
  it("chooses with a press on the row, closes and gives the focus back", async () => {
    const onValueChange = vi.fn();
    draw({ onValueChange });
    expect(field()).toHaveAccessibleDescription("Choose a place");
    await open();
    expect(names()).toEqual(["Europe", "Asia", "Moon"]);
    await userEvent.click(arrow("Europe"));
    expect(names()).toEqual(["Europe", "Norway", "Malta", "Asia", "Moon"]);
    expect(onValueChange).not.toHaveBeenCalled();
    await press("Norway");
    expect(onValueChange.mock.calls).toEqual([["norway"]]);
    await isClosed();
    expect(field()).toHaveTextContent("Norway");
    expect(field()).toHaveFocus();
  });

  it("opens at what is chosen, with the way to it open", async () => {
    const onExpandedChange = vi.fn();
    draw({ defaultValue: "bergen", onExpandedChange });
    await open();
    expect(row("Bergen")).toHaveAttribute("aria-selected", "true");
    expect(row("Bergen")).toHaveAttribute("tabindex", "0");
    expect(row("Oslo")).toHaveAttribute("aria-selected", "false");
    expect(names()).toEqual([...["Europe", "Norway", "Oslo", "Bergen", "Malta", "Asia", "Moon"]]);
    expect(onExpandedChange.mock.calls).toEqual([[["europe", "norway"]]]);
  });

  it("closes on a press on what is chosen already, without a word", async () => {
    const onValueChange = vi.fn();
    draw({ defaultValue: "moon", onValueChange });
    await open();
    await press("Moon");
    await isClosed();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("opens a branch that can't be chosen itself", async () => {
    const onValueChange = vi.fn();
    draw({ selectable: "leaves", onValueChange });
    await open();
    expect(row("Europe")).not.toHaveAttribute("aria-selected");
    await press("Europe");
    expect(row("Europe")).toHaveAttribute("aria-expanded", "true");
    await press("Malta");
    expect(onValueChange.mock.calls).toEqual([["malta"]]);
  });

  it("leaves alone what is disabled, and what is below it", async () => {
    const onValueChange = vi.fn();
    const options = world.map((option) => ({ ...option, disabled: option.value === "europe" }));
    draw({ options, onValueChange });
    await open();
    // No dead press: there is something to see below it.
    await press("Europe");
    expect(row("Malta")).toHaveAttribute("aria-disabled", "true");
    await press("Malta");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows the way from the top, the name of an option that isn't here, or its value", () => {
    const { rerender } = draw({ value: "oslo" }, { trigger: { display: "path" } });
    expect(field()).toHaveTextContent("Europe / Norway / Oslo");
    // Each by itself, or two English names in a row would change places on a page from right to left.
    const names = [...field().querySelectorAll("bdi")].map(({ textContent }) => textContent);
    expect(names).toEqual(["Europe", "Norway"]);
    rerender(element({ value: "mars", knownOptions: [{ value: "mars", label: "Mars" }] }));
    expect(field()).toHaveTextContent("Mars");
    rerender(element({ value: "mars" }));
    expect(field()).toHaveTextContent("mars");
  });

  it("keeps to its owner's value", async () => {
    const onValueChange = vi.fn();
    draw({ value: "moon", onValueChange });
    await open();
    await press("Asia");
    expect(onValueChange.mock.calls).toEqual([["asia"]]);
    await isClosed();
    expect(field()).toHaveTextContent("Moon");
  });

  it("is emptied with the button", async () => {
    const onValueChange = vi.fn();
    draw({ defaultValue: "moon", onValueChange }, { trigger: { clearable: true } });
    await userEvent.click(screen.getByRole("button", { name: "Clear Place" }));
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(field()).toHaveAccessibleDescription("Choose a place");
  });
});

describe("several choices", () => {
  it("ticks what is below a branch, says mixed, and shows a whole branch as one chip", async () => {
    const onValueChange = vi.fn();
    draw({ multiple: true, defaultExpanded: "all", onValueChange });
    const tree = await open();
    expect(tree).toHaveAttribute("aria-multiselectable", "true");
    await press("Oslo");
    expect(row("Norway")).toHaveAttribute("aria-checked", "mixed");
    expect(row("Oslo")).not.toHaveAttribute("aria-selected");
    await press("Norway");
    expect(row("Norway")).toHaveAttribute("aria-checked", "true");
    expect(row("Europe")).toHaveAttribute("aria-checked", "mixed");
    await press("Malta");
    expect(row("Europe")).toHaveAttribute("aria-checked", "true");
    expect(onValueChange.mock.lastCall).toEqual([["oslo", "bergen", "malta"]]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await isClosed();
    expect(field()).toHaveAccessibleName("Place");
    expect(field().querySelector("[data-slot=field-trigger-all]")).toHaveTextContent(/^Europe$/);
  });

  it("gives the ends of the branches, the highest whole ones, or both", async () => {
    for (const [returns, expected] of [
      ["leaves", ["oslo", "bergen"]],
      ["top", ["norway"]],
      ["all", ["norway", "oslo", "bergen"]],
    ] as const) {
      const onValueChange = vi.fn();
      const { unmount } = draw({
        multiple: true,
        returns,
        defaultExpanded: 1,
        onValueChange,
      });
      await open();
      await press("Norway");
      expect(onValueChange.mock.calls).toEqual([[expected]]);
      unmount();
    }
  });

  it("turns a whole branch to mixed when it gets another child, whatever it returns", async () => {
    const spain = { value: "spain", label: "Spain" };
    const more = world.map((option) =>
      option.value === "europe"
        ? { ...option, children: [...(option.children ?? []), spain] }
        : option,
    );
    const props = { multiple: true, returns: "top", defaultValue: ["europe"] } as const;
    const { rerender } = draw(props);
    await open();
    expect(row("Europe")).toHaveAttribute("aria-checked", "true");
    rerender(element({ ...props, options: more }));
    expect(row("Europe")).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(arrow("Europe"));
    expect(row("Spain")).toHaveAttribute("aria-checked", "false");
    expect(row("Malta")).toHaveAttribute("aria-checked", "true");
  });

  it("takes a value of its owner's that names a branch", async () => {
    render(<Owner />);
    await open();
    await userEvent.click(arrow("Norway"));
    expect(row("Oslo")).toHaveAttribute("aria-checked", "true");
    await press("Oslo");
    expect(row("Norway")).toHaveAttribute("aria-checked", "mixed");
    await press("Oslo");
    expect(row("Norway")).toHaveAttribute("aria-checked", "true");
  });

  it("ticks each by itself when they aren't linked, in the order of the tree", async () => {
    const onValueChange = vi.fn();
    draw({ multiple: true, linked: false, defaultValue: ["malta"], onValueChange });
    await open();
    await press("Europe");
    expect(onValueChange.mock.calls).toEqual([[["europe", "malta"]]]);
    expect(row("Norway")).toHaveAttribute("aria-checked", "false");
    await press("Malta");
    expect(onValueChange.mock.lastCall).toEqual([["europe"]]);
  });

  it("has boxes only at the ends when only they can be chosen", async () => {
    draw({ multiple: true, selectable: "leaves" });
    await open();
    await press("Asia");
    expect(row("Asia")).not.toHaveAttribute("aria-checked");
    await press("Japan");
    expect(row("Japan")).toHaveAttribute("aria-checked", "true");
  });

  it("shows how many are ticked, and keeps what is disabled when it is emptied", async () => {
    const onValueChange = vi.fn();
    draw(
      { multiple: true, defaultValue: ["asia", "nepal", "moon"], onValueChange },
      { trigger: { display: "count", clearable: true } },
    );
    expect(field()).toHaveTextContent("3 chosen");
    await userEvent.click(screen.getByRole("button", { name: "Clear Place" }));
    expect(onValueChange.mock.calls).toEqual([[["nepal"]]]);
  });
});

describe("the keys", () => {
  it("go from the search into the tree, through it, and back", async () => {
    draw();
    await open();
    expect(search()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(row("Europe")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowDown}");
    expect(row("Oslo")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(row("Norway")).toHaveFocus();
    expect(row("Norway")).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("*{End}{Home}{ArrowUp}");
    expect(search()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}m");
    expect(search()).toHaveFocus();
    expect(search()).toHaveValue("m");
  });

  it("choose with Enter and with Space, and never twice for one long press", async () => {
    const onValueChange = vi.fn();
    draw({ multiple: true, onValueChange });
    await open();
    await userEvent.keyboard("{ArrowDown}{End} ");
    expect(row("Moon")).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Enter}");
    expect(row("Moon")).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{ >3/}");
    expect(row("Moon")).toHaveAttribute("aria-checked", "true");
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it("begin in the tree when there is no search, where letters find a row", async () => {
    draw({ defaultValue: "asia" }, { content: { searchable: false } });
    await open();
    await waitFor(() => expect(row("Asia")).toHaveFocus());
    await userEvent.keyboard("m");
    expect(row("Moon")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await isClosed();
    expect(field()).toHaveTextContent("Moon");
  });
});

describe("the search", () => {
  it("opens the way to what it finds, and is as before when it is emptied", async () => {
    const onExpandedChange = vi.fn();
    draw({ defaultExpanded: ["asia"], onExpandedChange });
    await open();
    const before = names();
    await userEvent.keyboard("berg");
    expect(names()).toEqual(["Europe", "Norway", "Bergen"]);
    const faint = (name: string) =>
      within(row(name)).getByText(name).classList.contains("text-muted-foreground");
    expect([faint("Norway"), faint("Bergen")]).toEqual([true, false]);
    // Down goes to what was found, not to the way there.
    await userEvent.keyboard("{Enter}");
    expect(row("Bergen")).toHaveFocus();
    await userEvent.click(search());
    await userEvent.keyboard("{Escape}");
    expect(names()).toEqual(before);
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows all below what it finds, which can be opened", async () => {
    draw({ multiple: true });
    await open();
    await userEvent.keyboard("norw");
    expect(names()).toEqual(["Europe", "Norway"]);
    await userEvent.click(arrow("Norway"));
    expect(names()).toEqual(["Europe", "Norway", "Oslo", "Bergen"]);
    // The box of the way counts what is hidden too.
    await press("Norway");
    expect(row("Europe")).toHaveAttribute("aria-checked", "mixed");
  });

  it("says that nothing was found, and how many were beyond what it shows", async () => {
    const options = Array.from({ length: 1240 }, (_, at) => ({
      value: `${at}`,
      label: `Part ${at}`,
    }));
    draw({ options });
    await open();
    await userEvent.keyboard("part");
    expect(names()).toHaveLength(100);
    expect(
      screen.getByText("100 of 1,240 shown. Type more to find the others."),
    ).toBeInTheDocument();
    await userEvent.keyboard("y");
    expect(screen.getByText("Nothing found", { selector: "p" })).toBeInTheDocument();
    expect(screen.queryByRole("tree")).not.toBeInTheDocument();
  });
});

describe("branches that load", () => {
  const remote: OptionNode[] = [{ value: "moon", label: "Moon", hasChildren: true }];

  it("come when they are opened, once, and take the tick of their parent", async () => {
    let arrive: (children: OptionNode[]) => void = () => {};
    const loadChildren = vi.fn(() => new Promise<OptionNode[]>((resolve) => (arrive = resolve)));
    draw({ options: remote, loadChildren, multiple: true, defaultValue: ["moon"] });
    await open();
    await userEvent.click(arrow("Moon"));
    expect(row("Moon")).toHaveAttribute("aria-busy", "true");
    // Closed and opened again on the way.
    await userEvent.keyboard("{Escape}");
    await isClosed();
    await open();
    expect(loadChildren).toHaveBeenCalledTimes(1);
    await act(async () => arrive([{ value: "crater", label: "Crater" }]));
    expect(row("Crater")).toHaveAttribute("aria-checked", "true");
    expect(row("Moon")).not.toHaveAttribute("aria-busy");
  });

  it("offer another try when they fail, and say so", async () => {
    const loadChildren = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce([{ value: "crater", label: "Crater" }]);
    draw({ options: remote, loadChildren });
    await open();
    await userEvent.click(arrow("Moon"));
    const retry = await screen.findByText("Not loaded. Try again");
    await waitFor(() => expect(screen.getByText("Moon couldn't be loaded")).toBeInTheDocument());
    await userEvent.click(retry);
    expect(await screen.findByRole("treeitem", { name: "Crater" })).toBeInTheDocument();
    expect(screen.queryByText("Not loaded. Try again")).not.toBeInTheDocument();
  });

  it("lose their arrow when nothing is in them", async () => {
    draw({ options: remote, loadChildren: async () => [] });
    await open();
    await userEvent.click(arrow("Moon"));
    await waitFor(() => expect(row("Moon")).not.toHaveAttribute("aria-expanded"));
  });
});

describe("in a form", () => {
  it("sends one entry for each value, in the way that returns says", async () => {
    render(
      <form>
        {element({
          multiple: true,
          returns: "top",
          name: "place",
          defaultValue: ["norway", "moon"],
        })}
      </form>,
    );
    expect(sent()).toEqual(["norway", "moon"]);
    await open();
    await press("Norway");
    expect(sent()).toEqual(["moon"]);
  });

  it("goes back to its first value with the form", async () => {
    render(
      <form>
        {element({ name: "place", defaultValue: "moon" })}
        <button type="reset">Reset</button>
      </form>,
    );
    await open();
    await press("Asia");
    expect(sent()).toEqual(["asia"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(sent()).toEqual(["moon"]));
    expect(field()).toHaveTextContent("Moon");
  });

  it("belongs to its Field: name, message and focus", async () => {
    render(
      <Form onSubmit={(event) => event.preventDefault()}>
        <Field name="place">
          <FieldLabel>Place</FieldLabel>
          <TreeSelect options={world} required>
            <TreeSelectTrigger />
            <TreeSelectContent />
          </TreeSelect>
          <FieldError match="valueMissing">Choose a place.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(field()).toHaveAttribute("aria-required", "true");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Choose a place.")).toBeInTheDocument();
    await waitFor(() => expect(field()).toHaveFocus());
    expect(field()).toHaveAttribute("aria-invalid", "true");
    await open();
    // The search isn't the Field's control.
    expect(search()).toHaveAccessibleName("Search");
    expect(search()).not.toHaveAttribute("aria-invalid", "true");
    await press("Moon");
    expect(sent()).toEqual(["moon"]);
  });

  it("opens nothing when it is disabled or read-only", async () => {
    const { rerender } = draw({ readOnly: true, defaultValue: "moon" });
    await userEvent.click(field());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(element({ disabled: true }));
    expect(field()).toBeDisabled();
  });
});

describe("the popup", () => {
  it("says that options are on their way, or that there are none", async () => {
    const { rerender } = draw({ options: [], loading: true, open: true });
    expect(await screen.findByText("Loading")).toBeInTheDocument();
    rerender(element({ options: [], open: true }));
    expect(screen.getByText("Nothing to choose from")).toBeInTheDocument();
  });

  it("draws labels of the app's own, and hands refs and classes on", async () => {
    const trigger = createRef<HTMLButtonElement>();
    const content = createRef<HTMLDivElement>();
    render(
      <TreeSelect options={world} defaultOpen>
        <TreeSelectTrigger ref={trigger} aria-label="Place" className="w-40" />
        <TreeSelectContent
          ref={content}
          className="w-80"
          renderLabel={({ label }, state) => `${label}${state.open ? " (open)" : ""}`}
        />
      </TreeSelect>,
    );
    await userEvent.click(arrow("Europe"));
    expect(row("Europe (open)")).toBeInTheDocument();
    expect(trigger.current).toHaveAttribute("role", "combobox");
    expect(content.current).toHaveClass("w-80");
  });

  it("draws a row again only when something of its own has changed", async () => {
    const renderLabel = vi.fn(({ label }: OptionNode) => label);
    const options = Array.from({ length: 150 }, (_, at) => ({
      value: `${at}`,
      label: `Part ${at}`,
    }));
    draw({ options, multiple: true }, { content: { renderLabel } });
    await open();
    renderLabel.mockClear();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await press("Part 7");
    // The rows that the focus left and came to, and the one with the tick.
    expect(renderLabel.mock.calls.length).toBeLessThan(20);
  });

  it("opens with 10,000 options, of which few are in the page", async () => {
    const options = Array.from({ length: 100 }, (_, at) => ({
      value: `${at}`,
      label: `Group ${at}`,
      children: Array.from({ length: 100 }, (_, below) => ({
        value: `${at}-${below}`,
        label: `Part ${at}-${below}`,
      })),
    }));
    draw({ options, defaultExpanded: "all", defaultValue: "50-50" });
    await open();
    expect(screen.getAllByRole("treeitem").length).toBeLessThan(200);
    // What is chosen is there, however far down.
    expect(row("Part 50-50")).toHaveAttribute("aria-selected", "true");
  });

  it("has no faults that axe finds, open and closed", async () => {
    const { container } = draw({ multiple: true, defaultValue: ["norway"] });
    await expectNoA11yViolations(container);
    await open();
    await expectNoA11yViolations(screen.getByRole("dialog"));
  });

  it("is drawn on a server", () => {
    const html = renderToString(
      element({ defaultValue: "oslo" }, { trigger: { display: "path" } }),
    );
    expect(html).toContain("Oslo");
  });
});
