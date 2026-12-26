import {
  EventForm,
  type EventFormActions,
  type EventFormProps,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "glowyx-ui";
import { useRef, useState } from "react";

const lesson = {
  id: "a",
  title: "Pottery",
  start: "2026-12-24T18:00",
  end: "2026-12-24T19:30",
  rule: "FREQ=WEEKLY;BYDAY=TH",
  seriesStart: "2026-12-03T18:00",
};

const calendars = [
  { id: "work", label: "Work" },
  { id: "home", label: "Donaudampfschifffahrtsgesellschaft" },
];

function Saved({ width = 460, ...props }: Partial<EventFormProps> & { width?: number }) {
  const [saved, setSaved] = useState<string[]>([]);
  return (
    <div style={{ width, padding: 10 }}>
      <EventForm
        locale="en-GB"
        event={lesson}
        calendars={calendars}
        {...props}
        onSubmit={({ title, start, end, rule }, { scope }) => {
          setSaved([...saved, [title, start, end, rule ?? "", scope ?? ""].join(" ")]);
        }}
      />
      <output>{saved.join(" | ")}</output>
    </div>
  );
}

export const Series = () => <Saved />;

export const Single = () => <Saved event={{ title: "Tea", start: "2026-12-24T14:00" }} />;

export const Narrow = () => <Saved width={240} />;

export function Quick() {
  const [open, setOpen] = useState(false);
  const form = useRef<EventFormActions>(null);
  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : form.current?.leave())}>
      <PopoverTrigger>New event</PopoverTrigger>
      <PopoverContent aria-label="New event" className="w-80">
        <EventForm
          density="quick"
          locale="en-GB"
          event={{ start: "2026-12-24T14:00" }}
          actionsRef={form}
          onCancel={() => setOpen(false)}
          onSubmit={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
