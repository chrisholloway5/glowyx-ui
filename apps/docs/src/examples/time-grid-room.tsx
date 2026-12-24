"use client";

import { TimeGrid, TimeGridColumn, TimeGridHeader } from "glowyx-ui";

const days = [
  { id: "mon", label: "Monday" },
  { id: "tue", label: "Tuesday" },
  { id: "wed", label: "Wednesday" },
  { id: "thu", label: "Thursday" },
  { id: "fri", label: "Friday" },
];

// Minutes from midnight, and how many minutes it takes.
const lessons = {
  mon: [
    { id: "maths", top: 510, height: 90, title: "Maths", time: "08:30 – 10:00" },
    { id: "history", top: 660, height: 60, title: "History", time: "11:00 – 12:00" },
  ],
  tue: [{ id: "art", top: 540, height: 150, title: "Art", time: "09:00 – 11:30" }],
  wed: [
    { id: "maths", top: 510, height: 90, title: "Maths", time: "08:30 – 10:00" },
    { id: "music", top: 780, height: 90, title: "Music", time: "13:00 – 14:30" },
  ],
  thu: [{ id: "biology", top: 600, height: 120, title: "Biology", time: "10:00 – 12:00" }],
  fri: [{ id: "history", top: 510, height: 60, title: "History", time: "08:30 – 09:30" }],
};

export default function TimeGridRoom() {
  return (
    <TimeGrid aria-label="Room 12" columns={days} startHour={8} endHour={15} hourCycle={24}>
      <TimeGridHeader corner="Room 12" />
      {days.map(({ id }) => (
        <TimeGridColumn key={id} columnId={id} items={lessons[id as keyof typeof lessons]}>
          {({ title, time }) => (
            <div className="overflow-hidden rounded-md border border-transparent border-s-2 border-s-primary bg-secondary px-2 py-1 text-secondary-foreground text-xs">
              <p className="font-medium">{title}</p>
              <p className="text-muted-foreground">{time}</p>
            </div>
          )}
        </TimeGridColumn>
      ))}
    </TimeGrid>
  );
}
