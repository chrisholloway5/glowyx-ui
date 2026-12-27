import { DateTile } from "glowyx-ui";

const fairs = [
  { start: "2027-05-14", end: "2027-05-16", title: "Paper and print fair", place: "Hall 2" },
  { start: "2027-06-29", end: "2027-07-04", title: "Open studios week", place: "All over town" },
];

export default function DateTileRange() {
  return (
    <ul className="flex w-full max-w-sm flex-col gap-4">
      {fairs.map(({ start, end, title, place }) => (
        <li key={title} className="flex items-center gap-4">
          <DateTile value={start} end={end} locale="en-GB" variant="soft" />
          <div className="min-w-0">
            <p className="font-medium">{title}</p>
            <p className="text-muted-foreground text-sm">{place}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
