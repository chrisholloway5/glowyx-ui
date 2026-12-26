import { cn } from "cn";
import { Badge, Button, Card, Heading, Progress, SamplePicture, type SampleScene } from "glowyx-ui";
import { CalendarIcon, MessageCircleIcon } from "lucide-react";
import { AppWindow, Crew, event, Face, type Person } from "./parts.tsx";

interface Job {
  title: string;
  /** Room, sound, print: what it belongs to. */
  kind: string;
  tone?: "info" | "success" | "warning";
  due: string;
  who?: Person;
  /** How many of its steps are done. */
  steps?: [done: number, all: number];
  notes?: number;
  picture?: SampleScene;
}

const columns: readonly { name: string; jobs: readonly Job[] }[] = [
  {
    name: "To do",
    jobs: [
      { title: "Find two for the door", kind: "People", tone: "warning", due: "Tue" },
      { title: "Print the programme", kind: "Print", tone: "info", due: "Wed" },
      { title: "Test the sound", kind: "Hall", due: "Fri", who: "Bo", notes: 1 },
      { title: "Bring bread and glasses", kind: "Food", tone: "success", due: "Fri", who: "Layla" },
    ],
  },
  {
    name: "In hand",
    jobs: [
      {
        title: "Ask for 40 more chairs",
        kind: "Hall",
        due: "Tue",
        who: "Kwabena",
        steps: [2, 3],
        notes: 4,
      },
      { title: "Hang the lights", kind: "Hall", due: "Wed", who: "Tendai", picture: "stage" },
      { title: "Map on the wall", kind: "Print", tone: "info", due: "Thu", who: "Linh" },
    ],
  },
  {
    name: "To check",
    jobs: [
      { title: "Draw the map", kind: "Print", tone: "info", due: "Mon", who: "Linh", notes: 2 },
      { title: "Write to the neighbours", kind: "People", tone: "warning", due: "Mon", who: "Ada" },
      { title: "Paint the door", kind: "Hall", due: "Mon", who: "Hemi", steps: [4, 4] },
    ],
  },
  {
    name: "Done",
    jobs: [
      { title: "Book the hall", kind: "Hall", due: "Sep 14", who: "Ada" },
      { title: "Find a baker", kind: "Food", tone: "success", due: "Sep 21", who: "Layla" },
      { title: "Order the paper", kind: "Print", tone: "info", due: "Oct 2", who: "Linh" },
      { title: "Mend the gate", kind: "Hall", due: "Oct 5", who: "Bo" },
    ],
  },
];

/** A quiet colour for each kind, so that nothing is louder than a job without a name. */
const soft = {
  none: "",
  info: "bg-info/12 text-foreground",
  success: "bg-success/12 text-foreground",
  warning: "bg-warning/20 text-foreground",
} as const;

function JobCard({ job, done }: { job: Job; done: boolean }) {
  const { title, kind, tone, due, who, steps, notes, picture } = job;
  return (
    <Card
      className={cn(
        "gap-2 rounded-lg p-3 shadow-xs",
        !who && "border-primary/50 border-dashed bg-primary/5 shadow-none",
      )}
    >
      {picture && (
        <SamplePicture scene={picture} label="" className="aspect-auto h-18 w-full rounded-md" />
      )}
      <Badge variant="secondary" className={cn("self-start", soft[tone ?? "none"])}>
        {kind}
      </Badge>
      <p className={cn("font-medium text-sm leading-5", done && "text-muted-foreground")}>
        {title}
      </p>
      {steps && <Progress value={(steps[0] / steps[1]) * 100} aria-label="Steps" size="sm" />}
      <div className="flex h-6 items-center gap-3 text-muted-foreground text-xs">
        <span className="flex items-center gap-1">
          <CalendarIcon className="size-3.5" />
          {due}
        </span>
        {notes && (
          <span className="flex items-center gap-1">
            <MessageCircleIcon className="size-3.5" />
            {notes}
          </span>
        )}
        <span className="ms-auto flex items-center gap-1.5">
          {who ? (
            <Face of={who} />
          ) : (
            <Button size="sm" variant="outline" className="h-6 px-2.5 text-xs">
              Take it
            </Button>
          )}
        </span>
      </div>
    </Card>
  );
}

export function Board({ narrow }: { narrow: boolean }) {
  return (
    <AppWindow
      page="Board"
      title={event.name}
      about={narrow ? "Friday, 4 days to go" : `${event.day}, doors at six. 4 days to go`}
      aside={narrow ? <Button size="sm">New job</Button> : <Crew action="New job" />}
      narrow={narrow}
      // On a phone the second column is cut, as one that people push aside.
      className={cn("grid gap-3", narrow ? "w-max grid-cols-[13rem_13rem]" : "grid-cols-4")}
    >
      {columns.slice(0, narrow ? 2 : 4).map(({ name, jobs }) => (
        <section key={name} className="flex min-w-0 flex-col gap-2.5">
          <Heading level={2} size="title-sm" className="flex items-center gap-2 text-sm">
            {name}
            <span className="font-normal text-muted-foreground">{jobs.length}</span>
          </Heading>
          {jobs.map((job) => (
            <JobCard key={job.title} job={job} done={name === "Done"} />
          ))}
        </section>
      ))}
    </AppWindow>
  );
}
