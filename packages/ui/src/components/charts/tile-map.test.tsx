import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { TilePlace } from "../../lib/tile-map-layouts.js";
import { TileMap, type TileMapProps } from "./tile-map.js";

interface Row {
  area: string;
  rate?: number | null;
  kind?: string;
}

const town: TilePlace[] = [
  { id: "n", name: "North", short: "No", column: 1, row: 0 },
  { id: "w", name: "West", short: "We", column: 0, row: 1 },
  { id: "c", name: "Centre", short: "Ce", column: 1, row: 1 },
  { id: "e", name: "East", short: "Ea", column: 2, row: 1 },
];
const rates: Row[] = [
  { area: "n", rate: 12 },
  { area: "w", rate: 40 },
  { area: "c", rate: 12 },
  { area: "e", rate: null },
];

const map = (props: Partial<TileMapProps<Row>> = {}) => (
  <TileMap
    data={rates}
    index="area"
    series={{ key: "rate", label: "Rate" }}
    layout={town}
    label="Rate by area"
    locale="en-US"
    {...props}
  />
);
const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=tile-map-${slot}]`));
const tile = (id: string) =>
  document.querySelector<HTMLElement>(`[data-slot=tile-map-tile][data-id="${id}"]`);
const faceOf = (id: string) => tile(id)?.firstElementChild as HTMLElement;
const slider = () => screen.getByRole("slider");
const says = () => slider().getAttribute("aria-valuetext");
const rows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent).join(" "));

afterEach(() => vi.restoreAllMocks());

describe("TileMap", () => {
  it("draws a tile of the same size for each place, with its code", () => {
    render(map());
    expect(all("tile").map(({ textContent }) => textContent)).toEqual([
      "Ce12",
      "Ea",
      "No12",
      "We40",
    ]);
    expect(new Set(all("tile").map(({ style }) => `${style.width} ${style.height}`)).size).toBe(1);
    expect(tile("c")?.style.left).toBe("33.333%");
    expect(faceOf("w").style.background).not.toBe(faceOf("n").style.background);
    expect(faceOf("c").style.background).toBe(faceOf("n").style.background);
  });

  it("hatches a missing value, and a place that the data doesn't have", () => {
    render(map({ data: rates.slice(1) }));
    expect(tile("e")).toHaveAttribute("data-missing");
    expect(tile("n")).toHaveAttribute("data-missing");
    expect(tile("w")).not.toHaveAttribute("data-missing");
    expect(document.querySelector("[data-slot=tile-map-legend-no-value]")).toHaveTextContent(
      "No data",
    );
  });

  it("tells zero from missing", () => {
    render(
      map({
        data: [
          { area: "n", rate: 0 },
          { area: "w", rate: 5 },
        ],
      }),
    );
    expect(tile("n")).not.toHaveAttribute("data-missing");
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(says()).toBe("North: 0, 2nd of 2");
  });

  it("names codes that the layout doesn't have, and keeps them in the table", () => {
    render(map({ data: [...rates, { area: "Isle", rate: 7 }] }));
    expect(all("unknown")[0]).toHaveTextContent("Not on this map: Isle");
    expect(rows()).toEqual([
      "area Rate",
      "Centre 12",
      "East No data",
      "North 12",
      "West 40",
      "Isle 7",
    ]);
  });

  it("names ten of many unknown codes", () => {
    render(map({ data: Array.from({ length: 30 }, (_, i) => ({ area: `Z${i}`, rate: i })) }));
    expect(all("unknown")[0]?.textContent).toMatch(/Z9, …$/);
    expect(all("tile")).toHaveLength(4);
  });

  it("finds places by name or short name, for the layouts it has", () => {
    render(
      <TileMap
        data={[
          { land: "France", n: 3 },
          { land: "uk", n: 9 },
        ]}
        index="land"
        series={{ key: "n", label: "Offices" }}
        layout="europe"
        label="Offices"
        locale="en-US"
      />,
    );
    expect(all("unknown")).toHaveLength(0);
    expect(tile("GB")).toHaveTextContent("UK9");
    expect(tile("FR")).toHaveTextContent("FR3");
  });

  it("walks the places by name, says the rank, and gives equal values one rank", () => {
    render(map());
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(says()).toBe("West: 40, 1st of 3");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(says()).toBe("Centre: 12, 2nd of 3");
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(says()).toBe("East: No data");
    expect(all("active")).toHaveLength(1);
  });

  it("goes to the nearest tile with the arrows", async () => {
    render(map());
    const user = userEvent.setup();
    await user.tab();
    expect(says()).toMatch(/^Centre/);
    await user.keyboard("{ArrowLeft}");
    expect(says()).toMatch(/^West/);
    await user.keyboard("{ArrowLeft}");
    expect(says()).toMatch(/^West/);
    await user.keyboard("{ArrowRight}{ArrowUp}");
    expect(says()).toMatch(/^North/);
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(says()).toMatch(/^East/);
  });

  it("writes ranks in English, or as it is told", () => {
    const data = Array.from({ length: 23 }, (_, i) => ({ area: `p${i}`, rate: 23 - i }));
    const layout = data.map(({ area }, i) => ({
      id: area,
      name: String(i + 1).padStart(2, "0"),
      short: "a",
      column: i,
      row: 0,
    }));
    const { rerender } = render(map({ data, layout }));
    const at = (index: number) => {
      fireEvent.change(slider(), { target: { value: String(index) } });
      return says()?.split(", ")[1];
    };
    expect([1, 2, 10, 11, 12, 20, 21, 22].map(at)).toEqual(
      ["2nd", "3rd", "11th", "12th", "13th", "21st", "22nd", "23rd"].map((rank) => `${rank} of 23`),
    );
    rerender(map({ data, layout, rankText: () => "" }));
    expect(says()).toBe("23: 1");
  });

  it("knows the tile under the pointer", () => {
    render(map());
    const plot = all("plot")[0] as HTMLElement;
    vi.spyOn(plot, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 200));
    fireEvent.pointerMove(plot, { clientX: 20, clientY: 150, pointerType: "mouse" });
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "WestRate401st of 3",
    );
    fireEvent.pointerMove(plot, { clientX: 20, clientY: 20, pointerType: "mouse" });
    expect(document.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });

  it("colours kinds, writes their marks and counts them", () => {
    render(
      map({
        data: [
          { area: "n", kind: "own" },
          { area: "w", kind: "shop" },
          { area: "c", kind: "own" },
          { area: "e", kind: "secret" },
        ],
        series: { key: "kind", label: "Sold by" },
        categories: [
          { key: "own", label: "Our team", mark: "T" },
          { key: "shop", label: "A shop", color: "rebeccapurple" },
        ],
      }),
    );
    expect(tile("n")).toHaveTextContent("NoT");
    expect(tile("w")).toHaveTextContent("WeA");
    expect(faceOf("w").style.background).toBe("rebeccapurple");
    expect(all("description")[0]).toHaveTextContent("Our team: 2, A shop: 1");
    // One that isn't described is hatched, and still said.
    expect(tile("e")).toHaveAttribute("data-missing");
    expect(rows()).toContain("East secret");
    expect(all("kind").map(({ textContent }) => textContent)).toEqual([
      "TOur team",
      "AA shop",
      "No data",
    ]);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(says()).toBe("Centre: Our team");
  });

  it("picks a place by Enter and by the button, and lets go of it", async () => {
    const onValueChange = vi.fn();
    render(map({ onValueChange }));
    const user = userEvent.setup();
    expect(all("action-text")[0]).toHaveTextContent("Point at a tile to select it");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("c");
    expect(all("picked")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Deselect Centre" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(all("picked")).toHaveLength(0);
  });

  it("starts at the picked place, which can be let go at once", () => {
    render(map({ defaultValue: "w" }));
    expect(says()).toMatch(/^West/);
    expect(screen.getByRole("button", { name: "Deselect West" })).toBeVisible();
  });

  it("shows a value that it is given alone, and offers no button", () => {
    const { rerender } = render(map({ value: "w" }));
    expect(all("picked")).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(map({ value: "gone" }));
    expect(all("picked")).toHaveLength(0);
  });

  it("sums itself up in words", () => {
    const { rerender } = render(map());
    expect(all("description")[0]).toHaveTextContent("Highest: 40 in West. Lowest: 12 in Centre.");
    rerender(map({ data: [{ area: "Isle", rate: 3 }] }));
    expect(all("description")).toHaveLength(0);
    expect(all("unknown")).toHaveLength(1);
  });

  it("says that there is nothing, or that it is on its way", () => {
    const { rerender } = render(map({ data: [], emptyLabel: "Nothing yet" }));
    expect(screen.getByText("Nothing yet")).toBeVisible();
    expect(all("tile")).toHaveLength(0);
    rerender(map({ data: [], loading: true }));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
  });

  it("stands with a layout without places", () => {
    render(map({ layout: [] }));
    expect(all("empty")[0]).toHaveTextContent("No data");
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("draws hexagons with a line of their shape", () => {
    render(map({ tile: "hexagon", defaultValue: "n" }));
    expect(faceOf("n").className).toContain("clip-path");
    expect(all("picked")[0]?.tagName).toBe("svg");
  });

  it("renders on a server, hands on ref, className and style, and has no faults that axe knows", async () => {
    expect(renderToString(map())).toContain("Centre");
    const ref = createRef<HTMLElement>();
    const { container } = render(
      map({ ref, className: "max-w-none", style: { opacity: 0.9 } } as object),
    );
    expect(ref.current?.tagName).toBe("FIGURE");
    expect(ref.current).toHaveClass("max-w-none");
    expect(ref.current).toHaveStyle({ opacity: "0.9" });
    await expectNoA11yViolations(container);
  });
});
