import { cn } from "cn";
import { Badge, Button, Callout, CalloutActions, CalloutContent } from "glowyx-ui";
import { AppWindow, Face, type Person } from "./parts.tsx";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

interface Booking {
  /** The first and the last day, from 0 for Monday. */
  from: number;
  to: number;
  /** Nobody: it is out for repair. */
  who?: Person;
  text: string;
}

const things: readonly { name: string; where: string; bookings: readonly Booking[] }[] = [
  {
    name: "Long ladder",
    where: "Tool shed",
    bookings: [
      { from: 0, to: 1, who: "Bo", text: "Gutters" },
      { from: 2, to: 2, who: "Tendai", text: "Lights" },
    ],
  },
  {
    name: "Good projector",
    where: "Print shop",
    bookings: [{ from: 3, to: 4, who: "Linh", text: "Map on the wall" }],
  },
  {
    name: "Stage lights",
    where: "Main hall",
    bookings: [{ from: 2, to: 4, who: "Tendai", text: "Open house" }],
  },
  { name: "Microphones", where: "Music room", bookings: [{ from: 0, to: 2, text: "In repair" }] },
  {
    name: "Van",
    where: "Yard",
    bookings: [
      { from: 1, to: 1, who: "Hemi", text: "Chairs" },
      { from: 4, to: 4, who: "Layla", text: "Bread" },
    ],
  },
  {
    name: "Folding tables",
    where: "Old laundry",
    bookings: [{ from: 3, to: 4, who: "Kwabena", text: "Open house" }],
  },
];

export function Things({ narrow }: { narrow: boolean }) {
  const columns = {
    gridTemplateColumns: // On a phone Wednesday is the last day in sight, and the others lie beside it.
      narrow ? "6.5rem repeat(5, 4.75rem)" : "9rem repeat(5, minmax(0, 1fr))",
  };
  return (
    <AppWindow
      page="Things"
      title="Things"
      about={narrow ? "Who has it, and until when" : "October 12 to 16. Who has it, and until when"}
      aside={<Button size="sm">Book</Button>}
      narrow={narrow}
      className="flex flex-col gap-4"
    >
      {!narrow && (
        <Callout tone="warning" toneLabel={null}>
          <CalloutContent>
            <strong>Bo has the long ladder until Tuesday.</strong> It is yours on Wednesday, or ask
            to share.
          </CalloutContent>
          <CalloutActions>
            <Button size="sm" variant="outline">
              Ask Bo
            </Button>
          </CalloutActions>
        </Callout>
      )}
      <div className={cn("text-sm", narrow && "w-max")}>
        <div
          className="grid border-border border-b pb-2 text-muted-foreground text-xs"
          style={columns}
        >
          <span>Thing</span>
          {days.map((day) => (
            <span key={day} className="text-center">
              {day}
            </span>
          ))}
        </div>
        {things.map(({ name, where, bookings }) => (
          <div
            key={name}
            className={cn("grid items-center border-border border-b", narrow ? "h-12" : "h-14")}
            style={columns}
          >
            <span className="min-w-0">
              <span className="block truncate font-medium leading-5">{name}</span>
              <span className="block truncate text-muted-foreground text-xs">{where}</span>
            </span>
            {bookings.map(({ from, to, who, text }) => (
              <span
                key={text}
                className={cn(
                  "mx-0.5 flex h-9 min-w-0 items-center gap-1.5 rounded-lg border px-1.5 text-xs",
                  who
                    ? "border-primary/30 bg-primary/10 font-medium"
                    : "border-warning/40 bg-warning/10 bg-[repeating-linear-gradient(135deg,transparent_0_6px,color-mix(in_oklab,var(--warning)_14%,transparent)_6px_12px)]",
                )}
                style={{ gridColumn: `${from + 2} / ${to + 3}` }}
              >
                {who && !narrow && <Face of={who} />}
                <span className="truncate">{text}</span>
                {!who && !narrow && (
                  <Badge variant="warning" className="ms-auto">
                    Back on Thursday
                  </Badge>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
    </AppWindow>
  );
}
