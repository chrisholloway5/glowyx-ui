import { AddToCalendar } from "glowyx-ui";
import { CircleCheckIcon } from "lucide-react";

const visit = {
  id: "bookings/4711",
  title: "Eye test at Harbour Opticians",
  start: "2030-05-16T10:20",
  end: "2030-05-16T10:50",
  timeZone: "Europe/Dublin",
  location: "12 Quay Street, Galway",
  description: "Please bring the glasses you have.\nTo change the time, open the page below.",
  url: "https://opticians.example/bookings/4711",
  alarmMinutes: 120,
};

export default function AddToCalendarAfterBooking() {
  return (
    <section
      aria-labelledby="booked"
      className="flex w-full max-w-sm flex-col items-start gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex gap-3">
        <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id="booked" className="font-medium">
            Your eye test is booked
          </h3>
          <p className="text-muted-foreground text-sm">
            Thursday 16 May 2030, 10:20
            <br />
            {visit.location}
          </p>
        </div>
      </div>
      <AddToCalendar event={visit} fileName="eye-test" links={["google", "outlook"]} />
    </section>
  );
}
