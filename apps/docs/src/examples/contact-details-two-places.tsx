import { ContactDetails, Heading, type PlaceFacts } from "glowyx-ui";

const weekday = [{ start: "08:30", end: "18:00" }];
const week = { 1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday };

const practices: PlaceFacts[] = [
  {
    name: "Lind Dental, Leith",
    kind: "practice",
    url: "https://lind.example/leith",
    phone: "0131 496 0142",
    email: "leith@lind.example",
    address: { lines: ["22 Rope Walk"], city: "Edinburgh", postcode: "EH6 5AB", country: "GB" },
    hours: { timeZone: "Europe/London", week },
  },
  {
    name: "Lind Dental, Malmö",
    kind: "practice",
    url: "https://lind.example/malmo",
    phone: "+46 40 555 01 42",
    email: "malmo@lind.example",
    address: { lines: ["Repslagaregatan 8"], city: "Malmö", postcode: "211 21", country: "SE" },
    hours: { timeZone: "Europe/Stockholm", week },
  },
];

export default function ContactDetailsTwoPlaces() {
  return (
    <div className="grid w-full max-w-2xl gap-10 sm:grid-cols-2">
      {practices.map((place) => (
        <section key={place.name} className="flex flex-col gap-4">
          <Heading level={3} size="title-sm">
            {place.name}
          </Heading>
          <ContactDetails place={place} size="sm" icons={false} locale="en-GB" />
        </section>
      ))}
    </div>
  );
}
