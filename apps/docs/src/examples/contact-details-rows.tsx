import { ContactDetails, type PlaceFacts } from "glowyx-ui";

const weekday = [
  { start: "08:00", end: "12:30" },
  { start: "13:30", end: "17:00" },
];

const place: PlaceFacts = {
  name: "Wexcombe Electrics",
  kind: "service",
  url: "https://wexcombe.example/",
  phone: "0113 496 0123",
  emergencyPhone: "0113 496 0199",
  email: "hello@wexcombe.example",
  address: {
    lines: ["Unit 6, Tannery Yard", "14 Mill Lane"],
    city: "Leeds",
    postcode: "LS1 4AB",
    country: "GB",
  },
  hours: {
    timeZone: "Europe/London",
    week: { 1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday },
  },
};

export default function ContactDetailsRows() {
  return (
    <ContactDetails
      place={place}
      from="GB"
      locale="en-GB"
      notes={{
        emergency: "Day and night, for no light at all and for sparks",
        email: "We answer the same working day",
      }}
      className="max-w-sm"
    />
  );
}
