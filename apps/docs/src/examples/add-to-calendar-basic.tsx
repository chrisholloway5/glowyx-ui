import { AddToCalendar } from "glowyx-ui";

export default function AddToCalendarBasic() {
  return (
    <AddToCalendar
      fileName="readings"
      event={{
        id: "readings/7",
        title: "An evening of readings",
        start: "2030-05-16T19:00",
        end: "2030-05-16T21:30",
        timeZone: "Europe/London",
      }}
    />
  );
}
