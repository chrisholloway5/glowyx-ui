import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TreeNode } from "../../lib/tree-data.js";
import { MenuItem } from "./menu.js";
import {
  TreeItem,
  TreeItemLabel,
  TreeItemToggle,
  TreeView,
  type TreeViewActions,
  type TreeViewProps,
} from "./tree-view.js";

// The keys of a tree are tested with useTree. Real layouts, touch, scrolling, writing from right to left
// and the look are in e2e/items/tree-view.spec.ts.

const shop: TreeNode[] = [
  {
    id: "kitchen",
    label: "Kitchen",
    children: [
      {
        id: "pans",
        label: "Pans",
        children: [
          { id: "crepe", label: "Crêpe pans" },
          { id: "wok", label: "Woks" },
        ],
      },
      { id: "knives", label: "Knives" },
    ],
  },
  { id: "garden", label: "Garden", children: [{ id: "hose", label: "Hoses" }] },
  { id: "gifts", label: "Gifts", disabled: true },
];

const Tree = (props: Partial<TreeViewProps>) => <TreeView label="Shop" nodes={shop} {...props} />;
const row = (id: string) => {
  const found = document.querySelector<HTMLElement>(`[data-tree-row="${id}"]`);
  if (!found) throw new Error(`There is no row ${id}`);
  return found;
};
const part = (id: string, slot: string) =>
  row(id).querySelector<HTMLElement>(`[data-slot=tree-item-${slot}]`);
const arrow = (id: string) => part(id, "toggle") as HTMLElement;
const names = () =>
  screen
    .queryAllByRole("treeitem")
    .map(
      (one) =>
        `${"-".repeat(Number(one.ariaLevel ?? one.getAttribute("aria-level")) - 1)}${one.dataset.treeRow}`,
    )
    .join(" ");
const all = "kitchen -pans --crepe --wok -knives garden -hose gifts";

afterEach(() => {
  vi.useRealTimers();
});

