import { DateTile } from "glowyx-ui";

const evenings = [
  { date: "2027-03-04", title: "Bread for beginners", place: "Kitchen, 18:00", isOver: true },
  { date: "2027-03-18", title: "Repair café", place: "Workshop, 17:30" },
  { date: "2027-04-02", title: "Seed swap", place: "Courtyard, 16:00" },
  { date: null, title: "Summer party", place: "The date follows in April" },
];

export default function DateTileList() {
  return (
    <ul className="flex w-full max-w-sm flex-col gap-4">
      {evenings.map(({ date, title, place, isOver }) => (
        <li key={title} className="flex items-center gap-4">
          <DateTile value={date} locale="en-GB" muted={isOver} />
          <div className="min-w-0">
            <p className="font-medium">{title}</p>
            <p className="text-muted-foreground text-sm">
              {place}
              {isOver && " · over"}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
