import { PlayPauseIcon } from "glowyx-ui";

const looks = [
  { name: "Solid", props: {} },
  { name: "Line", props: { look: "line" } },
  { name: "Framed", props: { framed: true } },
  { name: "Line, framed", props: { look: "line", framed: true } },
] as const;

export default function PlayPauseIconLooks() {
  return (
    <ul className="grid gap-3 text-sm sm:grid-cols-2">
      {looks.map(({ name, props }) => (
        <li
          key={name}
          className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-4"
        >
          <span className="flex gap-4">
            <PlayPauseIcon {...props} size={32} on={false} />
            <PlayPauseIcon {...props} size={32} on />
            <PlayPauseIcon {...props} size={32} on to="stop" />
          </span>
          {name}
        </li>
      ))}
    </ul>
  );
}
