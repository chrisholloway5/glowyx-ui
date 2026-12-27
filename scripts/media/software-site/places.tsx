import {
  Badge,
  Button,
  Heading,
  Progress,
  SearchField,
  Status,
  type StatusProps,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { ArrowUpIcon } from "lucide-react";
import { AppWindow, Face, Nobody, type Person } from "./parts.tsx";

interface Place {
  name: string;
  state: "Late" | "Waits" | "On its way" | "Ready";
  /** Who has it, or whom it waits for. */
  who?: Person;
  doors: string;
  done: number;
  jobs: number;
}

/** The latest first, as the arrow above the column says. */
const places: readonly Place[] = [
  { name: "Boat house", state: "Late", who: "Hemi", doors: "5:00 PM", done: 4, jobs: 12 },
  { name: "Old laundry", state: "Waits", doors: "6:00 PM", done: 5, jobs: 10 },
  { name: "North garden", state: "Waits", who: "Layla", doors: "5:30 PM", done: 6, jobs: 9 },
  { name: "Main hall", state: "On its way", who: "Tendai", doors: "6:00 PM", done: 11, jobs: 14 },
  { name: "Print shop", state: "On its way", who: "Linh", doors: "6:00 PM", done: 6, jobs: 8 },
  { name: "River terrace", state: "On its way", who: "Elena", doors: "5:30 PM", done: 8, jobs: 9 },
  { name: "Reading room", state: "Ready", who: "Ada", doors: "6:00 PM", done: 9, jobs: 9 },
  { name: "Music room", state: "Ready", who: "Bo", doors: "7:00 PM", done: 7, jobs: 7 },
  { name: "Tool shed", state: "Ready", who: "Kwabena", doors: "5:00 PM", done: 5, jobs: 5 },
  { name: "Roof garden", state: "Ready", who: "Elena", doors: "6:00 PM", done: 6, jobs: 6 },
];

const tones: Record<Place["state"], StatusProps["tone"]> = {
  Late: "error",
  Waits: "warning",
  "On its way": "info",
  Ready: "success",
};

const Who = ({ who }: Pick<Place, "who">) => (
  <span className="flex items-center gap-2">
    {who ? <Face of={who} /> : <Nobody />}
    {who ?? <span className="text-muted-foreground">Nobody yet</span>}
  </span>
);

export function Places({ narrow }: { narrow: boolean }) {
  if (narrow) {
    return (
      <AppWindow
        page="Places"
        title="Ten places"
        about="Friday, the latest first"
        aside={<Badge variant="error">1 late</Badge>}
        narrow
      >
        <ul className="-mx-4 border-border border-t">
          {places.map(({ name, state, who, done, jobs }) => (
            <li
              key={name}
              className="flex h-14 items-center gap-3 border-border border-b px-4 text-sm"
            >
              {who ? <Face of={who} size="md" /> : <Nobody className="size-10 text-sm" />}
              <div className="min-w-0 flex-1">
                <Heading level={2} size="title-sm" className="text-sm">
                  {name}
                </Heading>
                <Status tone={tones[state]} size="sm">
                  {state}
                </Status>
              </div>
              <div className="w-20">
                <p className="mb-1 text-end text-muted-foreground text-xs tabular-nums">
                  {done} of {jobs}
                </p>
                <Progress value={(done / jobs) * 100} aria-label={name} size="sm" />
              </div>
            </li>
          ))}
        </ul>
      </AppWindow>
    );
  }
  return (
    <AppWindow
      page="Places"
      title="Places"
      about="Open house, Friday, October 16. Four of ten are ready"
      aside={
        <div className="flex gap-2">
          <SearchField aria-label="Search" placeholder="Search" size="sm" className="w-36" />
          <Button size="sm" variant="outline">
            Send as a page
          </Button>
        </div>
      }
      narrow={false}
    >
      <Table aria-label="Places">
        <TableHeader>
          <TableRow>
            <TableHead>Place</TableHead>
            <TableHead>
              <span className="flex items-center gap-1 text-foreground">
                State <ArrowUpIcon className="size-3.5" />
              </span>
            </TableHead>
            <TableHead>Who has it</TableHead>
            <TableHead>Doors</TableHead>
            <TableHead className="w-36">Jobs</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {places.map(({ name, state, who, doors, done, jobs }) => (
            <TableRow key={name} tone={state === "Late" ? "error" : undefined}>
              <TableCell className="font-medium">{name}</TableCell>
              <TableCell>
                <Status tone={tones[state]}>{state}</Status>
              </TableCell>
              <TableCell>
                <Who who={who} />
              </TableCell>
              <TableCell className="tabular-nums">{doors}</TableCell>
              <TableCell>
                <span className="flex items-center gap-3 text-muted-foreground tabular-nums">
                  <Progress value={(done / jobs) * 100} aria-label={name} size="sm" />
                  <span className="w-10 shrink-0 text-end">
                    {done}/{jobs}
                  </span>
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AppWindow>
  );
}
