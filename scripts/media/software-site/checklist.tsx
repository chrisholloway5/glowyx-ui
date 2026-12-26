import { cn } from "cn";
import { Badge, Button, Card, Checkbox, Heading, Progress } from "glowyx-ui";
import { CheckIcon, WifiOffIcon } from "lucide-react";
import { AppWindow, Face, type Person } from "./parts.tsx";

interface Step {
  at: string;
  title: string;
  where: string;
  who: Person;
}

const steps: readonly Step[] = [
  { at: "1:00 PM", title: "Unlock the hall", where: "Main hall", who: "Ada" },
  { at: "1:30 PM", title: "Put out 200 chairs", where: "Main hall", who: "Kwabena" },
  { at: "2:30 PM", title: "Hang the signs", where: "Stairs and door", who: "Linh" },
  { at: "3:00 PM", title: "Test the sound", where: "Stage", who: "Bo" },
  { at: "3:30 PM", title: "Bread and glasses", where: "River terrace", who: "Layla" },
  { at: "4:30 PM", title: "Lights off, lights on", where: "Main hall", who: "Tendai" },
  { at: "5:30 PM", title: "Everybody at their door", where: "All places", who: "Ada" },
  { at: "6:00 PM", title: "Open", where: "All places", who: "Ada" },
];
/** Those before it are done, and this one is lit. */
const next = 2;

function Next({ narrow }: { narrow: boolean }) {
  const step = steps[next] ?? steps[0];
  if (!step) return null;
  return (
    <Card
      className={cn(
        "flex-row items-center border-primary bg-primary/6 shadow-lg shadow-primary/10",
        narrow ? "gap-3 rounded-xl p-3" : "gap-4 p-4",
      )}
    >
      <Face of={step.who} size={narrow ? "md" : "lg"} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-primary text-xs">Next, at {step.at}</p>
        <Heading level={2} size={narrow ? "title-sm" : "title-lg"} className="truncate">
          {step.title}
        </Heading>
        <p className="truncate text-muted-foreground text-xs">
          {step.who}, {step.where}
        </p>
      </div>
      <Button size={narrow ? "sm" : "lg"}>
        <CheckIcon />
        Done
      </Button>
    </Card>
  );
}

export function Checklist({ narrow }: { narrow: boolean }) {
  const shown = steps.map((step, at) => ({ ...step, done: at < next }));
  return (
    <AppWindow
      page="Checklists"
      title="The day itself"
      about={narrow ? "Friday, October 16" : "Open house, Friday, October 16"}
      aside={
        <Badge variant="secondary">
          <WifiOffIcon />
          {"No signal, kept here"}
        </Badge>
      }
      narrow={narrow}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-3 text-muted-foreground text-xs tabular-nums">
        <Progress value={(next / steps.length) * 100} aria-label="Done" size="sm" />
        <span className="shrink-0">
          {next} of {steps.length}
        </span>
      </div>
      <Next narrow={narrow} />
      <ul>
        {shown
          .filter((_, at) => (narrow ? at > next : at !== next))
          .map(({ at, title, where, who, done }) => (
            <li
              key={title}
              className={cn(
                "flex items-center gap-3 border-border border-b text-sm",
                narrow ? "h-11" : "h-12",
              )}
            >
              <Checkbox defaultChecked={done} aria-label={title} />
              <span className="w-16 text-muted-foreground tabular-nums">{at}</span>
              <span className={cn("font-medium", done && "text-muted-foreground line-through")}>
                {title}
              </span>
              {!narrow && <span className="text-muted-foreground text-xs">{where}</span>}
              <span className="ms-auto">
                <Face of={who} />
              </span>
            </li>
          ))}
      </ul>
    </AppWindow>
  );
}
