import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TreeNode } from "../lib/tree-data.js";
import { type UseTreeOptions, type UseTreeReturn, useTree } from "./use-tree.js";

const garden: TreeNode[] = [
  {
    id: "fruit",
    label: "Fruit",
    children: [
      { id: "apple", label: "Apple" },
      {
        id: "berries",
        label: "Berries",
        children: [
          { id: "blueberry", label: "Blueberry" },
          { id: "blackberry", label: "Blackberry" },
        ],
      },
      { id: "cherry", label: "Cherry", disabled: true },
    ],
  },
  { id: "herbs", label: "Herbs", children: [{ id: "mint", label: "Mint" }] },
  { id: "empty", label: "Empty bed", children: [] },
];

let tree: UseTreeReturn;

function Tree({ nodes = garden, ...options }: Partial<UseTreeOptions<TreeNode>>) {
  tree = useTree({ nodes, ...options });
  return (
    <ul {...tree.treeProps} aria-label="Garden">
      {tree.rows.map((row) => (
        <li key={row.id} {...tree.rowProps(row)}>
          <span data-testid={`toggle-${row.id}`} {...tree.toggleProps(row)}>
            {">"}
          </span>
          {row.label}
          <button type="button" tabIndex={-1}>{`More on ${row.id}`}</button>
        </li>
      ))}
    </ul>
  );
}

interface Person {
  key: number;
  name: string;
  team?: Person[];
}
const people: Person[] = [{ key: 1, name: "Ada", team: [{ key: 2, name: "Ben" }] }];

function People() {
  const { rows, treeProps, rowProps } = useTree({
    nodes: people,
    getId: (person) => String(person.key),
    getChildren: (person) => person.team,
    getLabel: (person) => person.name,
    defaultExpanded: true,
  });
  return (
    <ul {...treeProps} aria-label="People">
      {rows.map((one) => (
        <li key={one.id} {...rowProps(one)}>{`${one.level} ${one.label} ${one.node.key}`}</li>
      ))}
    </ul>
  );
}

const remote: TreeNode[] = [
  { id: "disk", label: "Disk", hasChildren: true },
  { id: "note", label: "Note" },
];
/** Holds the nodes, and lets the test answer. */
function Remote({
  answers,
  onSelectedChange,
}: {
  answers: { load: (id: string) => Promise<TreeNode[]> };
  onSelectedChange?: (selected: string[]) => void;
}) {
  const [nodes, setNodes] = useState(remote);
  return (
    <Tree
      nodes={nodes}
      selectionMode="checkbox"
      onSelectedChange={onSelectedChange}
      loadChildren={async ({ id }) => {
        const children = await answers.load(id);
        setNodes((now) => now.map((node) => (node.id === id ? { ...node, children } : node)));
      }}
    />
  );
}

/** The ids of what is shown. */
const drawn = () => tree.rows.map((row) => row.id).join(" ");
const row = (id: string) =>
  screen.getAllByRole("treeitem").find((item) => item.dataset.treeRow === id) as HTMLElement;
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.treeRow;
const stops = () =>
  screen
    .getAllByRole("treeitem")
    .flatMap((item) => (item.tabIndex === 0 ? item.dataset.treeRow : []));

afterEach(() => {
  vi.useRealTimers();
});

