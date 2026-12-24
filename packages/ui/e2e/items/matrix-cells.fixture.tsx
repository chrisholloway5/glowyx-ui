// Matrices with a cursor, as a heatmap has them, for matrix-cells.spec.ts. Each component is one scene.
import { DirectionProvider, useDirection } from "@base-ui/react/direction-provider";
import { useCallback, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ChartFigure, ChartFigurePlot } from "../../src/components/charts/chart-figure.js";
import {
  cellUnder,
  type MatrixCell,
  MatrixCells,
  type MatrixCellsProps,
} from "../../src/components/charts/matrix-cells.js";
import { useChartCursor } from "../../src/hooks/use-chart-cursor.js";
import { colorSteps } from "../../src/lib/chart-color-scale.js";
import { matrixStep } from "../../src/lib/mark-steps.js";

type Look = Omit<MatrixCellsProps, "slot" | "rows" | "columns" | "cellAt">;

interface MatrixProps extends Look {
  label: string;
  rows: readonly string[];
  columns: readonly string[];
  /** null is missing, and undefined is a place with nothing in it. */
  valueAt: (row: number, column: number) => number | null | undefined;
  diverging?: boolean;
  /** Of the whole figure. */
  height?: number;
}

const named = (labels: readonly string[]) => labels.map((label, i) => ({ id: `${i}`, label }));

