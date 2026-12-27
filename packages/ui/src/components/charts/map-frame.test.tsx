import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion } from "../../../test/observers.js";
import { type MapMark, type UseMapFrameOptions, useMapFrame } from "../../hooks/use-map-frame.js";
import { type GeoFeatures, projection } from "../../lib/geo-projection.js";
import { ChartFigure } from "./chart-figure.js";
import { MapFrame, type MapFrameProps } from "./map-frame.js";

const square: GeoFeatures = {
  features: [
    {
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [0, 100],
            [200, 100],
            [200, 0],
            [0, 0],
          ],
        ],
      },
    },
  ],
};
/** A plan of 200 by 100, whose units are easy to count in. */
const plan = projection("plane").fit(square, { width: 200 });
const marks: MapMark[] = [
  { id: "small", value: 1, x: 20, y: 50 },
  { id: "unknown", value: null, x: 100, y: 10 },
  { id: "large", value: 9, x: 180, y: 50 },
  { id: "middle", value: 5, x: 100, y: 50 },
];

type Props = Partial<UseMapFrameOptions> & Partial<Omit<MapFrameProps, "frame">>;
function RoomMap({ map = plan, features, land, zoom, ...options }: Props) {
  const frame = useMapFrame({
    map,
    marks,
    textAt: (i) => marks[i]?.id ?? "",
    zoom,
    ...options,
  });
  return (
    <ChartFigure slot="test-map" label="Rooms" empty={false}>
      <MapFrame slot="test-map" label="Rooms" frame={frame} features={features} land={land}>
        {marks.map((mark, i) => (
          <i
            key={mark.id}
            data-testid={mark.id}
            data-active={frame.active === i ? "" : undefined}
            style={{ left: `${frame.place(mark).x}%`, top: `${frame.place(mark).y}%` }}
          />
        ))}
      </MapFrame>
      <output>{`${frame.last}`}</output>
    </ChartFigure>
  );
}

const slider = () => screen.getByRole("slider", { name: "Rooms" });
const says = () => slider().getAttribute("aria-valuetext");
const svg = () => document.querySelector('[data-slot="test-map-land"]');
const at = (id: string) => {
  const { left, top } = screen.getByTestId(id).style;
  return [left, top];
};
const active = () =>
  marks.flatMap(({ id }) => ("active" in screen.getByTestId(id).dataset ? [id] : []));

beforeEach(() => {
  setReducedMotion(true);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ width: 400, height: 200 }),
  );
});
afterEach(() => {
  setReducedMotion(false);
  vi.restoreAllMocks();
});

