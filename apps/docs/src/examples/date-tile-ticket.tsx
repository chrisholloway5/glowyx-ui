import { Card, DateTile } from "glowyx-ui";

export default function DateTileTicket() {
  return (
    <Card className="w-full max-w-md flex-row items-center gap-5 p-5">
      {/* The moment the doors open, on the day it is at the hall. */}
      <DateTile
        value="2027-03-18T18:30:00Z"
        timeZone="Europe/Berlin"
        locale="en-GB"
        size="lg"
        show={["month", "day", "weekday", "year"]}
      />
      <div className="min-w-0">
        <p className="font-semibold text-lg leading-snug">An evening of string quartets</p>
        <p className="mt-1 text-muted-foreground text-sm">Doors 19:30, small hall</p>
        <p className="mt-3 text-sm">Row C, seats 11 and 12</p>
      </div>
    </Card>
  );
}
