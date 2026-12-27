import { act, render, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { recordAnimate, setReducedMotion, triggerResize } from "../../../test/observers.js";
import { Masonry, type MasonryProps } from "./masonry.js";

interface Note {
  id: string;
  height: number;
}
const notes: Note[] = [100, 50, 80, 40, 60].map((height, at) => ({ id: `n${at + 1}`, height }));
const keyOf = ({ id }: Note) => id;
const draw = ({ id }: Note) => <p>{id}</p>;

const wall = () => screen.getByTestId("wall");
const cards = () => [...wall().children] as HTMLElement[];
const words = () => cards().map(({ textContent }) => textContent);
const areas = () => cards().map(({ style }) => style.gridArea);

/** What a browser measures: the columns of the wall, and the height of each card by its words. */
function measured(tracks: string, heights: Record<string, number>, display = "grid") {
  const actual = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = actual(element, pseudo);
    const slot = (element as HTMLElement).dataset?.slot;
    if (slot === "masonry") {
      return {
        gridTemplateColumns: tracks,
        columnGap: "10px",
        display,
        direction: "ltr",
      } as CSSStyleDeclaration;
    }
    if (slot !== "masonry-item") return style;
    return {
      gridColumnStart: "auto",
      blockSize: `${heights[element.textContent ?? ""] ?? 0}px`,
    } as CSSStyleDeclaration;
  });
}
const heightsOf = (list: readonly Note[]) =>
  Object.fromEntries(list.map(({ id, height }) => [id, height]));

function Wall(props: Partial<MasonryProps<Note>>) {
  return (
    <Masonry items={notes} getKey={keyOf} columns={3} tolerance={0} data-testid="wall" {...props}>
      {draw}
    </Masonry>
  );
}

/** Keeps what it was drawn with first. */
function Card({ id }: Note) {
  const [first] = useState(id);
  return <p>{first}</p>;
}

const Two = ({ from }: { from: number }): ReactNode => [
  <p key="a">{from}</p>,
  <p key="b">{from + 1}</p>,
];

afterEach(() => {
  vi.restoreAllMocks();
  setReducedMotion(false);
});

describe("Masonry", () => {
  it("draws a card for each item, in their order", () => {
    render(<Wall />);
    expect(words()).toEqual(["n1", "n2", "n3", "n4", "n5"]);
    expect(wall()).toHaveAttribute("data-slot", "masonry");
    expect(wall()).toHaveClass("grid", "items-start", "gap-(--glowyx-gap)");
  });

  it("has as many columns as fit, of 16rem and more, or so many as it is told", () => {
    const { rerender } = render(<Wall columns={undefined} />);
    const columns = () => wall().style.getPropertyValue("--glowyx-grid-columns");
    expect(columns()).toBe(
      "repeat(auto-fill, minmax(min(calc(var(--spacing, 0.25rem) * 64), 100%), 1fr))",
    );
    rerender(<Wall columns={undefined} minItemWidth="20rem" maxColumns={3} />);
    expect(columns()).toContain("20rem");
    rerender(<Wall columns={4} />);
    expect(columns()).toBe("repeat(4, minmax(0, 1fr))");
  });

  it("keeps an item's element, and its state, when others come and go", () => {
    const drawCard = (note: Note) => <Card {...note} />;
    const { rerender } = render(<Wall>{drawCard}</Wall>);
    const [, , third] = cards();
    rerender(<Wall items={notes.slice(1)}>{drawCard}</Wall>);
    expect(words()).toEqual(["n2", "n3", "n4", "n5"]);
    expect(cards()[1]).toBe(third);
  });

  it("knows texts and numbers by themselves, and other items by their place", () => {
    const { rerender } = render(
      <Masonry items={["a", "b", "c"]} data-testid="wall">
        {(letter) => letter}
      </Masonry>,
    );
    const [, second] = cards();
    rerender(
      <Masonry items={["b", "c"]} data-testid="wall">
        {(letter) => letter}
      </Masonry>,
    );
    expect(cards()[0]).toBe(second);
  });

  it("takes cards as children, also out of fragments", () => {
    render(
      <Masonry data-testid="wall">
        <p>1</p>
        {[
          <p key="x">2</p>,
          // Two that belong together, with the keys of the ones before.
          <FragmentOf key="y" />,
        ]}
        {null}
        words
        <Two from={7} />
      </Masonry>,
    );
    expect(words()).toEqual(["1", "2", "3", "words", "78"]);
  });

  it.runIf(hasServerComponents)("takes cards from a server component", async () => {
    render(
      <Masonry data-testid="wall">
        {await fromServer(<p>One</p>)}
        {
          await fromServer(
            <>
              <p>Two</p>
              <p>Three</p>
            </>,
          )
        }
      </Masonry>,
    );
    expect(words().join(" ").replace(/\s+/g, "")).toBe("OneTwoThree");
  });

  it("is a list where it is told so", async () => {
    const { container } = render(<Wall render={<ul />} aria-label="Notes" />);
    expect(screen.getByRole("list", { name: "Notes" })).toBe(wall());
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    await expectNoA11yViolations(container);
  });

  it("takes a ref, a class, a style and the props of a LayoutItem", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Masonry
        ref={ref}
        className="p-4"
        style={{ opacity: 0.5 }}
        width="fill"
        columnSpan={2}
        data-testid="wall"
      />,
    );
    expect(ref.current).toBe(wall());
    expect(wall()).toHaveClass("p-4", "min-w-0");
    expect(wall()).toHaveStyle({ opacity: "0.5" });
    expect(wall().style.getPropertyValue("--glowyx-grid-column")).toContain("span");
  });

  it("lets the browser pack it, but not where the app's classes set the display", () => {
    const packs = "supports-[display:grid-lanes]:[display:grid-lanes]";
    const { rerender } = render(<Wall className="gap-8 md:hidden" />);
    expect(wall()).toHaveClass(packs, "md:hidden");
    rerender(<Wall className="hidden md:grid" />);
    expect(wall()).not.toHaveClass(packs);
    expect(wall()).toHaveClass("hidden", "md:grid");
  });

  it("tells the browser how much shorter a column has to be", () => {
    const tolerance = () => wall().style.getPropertyValue("--glowyx-masonry-tolerance");
    const { rerender } = render(<Wall tolerance={undefined} />);
    expect(tolerance()).toBe("16px");
    rerender(<Wall tolerance={40} />);
    expect(tolerance()).toBe("40px");
    rerender(<Wall order="rows" />);
    expect(tolerance()).toBe("infinite");
  });
});

