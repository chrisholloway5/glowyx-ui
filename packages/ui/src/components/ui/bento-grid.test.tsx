import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, createRef, Fragment } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents, referenceTo } from "../../../test/from-server.js";
import {
  BentoGrid,
  type BentoGridProps,
  BentoTile,
  BentoTileMedia,
  type BentoTileMediaProps,
  type BentoTileProps,
  BentoTileText,
} from "./bento-grid.js";
import { Section, SectionTitle } from "./section-parts.js";

const steps = ["sm", "md", "lg", "xl"] as const;

/** What one of our variables is from a width on, as the stylesheet works it out. */
function at(element: HTMLElement, name: string, width: "base" | (typeof steps)[number]): string {
  const upTo = steps.slice(0, steps.indexOf(width as "sm") + 1).reverse();
  for (const step of upTo) {
    const value = element.style.getPropertyValue(`--glowyx-${name}-${step}`);
    if (value) return value.replace(`var(--glowyx-at-${step}) `, "");
  }
  // What stands at the very end of the fallbacks.
  return element.style
    .getPropertyValue(`--glowyx-${name}`)
    .replace(/^(?:var\([\w-]+, )*/, "")
    .replace(/\)*$/, "");
}

const tiles = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=bento-tile]")].map((tile) => ({
    tile,
    /** Its columns and rows at a width: "2x1", or the name of its area. */
    at(width: "base" | (typeof steps)[number]) {
      const [column, row] = [at(tile, "bento-column", width), at(tile, "bento-row", width)];
      return column === row && !column.startsWith("span")
        ? column
        : `${column.replace("span ", "")}x${row.replace("span ", "")}`;
    },
  }));
const sizesAt = (width: "base" | (typeof steps)[number]) => tiles().map((tile) => tile.at(width));

const grid = () => {
  const found = document.querySelector<HTMLElement>("[data-slot=bento-grid]");
  if (!found) throw new Error("There is no grid");
  return found;
};

function Tile({ name, ...props }: BentoTileProps & { name: string }) {
  return (
    <BentoTile {...props}>
      <BentoTileText title={name} />
    </BentoTile>
  );
}

const warnings = () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  return () => warn.mock.calls.map(([message]) => String(message));
};

afterEach(() => {
  vi.restoreAllMocks();
});

/** Has a state of its own. */
const Counter = (props: Pick<BentoTileProps, "size">) => (
  <BentoTile {...props}>
    <input aria-label="Name" />
  </BentoTile>
);
const Page = ({ first }: { first: boolean }) => (
  <BentoGrid>
    {first && <Tile name="First" />}
    <Counter size="wide" />
  </BentoGrid>
);

const layout = { sm: ["big big", "a b"], lg: ["big big a", "big big b"] };
const Drawn = ({ without, ...props }: BentoGridProps & { without?: string }) => (
  <BentoGrid layout={layout} {...props}>
    {["big", "a", "b"].map(
      (area) => area !== without && <Tile key={area} name={area} area={area} />,
    )}
  </BentoGrid>
);

/** Keeps its size to itself. */
const Hidden = () => <Tile name="Hidden" size="lg" />;

