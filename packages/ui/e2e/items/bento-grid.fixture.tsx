import { type ReactNode, useState } from "react";
import {
  BentoGrid,
  BentoTile,
  BentoTileMedia,
  type BentoTileProps,
  BentoTileText,
} from "../../src/components/ui/bento-grid.js";
import { type BentoSpan, planTiles } from "../../src/lib/bento-grid-plan.js";

const drawn = (inside: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">${inside}</svg>`,
  )}`;
const white = drawn('<path fill="#fff" d="M0 0h1200v800H0z"/>');

const spans: Record<NonNullable<BentoTileProps["size"]>, BentoSpan> = {
  sm: { columns: 1, rows: 1 },
  wide: { columns: 2, rows: 1 },
  tall: { columns: 1, rows: 2 },
  lg: { columns: 2, rows: 2 },
  full: { columns: Number.POSITIVE_INFINITY, rows: 1 },
};
const names = Object.keys(spans) as (keyof typeof spans)[];
export const counts = [2, 3, 4, 6];

/** Lists of sizes that are the same on every run, but for those of the rare kind that can't close. */
const lists = (() => {
  let seed = 11;
  const next = (below: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const found = new Map<string, (keyof typeof spans)[]>();
  while (found.size < 12) {
    const list = Array.from({ length: 1 + next(8) }, () => names[next(names.length)] ?? "sm");
    if (
      counts.every(
        (columns) =>
          !planTiles(
            list.map((size) => spans[size]),
            columns,
          ).hole,
      )
    )
      found.set(list.join(), list);
  }
  return [...found.values()];
})();

/** Every list in every number of columns. */
export function Closed() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      {lists.flatMap((list) =>
        counts.map((columns) => (
          <BentoGrid key={`${list.join()}-${columns}`} columns={columns} rowHeight="40px" gap="8px">
            {list.map((size, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: they are never put in another order
              <BentoTile key={i} size={size} />
            ))}
          </BentoGrid>
        )),
      )}
    </div>
  );
}

/** Five tiles, as in the example. */
export function Five() {
  return (
    <BentoGrid data-testid="grid" gap="16px">
      <BentoTile size="lg" href="#one">
        <BentoTileText title="One" description="Four of the cells, where there are so many." />
      </BentoTile>
      {["Two", "Three", "Four", "Five"].map((name) => (
        <BentoTile key={name} href={`#${name.toLowerCase()}`}>
          <BentoTileText title={name} description="One of the cells." />
        </BentoTile>
      ))}
    </BentoGrid>
  );
}

/** A plan for two widths, and sizes below them. */
export function Drawn() {
  return (
    <BentoGrid
      data-testid="grid"
      gap="10px"
      rowHeight="100px"
      layout={{ sm: ["a b", "c c"], lg: ["b a a", "b c c"] }}
    >
      {["a", "b", "c"].map((area) => (
        <BentoTile key={area} area={area} data-testid={area} />
      ))}
    </BentoGrid>
  );
}

const long = "The harbour is full of boats in May, and the first of them leaves at six. ";

/** More words than a cell has room for, a word that is wider than one, and names that run the other way. */
export function Words() {
  return (
    <BentoGrid data-testid="grid" columns={{ base: 2, md: 4 }} rowHeight="80px">
      <BentoTile>
        <BentoTileText title="Long" description={long.repeat(3)} icon={<svg />} />
      </BentoTile>
      <BentoTile>
        <BentoTileText title={"W".repeat(40)} description="A name in capitals" />
      </BentoTile>
      <BentoTile>
        <BentoTileMedia placement="behind">
          <img src={white} alt="" />
        </BentoTileMedia>
        <BentoTileText title="On a picture" description={long.repeat(2)} />
      </BentoTile>
      <BentoTile>
        <BentoTileText title="مرفأ القوارب الصغيرة" description="An Arabic name" />
      </BentoTile>
    </BentoGrid>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setCount(count + 1)}>
        Save
      </button>
      <output>{count}</output>
    </>
  );
}

