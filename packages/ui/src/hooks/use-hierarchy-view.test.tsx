import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type HierarchyNode, hierarchy } from "../lib/hierarchy-data.js";
import { treeStep } from "../lib/mark-steps.js";
import { partitionLayout } from "../lib/partition-layout.js";
import { useChartCursor } from "./use-chart-cursor.js";
import { type UseHierarchyViewOptions, useHierarchyView } from "./use-hierarchy-view.js";

const world: HierarchyNode = {
  id: "world",
  name: "World",
  children: [
    {
      id: "asia",
      name: "Asia",
      children: [
        { id: "korea", name: "Korea", value: 4 },
        {
          id: "japan",
          name: "Japan",
          children: [
            { id: "osaka", name: "Osaka", value: 2 },
            { id: "tokyo", name: "Tokyo", value: 4 },
          ],
        },
      ],
    },
    { id: "europe", name: "Europe", children: [{ id: "france", name: "France", value: 3 }] },
    { id: "empty", name: "Empty", children: [{ id: "nobody", name: "Nobody", value: 0 }] },
    { id: "atlantis", name: "Atlantis", value: 1 },
  ],
};

/** The world without what `gone` names. */
const without = (node: HierarchyNode, ...gone: string[]): HierarchyNode => ({
  ...node,
  children: node.children
    ?.filter(({ id }) => !gone.includes(id ?? ""))
    .map((child) => (child.children ? without(child, ...gone) : child)),
});

type Options = Omit<UseHierarchyViewOptions<HierarchyNode>, "records" | "textOf" | "onLand">;

/** A tree chart as small as one can be: two levels, the cursor, and the way back. */
function Chart({ data = world, ...options }: Options & { data?: HierarchyNode }) {
  const plotRef = useRef<HTMLDivElement>(null);
  const hierarchyView = useHierarchyView({
    drill: true,
    ...options,
    records: hierarchy(data, { sort: "none" }),
    textOf: ({ name, children, value }) => `${name}, ${children.length} parts, ${value}`,
    onLand: (id) => cursor.goTo(id),
  });
  const { view, path, canOpen, open, up, region } = hierarchyView;
  const marks = partitionLayout(view, { levels: 2 }).slice(1);
  const step = treeStep(marks);
  const cursor = useChartCursor({
    items: marks.map(({ id }) => id),
    plotRef,
    start: 0,
    locate: () => null,
    textAt: (i) => marks[i]?.node?.name ?? "",
    step: (from, key) => {
      if (key !== "Backspace") return step(from, key);
      up();
      return null;
    },
    onPick: (i) => open(marks[i]?.id ?? ""),
  });
  return (
    <figure>
      <div ref={plotRef} {...cursor.plot}>
        <input aria-label="Sales" {...cursor.input} />
      </div>
      <nav>
        {path.map(({ id, name }) => (
          <button key={id} type="button" onClick={() => open(id)}>
            {name}
          </button>
        ))}
      </nav>
      <output>
        {marks
          .filter(({ id }) => canOpen(id))
          .map(({ id }) => id)
          .join(" ")}
      </output>
      {region}
    </figure>
  );
}

/** Only the way to the open branch. It says whenever it is drawn. */
function Way({ onDraw }: { onDraw: () => void }) {
  onDraw();
  const records = hierarchy(world, { sort: "none" });
  const { path } = useHierarchyView({ records, defaultRootId: "japan", textOf: () => "" });
  return <p>{path.map(({ name }) => name).join(" / ")}</p>;
}

/** Something around the chart that draws it again. */
function Owner() {
  const [count, setCount] = useState(0);
  return (
    <>
      <Chart />
      <button type="button" onClick={() => setCount(count + 1)}>
        Again {count}
      </button>
    </>
  );
}

