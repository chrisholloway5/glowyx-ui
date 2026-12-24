import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { StatValue } from "../ui/stat.js";
import { ChartGroup } from "./chart-group.js";
import {
  ChartPanel,
  ChartPanelActions,
  ChartPanelContent,
  type ChartPanelContentProps,
  ChartPanelHeader,
  type ChartPanelProps,
  ChartPanelStat,
  ChartPanelTitle,
  useChartPanel,
} from "./chart-panel.js";
import { ChartTable } from "./chart-table.js";
import { ChartZoom } from "./chart-zoom.js";
import { LineChart } from "./line-chart.js";

const figures = {
  data: Array.from({ length: 101 }, (_, i) => ({ day: `Day ${i}`, steps: 100 + i, stairs: i })),
  index: "day",
  series: [
    { key: "steps", label: "Steps" },
    { key: "stairs", label: "Stairs" },
  ],
  label: "Walks",
  locale: "en-US",
} as const;
const chart = (
  <LineChart {...figures} legend="toggle" animate="none">
    <ChartZoom />
  </LineChart>
);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 200));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const panel = () => slot("chart-panel") as HTMLElement;
const body = () => slot("chart-panel-body") as HTMLElement;
const skeleton = () => {
  const found = slot("chart-skeleton");
  return found?.closest(".invisible") ? null : found;
};
const retry = () => screen.getByRole("button", { name: "Try again" });
const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const slider = () => screen.getByRole("slider");

const handle: { current: ReturnType<typeof useChartPanel> | undefined } = { current: null };
function Reader() {
  handle.current = useChartPanel();
  return null;
}

const handles: Record<string, ReturnType<typeof useChartPanel>> = {};
function Keep({ name }: { name: string }) {
  handles[name] = useChartPanel();
  return null;
}

/** What is said, one entry for each time. */
function listen() {
  const said: string[] = [];
  const region = panel().querySelector(
    "[data-slot=chart-panel-content] > [role=status]",
  ) as Element;
  new MutationObserver(() => {
    if (region.textContent) said.push(region.textContent);
  }).observe(region, { childList: true, characterData: true, subtree: true });
  return said;
}

function setup(first: Partial<ChartPanelProps> = {}, content: ChartPanelContentProps = {}) {
  const ui = (props: Partial<ChartPanelProps>, more: ChartPanelContentProps) => (
    <StrictMode>
      <ChartPanel {...props}>
        <ChartPanelHeader>
          <ChartPanelTitle>Visits</ChartPanelTitle>
          {props.children}
        </ChartPanelHeader>
        <ChartPanelContent {...more}>
          {"children" in more ? more.children : chart}
        </ChartPanelContent>
      </ChartPanel>
    </StrictMode>
  );
  const { rerender } = render(ui(first, content));
  return {
    show: (props: Partial<ChartPanelProps>, more: ChartPanelContentProps = content) =>
      rerender(ui({ ...first, ...props }, more)),
    said: listen(),
  };
}

