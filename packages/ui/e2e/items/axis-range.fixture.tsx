// Ranges on the axes of a drawn chart, both ways round, for axis-range.spec.ts.
import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AxisRange,
  type AxisRangeProps,
  type AxisRangeValue,
} from "../../src/components/charts/axis-range.js";

type Props = Omit<AxisRangeProps, "value" | "onValueChange"> & { from?: AxisRangeValue };

function Range({ from, ...props }: Props) {
  const [value, setValue] = useState<AxisRangeValue | null>(from ?? null);
  return (
    <>
      <AxisRange {...props} value={value} onValueChange={setValue} />
      <output hidden data-range={props.label}>
        {value ? value.join(" to ") : "all"}
      </output>
    </>
  );
}

/** A line as the axis of a chart, with the range in its middle. */
const Axis = ({ children, lying = false }: { children: ReactNode; lying?: boolean }) => (
  <div
    className="glowyx border-border"
    style={{
      position: "relative",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      width: lying ? 260 : 24,
      height: lying ? 24 : 200,
      background: `linear-gradient(var(--color-border) 0 0) center / ${lying ? "100% 1px" : "1px 100%"} no-repeat`,
    }}
  >
    {children}
  </div>
);

const euro = (value: number) => `${value} €`;
const kinds = ["Small", "Medium", "Large", "Extra large"];

function App() {
  return (
    <main className="glowyx bg-card text-foreground" style={{ padding: 24 }}>
      <div style={{ display: "flex", gap: 90, marginBottom: 40 }}>
        <Axis>
          <Range label="Weight" min={0} max={2000} formatValue={(value) => `${value} g`} />
        </Axis>
        <Axis>
          <Range label="Price" min={0} max={100} from={[30, 70]} formatValue={euro} />
        </Axis>
        <Axis>
          <Range label="Near" min={0} max={100} from={[50, 52]} formatValue={euro} reversed />
        </Axis>
        <Axis>
          <Range
            label="Size"
            min={0}
            max={3}
            step={1}
            from={[1, 3]}
            side="start"
            formatValue={(value) => kinds[value] ?? ""}
          />
        </Axis>
      </div>
      <Axis lying>
        <Range
          label="Battery"
          orientation="horizontal"
          min={0}
          max={20}
          from={[17, 18]}
          formatValue={(value) => `${value} hours`}
        />
      </Axis>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
