import { AddToCalendar, type AddToCalendarProps } from "glowyx-ui";

const evening: AddToCalendarProps["event"] = {
  id: "readings/7",
  title: "Reading",
  start: "2099-05-16T19:00",
  end: "2099-05-16T21:30",
  timeZone: "Europe/London",
  location: "Room 2",
};

export const File = () => (
  <div style={{ padding: 16 }}>
    <AddToCalendar event={evening} fileName="reading" />
  </div>
);

export const OnServer = () => (
  <div style={{ padding: 16 }}>
    <AddToCalendar event={evening} href="data:text/calendar,BEGIN:VCALENDAR" />
  </div>
);

export const WithMenu = () => (
  <div style={{ padding: 16, display: "flex", justifyContent: "end" }}>
    <AddToCalendar
      event={evening}
      fileName="reading"
      feedHref="webcal://studio.example/readings.ics"
      links={[
        "google",
        "microsoft365",
        // One word, wider than a phone.
        { label: "W".repeat(40), getHref: () => "https://studio.example/add" },
      ]}
    />
  </div>
);

export const LongWords = () => (
  <div style={{ padding: 16 }}>
    <AddToCalendar
      event={evening}
      links={["google"]}
      labels={{ add: `Put this evening into the calendar that you have at home ${"W".repeat(30)}` }}
    />
  </div>
);

/** It is over, which a server can't know that isn't told the time. */
export const Over = () => (
  <div style={{ padding: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
    <AddToCalendar event={{ ...evening, start: "2020-05-16", end: undefined }} />
    <span data-testid="beside">Beside it</span>
  </div>
);
