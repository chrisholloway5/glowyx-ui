import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { HierarchyNode } from "../../lib/hierarchy-data.js";
import { DrillBarChart, type DrillBarChartProps } from "./drill-bar-chart.js";

const world: HierarchyNode = {
  name: "World",
  children: [
    {
      name: "Asia",
      children: [
        { name: "Japan", value: 500 },
        { name: "India", value: 900 },
      ],
    },
    {
      name: "Europe",
      children: [
        { name: "Spain", value: 600 },
        {
          name: "France",
          children: [
            { name: "Paris", value: 1500 },
            { name: "Lyon", value: 500 },
          ],
        },
      ],
    },
    { name: "Antarctica", value: 0 },
  ],
};
const lazy: HierarchyNode = {
  name: "World",
  children: [
    { name: "Asia", value: 1400 },
    { name: "Europe", value: 2600 },
  ],
};

const chart = (props: Partial<DrillBarChartProps> = {}) => (
  <DrillBarChart data={world} label="Sales" locale="en-US" animate="none" {...props} />
);
const slider = () => screen.getByRole("slider", { name: "Sales" });
const says = () => slider().getAttribute("aria-valuetext");
const path = () =>
  within(screen.getByRole("navigation", { name: "Sales, path" }))
    .getAllByRole("listitem")
    .map(({ textContent }) => textContent);
const names = () =>
  Array.from(document.querySelectorAll('[data-slot="drill-bar-chart-index-text"]')).map(
    ({ textContent }) => textContent,
  );