describe("ChartPanel", () => {
  it("is a group with the name of its title, and so is the chart", () => {
    setup();
    expect(screen.getByRole("heading", { level: 3, name: "Visits" })).toBeInTheDocument();
    const groups = screen.getAllByRole("group", { name: "Visits" });
    expect(groups[0]).toBe(panel());
    expect(within(panel()).queryByRole("figure", { name: "Walks" })).toBeNull();
    expect(slot("chart-frame") ?? slot("line-chart")).toHaveAccessibleName("Visits");
  });

  it("takes the title's own id, and without a title its aria-label", () => {
    const { rerender } = render(
      <ChartPanel>
        <ChartPanelTitle id="own" headingLevel={2}>
          Sales
        </ChartPanelTitle>
      </ChartPanel>,
    );
    expect(panel()).toHaveAttribute("aria-labelledby", "own");
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("id", "own");
    rerender(<ChartPanel aria-label="Costs" />);
    expect(panel()).not.toHaveAttribute("aria-labelledby");
    expect(panel()).toHaveAccessibleName("Costs");
  });

  it("shows no skeleton for a fast load, and keeps the old chart though its rows are gone", async () => {
    const { show, said } = setup();
    const before = slider();
    show({ status: "loading" }, { children: null });
    expect(body()).toHaveAttribute("aria-busy", "true");
    await wait(100);
    expect(slider()).toBe(before);
    expect(slot("chart-skeleton")).toBeNull();
    show({ status: "ready" }, { children: chart });
    expect(slider()).toBe(before);
    expect(body()).not.toHaveAttribute("aria-busy");
    await wait(2000);
    expect(said).toEqual(["Visits: Updated"]);
  });

  it("shows a skeleton for a slow one, and keeps it a moment", async () => {
    const { show, said } = setup({ status: "loading" }, { skeleton: "bar" });
    // Its room is there already.
    expect(slot("chart-skeleton")).not.toBeNull();
    expect(skeleton()).toBeNull();
    await wait(200);
    expect(skeleton()).toHaveAttribute("data-shape", "bar");
    show({ status: "ready" });
    await wait(300);
    expect(skeleton()).not.toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    await wait(200);
    expect(slot("chart-skeleton")).toBeNull();
    expect(slider()).toBeInTheDocument();
    await wait(1000);
    // Nothing for the load the page came with, which nobody asked for.
    expect(said).toEqual(["Visits: Updated"]);
  });

  it("keeps the very same chart while it refreshes", async () => {
    const { show, said } = setup();
    const before = slider();
    show({ status: "refreshing" });
    expect(slot("chart-panel-bar")).toBeNull();
    await wait(200);
    expect(slot("chart-panel-bar")).not.toBeNull();
    expect(body()).toHaveAttribute("aria-busy", "true");
    show({ status: "ready" });
    await wait(2000);
    expect(slot("chart-panel-bar")).toBeNull();
    expect(slider()).toBe(before);
    expect(said).toEqual(["Visits: Updated"]);
  });

  it("says loading, empty and error once each, in the words it was given", async () => {
    const { show, said } = setup(
      { labels: { loading: "Lädt", updated: "" } },
      { emptyLabel: "No visits in June", emptyAction: <button type="button">Clear</button> },
    );
    await wait(1000);
    expect(said).toEqual([]);
    show({ status: "loading" });
    await wait(1000);
    show({ status: "empty" });
    await wait(1000);
    expect(body()).toHaveTextContent("No visits in June");
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
    show({ status: "error" });
    await wait(1000);
    // No onRetry, no button.
    expect(within(body()).queryByRole("button")).toBeNull();
    show({ status: "ready" });
    await wait(1000);
    expect(said).toEqual([
      "Visits: Lädt",
      "Visits: No visits in June",
      "Visits: Could not be loaded",
    ]);
  });

  it("keeps the error and its button while a new try is on its way", async () => {
    const onRetry = vi.fn();
    const { show } = setup({ status: "error", onRetry });
    retry().focus();
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
    const button = retry();
    show({ status: "loading" });
    await wait(1000);
    expect(skeleton()).toBeNull();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
    show({ status: "ready" });
    expect(slider()).toBeInTheDocument();
    expect(body()).toHaveFocus();
  });

  it("waits for the promise of a try, and works again when that fails", async () => {
    let settle = () => {};
    const onRetry = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    const { said } = setup({ status: "error", onRetry });
    fireEvent.click(retry());
    await wait(1000);
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
    await act(async () => settle());
    await wait(1000);
    // The same error again is worth saying again.
    expect(said).toEqual(["Visits: Loading", "Visits: Could not be loaded"]);
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("leaves a focus that is elsewhere alone", () => {
    const { show } = setup({
      status: "error",
      onRetry: () => {},
      children: (
        <ChartPanelActions>
          <button type="button">Period</button>
        </ChartPanelActions>
      ),
    });
    screen.getByRole("button", { name: "Period" }).focus();
    show({ status: "ready" });
    expect(screen.getByRole("button", { name: "Period" })).toHaveFocus();
  });

  it("switches to the table and back, and remembers the series and the stretch", async () => {
    const onViewChange = vi.fn();
    const { show } = setup({
      table: <ChartTable {...figures} />,
      onViewChange,
      children: <Reader />,
    });
    // One table for everybody, so none for screen readers only.
    expect(screen.queryByRole("table")).toBeNull();
    const steps = () => screen.getByRole("button", { name: "Steps" });
    const pressed = steps().getAttribute("aria-pressed");
    fireEvent.click(steps());
    fireEvent.change(slider(), { target: { value: "20" } });
    fireEvent.keyDown(slider(), { key: "+" });
    await wait(50);
    // A reset is one, and doesn't bring back the first stretch.
    fireEvent.keyDown(slider(), { key: "0" });
    await wait(50);
    expect(handle.current?.chart?.visible).toHaveLength(101);
    fireEvent.keyDown(slider(), { key: "+" });
    await wait(50);
    const zoomed = handle.current?.chart?.visible.length ?? 0;
    expect(zoomed).toBeGreaterThan(1);
    expect(zoomed).toBeLessThan(101);

    choose("Table");
    expect(onViewChange).toHaveBeenLastCalledWith("table");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(handle.current?.chart).toBeNull();
    choose("Chart");
    expect(steps().getAttribute("aria-pressed")).not.toBe(pressed);
    expect(handle.current?.chart?.visible).toHaveLength(zoomed);

    show({ status: "loading" });
    await wait(1000);
    show({ status: "ready" });
    await wait(1000);
    // Other rows, so the old stretch says nothing.
    expect(handle.current?.chart?.visible).toHaveLength(101);
    expect(steps().getAttribute("aria-pressed")).not.toBe(pressed);
  });

  it("shows all of the new rows after a short load, too", async () => {
    const { show } = setup({ children: <Reader /> });
    fireEvent.change(slider(), { target: { value: "20" } });
    fireEvent.keyDown(slider(), { key: "+" });
    await wait(50);
    expect(handle.current?.chart?.visible.length).toBeLessThan(101);
    show({ status: "loading" });
    await wait(100);
    show({ status: "ready" });
    await wait(50);
    // The chart was never taken out, and must not go back to a stretch of its own.
    expect(handle.current?.chart?.visible).toHaveLength(101);
  });

  it("leaves the stretch and the series to a Chart Group around it", async () => {
    render(
      <ChartGroup>
        {["Visits", "Sales"].map((name) => (
          <ChartPanel key={name} table={<ChartTable {...figures} />}>
            <ChartPanelHeader>
              <ChartPanelTitle>{name}</ChartPanelTitle>
              <Keep name={name} />
            </ChartPanelHeader>
            <ChartPanelContent>{chart}</ChartPanelContent>
          </ChartPanel>
        ))}
      </ChartGroup>,
    );
    const sight = () => ["Visits", "Sales"].map((name) => handles[name]?.chart?.visible.length);
    const off = () =>
      screen
        .getAllByRole("button", { name: "Steps" })
        .map((button) => button.getAttribute("aria-pressed"));
    const [first, second] = screen.getAllByRole("slider") as [HTMLElement, HTMLElement];
    fireEvent.keyDown(first, { key: "+" });
    await wait(50);
    const once = sight();
    expect(once[0]).toBeLessThan(101);
    expect(once[1]).toBe(once[0]);
    fireEvent.keyDown(second, { key: "+" });
    await wait(50);
    const twice = sight();
    expect(twice[0]).toBeLessThan(once[0] as number);
    expect(twice[1]).toBe(twice[0]);

    const before = off();
    expect(before[1]).toBe(before[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Steps" })[0] as HTMLElement);
    expect(off()[1]).toBe(off()[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Steps" })[1] as HTMLElement);
    expect(off()).toEqual(before);
  });

  it("holds the height of the last chart, but not that of one in a closed tab", async () => {
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    const held = () =>
      slot("chart-panel-content")?.style.getPropertyValue("--glowyx-chart-panel-height");
    const { show } = setup();
    expect(held()).toBe("");
    show({ status: "empty" });
    expect(held()).toBe("300px");
    show({ status: "ready" });
    expect(held()).toBe("");
    height.mockReturnValue(0);
    show({ status: "empty" });
    expect(held()).toBe("");
  });

  it("no longer says that it loads once it has, though the new figures are not said", async () => {
    const { show, said } = setup({ labels: { updated: "" } });
    show({ status: "loading" });
    await wait(300);
    show({ status: "ready" });
    await wait(2000);
    expect(said).toEqual([]);
  });

  it("stays in the view its owner holds, and has no switch without a table", () => {
    const { show } = setup({ view: "chart", table: <ChartTable {...figures} /> });
    choose("Table");
    expect(slider()).toBeInTheDocument();
    show({ view: "table" });
    expect(screen.getByRole("table")).toBeInTheDocument();
    show({ view: "table", table: undefined });
    expect(slider()).toBeInTheDocument();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("knows no figure yet while the first load runs, and keeps the old one for a short load", async () => {
    const stat = (value: string | null) => (
      <ChartPanelStat>
        <StatValue>{value}</StatValue>
      </ChartPanelStat>
    );
    const { show } = setup({ status: "loading", children: stat(null) });
    expect(slot("stat")).toHaveClass("invisible");
    await wait(200);
    expect(slot("stat")).not.toHaveClass("invisible");
    show({ status: "ready", children: stat("4,200") });
    await wait(1000);
    expect(slot("stat")).toHaveTextContent("4,200");
    show({ status: "loading", children: stat("4,200") });
    expect(slot("stat")).not.toHaveClass("invisible");
    expect(slot("stat")).toHaveTextContent("4,200");
  });

  it("answers null outside of a panel, and says which part stands alone", () => {
    handle.current = undefined;
    render(<Reader />);
    expect(handle.current).toBeNull();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ChartPanelContent />)).toThrow(
      "ChartPanelContent must be inside a ChartPanel",
    );
  });

  it("has its name, its switch and its chart in the server's HTML", () => {
    const html = renderToString(
      <ChartPanel table={<ChartTable {...figures} />}>
        <ChartPanelHeader>
          <ChartPanelTitle>Visits</ChartPanelTitle>
        </ChartPanelHeader>
        <ChartPanelContent>{chart}</ChartPanelContent>
      </ChartPanel>,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const title = page.querySelector("h3");
    expect(page.querySelector("[data-slot=chart-panel]")).toHaveAttribute(
      "aria-labelledby",
      title?.id,
    );
    expect(page.querySelectorAll("[role=radio]")).toHaveLength(2);
    expect(page.querySelector("figure, [role=slider], input[type=range]")).not.toBeNull();
  });

  it("has no accessibility problems in any state", async () => {
    vi.useRealTimers();
    const { container } = render(
      (["ready", "loading", "refreshing", "empty", "error"] as const).map((status) => (
        <ChartPanel
          key={status}
          status={status}
          onRetry={() => {}}
          table={<ChartTable {...figures} data={figures.data.slice(0, 3)} />}
          defaultView={status === "refreshing" ? "table" : "chart"}
        >
          <ChartPanelHeader>
            <ChartPanelTitle>{`Visits, ${status}`}</ChartPanelTitle>
          </ChartPanelHeader>
          <ChartPanelContent>
            <LineChart {...figures} data={figures.data.slice(0, 3)} />
          </ChartPanelContent>
        </ChartPanel>
      )),
    );
    await expectNoA11yViolations(container);
  });
});