describe("MapFrame", () => {
  it("is drawn whole on the server, in the map's own shape", () => {
    const html = renderToString(<RoomMap features={square} zoom />);
    expect(html).toContain('viewBox="0 0 200 100"');
    expect(html).toContain("aspect-ratio:200 / 100");
    expect(html).toMatch(/d="M0 0L/);
    expect(html).toContain("left:90%;top:50%");
  });

  it("draws the land it is given where there are no shapes", () => {
    render(<RoomMap land={<path data-testid="land" d="M0 0H9" />} />);
    expect(svg()).toContainElement(screen.getByTestId("land") as unknown as SVGElement);
    expect(document.querySelector('[data-slot="test-map-features"]')).toBeNull();
  });

  it("begins at the largest value and walks to the smallest, with what is missing last", () => {
    render(<RoomMap />);
    const met = [0, 1, 2, 3].map((value) => {
      fireEvent.change(slider(), { target: { value: String(value === 0 ? 1 : value) } });
      if (value === 0) fireEvent.change(slider(), { target: { value: "0" } });
      return says();
    });
    expect(met).toEqual(["large", "middle", "small", "unknown"]);
    expect(active()).toEqual(["unknown"]);
    expect(screen.getByRole("status")).toHaveTextContent("1");
  });

  it("starts where it is told to, and at the largest for a mark that isn't there", () => {
    const { unmount } = render(<RoomMap start={0} />);
    expect(slider()).toHaveValue("2");
    unmount();
    for (const start of [-1, 99]) {
      const { unmount } = render(<RoomMap start={start} />);
      expect(slider()).toHaveValue("0");
      unmount();
    }
  });

  it("goes to the next mark that way with the arrows", () => {
    render(<RoomMap />);
    act(() => slider().focus());
    expect(says()).toBe("large");
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(says()).toBe("middle");
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(says()).toBe("unknown");
    fireEvent.keyDown(slider(), { key: "Home" });
  });

  it("means the nearest mark under a pointer, or the one the chart says", () => {
    const onPick = vi.fn();
    const plot = () => document.querySelector('[data-slot="test-map-plot"]') as HTMLElement;
    const { unmount } = render(<RoomMap onPick={onPick} />);
    fireEvent.pointerMove(plot(), { clientX: 45, clientY: 104, pointerType: "mouse" });
    expect(active()).toEqual(["small"]);
    fireEvent.pointerMove(plot(), { clientX: 120, clientY: 180, pointerType: "mouse" });
    expect(active()).toEqual([]);
    unmount();

    const locate = vi.fn(() => 3);
    render(<RoomMap onPick={onPick} locate={locate} />);
    fireEvent.pointerMove(plot(), { clientX: 100, clientY: 50, pointerType: "mouse" });
    expect(locate).toHaveBeenCalledWith(expect.objectContaining({ x: 50, y: 25, scale: 2 }));
    expect(active()).toEqual(["middle"]);
    fireEvent.pointerDown(plot(), { clientX: 100, clientY: 50, pointerType: "mouse" });
    fireEvent.click(plot(), { clientX: 100, clientY: 50 });
    expect(onPick).toHaveBeenCalledWith(3);
  });

  it("shows a part of it larger, and moves the marks without enlarging them", () => {
    render(<RoomMap features={square} zoom maxZoom={2} />);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(svg()).toHaveAttribute("viewBox", "50 25 100 50");
    expect(at("middle")).toEqual(["50%", "50%"]);
    expect(at("large")).toEqual(["130%", "50%"]);
    expect(screen.getByRole("button", { name: "Zoom in" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("brings a mark into view that the keyboard reaches, and leaves alone one that shows", () => {
    render(<RoomMap zoom maxZoom={2} />);
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    fireEvent.keyDown(slider(), { key: "+" });
    fireEvent.keyDown(slider(), { key: "+" });
    expect(svg()).toHaveAttribute("viewBox", "50 25 100 50");
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(says()).toBe("small");
    expect(svg()).toHaveAttribute("viewBox", "0 25 100 50");
    expect(at("small")).toEqual(["20%", "50%"]);
    fireEvent.keyDown(slider(), { key: "0" });
    expect(svg()).toHaveAttribute("viewBox", "0 0 200 100");
  });

  it("enlarges the map round the mark that the keyboard is on", () => {
    render(<RoomMap zoom maxZoom={2} />);
    act(() => slider().focus());
    expect(says()).toBe("large");
    fireEvent.keyDown(slider(), { key: "+" });
    fireEvent.keyDown(slider(), { key: "+" });
    expect(svg()).toHaveAttribute("viewBox", "90 25 100 50");
    expect(at("large")).toEqual(["90%", "50%"]);
  });

  it("leaves the browser's own zoom alone, and has no keys without zoom", () => {
    const { unmount } = render(<RoomMap zoom />);
    fireEvent.keyDown(slider(), { key: "+", ctrlKey: true });
    expect(svg()).toHaveAttribute("viewBox", "0 0 200 100");
    unmount();
    render(<RoomMap />);
    fireEvent.keyDown(slider(), { key: "+" });
    expect(svg()).toHaveAttribute("viewBox", "0 0 200 100");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows all of another map, and keeps the view on a new object of the same one", () => {
    const { rerender } = render(<RoomMap zoom maxZoom={2} />);
    for (const _ of [1, 2]) fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    rerender(<RoomMap zoom maxZoom={2} map={projection("plane").fit(square, { width: 200 })} />);
    expect(svg()).toHaveAttribute("viewBox", "50 25 100 50");
    rerender(<RoomMap zoom maxZoom={2} map={projection("plane").fit(square, { width: 100 })} />);
    expect(svg()).toHaveAttribute("viewBox", "0 0 100 50");
  });

  it("has one stop for the keyboard besides the buttons, and a name for each", async () => {
    render(<RoomMap features={square} zoom />);
    expect(document.querySelectorAll("[tabindex='0']")).toHaveLength(3);
    await expectNoA11yViolations(document.body);
  });
});
