import { HorizonChart } from "glowyx-ui";

const servers = [
  ...Array.from({ length: 12 }, (_, i) => `web-${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `worker-${i + 1}`),
  ...Array.from({ length: 8 }, (_, i) => `db-${i + 1}`),
];
const series = servers.map((name) => ({ key: name, label: name }));

/** Made-up load in percent: a busy day, with short peaks of each server's own. */
function loadOf(server: number, step: number) {
  const hour = step / 4;
  const day = 34 + (server % 5) * 5 - 22 * Math.cos(((hour - 3) / 12) * Math.PI);
  const wave = 7 * Math.sin(step * 0.55 + server * 2) + 4 * Math.sin(step * 1.7 + server * 5);
  const peak = 44 * Math.exp(-(((hour - ((server * 7) % 24)) / 0.8) ** 2));
  return Math.round(Math.min(98, Math.max(2, day + wave + peak)));
}

const day = Array.from({ length: 96 }, (_, step) => {
  const time = `${String(Math.floor(step / 4)).padStart(2, "0")}:${String((step % 4) * 15).padStart(2, "0")}`;
  return {
    time: `2026-03-12T${time}`,
    ...Object.fromEntries(servers.map((name, server) => [name, loadOf(server, step)])),
  } as { time: string } & Record<string, number>;
});

export default function HorizonChartBasic() {
  return (
    <HorizonChart
      data={day}
      index="time"
      indexScale="time"
      series={series}
      label="Load of 30 servers"
      format={{ style: "unit", unit: "percent" }}
      locale="en-US"
      className="w-full max-w-3xl"
    />
  );
}
