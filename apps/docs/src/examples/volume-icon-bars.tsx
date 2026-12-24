import { VolumeIcon } from "glowyx-ui";

const rooms = [
  { name: "Kitchen", volume: 25 },
  { name: "Living room", volume: 60 },
  { name: "Workshop", volume: 90 },
  { name: "Bedroom", volume: 40, muted: true },
];

export default function VolumeIconBars() {
  return (
    <ul className="w-full max-w-xs divide-y divide-border rounded-lg border border-border bg-card text-card-foreground text-sm">
      {rooms.map(({ name, volume, muted }) => (
        <li key={name} className="flex items-center gap-3 px-4 py-3">
          <VolumeIcon kind="bars" level={volume / 100} muted={muted} />
          <span className="min-w-0 flex-1">{name}</span>
          <span className="text-muted-foreground tabular-nums">
            {muted ? "Muted" : `${volume}%`}
          </span>
        </li>
      ))}
    </ul>
  );
}