const slider = () => screen.getByRole("slider", { name: "Sales" });
const mark = () => slider().getAttribute("aria-valuetext");
const press = (...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(slider(), { key });
};
const trail = () => screen.getAllByRole("button").map((button) => button.textContent);
/** What the live region holds after a while. */
const heard = () => {
  act(() => vi.advanceTimersByTime(700));
  return document.querySelector("[data-slot=announcer]")?.textContent;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useHierarchyView", () => {
  it("opens a branch, puts the reader on its largest child, and says it", () => {
    const onRootIdChange = vi.fn();
    render(<Chart onRootIdChange={onRootIdChange} />);
    expect(trail()).toEqual(["World"]);
    act(() => slider().focus());
    expect(mark()).toBe("Asia");
    press("Enter");
    expect(trail()).toEqual(["World", "Asia"]);
    expect(onRootIdChange.mock.calls).toEqual([["asia"]]);
    // Not Korea, which the data has first.
    expect(mark()).toBe("Japan");
    expect(slider()).toHaveFocus();
    expect(heard()).toBe("Asia, 2 parts, 10");
  });

  it("puts the reader back on the branch they left", () => {
    render(<Chart defaultRootId="europe" />);
    act(() => slider().focus());
    press("Backspace");
    expect(trail()).toEqual(["World"]);
    expect(mark()).toBe("Europe");
    // At the top it does nothing.
    press("Backspace");
    expect(mark()).toBe("Europe");
  });

  it("goes from deep down to the top, and lands on the branch that holds where they were", () => {
    render(<Chart defaultRootId="japan" />);
    expect(trail()).toEqual(["World", "Asia", "Japan"]);
    fireEvent.click(screen.getByRole("button", { name: "World" }));
    expect(trail()).toEqual(["World"]);
    expect(mark()).toBe("Asia");
    expect(heard()).toBe("World, 4 parts, 14");
  });

  it("offers no leaf, no branch without values and no open one, and doesn't open them", () => {
    const onRootIdChange = vi.fn();
    render(<Chart onRootIdChange={onRootIdChange} />);
    expect(document.querySelector("output")).toHaveTextContent("asia japan europe");
    act(() => slider().focus());
    press("End", "Enter");
    expect(mark()).toBe("Atlantis");
    fireEvent.click(screen.getByRole("button", { name: "World" }));
    expect(onRootIdChange).not.toHaveBeenCalled();
    expect(heard()).toBe("");
  });

  it("opens the nearest branch around one that leaves the data, and comes back with it", () => {
    const onRootIdChange = vi.fn();
    const chart = (data?: HierarchyNode) => (
      <Chart data={data ?? world} defaultRootId="japan" onRootIdChange={onRootIdChange} />
    );
    const { rerender } = render(chart());
    rerender(chart(without(world, "japan")));
    expect(trail()).toEqual(["World", "Asia"]);
    expect(heard()).toBe("Asia, 1 parts, 4");
    rerender(chart(without(world, "japan", "asia")));
    expect(trail()).toEqual(["World"]);
    rerender(chart());
    expect(trail()).toEqual(["World", "Asia", "Japan"]);
    // Nobody asked for any of it.
    expect(onRootIdChange).not.toHaveBeenCalled();
  });

  it("goes on from the branch that shows, after the open one has left", () => {
    const onRootIdChange = vi.fn();
    const chart = (data: HierarchyNode) => (
      <Chart data={data} defaultRootId="japan" onRootIdChange={onRootIdChange} />
    );
    const { rerender } = render(chart(world));
    rerender(chart(without(world, "japan")));
    act(() => slider().focus());
    press("Backspace");
    expect(trail()).toEqual(["World"]);
    expect(onRootIdChange.mock.calls).toEqual([[null]]);
  });

  it("shows the top for an id that never was there", () => {
    render(<Chart rootId="mars" />);
    expect(trail()).toEqual(["World"]);
  });

  it("leaves the branch to its owner, who may refuse", () => {
    const { rerender } = render(<Chart rootId={null} onRootIdChange={() => {}} />);
    act(() => slider().focus());
    press("Enter");
    expect(trail()).toEqual(["World"]);
    expect(heard()).toBe("");
    rerender(<Chart rootId="europe" onRootIdChange={() => {}} />);
    expect(trail()).toEqual(["World", "Europe"]);
    expect(mark()).toBe("France");
    expect(heard()).toBe("Europe, 1 parts, 3");
  });

  it("says a change once, and nothing when it is drawn again", () => {
    render(
      <StrictMode>
        <Owner />
      </StrictMode>,
    );
    expect(heard()).toBe("");
    act(() => slider().focus());
    press("Enter");
    expect(heard()).toBe("Asia, 2 parts, 10");
    act(() => vi.advanceTimersByTime(6000));
    fireEvent.click(screen.getByRole("button", { name: /Again/ }));
    expect(heard()).toBe("");
  });

  it("shows a branch without letting anybody out of it when it can't be drilled", () => {
    render(<Chart drill={false} rootId="asia" />);
    expect(trail()).toEqual(["World", "Asia"]);
    expect(document.querySelector("output")).toHaveTextContent("");
    act(() => slider().focus());
    press("Backspace", "Enter");
    expect(trail()).toEqual(["World", "Asia"]);
  });

  // React 18 gives up on a server's page when a state is set while it takes it over.
  it("knows the way to the open branch at once, without drawing a second time", () => {
    const onDraw = vi.fn();
    render(<Way onDraw={onDraw} />);
    expect(screen.getByText("World / Asia / Japan")).toBeVisible();
    expect(onDraw).toHaveBeenCalledTimes(1);
  });

  it("draws the open branch on a server", () => {
    expect(renderToString(<Chart defaultRootId="japan" />)).toContain("Osaka");
  });
});
