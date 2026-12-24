"use client";

import { ChartPlayer, useChartPlayer } from "glowyx-ui";

/** Where the ferry is at each hour, on a map of 240 by 130. */
const calls = [
  { time: "08:00", port: "Westhaven", x: 32, y: 88 },
  { time: "09:00", port: "Gull Rock", x: 78, y: 36 },
  { time: "10:00", port: "Midholm", x: 124, y: 76 },
  { time: "11:00", port: "Eastness", x: 172, y: 28 },
  { time: "12:00", port: "Southport", x: 208, y: 92 },
];

export default function ChartPlayerMap() {
  const player = useChartPlayer({ steps: calls.map(({ time }) => time), glide: true });
  const from = calls[Math.floor(player.position)] ?? calls[0];
  const to = calls[Math.ceil(player.position)] ?? from;
  const share = player.position % 1;
  if (!from || !to) return null;
  const x = from.x + (to.x - from.x) * share;
  const y = from.y + (to.y - from.y) * share;

  return (
    <div ref={player.ref} className="flex w-full max-w-sm flex-col gap-2">
      <svg
        viewBox="0 0 240 130"
        role="img"
        aria-label={`The ferry at ${from.time}: ${share > 0 ? `from ${from.port} to ${to.port}` : from.port}`}
        className="w-full rounded-lg bg-muted"
      >
        <polyline
          points={calls.map((call) => `${call.x},${call.y}`).join(" ")}
          strokeDasharray="3 4"
          className="fill-none stroke-muted-foreground"
        />
        {calls.map((call) => (
          <g key={call.port}>
            <circle cx={call.x} cy={call.y} r="4" className="fill-card stroke-muted-foreground" />
            <text
              x={call.x}
              y={call.y + 17}
              textAnchor="middle"
              fontSize="10"
              strokeWidth="3"
              className="fill-foreground stroke-muted [paint-order:stroke]"
            >
              {call.port}
            </text>
          </g>
        ))}
        <circle cx={x} cy={y} r="6" className="fill-chart-1 stroke-2 stroke-card" />
      </svg>
      <ChartPlayer player={player} label="Time" />
    </div>
  );
}