describe("BentoGrid", () => {
  it("closes to a full rectangle at every width", async () => {
    const { container } = render(
      <BentoGrid>
        <Tile name="One" size="lg" />
        <Tile name="Two" />
        <Tile name="Three" />
        <Tile name="Four" />
        <Tile name="Five" />
      </BentoGrid>,
    );
    expect(sizesAt("lg")).toEqual(["2x2", "1x1", "1x1", "1x1", "1x1"]);
    expect(sizesAt("sm")).toEqual(["2x2", "1x1", "1x1", "1x1", "1x1"]);
    expect(sizesAt("base")).toEqual(["1x1", "1x1", "1x1", "1x1", "1x1"]);
    expect(at(grid(), "grid-columns", "base")).toContain("repeat(1,");
    expect(at(grid(), "grid-columns", "sm")).toContain("repeat(2,");
    expect(at(grid(), "grid-columns", "lg")).toContain("repeat(4,");
    await expectNoA11yViolations(container);
  });

  it("gives the room that is left to the tiles beside it", () => {
    render(
      <BentoGrid columns={3}>
        <Tile name="One" size="wide" />
        <Tile name="Two" />
        <Tile name="Three" />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["2x1", "1x1", "3x1"]);
  });

  it("leaves the sizes alone with fill={false}", () => {
    const warned = warnings();
    render(
      <BentoGrid columns={3} fill={false}>
        <Tile name="One" size="wide" />
        <Tile name="Two" size="wide" />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["2x1", "2x1"]);
    expect(warned()).toEqual([]);
  });

  it("is one tile over all columns with one, and nothing without any", () => {
    const { container, rerender } = render(
      <BentoGrid>
        <Tile name="One" />
      </BentoGrid>,
    );
    expect(["base", "sm", "lg"].map((width) => sizesAt(width as "base")[0])).toEqual([
      "1x1",
      "2x1",
      "4x1",
    ]);
    rerender(
      <BentoGrid>
        {false}
        {null}
      </BentoGrid>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("takes spans by width, and never more columns than there are", () => {
    render(
      <BentoGrid columns={{ base: 2, lg: 6 }}>
        <Tile name="One" columnSpan={{ base: "full", lg: 4 }} rowSpan={{ lg: 2 }} />
        <Tile name="Two" columnSpan={2} />
        <Tile name="Three" columnSpan={3} size="tall" />
        <Tile name="Four" columnSpan="full" />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["2x1", "2x1", "2x2", "2x1"]);
    expect(sizesAt("lg")).toEqual(["4x2", "2x2", "6x2", "6x1"]);
  });

  it("counts what is no whole number above zero as not given", () => {
    render(
      <BentoGrid columns={{ base: 0, sm: 2.5, lg: 2 }}>
        <Tile name="One" columnSpan={-1} rowSpan={Number.NaN} />
        <Tile name="Two" size={"huge" as "sm"} />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["1x1", "1x1"]);
    expect(sizesAt("lg")).toEqual(["1x1", "1x1"]);
    expect(at(grid(), "grid-columns", "base")).toContain("repeat(1,");
  });

  it("sees tiles in fragments and in components of your own", () => {
    render(
      <BentoGrid columns={4}>
        <Fragment key="first">
          <Tile name="One" size="wide" />
          {[1, 2].map((id) => (
            <Tile key={id} name={`Of a list ${id}`} />
          ))}
        </Fragment>
        <Tile name="Two" size="wide" />
        <Tile name="Three" size="wide" />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["2x1", "1x1", "1x1", "2x1", "2x1"]);
  });

  it.runIf(hasServerComponents)("sees tiles from a server component", async () => {
    const [tile, tileWithMedia] = [
      await fromServer(<Tile name="One" size="wide" />),
      await fromServer(
        <BentoTile>
          {await fromServer(createElement(referenceTo(BentoTileMedia), { placement: "side" }))}
        </BentoTile>,
      ),
    ];
    render(
      <BentoGrid columns={3}>
        {tile}
        {tileWithMedia}
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["2x1", "1x1"]);
    expect(tiles()[1]?.tile.dataset.media).toBe("side");
  });

  it("keeps a tile's state when another one goes", () => {
    const { rerender } = render(<Page first />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Ines" } });
    rerender(<Page first={false} />);
    expect(screen.getByRole("textbox")).toBe(input);
    expect(input).toHaveValue("Ines");
    expect(sizesAt("lg")).toEqual(["4x1"]);
  });

  it("stacks tiles of their own height in one column, and has a least height in more", () => {
    const { rerender } = render(
      <BentoGrid columns={{ base: 1, md: 2 }}>
        <Tile name="One" size="tall" />
        <Tile name="Two" />
      </BentoGrid>,
    );
    expect(at(grid(), "row-height", "base")).toBe("auto");
    expect(at(grid(), "row-height", "md")).toContain("* 44), auto");
    rerender(
      <BentoGrid columns={{ base: 1, md: 2 }} rowHeight="equal">
        <Tile name="One" size="tall" />
        <Tile name="Two" />
      </BentoGrid>,
    );
    expect(at(grid(), "row-height", "base")).toBe("auto");
    expect(at(grid(), "row-height", "md")).toBe("1fr");
  });

  it("says once where a hole stays that no tile can take", () => {
    const warned = warnings();
    // Four that go round one cell, as the sails of a mill.
    const page = (
      <BentoGrid columns={3}>
        <Tile name="One" size="wide" />
        <Tile name="Two" size="tall" />
        <Tile name="Three" size="tall" />
        <Tile name="Four" size="wide" />
      </BentoGrid>
    );
    const { rerender } = render(page);
    rerender(page);
    expect(warned()).toEqual([
      expect.stringContaining("with 3 columns there is a hole in row 2, column 2, where tile 4"),
    ]);
  });
});

describe("BentoGrid with a layout", () => {
  it("follows a plan for each width, and the sizes below the first one", () => {
    render(<Drawn />);
    expect(at(grid(), "bento-areas", "base")).toBe("none");
    expect(at(grid(), "bento-areas", "sm")).toBe('"big big" "a b"');
    expect(at(grid(), "bento-areas", "lg")).toBe('"big big a" "big big b"');
    expect(at(grid(), "grid-columns", "lg")).toContain("repeat(3,");
    expect(sizesAt("base")).toEqual(["1x1", "1x1", "1x1"]);
    expect(sizesAt("sm")).toEqual(["big", "a", "b"]);
  });

  it("takes one plan for all widths", () => {
    render(<Drawn layout={["a big", "b big"]} />);
    expect(at(grid(), "bento-areas", "base")).toBe('"a big" "b big"');
    expect(at(grid(), "grid-columns", "base")).toContain("repeat(2,");
    expect(sizesAt("base")).toEqual(["big", "a", "b"]);
  });

  it("closes the plan where a tile is missing", () => {
    render(<Drawn without="b" />);
    expect(at(grid(), "bento-areas", "sm")).toBe('"big big" "a a"');
    expect(at(grid(), "bento-areas", "lg")).toBe('"big big a" "big big a"');
  });

  it("closes with the tiles that the plan has no place for, below it", () => {
    render(
      <BentoGrid layout={["a b"]}>
        <Tile name="A" area="a" />
        <Tile name="B" area="b" />
        <Tile name="C" />
        <Tile name="D" size="wide" />
      </BentoGrid>,
    );
    expect(sizesAt("base")).toEqual(["a", "b", "2x1", "2x1"]);
  });

  it("goes by the sizes and says why when a plan can't be followed", () => {
    const warned = warnings();
    render(<Drawn layout={["big a", "a big"]} columns={3} />);
    expect(warned()).toEqual([expect.stringMatching(/can't use its layout, as "big" is no rect/)]);
    expect(sizesAt("base")).toEqual(["1x1", "1x1", "1x1"]);
    expect(at(grid(), "grid-columns", "base")).toContain("repeat(3,");
  });
});

/** A media in a component of somebody's own. */
const Boats = (props: Pick<BentoTileMediaProps, "placement">) => <BentoTileMedia {...props} />;

describe("BentoTile", () => {
  it("is one link that is called by its title, and other buttons in it work", async () => {
    const press = vi.fn();
    const { container } = render(
      <BentoGrid>
        <BentoTile href="/boats">
          <BentoTileText title="Boats" description="Four of them, from May to September.">
            <button type="button" onClick={press}>
              Ask
            </button>
          </BentoTileText>
        </BentoTile>
      </BentoGrid>,
    );
    const link = screen.getByRole("link", { name: "Boats" });
    expect(link).toHaveAttribute("href", "/boats");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Boats" })).toContainElement(link);
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(press).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });

  it("says when nothing in it leads to its address", () => {
    const warned = warnings();
    render(
      <BentoGrid>
        <BentoTile href="/nowhere">
          <BentoTileText description="Only a sentence" />
        </BentoTile>
      </BentoGrid>,
    );
    expect(warned()).toEqual([expect.stringContaining('nothing leads to "/nowhere"')]);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("says when the grid can't see its size", () => {
    const warned = warnings();
    render(
      <BentoGrid>
        <Hidden />
        <Tile name="Seen" size="lg" />
      </BentoGrid>,
    );
    expect(warned()).toEqual([expect.stringContaining("can't see its size")]);
  });

  it("is an item where the grid is a list", async () => {
    const { container } = render(
      <BentoGrid render={<ul />} aria-label="What we do">
        <Tile name="One" />
        <Tile name="Two" />
      </BentoGrid>,
    );
    const list = screen.getByRole("list", { name: "What we do" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(tiles().map(({ tile }) => tile.tagName)).toEqual(["LI", "LI"]);
    await expectNoA11yViolations(container);
  });

  it("knows where its picture stands, also in a component of your own that hands it on", () => {
    render(
      <BentoGrid>
        <BentoTile>
          <BentoTileMedia />
        </BentoTile>
        {(["bottom", "side", "behind"] as const).map((placement) => (
          <BentoTile key={placement}>
            <BentoTileMedia placement={placement} />
          </BentoTile>
        ))}
        <Tile name="Without" />
        <BentoTile>
          <Boats placement="side" />
        </BentoTile>
      </BentoGrid>,
    );
    expect(tiles().map(({ tile }) => tile.dataset.media)).toEqual([
      "top",
      "bottom",
      "side",
      "behind",
      undefined,
      "side",
    ]);
  });

  it("stands on its own too", () => {
    render(<Tile name="Alone" size="lg" />);
    expect(screen.getByRole("heading", { name: "Alone", level: 3 })).toBeInTheDocument();
  });
});

describe("BentoTileText", () => {
  it("has its title one level below that of the section", () => {
    render(
      <Section headingLevel={3}>
        <SectionTitle>What we do</SectionTitle>
        <BentoGrid>
          <Tile name="In a section" />
        </BentoGrid>
        <BentoGrid headingLevel={2}>
          <Tile name="By the grid" />
          <BentoTile>
            <BentoTileText title="Its own" headingLevel={5} />
          </BentoTile>
        </BentoGrid>
      </Section>,
    );
    const level = (name: string) => screen.getByRole("heading", { name }).tagName;
    expect(level("In a section")).toBe("H4");
    expect(level("By the grid")).toBe("H2");
    expect(level("Its own")).toBe("H5");
  });

  it("draws nothing for what isn't given, and hides its icon from a screen reader", () => {
    const { container, rerender } = render(<BentoTileText />);
    expect(container.querySelector("[data-slot=bento-tile-text]")).toBeEmptyDOMElement();
    rerender(<BentoTileText icon={<svg role="img" aria-label="A boat" />} title="Boats" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("[data-slot=bento-tile-icon]")).toBeInTheDocument();
  });
});

describe("the parts", () => {
  it("take a ref, a class, a style, attributes and another element", () => {
    const refs = Array.from({ length: 4 }, () => createRef<HTMLElement>());
    const own = (name: string) => ({ className: "own", style: { opacity: 0.5 }, "data-own": name });
    render(
      <BentoGrid ref={refs[0]} {...own("grid")} render={<section aria-label="Grid" />}>
        <BentoTile ref={refs[1]} {...own("tile")} render={<article />}>
          <BentoTileMedia ref={refs[2]} {...own("media")} render={<figure />} />
          <BentoTileText ref={refs[3]} {...own("text")} render={<header />} title="Words" />
        </BentoTile>
      </BentoGrid>,
    );
    expect(refs.map(({ current }) => current?.tagName)).toEqual([
      "SECTION",
      "ARTICLE",
      "FIGURE",
      "HEADER",
    ]);
    for (const { current } of refs) {
      expect(current).toHaveClass("own");
      expect(current?.style.opacity).toBe("0.5");
      expect(current?.dataset.own).toBeTruthy();
    }
  });

  it("wake up as the server has drawn them", async () => {
    const page = (
      <BentoGrid layout={{ lg: ["a b"] }} render={<ul />}>
        <BentoTile area="a" href="/a" variant="glow">
          <BentoTileMedia placement="side" />
          <BentoTileText title="A" />
        </BentoTile>
        <Tile name="B" area="b" />
      </BentoGrid>
    );
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    const before = host.innerHTML;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(host, page));
    expect(error).not.toHaveBeenCalled();
    expect(host.innerHTML).toBe(before);
    await act(async () => root.unmount());
    host.remove();
  });
});