/** Two cards, whose keys another one has as well. */
function FragmentOf() {
  return <>3</>;
}

describe("Masonry, once it is measured", () => {
  it("gives each card its column and its rows", () => {
    measured("200px 200px 200px", heightsOf(notes));
    render(<Wall />);
    act(() => triggerResize(wall(), 620));
    // The ends of the columns: 110, then 60 + 50 = 110, and 90 + 70 = 160.
    expect(areas().map((area) => area.replace(/ \/ auto$/, ""))).toEqual([
      "1 / 1 / 4",
      "1 / 2 / 2",
      "1 / 3 / 3",
      "2 / 2 / 4",
      "3 / 3 / 4",
    ]);
    expect(wall().style.gridTemplateRows).toBe("60px 30px 60px");
    expect(wall().style.rowGap).toBe("0px");
  });

  it("tells a browser that packs grids itself only the columns", () => {
    measured("200px 200px 200px", heightsOf(notes), "grid-lanes");
    render(<Wall />);
    act(() => triggerResize(wall(), 620));
    expect(areas().map((area) => area.replace(/( \/ auto)+$/, ""))).toEqual([
      "auto / 1",
      "auto / 2",
      "auto / 3",
      "auto / 2",
      "auto / 3",
    ]);
    expect(wall().style.gridTemplateRows).toBe("");
    expect(wall().style.rowGap).toBe("");
  });

  it("keeps the columns when a card grows, and draws no card for it", () => {
    const drawn = vi.fn(draw);
    const heights = heightsOf(notes);
    measured("200px 200px 200px", heights);
    render(<Wall>{drawn}</Wall>);
    act(() => triggerResize(wall(), 620));
    const draws = drawn.mock.calls.length;
    const columns = () => areas().map((area) => area.split(" / ")[1]);
    const before = columns();
    heights.n2 = 500;
    act(() => triggerResize(cards()[1] as HTMLElement, 200, 500));
    expect(columns()).toEqual(before);
    expect(wall().style.gridTemplateRows).toBe("90px 420px 40px");
    expect(drawn.mock.calls.length).toBe(draws);
  });

  it("takes everything back in one column", async () => {
    measured("200px 200px 200px", heightsOf(notes));
    render(<Wall />);
    act(() => triggerResize(wall(), 620));
    // Until the next frame it doesn't listen to its own size, which it has just changed.
    await new Promise((done) => requestAnimationFrame(done));
    vi.restoreAllMocks();
    measured("300px", heightsOf(notes));
    act(() => triggerResize(wall(), 300));
    expect(areas()).toEqual(["", "", "", "", ""]);
    expect(wall().style.gridTemplateRows).toBe("");
    expect(wall().style.rowGap).toBe("");
  });

  it("waits while it has no width", () => {
    measured("200px 200px 200px", heightsOf(notes));
    render(<Wall />);
    act(() => triggerResize(wall(), 0));
    expect(areas()).toEqual(["", "", "", "", ""]);
    act(() => triggerResize(wall(), 620));
    expect(areas()[0]).toContain("1 / 1 / 4");
  });

  it("lets cards glide when some come or go, but not with reduced motion", () => {
    measured("200px 200px 200px", heightsOf(notes));
    const made = recordAnimate();
    const { rerender } = render(<Wall animate />);
    act(() => triggerResize(wall(), 620));
    expect(made).toHaveLength(0);
    expect(cards()[0]).toHaveClass("starting:opacity-0");

    rerender(<Wall animate items={notes.slice(1)} />);
    act(() => triggerResize(wall(), 620));
    // The second card was at the top of the second column, and is now at that of the first.
    expect(made[0]?.target).toBe(cards()[0]);
    expect(made[0]?.keyframes).toEqual([{ translate: "210px 0px" }, { translate: "0px 0px" }]);

    made.length = 0;
    setReducedMotion(true);
    rerender(<Wall animate />);
    act(() => triggerResize(wall(), 620));
    expect(made).toHaveLength(0);
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  it("is a plain grid where nothing can be measured", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Wall />);
    expect(areas()).toEqual(["", "", "", "", ""]);
    vi.unstubAllGlobals();
  });
});

