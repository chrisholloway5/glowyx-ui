import { createRoot } from "react-dom/client";
import { ChartPlayer, useChartPlayer } from "../../src/components/charts/chart-player.js";

const steps = ["1 May", "31 December", "1 June"];

function Player({ width, label }: { width: number; label: string }) {
  const player = useChartPlayer({ steps, defaultSpeed: 4 });
  return (
    <div style={{ width }}>
      <ChartPlayer player={player} label={label} />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Player width={560} label="Wide" />
    <Player width={280} label="Narrow" />
    <div style={{ height: 3000 }} />
    <Player width={560} label="Far" />
  </>,
);
