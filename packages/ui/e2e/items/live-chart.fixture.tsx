// A feed of one row a second in a window of a quarter of a minute, for live-chart.spec.ts.
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { LiveChart, useLiveRows } from "../../src/components/charts/live-chart.js";

const start = Date.UTC(2026, 11, 9, 14);
const measure = (second: number) => ({
  time: start + second * 1000,
  // One that no other row is as high as, to follow.
  load: second === -5 ? 95 : 50 + 30 * Math.sin(second / 3),
});

function Feed() {
  const { rows, push } = useLiveRows({
    initialRows: Array.from({ length: 21 }, (_, i) => measure(i - 20)),
  });
  useEffect(() => {
    let second = 0;
    const timer = setInterval(() => push(measure(++second)), 1000);
    return () => clearInterval(timer);
  }, [push]);
  return (
    <LiveChart
      data={rows}
      index="time"
      series={[{ key: "load", label: "Load" }]}
      window={15_000}
      min={0}
      max={100}
      label="Server load"
      locale="en-US"
    />
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Feed />);
