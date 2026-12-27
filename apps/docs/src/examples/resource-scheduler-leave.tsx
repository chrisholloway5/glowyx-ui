import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  ResourceScheduler,
} from "glowyx-ui";

const teams = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "noor", label: "Noor Haddad" },
      { id: "luca", label: "Luca Ferri" },
      { id: "mei", label: "Mei Tanaka" },
    ],
  },
  {
    id: "support",
    label: "Support",
    children: [
      { id: "olu", label: "Olu Adeyemi" },
      { id: "sara", label: "Sara Nyström" },
      { id: "tom", label: "Tomasz Zieliński" },
    ],
  },
];

const away = (
  resourceId: string,
  title: string,
  start: string,
  end: string,
  tone: CalendarEvent["tone"],
): CalendarEvent => ({ id: `${resourceId}/${start}`, resourceId, title, start, end, tone });

const leave = [
  away("noor", "Annual leave", "2026-12-21", "2027-01-05", "success"),
  away("luca", "Annual leave", "2026-12-07", "2026-12-11", "success"),
  away("luca", "Training", "2026-12-17", "2026-12-18", "info"),
  away("mei", "Parental leave", "2026-11-02", "2027-02-26", "brand"),
  away("olu", "Ill", "2026-12-02", "2026-12-04", "warning"),
  away("sara", "Annual leave", "2026-12-28", "2026-12-31", "success"),
  away("sara", "Moving house", "2026-12-14", "2026-12-14", "default"),
  away("tom", "Annual leave", "2026-12-18", "2026-12-24", "success"),
];

const holidays = [
  { start: "2026-12-25", end: "2026-12-25", label: "Christmas Day", tone: "error" },
  { start: "2026-12-26", end: "2026-12-26", label: "Boxing Day", tone: "error" },
  { start: "2026-12-09", end: "2026-12-10", label: "Office closed for repairs" },
] as const;

export default function ResourceSchedulerLeave() {
  return (
    <EventCalendar
      events={leave}
      defaultDate="2026-12-01"
      views={["resources"]}
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <ResourceScheduler
          resources={teams}
          span={{ unit: "month" }}
          unitWidth={28}
          background={holidays}
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
