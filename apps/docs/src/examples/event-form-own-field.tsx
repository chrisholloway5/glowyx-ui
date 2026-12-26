"use client";

import {
  EventForm,
  EventFormFooter,
  EventFormNotes,
  EventFormRow,
  EventFormTime,
  EventFormTitle,
  Field,
  FieldLabel,
  NativeSelect,
} from "glowyx-ui";
import { DoorOpenIcon } from "lucide-react";
import { useState } from "react";

const rooms = ["Garden", "Harbour", "Attic"];

export default function EventFormOwnField() {
  const [saved, setSaved] = useState("");
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <EventForm
        locale="en-GB"
        timeZone="Europe/London"
        showTimeZone
        event={{ title: "Interview", start: "2026-12-24T14:00:00Z", timeZone: "Europe/Berlin" }}
        onSubmit={(event, { data }) => setSaved(`${event.title}, room ${data.get("room")}`)}
      >
        <EventFormTitle />
        <EventFormTime />
        <EventFormRow icon={<DoorOpenIcon />}>
          <Field name="room">
            <FieldLabel className="sr-only">Room</FieldLabel>
            <NativeSelect defaultValue="Garden">
              {rooms.map((room) => (
                <option key={room}>{room}</option>
              ))}
            </NativeSelect>
          </Field>
        </EventFormRow>
        <EventFormNotes />
        <EventFormFooter />
      </EventForm>
      <output className="text-muted-foreground text-sm">{saved}</output>
    </div>
  );
}
