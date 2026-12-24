import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DotMap } from "./dot-map.js";

const points = [
  { id: "tyo", name: "Tokyo", note: "Support", longitude: 139.7, latitude: 35.7 },
  { id: "lon", name: "London", note: "Head office", longitude: -0.1, latitude: 51.5 },
  { id: "yvr", name: "Vancouver", longitude: -123.1, latitude: 49.3 },
];
const base = { points, label: "Offices" } as const;

const slots = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot=${name}]`)];
const slider = () => screen.getByRole("slider", { name: "Offices" });
const bodyRows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent));

/** The dots of one path of circles: rows "M x y h length", with a dot at each `gap`. */
function dotsOf(path: Element) {
  const gap = Number(path.getAttribute("stroke-dasharray")?.split(" ")[1]);
  const dots = [
    ...(path.getAttribute("d") ?? "").matchAll(/M([\d.-]+) ([\d.-]+)h([\d.]+)/g),
  ].flatMap(([, x, y, length]) =>
    Array.from({ length: Math.floor(Number(length) / gap) + 1 }, (_, i) => ({
      x: Number(x) + i * gap,
      y: Number(y),
    })),
  );
  return { gap, dots };
}

describe("DotMap", () => {
  it("is a figure with a table of its places from west to east", () => {
    const ref = createRef<HTMLElement>();
    render(<DotMap {...base} ref={ref} className="mine" />);
    const figure = screen.getByRole("figure", { name: "Offices" });
    expect(ref.current).toBe(figure);
    expect(figure).toHaveClass("mine");
    expect(figure).toHaveAccessibleDescription(
      "3 places, from Vancouver in the west to Tokyo in the east.",
    );
    expect(bodyRows()).toEqual([
      ["Vancouver", ""],
      ["London", "Head office"],
      ["Tokyo", "Support"],
    ]);
  });

  it("draws the land as one path, with known cities on or beside its dots", () => {
    const cities = [
      ["Lagos", 3.4, 6.5],
      ["Lima", -77, -12],
      ["Mumbai", 72.9, 19.1],
      ["Moscow", 37.6, 55.8],
      ["Perth", 115.9, -32],
      ["Chicago", -87.6, 41.9],
    ] as const;
    render(
      <DotMap
        label="Cities"
        points={cities.map(([name, longitude, latitude]) => ({
          id: name,
          name,
          longitude,
          latitude,
        }))}
      />,
    );
    expect(slots("dot-map-land")).toHaveLength(1);
    expect(document.querySelectorAll("path")).toHaveLength(1);
    const { gap, dots } = dotsOf(slots("dot-map-land")[0] as HTMLElement);
    expect(dots.length).toBeGreaterThan(1500);
    const [, , width, height] = (
      slots("dot-map-svg")[0]?.getAttribute("viewBox")?.split(" ") ?? []
    ).map(Number) as [number, number, number, number];
    for (const point of slots("dot-map-point")) {
      const x = (Number.parseFloat(point.style.left) / 100) * width;
      const y = (Number.parseFloat(point.style.top) / 100) * height;
      const nearest = Math.min(...dots.map((dot) => Math.hypot(dot.x - x, dot.y - y)));
      expect(nearest, point.dataset.id).toBeLessThan(gap * 1.5);
    }
  });

  it("walks from west to east, and says where arcs lead", () => {
    render(
      <DotMap
        {...base}
        links={[
          { from: "lon", to: "tyo" },
          { from: "lon", to: "mars" },
        ]}
      />,
    );
    fireEvent.focus(slider());
    expect(slider()).toHaveAttribute("aria-valuetext", "Vancouver");
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveAttribute("aria-valuetext", "London, Head office, Links to Tokyo, mars");
    expect(slots("chart-tooltip")[0]).toHaveTextContent("Head office");
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveAttribute("aria-valuetext", "Tokyo, Support");
    // The one without a point has no arc, and is in the table.
    expect(slots("dot-map-line")).toHaveLength(1);
    expect(bodyRows()[1]).toEqual(["London", "Head office", "Tokyo, mars"]);
  });

  it("draws an arc over the map's edge in two parts, and never across the map", () => {
    render(<DotMap {...base} links={[{ from: "tyo", to: "yvr" }]} />);
    const lines = slots("dot-map-line").map((line) =>
      (line.getAttribute("d")?.match(/[\d.-]+/g) ?? []).map(Number),
    );
    expect(lines).toHaveLength(2);
    for (const [ax = 0, , , , bx = 0] of lines) expect(Math.abs(ax - bx)).toBeLessThan(250);
  });

  it("picks a place by a key and by the button, and lets go of it", () => {
    const onValueChange = vi.fn();
    render(<DotMap {...base} onValueChange={onValueChange} pulse="selected" />);
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.focus(slider());
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith("yvr");
    expect(slots("dot-map-pulse")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Deselect Vancouver" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(slots("dot-map-pulse")).toHaveLength(0);
  });

  it("only shows a value that nobody can change", () => {
    render(<DotMap {...base} value="lon" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(slider()).toHaveAttribute("aria-valuetext", "London, Head office");
  });

  it("keeps a place outside of the area in the table", () => {
    render(<DotMap {...base} area={[-12, 35, 32, 71]} />);
    expect(slots("dot-map-point").map(({ dataset }) => dataset.id)).toEqual(["lon"]);
    expect(bodyRows().map(([name]) => name)).toEqual(["London", "Tokyo", "Vancouver"]);
  });

  it("colours the land near a place", () => {
    render(<DotMap label="Reach" highlight={[{ longitude: 25, latitude: 0, radius: 1500 }]} />);
    expect(slots("dot-map-near")).toHaveLength(1);
    expect(screen.getByRole("figure", { name: "Reach" })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("is decoration without a name and points", () => {
    const { container } = render(<DotMap />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(slots("dot-map-land")).toHaveLength(1);
  });

  it("hides a decorative map with points from screen readers, and drops what it would say", () => {
    const { container } = render(
      <DotMap
        {...base}
        decorative
        showLabel
        description="Not said"
        links={[{ from: "lon", to: "tyo" }]}
        onValueChange={() => {}}
      />,
    );
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent("");
    expect(container.querySelector("input, button, table, figcaption")).toBeNull();
    expect(slots("dot-map-point")).toHaveLength(3);
    expect(slots("dot-map-line")).toHaveLength(1);
  });

  it("has a name of its own for points without a label", () => {
    render(<DotMap points={points} />);
    expect(screen.getByRole("figure", { name: "Map" })).toBeInTheDocument();
  });

  it("says that a named map has nothing to show", () => {
    render(<DotMap label="Offices" points={[]} emptyLabel="No offices yet" />);
    expect(screen.getByText("No offices yet")).toBeInTheDocument();
    expect(slots("dot-map-land")).toHaveLength(0);
  });

  it("draws on a server", () => {
    const html = renderToString(<DotMap {...base} links={[{ from: "lon", to: "tyo" }]} />);
    expect(html).toContain('data-slot="dot-map-line"');
    expect(html).toContain("Head office");
  });
});
