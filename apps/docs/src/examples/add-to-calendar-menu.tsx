import { AddToCalendar } from "glowyx-ui";

export default function AddToCalendarMenu() {
  return (
    <AddToCalendar
      variant="default"
      links={["google", "outlook", "microsoft365"]}
      event={{
        id: "open-day/2030",
        title: "Open day at the workshop",
        // Whole days have no zone: it is the 18th everywhere.
        start: "2030-05-18",
        end: "2030-05-19",
        location: "Mill Lane 4, Bristol",
      }}
    />
  );
}
