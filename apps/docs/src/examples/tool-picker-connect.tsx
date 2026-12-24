"use client";

import {
  ToolPicker,
  ToolPickerContent,
  ToolPickerItem,
  type ToolPickerItemProps,
  ToolPickerTrigger,
} from "glowyx-ui";
import { CalendarDays, NotebookText, Table2 } from "lucide-react";
import { useState } from "react";

/** Stands for the window in which people allow the connection. */
const allow = () => new Promise((resolve) => setTimeout(resolve, 1500));

export default function ToolPickerConnect() {
  const [notes, setNotes] = useState<ToolPickerItemProps["status"]>("connect");
  const [calendar, setCalendar] = useState<ToolPickerItemProps["status"]>("connect");

  return (
    <ToolPicker defaultValue={["calendar"]}>
      <ToolPickerTrigger variant="chips" />
      <ToolPickerContent>
        <ToolPickerItem
          value="notes"
          title="Notes"
          description="Searches what you have written"
          icon={<NotebookText />}
          status={notes}
          onConnect={async () => {
            setNotes("connecting");
            await allow();
            setNotes("ready");
          }}
        />
        <ToolPickerItem
          value="calendar"
          title="Calendar"
          description="Reads your events"
          icon={<CalendarDays />}
          status={calendar}
          onConnect={async () => {
            setCalendar("connecting");
            await allow();
            setCalendar("ready");
          }}
        />
        <ToolPickerItem
          value="tables"
          title="Tables"
          icon={<Table2 />}
          status="error"
          error="Tables isn't answering. Try again in a few minutes."
          onConnect={() => allow().then(() => false)}
        />
      </ToolPickerContent>
    </ToolPicker>
  );
}