describe("TreeView", () => {
  it("is a tree with a name, whose rows say where they stand", () => {
    render(<Tree defaultExpanded={["kitchen"]} />);
    expect(screen.getByRole("tree", { name: "Shop" })).toBeInTheDocument();
    expect(names()).toBe("kitchen -pans -knives garden gifts");
    const knives = screen.getByRole("treeitem", { name: "Knives" });
    expect(knives).toHaveAttribute("aria-level", "2");
    expect(knives).toHaveAttribute("aria-posinset", "2");
    expect(knives).toHaveAttribute("aria-setsize", "2");
    expect(knives).not.toHaveAttribute("aria-expanded");
    expect(row("gifts")).toHaveAttribute("aria-disabled", "true");
  });

  it("opens all of it for `defaultExpanded` true, and comes from a server like that", () => {
    render(<Tree defaultExpanded />);
    expect(names()).toBe(all);
    expect(renderToString(<Tree defaultExpanded />).match(/role="treeitem"/g)).toHaveLength(8);
  });

  it("chooses by the name and opens by the arrow", async () => {
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="single" onSelectedChange={onSelectedChange} />);
    await userEvent.click(screen.getByText("Kitchen"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["kitchen"]);
    expect(names()).toBe("kitchen garden gifts");
    await userEvent.click(arrow("kitchen"));
    expect(names()).toBe("kitchen -pans -knives garden gifts");
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
  });

  it("chooses and opens at once with `openOn` row", async () => {
    render(<Tree selectionMode="single" openOn="row" />);
    await userEvent.click(screen.getByText("Kitchen"));
    expect(row("kitchen")).toHaveAttribute("aria-selected", "true");
    expect(names()).toBe("kitchen -pans -knives garden gifts");
    await userEvent.click(arrow("kitchen"));
    expect(names()).toBe("kitchen garden gifts");
    // Two presses open and close it, and the double press adds nothing.
    await userEvent.dblClick(screen.getByText("Kitchen"));
    expect(names()).toBe("kitchen garden gifts");
  });

  it("opens by the row and acts by a double press where there is something to do", async () => {
    const onAction = vi.fn();
    render(<Tree selectionMode="single" openOn="row" onAction={onAction} />);
    await userEvent.dblClick(screen.getByText("Garden"));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith(shop[1]);
  });

  it("ticks what is below a parent, and never opens a row by that", async () => {
    const onSelectedChange = vi.fn();
    render(<Tree selectionMode="checkbox" openOn="row" onSelectedChange={onSelectedChange} />);
    await userEvent.click(screen.getByText("Kitchen"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["crepe", "wok", "knives"]);
    expect(names()).toBe("kitchen garden gifts");
    expect(row("kitchen")).toHaveAttribute("aria-checked", "true");
    expect(part("kitchen", "check")?.querySelector("svg")).toBeInTheDocument();
    expect(part("garden", "check")?.querySelector("svg")).toBeNull();
  });

  it("marks a closed row that holds what is chosen", async () => {
    render(<Tree selectionMode="single" defaultExpanded defaultSelected={["wok"]} />);
    expect(part("pans", "holds")).toBeNull();
    await userEvent.click(arrow("pans"));
    expect(part("pans", "holds")).toBeInTheDocument();
    expect(row("pans")).toHaveAccessibleName("Pans, holds what is chosen");
    await userEvent.click(arrow("kitchen"));
    expect(part("kitchen", "holds")).toBeInTheDocument();
    expect(part("garden", "holds")).toBeNull();
  });

  it("asks for pictures, and says whether the node is open", () => {
    render(
      <Tree
        defaultExpanded={["garden"]}
        icon={(node, { isOpen }) => node.children && <i>{isOpen ? "open" : "closed"}</i>}
      />,
    );
    expect(part("garden", "icon")).toHaveTextContent("open");
    expect(part("kitchen", "icon")).toHaveTextContent("closed");
    expect(part("hose", "icon")).toBeNull();
    // Names stay names.
    expect(row("garden")).toHaveAccessibleName("Garden");
  });

  it("draws rows of one's own", async () => {
    render(
      <Tree
        renderItem={(row) => (
          <TreeItem data-testid={`item ${row.id}`} className="own">
            <TreeItemToggle />
            <TreeItemLabel />
            <b>, {row.node.children?.length ?? 0}</b>
          </TreeItem>
        )}
      />,
    );
    const kitchen = screen.getByTestId("item kitchen");
    expect(kitchen).toHaveClass("own");
    expect(kitchen).toHaveAccessibleName("Kitchen, 2");
    await userEvent.click(arrow("kitchen"));
    expect(names()).toBe("kitchen -pans -knives garden gifts");
  });

  it("reads nodes of any shape", () => {
    const places = [{ key: 7, name: "North", parts: [{ key: 8, name: "Alder Hill", parts: [] }] }];
    type Place = { key: number; name: string; parts: Place[] };
    render(
      <TreeView<Place>
        label="Places"
        nodes={places}
        getId={(place) => String(place.key)}
        getChildren={(place) => place.parts}
        getLabel={(place) => place.name}
        search="alder"
      />,
    );
    expect(names()).toBe("7 -8");
  });

  it("says that there is nothing, in its own words or in yours", () => {
    const { rerender } = render(<Tree nodes={[]} />);
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    rerender(<Tree nodes={[]} empty={<p>No categories yet</p>} />);
    expect(screen.getByText("No categories yet")).toBeInTheDocument();
  });

  it("opens, closes and shows from outside", () => {
    const actions = createRef<TreeViewActions>();
    render(<Tree actionsRef={actions} />);
    act(() => actions.current?.expandAll());
    expect(names()).toBe(all);
    act(() => actions.current?.collapseAll());
    act(() => actions.current?.reveal("wok", { focus: true }));
    expect(names()).toBe("kitchen -pans --crepe --wok -knives garden gifts");
    expect(row("wok")).toHaveFocus();
    act(() => actions.current?.toggle("pans"));
    expect(names()).toBe("kitchen -pans -knives garden gifts");
  });

  it("lights the line of the branch that has the focus", () => {
    render(<Tree guides defaultExpanded />);
    const lit = () =>
      [...document.querySelectorAll<HTMLElement>("[data-tree-row]")]
        .filter((one) => one.style.getPropertyValue("--glowyx-tree-view-lit"))
        .map((one) => one.dataset.treeRow);
    act(() => row("wok").focus());
    expect(lit()).toEqual(["crepe", "wok"]);
    act(() => row("kitchen").focus());
    expect(lit()).toEqual(["pans", "crepe", "wok", "knives"]);
    act(() => row("gifts").focus());
    expect(lit()).toEqual([]);
  });
});

describe("TreeView with a search", () => {
  it("leaves what matches with what it is in, and marks the letters", () => {
    render(<Tree search=" crepe " />);
    expect(names()).toBe("kitchen -pans --crepe");
    expect(within(row("crepe")).getByText("Crêpe").tagName).toBe("MARK");
    expect(row("crepe")).toHaveAccessibleName("Crêpe pans");
  });

  it("gives back what was open", async () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(
      <Tree defaultExpanded={["garden"]} onExpandedChange={onExpandedChange} />,
    );
    rerender(
      <Tree defaultExpanded={["garden"]} onExpandedChange={onExpandedChange} search="wok" />,
    );
    expect(names()).toBe("kitchen -pans --wok");
    // What is closed among the results is closed until the next search.
    await userEvent.click(arrow("pans"));
    expect(names()).toBe("kitchen -pans");
    rerender(<Tree onExpandedChange={onExpandedChange} search="woks" />);
    expect(names()).toBe("kitchen -pans --wok");
    rerender(<Tree onExpandedChange={onExpandedChange} search="" />);
    expect(names()).toBe("kitchen garden -hose gifts");
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("says how much it has found, once somebody searches", () => {
    vi.useFakeTimers();
    const said = () => document.querySelector("[data-slot=tree-view]")?.textContent;
    const { rerender } = render(<Tree search="pans" />);
    act(() => vi.advanceTimersByTime(1000));
    expect(said()).not.toContain("found");
    rerender(<Tree search="knives" />);
    act(() => vi.advanceTimersByTime(1000));
    expect(said()).toContain("1 found");
    rerender(<Tree search="boat" />);
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });

  it("ticks only what it has found", async () => {
    const onSelectedChange = vi.fn();
    render(
      <Tree
        selectionMode="checkbox"
        search="wok"
        defaultSelected={["hose"]}
        onSelectedChange={onSelectedChange}
      />,
    );
    await userEvent.click(screen.getByText("Kitchen"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["hose", "wok"]);
  });
});

const regions: TreeNode[] = [{ id: "coast", label: "Coast", hasChildren: true }];
const loaded: TreeNode[] = [
  { id: "coast", label: "Coast", children: [{ id: "pier", label: "Pier" }] },
];
/** Lets the children of the region come. */
let come = () => {};
function Regions() {
  const [nodes, setNodes] = useState(regions);
  const loadChildren = () =>
    new Promise<void>((resolve) => {
      come = () => {
        setNodes(loaded);
        resolve();
      };
    });
  return <Tree nodes={nodes} loadChildren={loadChildren} />;
}

describe("TreeView with children that load", () => {
  it("shows that they are on their way, and then them", async () => {
    render(<Regions />);
    await userEvent.click(arrow("coast"));
    expect(row("coast")).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("[data-slot=tree-view-loading]")).toBeInTheDocument();
    await act(async () => come());
    expect(names()).toBe("coast -pier");
    expect(document.querySelector("[data-slot=tree-view-loading]")).toBeNull();
  });

  it("says that they didn't come, and tries again on a press", async () => {
    const loadChildren = vi.fn(() => Promise.reject(new Error("offline")));
    render(<Tree nodes={regions} selectionMode="single" loadChildren={loadChildren} />);
    await userEvent.click(arrow("coast"));
    expect(row("coast")).toHaveAttribute("aria-expanded", "false");
    expect(row("coast")).toHaveAccessibleName("Coast Couldn't be loaded Try again");
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tree-view]")).toHaveTextContent(
        "Coast: Couldn't be loaded",
      ),
    );
    await userEvent.click(screen.getByText("Try again"));
    expect(loadChildren).toHaveBeenCalledTimes(2);
    expect(row("coast")).toHaveAttribute("aria-selected", "false");
  });
});