describe("what is shown", () => {
  it("has only what is open, each row with its place for a screen reader", () => {
    render(<Tree defaultExpanded={["fruit"]} />);
    expect(drawn()).toBe("fruit apple berries cherry herbs empty");
    const berries = row("berries");
    expect(berries).toHaveAttribute("aria-level", "2");
    expect(berries).toHaveAttribute("aria-posinset", "2");
    expect(berries).toHaveAttribute("aria-setsize", "3");
    expect(berries).toHaveAttribute("aria-expanded", "false");
    expect(row("fruit")).toHaveAttribute("aria-expanded", "true");
  });

  it("gives a row without children no aria-expanded, nor one whose list is empty", () => {
    render(<Tree defaultExpanded />);
    expect(row("mint")).not.toHaveAttribute("aria-expanded");
    expect(row("empty")).not.toHaveAttribute("aria-expanded");
  });

  it("opens and closes all, tells its owner, and keeps its functions", () => {
    const onExpandedChange = vi.fn();
    render(<Tree onExpandedChange={onExpandedChange} />);
    const { expandAll, collapseAll } = tree;
    act(expandAll);
    expect(drawn()).toBe("fruit apple berries blueberry blackberry cherry herbs mint empty");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["fruit", "berries", "herbs"]);
    act(tree.expandAll);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    act(collapseAll);
    expect(drawn()).toBe("fruit herbs empty");
    expect(tree.expandAll).toBe(expandAll);
  });

  it("leaves what is open to its owner", async () => {
    const onExpandedChange = vi.fn();
    render(<Tree expanded={["herbs"]} onExpandedChange={onExpandedChange} />);
    act(() => tree.toggle("herbs"));
    expect(onExpandedChange).toHaveBeenCalledWith([]);
    expect(drawn()).toBe("fruit herbs mint empty");
  });

  it("reads nodes of another shape", () => {
    render(<People />);
    expect(screen.getAllByRole("treeitem").map((item) => item.textContent)).toEqual([
      "1 Ada 1",
      "2 Ben 2",
    ]);
  });

  it("cuts a node that holds itself, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const loop: TreeNode & { children: TreeNode[] } = { id: "a", label: "A", children: [] };
    loop.children.push(loop, { id: "b", label: "B" });
    render(<Tree nodes={[loop]} defaultExpanded selectionMode="checkbox" />);
    expect(drawn()).toBe("a b");
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("is drawn on a server, with one stop", () => {
    const html = renderToString(
      <Tree defaultExpanded defaultSelected={["mint"]} selectionMode="single" />,
    );
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toMatch(/tabindex="0" data-tree-row="mint"/);
  });
});