function Matrix({
  label,
  rows,
  columns,
  valueAt,
  diverging = false,
  height,
  ...look
}: MatrixProps) {
  const rtl = useDirection() === "rtl";
  const plotRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const rowNames = useMemo(() => named(rows), [rows]);
  const columnNames = useMemo(() => named(columns), [columns]);
  const scale = useMemo(() => {
    const values = rows.flatMap((_, row) => columns.map((_, column) => valueAt(row, column)));
    return colorSteps(values, diverging ? { type: "diverging", domain: [-1, 1], steps: 7 } : {});
  }, [rows, columns, valueAt, diverging]);
  const cellAt = useCallback(
    (row: number, column: number): MatrixCell | null => {
      const value = valueAt(row, column);
      if (value === undefined) return null;
      const step = scale.stepOf(value);
      if (value === null || step === null) return { missing: true };
      return {
        fill: scale.colors[step],
        onFill: scale.onColors[step],
        text: `${value}`,
        size: Math.sqrt(Math.abs(value) / (scale.edges.at(-1) ?? 1)),
      };
    },
    [valueAt, scale],
  );
  const n = columns.length;
  const { part = "full" } = look;
  /** Where the marks lie: everywhere, or in the cells of the half that is drawn. */
  const places = useMemo(
    () =>
      Array.from({ length: rows.length * n }, (_, place) => place).filter((place) => {
        const [row, column] = [Math.floor(place / n), place % n];
        if (part === "full") return true;
        return (part === "lower" ? column < row : column > row) && cellAt(row, column) !== null;
      }),
    [rows, n, part, cellAt],
  );
  const placeOf = (index: number) => {
    const place = places[index] ?? 0;
    return { row: Math.floor(place / n), column: place % n };
  };
  const cursor = useChartCursor({
    items: places.map((place) => `${place}`),
    plotRef,
    start: 0,
    locate: (pointer) => {
      const place = cellUnder(pointer, plotRef.current);
      if (!place || !cellAt(place.row, place.column)) return null;
      return places.indexOf(place.row * n + place.column);
    },
    step: matrixStep({ rows: rows.length, columns: n, rtl, places }),
    textAt: (index) => {
      const { row, column } = placeOf(index);
      return `${rows[row]}, ${columns[column]}: ${valueAt(row, column) ?? "No data"}`;
    },
    onPick: (index) => setPicked(index === picked ? null : index),
  });
  return (
    <ChartFigure
      slot="matrix"
      label={label}
      empty={false}
      data-testid={label}
      className="w-full"
      style={{ height }}
    >
      <ChartFigurePlot slot="matrix" label={label} cursor={cursor} plotRef={plotRef}>
        <MatrixCells
          {...look}
          slot="matrix"
          rows={rowNames}
          columns={columnNames}
          cellAt={cellAt}
          active={cursor.active === null ? null : placeOf(cursor.active)}
          picked={picked === null ? null : placeOf(picked)}
          follow={cursor.inUse && !cursor.byPointer}
        />
      </ChartFigurePlot>
    </ChartFigure>
  );
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const hours = Array.from({ length: 24 }, (_, hour) => `${hour}:00`);
const orders = (row: number, column: number) => {
  if (row === 2 && column > 8 && column < 13) return null;
  if (row === 6 && column < 7) return undefined;
  const busy = Math.exp(-((column - 13) ** 2) / 24) * (row > 4 ? 30 : 55);
  return Math.round(busy + ((row * 7 + column * 5) % 9));
};

const animals = ["Cat", "Dog", "Fox", "Wolf"];
const guesses = [
  [92, 5, 2, 1],
  [6, 88, 1, 5],
  [3, 1, 90, 6],
  [0, 11, 7, 82],
];
const guessed = (row: number, column: number) => guesses[row]?.[column];

const measures = ["Price", "Rating", "Delivery time", "Returns", "Repeat orders", "Discount"];
const related = (row: number, column: number) =>
  row === column ? undefined : Math.round(Math.sin((row + 1) * (column + 1) * 1.7) * 100) / 100;

const parts = Array.from({ length: 60 }, (_, i) => `service-${i + 1}`);
const uses = (row: number, column: number) => {
  const chance = (row * 31 + column * 17) % 23;
  return chance === 5 ? null : chance < 6 ? chance + 1 : undefined;
};

export function Orders() {
  return (
    <Matrix
      label="Orders by hour"
      rows={days}
      columns={hours}
      valueAt={orders}
      groups={[
        { label: "Night", span: 6 },
        { label: "Morning", span: 6 },
        { label: "Afternoon", span: 6 },
        { label: "Evening", span: 6 },
      ]}
    />
  );
}

export function Guesses() {
  return (
    <div style={{ width: "100%", maxWidth: 384 }}>
      <Matrix
        label="Guesses"
        rows={animals}
        columns={animals}
        valueAt={guessed}
        cellRatio={1.6}
        showValues="always"
        totals={{
          label: "Total",
          rows: [100, 100, 100, 100].map((sum) => ({ text: `${sum}`, share: 1 })),
          columns: [101, 105, 100, 94].map((sum) => ({ text: `${sum}`, share: sum / 105 })),
        }}
      />
    </div>
  );
}

export function Punches() {
  return <Matrix label="Punch card" rows={days} columns={hours} valueAt={orders} mark="circle" />;
}

export function Halves() {
  const look = { rows: measures, columns: measures, valueAt: related, diverging: true };
  return (
    <div style={{ display: "grid", gap: 32, width: "100%", maxWidth: 520 }}>
      <Matrix label="Lower" {...look} part="lower" cellRatio={1.5} />
      <Matrix label="Upper" {...look} part="upper" cellRatio={1.5} mark="circle" />
    </div>
  );
}

export function Services() {
  return (
    <Matrix
      // The prebuilt styles have no such class, so App has it.
      label="Services"
      rows={parts}
      columns={parts}
      valueAt={uses}
      least={16}
      gap={1}
      className="max-h-80"
    />
  );
}

export function Filled() {
  const look = { columns: animals, valueAt: orders, cellRatio: "fill", height: 200 } as const;
  return (
    <div style={{ display: "grid", gap: 32, width: "100%", maxWidth: 420 }}>
      <Matrix label="Few rows" rows={animals} {...look} />
      <Matrix label="Many rows" rows={parts.slice(0, 20)} {...look} />
    </div>
  );
}

export function Long() {
  return (
    <div style={{ width: "100%", maxWidth: 420 }}>
      <Matrix
        label="Long names"
        rows={["Donaudampfschifffahrtsgesellschaft", "A name that takes several lines", "B"]}
        columns={["Verfügbarkeit", "Accessibility", "Net new customers", "Returns", "Z"]}
        valueAt={(row, column) => row * 5 + column}
      />
    </div>
  );
}

function App() {
  const dir = document.documentElement.dir === "rtl" ? "rtl" : "ltr";
  return (
    <DirectionProvider direction={dir}>
      <main
        style={{ display: "grid", gap: 32, minWidth: 0, gridTemplateColumns: "minmax(0, 1fr)" }}
      >
        <style>{".max-h-80{max-height:20rem}"}</style>
        <Orders />
        <Guesses />
        <Punches />
        <Halves />
        <Services />
        <Long />
        <Filled />
      </main>
    </DirectionProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