/** Tiles with a button of their own, one for each place of the picture. */
export function Linked() {
  return (
    <div style={{ width: 600 }}>
      <BentoGrid columns={1} data-testid="grid">
        {(["top", "bottom", "side", "behind"] as const).map((placement) => (
          <BentoTile key={placement} href={`#${placement}`} data-testid={placement}>
            <BentoTileMedia placement={placement}>
              <img src={white} alt="" />
            </BentoTileMedia>
            <BentoTileText title={`Picture ${placement}`} description="Words">
              <Counter />
            </BentoTileText>
          </BentoTile>
        ))}
      </BentoGrid>
    </div>
  );
}

const chart = (height: number): ReactNode => (
  <div data-testid={`chart-${height}`} style={{ height, background: "gray" }} />
);

/** Pictures, which fill what there is, and charts, which have a height of their own. */
export function Media() {
  return (
    <div style={{ display: "grid", gap: 16, width: 800 }}>
      <BentoGrid columns={4} rowHeight="176px" gap="16px">
        <BentoTile size="lg" data-testid="lg">
          <BentoTileMedia>
            <img src={white} alt="" data-testid="picture" />
          </BentoTileMedia>
          <BentoTileText title="A picture" />
        </BentoTile>
        <BentoTile data-testid="low">
          <BentoTileMedia placement="bottom">{chart(20)}</BentoTileMedia>
          <BentoTileText title="A low chart" />
        </BentoTile>
        <BentoTile data-testid="high">
          <BentoTileMedia>{chart(240)}</BentoTileMedia>
          <BentoTileText title="A high chart" />
        </BentoTile>
        <BentoTile size="wide" data-testid="wide">
          <BentoTileMedia placement="side">
            <picture>
              <img src={white} alt="" data-testid="beside" />
            </picture>
          </BentoTileMedia>
          <BentoTileText title="At its side" />
        </BentoTile>
      </BentoGrid>
      <BentoGrid columns={4} gap="16px" fill={false}>
        <BentoTile data-testid="narrow">
          <BentoTileMedia placement="side">
            <img src={white} alt="" data-testid="below" />
          </BentoTileMedia>
          <BentoTileText title="No room at its side" />
        </BentoTile>
      </BentoGrid>
    </div>
  );
}

/** Words on white pictures, in as little room and in as much as there may be. */
export function Behind() {
  return (
    <BentoGrid columns={{ base: 1, md: 3 }} rowHeight="240px">
      {["Boats", "Boats for a whole day on the water", "W".repeat(30)].map((title) => (
        <BentoTile key={title} href="#boats">
          <BentoTileMedia placement="behind">
            <img src={white} alt="" />
          </BentoTileMedia>
          <BentoTileText title={title} description={long}>
            <p>From £12</p>
          </BentoTileText>
        </BentoTile>
      ))}
    </BentoGrid>
  );
}

/** The words of a tile in the brand's colour, and a button with the colours of the theme. */
export function Brand() {
  return (
    <BentoGrid columns={2}>
      <BentoTile variant="primary">
        <BentoTileText title="Free" description="The first lesson" icon={<b>1</b>}>
          <p style={{ color: "var(--primary)" }}>Primary</p>
          <p style={{ color: "var(--success)" }}>Success</p>
          <p style={{ background: "var(--secondary)", padding: 4 }}>
            <span style={{ color: "var(--secondary-foreground)" }}>Secondary</span>
          </p>
          <p style={{ background: "var(--primary)", padding: 4 }}>
            <span style={{ color: "var(--primary-foreground)" }}>Button</span>
          </p>
        </BentoTileText>
      </BentoTile>
      <BentoTile variant="muted">
        <BentoTileText title="Quiet" description="On a grey surface" />
      </BentoTile>
    </BentoGrid>
  );
}

/** In a panel that is narrower than the window, and in a row beside something else. */
export function Room() {
  return (
    <>
      <div style={{ containerType: "inline-size", width: 500 }} data-testid="panel">
        <BentoGrid respondTo="container" data-testid="inside">
          <BentoTile />
          <BentoTile />
        </BentoGrid>
      </div>
      <div style={{ display: "flex", width: 700 }}>
        <div style={{ width: 200, flexShrink: 0 }} />
        <BentoGrid columns={2} data-testid="row">
          <BentoTile>
            <BentoTileText title="One" />
          </BentoTile>
          <BentoTile />
        </BentoGrid>
      </div>
    </>
  );
}