describe("Masonry with guesses", () => {
  const guess = ({ height }: Note) => height;
  const at = (element: Element | undefined, name: string) =>
    (element as HTMLElement).style.getPropertyValue(`--glowyx-masonry-${name}`);

  it("packs on the server, for each width", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(
      <Wall columns={{ base: 1, md: 2, lg: 3 }} gap={2.5} estimate={guess} />,
    );
    const [grid] = host.children;
    expect(at(grid, "rows-lg")).toBe(
      "var(--glowyx-at-lg) minmax(0,60fr) minmax(0,30fr) minmax(0,60fr)",
    );
    expect(at(grid, "rows")).toBe(
      "var(--glowyx-masonry-rows-lg, var(--glowyx-masonry-rows-md, none))",
    );
    const last = grid?.children[4];
    expect(at(last, "area")).toBe(
      "var(--glowyx-masonry-area-lg, var(--glowyx-masonry-area-md, auto))",
    );
    expect(at(last, "area-lg")).toBe("var(--glowyx-at-lg) 3 / 3 / 4");
    // It is the last one of its column, and has no gap below it.
    expect(at(last, "foot-lg")).toBe("var(--glowyx-at-lg) 0px");
    expect(at(grid?.children[1], "foot-lg")).toBe("var(--glowyx-at-lg) var(--glowyx-gap)");
  });

  it("follows a gap that changes, in any unit", () => {
    render(<Wall columns={2} gap={{ base: "10px", md: "1rem", lg: 5 }} estimate={() => 100} />);
    expect(at(wall(), "rows")).toMatch(/minmax\(0,110fr\) minmax\(0,110fr\) minmax\(0,100fr\)\)*$/);
    expect(at(wall(), "rows-md")).toContain("116fr");
    expect(at(wall(), "rows-lg")).toContain("120fr");
  });

  it.each([0, -5, 0.2, Number.NaN, Number.POSITIVE_INFINITY])(
    "never lets two cards share a place, whatever is guessed: %j",
    (height) => {
      render(<Wall columns={2} gap={0} estimate={() => height} />);
      const places = cards().map((card) => at(card, "area"));
      expect(new Set(places).size).toBe(5);
    },
  );

  it("guesses nothing for a least width, or for children", () => {
    const { rerender } = render(<Wall columns={undefined} estimate={guess} />);
    expect(at(wall(), "rows")).toBe("");
    rerender(
      <Masonry columns={2} estimate={() => 100} data-testid="wall">
        <p>One</p>
      </Masonry>,
    );
    expect(at(wall(), "rows")).toBe("");
  });

  it("wakes up as the server has drawn it", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const scene = <Wall columns={{ base: 1, md: 2 }} estimate={guess} animate render={<ul />} />;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(scene);
    const root = await act(async () => hydrateRoot(host, scene));
    expect(said).not.toHaveBeenCalled();
    await act(async () => root.unmount());
    host.remove();
  });
});