const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="drill-bar-chart-${name}"]`);
const empty = () => document.querySelector<HTMLElement>('[data-slot="drill-bar-chart-empty"]');
/** A request that the test answers. */
function request() {
  const waiting = new Map<
    string,
    { done(nodes: readonly HierarchyNode[]): void; fail(why: Error): void }
  >();
  const loadChildren = vi.fn(
    (id: string) =>
      new Promise<readonly HierarchyNode[]>((done, fail) => waiting.set(id, { done, fail })),
  );
  return {
    loadChildren,
    answer: (id: string, nodes: readonly HierarchyNode[]) =>
      act(async () => waiting.get(id)?.done(nodes)),
    refuse: (id: string) => act(async () => waiting.get(id)?.fail(new Error("offline"))),
  };
}

/** A page that holds the open branch, with a button of its own to it. */
function Held({ loadChildren }: Pick<DrillBarChartProps, "loadChildren">) {
  const [id, setId] = useState<string | null>(null);
  return (
    <>
      <button type="button" onClick={() => setId("/Europe")}>
        go
      </button>
      {chart({ data: lazy, loadChildren, rootId: id, onRootIdChange: setId })}
    </>
  );
}

describe("DrillBarChart", () => {
  it("shows the first level, the largest bar first", () => {
    render(chart());
    expect(names()).toEqual(["Europe", "Asia", "Antarctica"]);
    expect(path()).toEqual(["World"]);
    expect(says()).toBe("Europe: 2,600, 65%, can be opened");
    expect(document.querySelectorAll('[data-slot="drill-bar-chart-chevron"]')).toHaveLength(2);
  });

  it("opens a bar with Enter, and stands on its first part", async () => {
    const user = userEvent.setup();
    const [onOpen, onRootIdChange] = [vi.fn(), vi.fn()];
    render(chart({ onOpen, onRootIdChange }));
    await user.tab();
    await user.keyboard("{Enter}");
    expect(names()).toEqual(["France", "Spain"]);
    expect(path()).toEqual(["World", "Europe"]);
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(world.children?.[1]);
    expect(onRootIdChange).toHaveBeenCalledExactlyOnceWith("/Europe");
    expect(slider()).toHaveFocus();
    expect(says()).toBe("France: 2,000, 77%, can be opened");
  });

  it("goes up with Backspace, to the bar it came from", async () => {
    const user = userEvent.setup();
    render(chart());
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(says()).toMatch(/^Asia/);
    await user.keyboard("{Enter}{ArrowDown}");
    expect(says()).toMatch(/^Japan/);
    await user.keyboard("{Backspace}");
    expect(path()).toEqual(["World"]);
    expect(says()).toMatch(/^Asia/);
    // At the top there is nothing around it.
    await user.keyboard("{Backspace}");
    expect(path()).toEqual(["World"]);
  });

  // There are browsers that go back a page with it.
  it("keeps Backspace from the browser at the top too, but no other key and no shortcut", async () => {
    render(chart());
    act(() => slider().focus());
    // False: the chart has prevented what the browser does.
    expect(fireEvent.keyDown(slider(), { key: "Backspace" })).toBe(false);
    expect(path()).toEqual(["World"]);
    expect(fireEvent.keyDown(slider(), { key: "Backspace", altKey: true })).toBe(true);
    expect(fireEvent.keyDown(slider(), { key: "Delete" })).toBe(true);
  });

  it("goes up with Backspace from a step of the path, and keeps the focus in the path", async () => {
    const user = userEvent.setup();
    render(chart({ defaultRootId: "/Europe/France" }));
    act(() => screen.getByRole("button", { name: "Europe" }).focus());
    for (const steps of [["World", "Europe"], ["World"], ["World"]]) {
      await user.keyboard("{Backspace}");
      expect(path()).toEqual(steps);
      expect(part("here")).toHaveFocus();
    }
  });

  it("goes up with Backspace from the button below the chart, and keeps the focus in the chart", async () => {
    const user = userEvent.setup();
    render(chart({ defaultRootId: "/Europe" }));
    act(() => slider().focus());
    act(() => part("action")?.querySelector("button")?.focus());
    expect(screen.getByRole("button", { name: "Open France" })).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(path()).toEqual(["World"]);
    expect(slider()).toHaveFocus();
    expect(says()).toMatch(/^Europe/);
  });

  it("goes up with Backspace from the button that asks again", async () => {
    const user = userEvent.setup();
    const loadChildren = vi.fn(() => {
      throw new Error("at once");
    });
    render(chart({ data: lazy, loadChildren }));
    await user.tab();
    await user.keyboard("{Enter}");
    act(() => screen.getByRole("button", { name: "Try again" }).focus());
    await user.keyboard("{Backspace}");
    expect(path()).toEqual(["World"]);
    expect(slider()).toHaveFocus();
  });

  it("hears a key in the figure first, and leaves alone what was used there", () => {
    const onKeyDown = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(chart({ defaultRootId: "/Europe", onKeyDown }));
    fireEvent.keyDown(slider(), { key: "Backspace" });
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(path()).toEqual(["World", "Europe"]);
  });

  it("goes up by the path, with the focus on where one is", async () => {
    const user = userEvent.setup();
    render(chart({ defaultRootId: "/Europe/France" }));
    expect(path()).toEqual(["World", "Europe", "France"]);
    await user.click(screen.getByRole("button", { name: "Europe" }));
    expect(path()).toEqual(["World", "Europe"]);
    expect(part("here")).toHaveTextContent("Europe");
    expect(part("here")).toHaveAttribute("aria-current");
    expect(part("here")).toHaveFocus();
    expect(says()).toMatch(/^France/);
  });

  it("doesn't open a bar without parts", async () => {
    const user = userEvent.setup();
    const onRootIdChange = vi.fn();
    render(chart({ onRootIdChange }));
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(says()).toBe("Antarctica: 0, 0%");
    expect(onRootIdChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Open/ })).toBeNull();
  });

  it("has a button for the bar one is on, which hands the focus to the slider", async () => {
    const user = userEvent.setup();
    render(chart());
    expect(screen.getByText("Point at a bar to open it")).toBeInTheDocument();
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Open Europe" }));
    expect(path()).toEqual(["World", "Europe"]);
    expect(slider()).toHaveFocus();
  });

  it("leaves Escape to a dialog around it once the tooltip is gone", async () => {
    const user = userEvent.setup();
    const onEscape = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands for a dialog
      <div onKeyDown={({ key }) => key === "Escape" && onEscape()}>{chart()}</div>,
    );
    await user.tab();
    await user.keyboard("{Enter}{Escape}");
    expect(onEscape).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onEscape).toHaveBeenCalledOnce();
    expect(path()).toEqual(["World", "Europe"]);
  });

  it("shows the branch it is told to", async () => {
    const user = userEvent.setup();
    const { rerender } = render(chart({ rootId: "/Asia" }));
    expect(names()).toEqual(["India", "Japan"]);
    await user.click(screen.getByRole("button", { name: "World" }));
    expect(names()).toEqual(["India", "Japan"]);
    rerender(chart({ rootId: null }));
    expect(names()).toHaveLength(3);
  });

  it("puts the smallest bars together, which open too", async () => {
    const user = userEvent.setup();
    const data = {
      name: "",
      children: Array.from({ length: 20 }, (_, i) => ({ name: `n${i}`, value: 100 - i })),
    };
    render(chart({ data, maxBars: 5 }));
    expect(names()).toEqual(["n0", "n1", "n2", "n3", "Other"]);
    expect(path()).toEqual(["All"]);
    await user.tab();
    await user.keyboard("{ArrowDown>4/}{Enter}");
    expect(names()).toEqual(["n4", "n5", "n6", "n7", "Other"]);
    expect(path()).toEqual(["All", "Other"]);
  });

  it("keeps two bars of one name apart", async () => {
    const user = userEvent.setup();
    const data = {
      name: "Towns",
      children: [
        { id: "a", name: "Springfield", value: 3, children: [{ name: "North", value: 3 }] },
        { id: "b", name: "Springfield", value: 2 },
      ],
    };
    render(chart({ data }));
    expect(document.querySelectorAll('[data-slot="drill-bar-chart-chevron"]')).toHaveLength(1);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(says()).toBe("Springfield: 2, 40%");
  });

  it("gives no shares where something is lost", () => {
    const data = {
      name: "",
      children: [
        { name: "Shop", value: 9 },
        { name: "Repairs", value: -4 },
      ],
    };
    render(chart({ data }));
    expect(says()).toBe("Shop: 9");
  });

  it("has the bars of the open branch in its table and its summary", () => {
    render(chart({ defaultRootId: "/Europe" }));
    const table = screen.getByRole("table", { name: "Sales" });
    expect(within(table).getByRole("row", { name: "France 2,000 (77%)" })).toBeInTheDocument();
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Europe: 2,600 in all. Bars: 2. The largest is France with 2,000.",
    );
  });

  it("renders on a server, also a branch that isn't there yet", () => {
    expect(renderToString(chart())).toContain("Europe");
    const loadChildren = vi.fn(() => new Promise<HierarchyNode[]>(() => {}));
    const html = renderToString(chart({ data: lazy, loadChildren, defaultRootId: "/Asia" }));
    expect(html).toContain('aria-busy="true"');
    expect(loadChildren).not.toHaveBeenCalled();
  });

  it("hands ref and props to the figure, and the size to the box around it", () => {
    const ref = { current: null as HTMLElement | null };
    render(chart({ ref, id: "sales", className: "h-120" } as Partial<DrillBarChartProps>));
    expect(ref.current).toBe(screen.getByRole("figure", { name: "Sales" }));
    expect(ref.current).toHaveAttribute("id", "sales");
    const root = document.querySelector('[data-slot="drill-bar-chart-root"]');
    expect(root).toHaveClass("h-120");
    expect(root?.className).not.toContain("--glowyx");
  });
});

describe("DrillBarChart that loads", () => {
  it("fetches a branch when it opens, once", async () => {
    const user = userEvent.setup();
    const { loadChildren, answer } = request();
    render(<StrictMode>{chart({ data: lazy, loadChildren })}</StrictMode>);
    expect(loadChildren).not.toHaveBeenCalled();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(loadChildren).toHaveBeenCalledExactlyOnceWith("/Europe", lazy.children?.[1]);
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
    expect(path()).toEqual(["World", "Europe"]);
    expect(empty()).toHaveFocus();
    await answer("/Europe", [
      { name: "Spain", value: 600 },
      { name: "France", value: 2000 },
    ]);
    expect(names()).toEqual(["France", "Spain"]);
    expect(slider()).toHaveFocus();
    expect(says()).toMatch(/^France/);

    await user.keyboard("{Backspace}");
    expect(says()).toMatch(/^Europe/);
    await user.keyboard("{Enter}");
    expect(names()).toEqual(["France", "Spain"]);
    expect(loadChildren).toHaveBeenCalledOnce();
  });

  it("goes up while it waits, and keeps a late answer for later", async () => {
    const user = userEvent.setup();
    const { loadChildren, answer } = request();
    render(chart({ data: lazy, loadChildren }));
    await user.tab();
    await user.keyboard("{Enter}{Backspace}");
    expect(slider()).toHaveFocus();
    expect(says()).toMatch(/^Europe/);
    await user.keyboard("{ArrowDown}{Enter}");
    await answer("/Europe", [{ name: "France", value: 2000 }]);
    expect(path()).toEqual(["World", "Asia"]);
    expect(names()).toEqual([]);
    await answer("/Asia", [{ name: "India", value: 900 }]);
    expect(names()).toEqual(["India"]);
    await user.keyboard("{Backspace}");
    await user.keyboard("{ArrowUp}{Enter}");
    expect(names()).toEqual(["France"]);
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it("offers to try again where it failed, with the way back still there", async () => {
    const user = userEvent.setup();
    const { loadChildren, answer, refuse } = request();
    render(chart({ data: lazy, loadChildren }));
    await user.tab();
    await user.keyboard("{Enter}");
    await refuse("/Europe");
    expect(empty()).toHaveTextContent("Couldn't load Europe");
    expect(path()).toEqual(["World", "Europe"]);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(empty()).toHaveFocus();
    expect(loadChildren).toHaveBeenCalledTimes(2);
    await answer("/Europe", [{ name: "France", value: 2000 }]);
    expect(names()).toEqual(["France"]);
    expect(slider()).toHaveFocus();
  });

  it("asks again for a branch that failed when it is opened again", async () => {
    const user = userEvent.setup();
    const loadChildren = vi.fn(() => {
      throw new Error("at once");
    });
    render(chart({ data: lazy, loadChildren }));
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    fireEvent.keyDown(empty() as HTMLElement, { key: "Backspace" });
    expect(path()).toEqual(["World"]);
    await user.keyboard("{Enter}");
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it("has no bars for a branch that came back with nothing", async () => {
    const user = userEvent.setup();
    const { loadChildren, answer } = request();
    render(chart({ data: lazy, loadChildren }));
    await user.tab();
    await user.keyboard("{Enter}");
    await answer("/Europe", undefined as unknown as HierarchyNode[]);
    expect(empty()).toHaveTextContent("No data");
    expect(screen.getByRole("figure")).not.toHaveAttribute("aria-busy");
  });

  it("can open branches of which no value is known yet", async () => {
    const user = userEvent.setup();
    const { loadChildren, answer } = request();
    const data = { name: "Files", children: [{ name: "Photos" }, { name: "Videos" }] };
    render(chart({ data, loadChildren }));
    expect(names()).toEqual(["Photos", "Videos"]);
    expect(says()).toBe("Photos: No data, can be opened");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Files: No data. Bars: 2");
    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowLeft}{ArrowDown}{ArrowDown}{Enter}");
    expect(loadChildren).toHaveBeenCalledExactlyOnceWith("/Videos", data.children[1]);
    await answer("/Videos", [{ name: "Holidays", value: 190 }]);
    expect(names()).toEqual(["Holidays"]);
    expect(slider()).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(says()).toBe("Videos: 190, 100%, can be opened");
  });

  it("asks only for those that have parts", async () => {
    const user = userEvent.setup();
    const { loadChildren } = request();
    render(chart({ data: lazy, loadChildren, hasChildren: ({ name }) => name === "Asia" }));
    await user.tab();
    await user.keyboard("{Enter}");
    expect(path()).toEqual(["World"]);
    expect(loadChildren).not.toHaveBeenCalled();
  });

  it("says what has opened, and what has failed", async () => {
    vi.useFakeTimers();
    try {
      const said = () =>
        screen
          .getAllByRole("status")
          .map(({ textContent }) => textContent)
          .filter(Boolean);
      const { loadChildren, answer, refuse } = request();
      render(<Held loadChildren={loadChildren} />);
      fireEvent.click(screen.getByText("go"));
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toEqual(["Europe, Loading"]);
      await refuse("/Europe");
      act(() => vi.advanceTimersByTime(6000));
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      await refuse("/Europe");
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toEqual(["Couldn't load Europe"]);
      act(() => vi.advanceTimersByTime(6000));
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      await answer("/Europe", [{ name: "France", value: 2600 }]);
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toEqual(["Europe: 2,600. Bars: 1"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
