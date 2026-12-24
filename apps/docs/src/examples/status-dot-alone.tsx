import { StatusDot, type StatusDotProps } from "glowyx-ui";

const nights: { day: string; tone: StatusDotProps["tone"]; result: string }[] = [
  { day: "Mon", tone: "success", result: "Saved" },
  { day: "Tue", tone: "success", result: "Saved" },
  { day: "Wed", tone: "error", result: "Failed" },
  { day: "Thu", tone: "warning", result: "Saved in part" },
  { day: "Fri", tone: "success", result: "Saved" },
];

export default function StatusDotAlone() {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-medium text-sm">Nightly backups</p>
      <ul className="flex gap-5">
        {nights.map(({ day, tone, result }) => (
          <li key={day} className="flex flex-col items-center gap-2 text-muted-foreground text-xs">
            {day}
            <StatusDot tone={tone} size="lg" label={result} />
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-xs">Failed on Wed, saved in part on Thu.</p>
    </div>
  );
}
