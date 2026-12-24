import { OpeningHours, OpeningHoursStatus } from "glowyx-ui";

const daily = (start: string, end: string) => {
  const spans = [{ start, end }];
  return { 0: spans, 1: spans, 2: spans, 3: spans, 4: spans, 5: spans, 6: spans };
};

const branches = [
  {
    city: "Lisbon",
    street: "Rua Augusta 114",
    timeZone: "Europe/Lisbon",
    week: daily("09:00", "19:00"),
  },
  {
    city: "New York",
    street: "212 Mercer Street",
    timeZone: "America/New_York",
    week: daily("10:00", "20:00"),
  },
  { city: "Tokyo", street: "3-6-1 Aoyama", timeZone: "Asia/Tokyo", week: daily("11:00", "21:00") },
];

export default function OpeningHoursBadge() {
  return (
    <ul className="w-full max-w-md divide-y divide-border">
      {branches.map(({ city, street, ...hours }) => (
        <li key={city} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="text-sm">
            <p className="font-medium">{city}</p>
            <p className="text-muted-foreground">{street}</p>
          </div>
          <OpeningHours hours={hours} size="sm" locale="en-GB" className="w-auto">
            <OpeningHoursStatus variant="soft" announce={false} />
          </OpeningHours>
        </li>
      ))}
    </ul>
  );
}