describe("keys", () => {
  it("goes up, down, to the ends, in and out", async () => {
    const user = userEvent.setup();
    render(<Tree />);
    await user.tab();
    expect(focused()).toBe("fruit");
    // Opens it and stays, then goes in.
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("fruit");
    expect(row("fruit")).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("apple");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("apple");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(focused()).toBe("cherry");
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("fruit");
    await user.keyboard("{ArrowLeft}");
    expect(row("fruit")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{End}");
    expect(focused()).toBe("empty");
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe("empty");
    await user.keyboard("{Home}{ArrowUp}");
    expect(focused()).toBe("fruit");
    expect(stops()).toEqual(["fruit"]);
  });

  it("mirrors left and right from right to left", async () => {
    const user = userEvent.setup();
    render(
      <div style={{ direction: "rtl" }}>
        <Tree />
      </div>,
    );
    await user.tab();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(focused()).toBe("apple");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(drawn()).toBe("fruit herbs empty");
  });

  it("opens all beside it with a star", async () => {
    const user = userEvent.setup();
    render(<Tree />);
    await user.tab();
    await user.keyboard("*");
    expect(drawn()).toBe("fruit apple berries cherry herbs mint empty");
    expect(focused()).toBe("fruit");
  });

  it("builds one word from letters typed quickly, and starts anew after a pause", async () => {
    const user = userEvent.setup();
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    render(<Tree defaultExpanded />);
    await user.tab();
    await user.keyboard("b");
    expect(focused()).toBe("berries");
    await user.keyboard("la");
    expect(focused()).toBe("blackberry");
    now.mockReturnValue(3000);
    await user.keyboard("b");
    expect(focused()).toBe("berries");
    // The same letter again goes on to the next one.
    await user.keyboard("b");
    expect(focused()).toBe("blueberry");
    now.mockReturnValue(6000);
    await user.keyboard("m");
    expect(focused()).toBe("mint");
    now.mockRestore();
  });

  it("takes a space for a part of the word only where a name goes on with it", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="single" onSelectedChange={onSelectedChange} />);
    await user.tab();
    await user.keyboard("empty ");
    expect(focused()).toBe("empty");
    expect(onSelectedChange).not.toHaveBeenCalled();
    await user.keyboard("b ");
    expect(onSelectedChange).toHaveBeenCalledWith(["empty"]);
  });

  it("finds a name without its accents", async () => {
    const user = userEvent.setup();
    render(
      <Tree
        nodes={[
          { id: "a", label: "Porto" },
          { id: "b", label: "Évora" },
        ]}
      />,
    );
    await user.tab();
    await user.keyboard("ev");
    expect(focused()).toBe("b");
  });

  it("leaves keys alone that are meant for something in a row, or for the browser", async () => {
    render(<Tree selectionMode="multiple" />);
    act(() => screen.getByRole("button", { name: "More on fruit" }).focus());
    for (const key of [" ", "Enter", "ArrowRight"]) {
      expect(fireEvent.keyDown(document.activeElement as Element, { key })).toBe(true);
    }
    act(() => row("fruit").focus());
    expect(fireEvent.keyDown(row("fruit"), { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(fireEvent.keyDown(row("fruit"), { key: "f", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(row("fruit"), { key: "F5" })).toBe(true);
    expect(drawn()).toBe("fruit herbs empty");
  });
});

describe("the focus", () => {
  it("enters at the chosen row, and at the closed row that holds it", async () => {
    const user = userEvent.setup();
    render(
      <Tree selectionMode="single" defaultSelected={["blackberry"]} defaultExpanded={["fruit"]} />,
    );
    expect(stops()).toEqual(["berries"]);
    act(() => tree.toggle("berries"));
    expect(stops()).toEqual(["blackberry"]);
    await user.tab();
    await user.keyboard("{Home}");
    expect(stops()).toEqual(["fruit"]);
    act(() => (document.activeElement as HTMLElement).blur());
    expect(stops()).toEqual(["blackberry"]);
  });

  it("comes back to where it was when nothing is chosen", async () => {
    const user = userEvent.setup();
    render(<Tree />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    act(() => (document.activeElement as HTMLElement).blur());
    expect(stops()).toEqual(["herbs"]);
  });

  it("goes to the parent when that is closed, however far above", async () => {
    render(<Tree defaultExpanded />);
    act(() => row("blueberry").focus());
    act(() => tree.toggle("berries"));
    expect(focused()).toBe("berries");
    act(() => tree.toggle("berries"));
    act(() => row("blueberry").focus());
    act(() => tree.toggle("fruit"));
    expect(focused()).toBe("fruit");
  });

  it("goes to the next sibling when the row is deleted, else the one before, else the parent", () => {
    const without = (nodes: readonly TreeNode[], id: string): TreeNode[] =>
      nodes
        .filter((node) => node.id !== id)
        .map((node) => (node.children ? { ...node, children: without(node.children, id) } : node));
    let nodes = garden;
    const { rerender } = render(<Tree nodes={nodes} defaultExpanded />);
    const remove = (id: string) => {
      nodes = without(nodes, id);
      rerender(<Tree nodes={nodes} defaultExpanded />);
    };
    act(() => row("apple").focus());
    remove("apple");
    expect(focused()).toBe("berries");
    act(() => row("blackberry").focus());
    remove("blackberry");
    expect(focused()).toBe("blueberry");
    // Also when the focus was on a button of the row.
    act(() => screen.getByRole("button", { name: "More on blueberry" }).focus());
    remove("blueberry");
    expect(focused()).toBe("berries");
  });

  it("stays away when a row goes that didn't have it", () => {
    const { rerender } = render(<Tree />);
    act(() => row("fruit").focus());
    act(() => row("fruit").blur());
    rerender(<Tree nodes={garden.slice(1)} />);
    expect(document.body).toHaveFocus();
    expect(stops()).toEqual(["herbs"]);
  });

  it("reveals a node under closed ones, and focuses it when asked", () => {
    render(<Tree />);
    act(() => tree.reveal("blackberry"));
    expect(drawn()).toBe("fruit apple berries blueberry blackberry cherry herbs empty");
    expect(document.body).toHaveFocus();
    act(() => tree.collapseAll());
    act(() => tree.reveal("mint", { focus: true }));
    expect(focused()).toBe("mint");
    act(() => tree.reveal("nowhere", { focus: true }));
    expect(focused()).toBe("mint");
  });

  it("reveals nothing, and takes no focus, when the owner keeps it closed", () => {
    render(<Tree expanded={[]} />);
    act(() => tree.reveal("mint", { focus: true }));
    expect(document.body).toHaveFocus();
    expect(stops()).toEqual(["fruit"]);
  });
});

describe("choosing", () => {
  it("says nothing of it in a tree without choice", () => {
    render(<Tree />);
    expect(row("fruit")).not.toHaveAttribute("aria-selected");
    expect(row("fruit")).not.toHaveAttribute("aria-checked");
    expect(screen.getByRole("tree")).not.toHaveAttribute("aria-multiselectable");
  });

  it("chooses one by a press or Space, but none that is disabled", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="single" defaultExpanded onSelectedChange={onSelectedChange} />);
    await user.click(row("apple"));
    expect(row("apple")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown} ");
    expect(onSelectedChange.mock.calls).toEqual([[["apple"]], [["berries"]]]);
    await user.click(row("cherry"));
    await user.keyboard(" {Enter}");
    // A second press on the chosen one changes nothing.
    await user.click(row("berries"));
    expect(onSelectedChange).toHaveBeenCalledTimes(2);
    expect(row("cherry")).not.toHaveAttribute("aria-selected");
    expect(row("cherry")).toHaveAttribute("aria-disabled", "true");
    expect(row("mint")).toHaveAttribute("aria-selected", "false");
  });

  it("opens by the arrow without choosing, also when it is pressed twice", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="single" onSelectedChange={onSelectedChange} />);
    await user.click(screen.getByTestId("toggle-herbs"));
    expect(drawn()).toBe("fruit herbs mint empty");
    await user.dblClick(screen.getByTestId("toggle-herbs"));
    expect(drawn()).toBe("fruit herbs mint empty");
    await user.click(screen.getByRole("button", { name: "More on herbs" }));
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("takes a press on the empty place of an arrow for the row", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    const onAction = vi.fn();
    render(
      <Tree
        selectionMode="single"
        defaultExpanded
        onExpandedChange={onExpandedChange}
        onAction={onAction}
      />,
    );
    await user.dblClick(screen.getByTestId("toggle-mint"));
    expect(row("mint")).toHaveAttribute("aria-selected", "true");
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("opens by a press where nothing can be chosen, and by a double press where it can", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Tree />);
    await user.click(row("herbs"));
    expect(drawn()).toBe("fruit herbs mint empty");
    unmount();
    render(<Tree selectionMode="single" />);
    await user.dblClick(row("herbs"));
    expect(drawn()).toBe("fruit herbs mint empty");
  });

  it("runs the action by Enter and a double press, but not for a disabled node", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Tree selectionMode="single" defaultExpanded onAction={onAction} />);
    await user.dblClick(row("mint"));
    expect(onAction.mock.calls).toEqual([[{ id: "mint", label: "Mint" }]]);
    await user.keyboard("{Enter}");
    expect(onAction).toHaveBeenCalledTimes(2);
    act(() => row("cherry").focus());
    await user.keyboard("{Enter}");
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  it("chooses several with the keys that people know", async () => {
    const user = userEvent.setup();
    render(<Tree selectionMode="multiple" defaultExpanded />);
    const chosen = () =>
      tree.rows
        .filter((one) => one.checked)
        .map((one) => one.id)
        .join(" ");
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.click(row("apple"));
    await user.click(row("herbs"));
    expect(chosen()).toBe("herbs");
    await user.keyboard("{Control>}");
    await user.click(row("apple"));
    await user.keyboard("{/Control}{Shift>}");
    await user.click(row("blueberry"));
    expect(chosen()).toBe("apple berries blueberry herbs");
    // Back again takes out what the row of choices had taken in.
    await user.keyboard("{ArrowUp}{/Shift}");
    expect(focused()).toBe("berries");
    expect(chosen()).toBe("apple berries herbs");
    await user.keyboard(" ");
    expect(chosen()).toBe("apple herbs");
    await user.keyboard("{Control>}a{/Control}");
    expect(chosen()).toBe("fruit apple berries blueberry blackberry herbs mint empty");
  });

  it("takes all with Ctrl and the A of a Russian keyboard, but not with the letter alone", () => {
    render(<Tree selectionMode="multiple" />);
    act(() => row("fruit").focus());
    fireEvent.keyDown(row("fruit"), { key: "ф", code: "KeyA" });
    expect(tree.rows.some((one) => one.checked)).toBe(false);
    expect(focused()).toBe("fruit");
    expect(fireEvent.keyDown(row("fruit"), { key: "ф", code: "KeyA", ctrlKey: true })).toBe(false);
    expect(tree.rows.every((one) => one.checked)).toBe(true);
  });

  it("begins a row of choices at the focus, and leaves out what is disabled", async () => {
    const user = userEvent.setup();
    render(<Tree selectionMode="multiple" defaultExpanded />);
    act(() => row("blackberry").focus());
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(tree.rows.filter((one) => one.checked).map((one) => one.id)).toEqual([
      "blackberry",
      "herbs",
    ]);
  });

  it("lets a finger choose several, which has no key to hold", async () => {
    const user = userEvent.setup();
    render(<Tree selectionMode="multiple" />);
    await user.pointer({ keys: "[TouchA]", target: row("fruit") });
    await user.pointer({ keys: "[TouchA]", target: row("herbs") });
    expect(tree.rows.map((one) => one.checked)).toEqual([true, true, false]);
  });

  it("leaves the choice to its owner", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(
      <Tree selectionMode="single" selected={["fruit"]} onSelectedChange={onSelectedChange} />,
    );
    await user.click(row("herbs"));
    expect(onSelectedChange).toHaveBeenCalledWith(["herbs"]);
    expect(row("fruit")).toHaveAttribute("aria-selected", "true");
  });
});

describe("ticks", () => {
  it("ticks what is below a mixed parent with one press, and holds the leaves alone", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(
      <Tree
        selectionMode="checkbox"
        defaultExpanded
        defaultSelected={["blueberry"]}
        onSelectedChange={onSelectedChange}
      />,
    );
    expect(row("berries")).toHaveAttribute("aria-checked", "mixed");
    expect(row("fruit")).toHaveAttribute("aria-checked", "mixed");
    expect(row("fruit")).not.toHaveAttribute("aria-selected");
    expect(row("herbs")).toHaveAttribute("aria-checked", "false");
    await user.click(row("berries"));
    expect(row("berries")).toHaveAttribute("aria-checked", "true");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["blueberry", "blackberry"]);
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
  });

  it("passes over what is disabled, and can still take the rest away", async () => {
    const user = userEvent.setup();
    render(<Tree selectionMode="checkbox" defaultExpanded />);
    await user.click(row("fruit"));
    expect(row("cherry")).toHaveAttribute("aria-checked", "false");
    expect(row("fruit")).toHaveAttribute("aria-checked", "mixed");
    await user.click(row("fruit"));
    expect(row("fruit")).toHaveAttribute("aria-checked", "false");
  });

  it("ticks all with Ctrl and A, also what is closed", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="checkbox" onSelectedChange={onSelectedChange} />);
    await user.tab();
    await user.keyboard("{Control>}a{/Control}");
    expect(onSelectedChange).toHaveBeenCalledWith([
      "apple",
      "blueberry",
      "blackberry",
      "mint",
      "empty",
    ]);
  });

  it("puts the leaves in the place of a ticked parent, and asks an owner only once", () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(
      <Tree selectionMode="checkbox" selected={["berries"]} onSelectedChange={onSelectedChange} />,
    );
    expect(onSelectedChange.mock.calls).toEqual([[["blueberry", "blackberry"]]]);
    rerender(
      <Tree selectionMode="checkbox" selected={["berries"]} onSelectedChange={onSelectedChange} />,
    );
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
  });
});

