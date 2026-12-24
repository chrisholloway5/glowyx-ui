"use client";

import { TimeGrid, TimeGridColumn, TimeGridHeader } from "glowyx-ui";

const date = "2027-03-04";
const people = [
  { id: "ines", label: "Ines Vogt", date, businessHours: [{ start: "08:00", end: "13:00" }] },
  { id: "tomas", label: "Tomas Lind", date },
  { id: "amara", label: "Amara Diallo", date, businessHours: [{ start: "11:00", end: "18:00" }] },
];

const visits = {
  ines: [
    { id: "1", top: 540, height: 45, title: "Check-up" },
    { id: "2", top: 630, height: 90, title: "Filling" },
  ],
  tomas: [
    // Two at once stand side by side.
    { id: "3", top: 600, height: 60, column: 0, columns: 2, title: "Cleaning" },
    { id: "4", top: 615, height: 60, column: 1, columns: 2, title: "Urgent" },
  ],
  amara: [{ id: "5", top: 780, height: 120, title: "Crown" }],
};

export default function TimeGridPeople() {
  return (
    <TimeGrid
      aria-label="The practice on Thursday"
      columns={people}
      startHour={8}
      endHour={18}
      businessHours={[
        { start: "08:00", end: "12:00" },
        { start: "13:00", end: "17:00" },
      ]}
      hourHeight="compact"
      minColumnWidth={140}
      timeZone="Europe/Berlin"
    >
      <TimeGridHeader />
      {people.map(({ id }) => (
        <TimeGridColumn key={id} columnId={id} items={visits[id as keyof typeof visits]}>
          {({ title }) => (
            <div className="truncate rounded-md border border-transparent border-s-2 border-s-primary bg-secondary px-1.5 text-secondary-foreground text-xs leading-6">
              {title}
            </div>
          )}
        </TimeGridColumn>
      ))}
    </TimeGrid>
  );
}