/** Its menu opens a field for the name in the row. */
function Renames() {
  const [renames, setRenames] = useState(false);
  return (
    <Shop
      itemMenu={() => <MenuItem onClick={() => setRenames(true)}>Rename</MenuItem>}
      renderItem={({ id }) => (
        <TreeItem>
          <TreeItemLabel>
            {/* biome-ignore lint/a11y/noAutofocus: somebody has asked for the field */}
            {renames && id === "garden" ? <input aria-label="Name" autoFocus /> : undefined}
          </TreeItemLabel>
        </TreeItem>
      )}
    />
  );
}

function Shop(props: Partial<TreeViewProps>) {
  const [nodes, setNodes] = useState(shop);
  const [done, setDone] = useState("");
  return (
    <>
      <Tree
        nodes={nodes}
        selectionMode="single"
        itemMenu={(node) =>
          node.id !== "garden" && (
            <>
              <MenuItem onClick={() => setDone(`renamed ${node.id}`)}>Rename {node.label}</MenuItem>
              <MenuItem onClick={() => setNodes((now) => now.filter((one) => one !== node))}>
                Delete
              </MenuItem>
            </>
          )
        }
        {...props}
      />
      <p data-testid="done">{done}</p>
    </>
  );
}

describe("TreeView with menus", () => {
  it("opens on the row that was pressed with the right button, and gives the focus back", async () => {
    render(<Shop defaultExpanded />);
    fireEvent.contextMenu(screen.getByText("Knives"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename Knives" }));
    expect(screen.getByTestId("done")).toHaveTextContent("renamed knives");
    await waitFor(() => expect(row("knives")).toHaveFocus());
    expect(row("knives")).toHaveAttribute("aria-selected", "false");
  });

  it("opens with Shift and F10", async () => {
    render(<Shop />);
    act(() => row("kitchen").focus());
    await userEvent.keyboard("{Shift>}{F10}{/Shift}");
    expect(await screen.findByRole("menuitem", { name: "Rename Kitchen" })).toBeInTheDocument();
    expect(row("kitchen")).toHaveAttribute("data-menu-open");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(row("kitchen")).toHaveFocus());
    expect(row("kitchen")).not.toHaveAttribute("data-menu-open");
  });

  it("opens from the dots, which nobody but a pointer meets", async () => {
    render(<Shop />);
    const dots = part("kitchen", "menu") as HTMLElement;
    expect(dots).toHaveAttribute("aria-hidden", "true");
    expect(dots).not.toHaveAttribute("tabindex");
    await userEvent.click(dots);
    expect(await screen.findByRole("menuitem", { name: "Rename Kitchen" })).toBeInTheDocument();
    expect(row("kitchen")).toHaveAttribute("aria-selected", "false");
  });

  it("leaves the browser's own menu to rows without one", () => {
    render(<Shop />);
    expect(fireEvent.contextMenu(row("garden"))).toBe(true);
    expect(fireEvent.contextMenu(row("gifts"))).toBe(true);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(part("gifts", "menu")).toBeNull();
    expect(part("garden", "menu")).toBeNull();
  });

  it("gives the focus to the next row when the menu takes its own away", async () => {
    render(<Shop />);
    act(() => row("kitchen").focus());
    await userEvent.keyboard("{Shift>}{F10}{/Shift}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await waitFor(() => expect(row("garden")).toHaveFocus());
  });

  it("leaves the focus in a field that an item of the menu has opened in the row", async () => {
    render(<Renames />);
    act(() => row("garden").focus());
    await userEvent.keyboard("{Shift>}{F10}{/Shift}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });
});

describe("TreeView with many rows", () => {
  const many: TreeNode[] = Array.from({ length: 10_000 }, (_, at) => ({
    id: `n${at}`,
    label: `Row ${at}`,
  }));

  it("draws fewer than 60 of 10,000", () => {
    render(<Tree nodes={many} />);
    expect(screen.getAllByRole("treeitem").length).toBeLessThan(60);
    expect(row("n0")).toHaveAttribute("aria-setsize", "10000");
  });

  it("draws all of 199, and all of any number when it is told to", () => {
    const { rerender } = render(<Tree nodes={many.slice(0, 199)} />);
    expect(screen.getAllByRole("treeitem")).toHaveLength(199);
    rerender(<Tree nodes={many.slice(0, 500)} virtual={false} />);
    expect(screen.getAllByRole("treeitem")).toHaveLength(500);
  });
});
