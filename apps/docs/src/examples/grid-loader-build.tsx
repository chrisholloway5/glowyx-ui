import { GridLoader } from "glowyx-ui";
import { CheckIcon, CircleIcon } from "lucide-react";

const steps = [
  { name: "Install packages", state: "done", note: "8 s" },
  { name: "Check types", state: "done", note: "14 s" },
  { name: "Build pages", state: "running", note: "31 of 48" },
  { name: "Publish", state: "waiting", note: "Waiting" },
];

export default function GridLoaderBuild() {
  return (
    <ol className="w-full max-w-sm divide-y divide-border rounded-lg border border-border text-sm">
      {steps.map(({ name, state, note }) => (
        <li key={name} className="flex items-center gap-3 px-4 py-3">
          {state === "running" ? (
            <GridLoader size="sm" label="Running" className="text-primary" />
          ) : state === "done" ? (
            <CheckIcon role="img" aria-label="Done" className="size-4 shrink-0 text-success" />
          ) : (
            <CircleIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className={state === "running" ? "font-medium" : undefined}>{name}</span>
          <span className="ms-auto text-muted-foreground tabular-nums">{note}</span>
        </li>
      ))}
    </ol>
  );
}
