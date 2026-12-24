import { LocalTime } from "glowyx-ui";

const talks = [
  { title: "Opening", start: "2027-03-18T17:00:00Z", end: "2027-03-18T17:30:00Z" },
  { title: "Maps without a server", start: "2027-03-18T17:45:00Z", end: "2027-03-18T19:00:00Z" },
  { title: "Night of the demos", start: "2027-03-18T21:30:00Z", end: "2027-03-19T00:30:00Z" },
];

export default function LocalTimeSpan() {
  return (
    <ul className="w-full max-w-md divide-y divide-border text-sm">
      {talks.map(({ title, start, end }) => (
        <li key={title} className="py-3">
          <p className="font-medium">{title}</p>
          <p className="mt-0.5 text-muted-foreground">
            <LocalTime start={start} end={end} timeZone="Europe/Berlin" />
          </p>
        </li>
      ))}
    </ul>
  );
}