describe("children that are fetched", () => {
  it("asks once, says that it is busy, and turns a ticked branch into its leaves", async () => {
    const user = userEvent.setup();
    let answer: (children: TreeNode[]) => void = () => {};
    const load = vi.fn(() => new Promise<TreeNode[]>((resolve) => (answer = resolve)));
    const onSelectedChange = vi.fn();
    render(<Remote answers={{ load }} onSelectedChange={onSelectedChange} />);
    await user.click(row("disk"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["disk"]);
    expect(row("disk")).toHaveAttribute("aria-checked", "true");
    expect(load).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}");
    expect(row("disk")).toHaveAttribute("aria-busy", "true");
    expect(tree.rows[0]).toMatchObject({ isOpen: true, isLoading: true });
    await act(async () =>
      answer([
        { id: "a", label: "A" },
        { id: "b", label: "B", disabled: true },
      ]),
    );
    expect(drawn()).toBe("disk a b note");
    expect(row("disk")).not.toHaveAttribute("aria-busy");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["a"]);
    expect(focused()).toBe("disk");
    act(() => tree.toggle("disk"));
    act(() => tree.toggle("disk"));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("closes when it fails, and tries again on the next opening", async () => {
    const user = userEvent.setup();
    const load = vi
      .fn<(id: string) => Promise<TreeNode[]>>()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce([{ id: "a", label: "A" }]);
    render(<Remote answers={{ load }} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(tree.rows[0]).toMatchObject({ isOpen: false, isLoading: false }));
    expect(tree.rows[0]?.error).toEqual(new Error("Offline"));
    expect(load).toHaveBeenCalledTimes(1);
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(drawn()).toBe("disk a note"));
    expect(tree.rows[0]?.error).toBeUndefined();
  });

  it("forgets the error when the children come another way", async () => {
    const load = vi.fn(() => Promise.reject(new Error("Offline")));
    const { rerender } = render(<Tree nodes={remote} loadChildren={load} />);
    act(() => tree.toggle("disk"));
    await waitFor(() => expect(tree.rows[0]?.error).toBeDefined());
    const children = [{ id: "a", label: "A" }];
    rerender(<Tree nodes={[{ id: "disk", label: "Disk", children }]} loadChildren={load} />);
    expect(tree.rows[0]).toMatchObject({ error: undefined, isLoading: false });
  });

  it("doesn't ask for ever when an owner keeps a failed one open, or when there is nothing", async () => {
    const load = vi.fn(() => Promise.reject(new Error("Offline")));
    const { unmount } = render(<Tree nodes={remote} expanded={["disk"]} loadChildren={load} />);
    await waitFor(() => expect(tree.rows[0]?.error).toBeDefined());
    act(() => tree.toggle("note"));
    expect(load).toHaveBeenCalledTimes(1);
    unmount();
    const nothing = vi.fn(async () => {});
    render(<Tree nodes={remote} defaultExpanded={["disk"]} loadChildren={nothing} />);
    await waitFor(() => expect(tree.rows[0]?.isLoading).toBe(false));
    act(() => tree.toggle("disk"));
    act(() => tree.toggle("disk"));
    expect(nothing).toHaveBeenCalledTimes(1);
  });
});
