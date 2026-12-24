import { HoverFill } from "glowyx-ui";

const talks = [
  { time: "09:30", title: "Drawing maps by hand", href: "#maps" },
  { time: "11:00", title: "What a harbour sounds like", href: "#harbour" },
  { time: "14:15", title: "Bread, salt and patience", href: "#bread" },
  { time: "16:00", title: "A walk through the old printing house", href: "#printing" },
];

export default function HoverFillMenuRows() {
  return (
    <ul className="w-full max-w-lg divide-y divide-border border-border border-y">
      {talks.map(({ time, title, href }) => (
        <li key={href}>
          <a
            href={href}
            // An outline: the colour would cover a ring that is drawn inside.
            className="relative isolate flex items-baseline gap-4 px-4 py-4 outline-ring focus-visible:outline-3 focus-visible:-outline-offset-3"
          >
            <HoverFill shape="edge" color="var(--muted)" textColor="var(--foreground)" />
            <span className="w-12 shrink-0 text-muted-foreground text-sm tabular-nums">{time}</span>
            <span className="min-w-0 font-medium text-lg">{title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
