import { cn } from "cn";
import { Badge, Button, Card, Heading, NumberField, Progress } from "glowyx-ui";
import { ArrowRightIcon, MegaphoneIcon } from "lucide-react";
import { AppWindow, event, Face, type Person } from "./parts.tsx";

/** What a guest more or less moves by itself. */
const changes: readonly { title: string; from: number; to: number; who: Person }[] = [
  { title: "Chairs", from: 160, to: event.guests, who: "Kwabena" },
  { title: "Glasses", from: 320, to: 2 * event.guests, who: "Layla" },
  { title: "Programmes", from: 170, to: 210, who: "Linh" },
  { title: "People at the door", from: 2, to: 3, who: "Ada" },
  { title: "Loaves of bread", from: 24, to: 30, who: "Layla" },
];

const told: readonly Person[] = ["Kwabena", "Layla", "Linh", "Tendai", "Bo"];

const Line = ({ narrow }: { narrow: boolean }) => (
  <Card
    className={cn(
      "flex-row items-center border-primary/40 bg-primary/6",
      narrow ? "gap-3 rounded-xl p-3" : "gap-4 p-4",
    )}
  >
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
      <MegaphoneIcon className="size-4" />
    </span>
    <div className="min-w-0 flex-1 text-sm">
      <p className="font-medium">Forty guests more: we are {event.guests} now</p>
      <p className="text-muted-foreground text-xs">
        {narrow ? "5 of 7 have read it" : "It stands above every list until all have read it"}
      </p>
    </div>
    {!narrow && (
      <div className="w-32">
        <p className="mb-1.5 text-end text-muted-foreground text-xs">
          {told.length} of 7 have read it
        </p>
        <Progress value={(told.length / 7) * 100} aria-label="Have read it" size="sm" />
      </div>
    )}
  </Card>
);

export function Change({ narrow }: { narrow: boolean }) {
  return (
    <AppWindow
      page="Checklists"
      title={narrow ? "What is different" : "The list, written anew"}
      about={narrow ? "Friday, October 16" : "Open house, Friday, October 16"}
      aside={
        narrow ? (
          <Badge>5 changes</Badge>
        ) : (
          <div className="flex items-center gap-2.5 text-sm">
            Guests
            <NumberField
              aria-label="Guests"
              defaultValue={event.guests}
              size="sm"
              locale="en-US"
              className="w-32"
            />
          </div>
        )
      }
      narrow={narrow}
      className="flex flex-col gap-4"
    >
      <Line narrow={narrow} />
      <div>
        {!narrow && (
          <Heading level={2} size="title-sm" className="mb-1 text-sm">
            Five things follow
          </Heading>
        )}
        <ul>
          {changes.map(({ title, from, to, who }) => (
            <li
              key={title}
              className={cn(
                "flex items-center gap-3 border-border border-b text-sm",
                narrow ? "h-11" : "h-14",
              )}
            >
              <Face of={who} size={narrow ? "sm" : "md"} />
              <span className="font-medium">{title}</span>
              {!narrow && <span className="text-muted-foreground text-xs">{who} knows</span>}
              <span className="ms-auto flex items-center gap-2 tabular-nums">
                <span className="text-muted-foreground line-through">{from}</span>
                <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                <Badge variant="success">{to}</Badge>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {!narrow && (
        <div className="flex items-center gap-3">
          <Button size="sm">Tell the others</Button>
          <Button size="sm" variant="ghost">
            Take it back
          </Button>
        </div>
      )}
    </AppWindow>
  );
}
