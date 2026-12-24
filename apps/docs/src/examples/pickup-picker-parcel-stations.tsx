"use client";

import { Button, Field, FieldError, Form, PickupPicker, type PickupPlace, toast } from "glowyx-ui";

const allDay = [{ start: "00:00", end: "00:00" }];
const always = {
  timeZone: "Europe/Vienna",
  week: { 0: allDay, 1: allDay, 2: allDay, 3: allDay, 4: allDay, 5: allDay, 6: allDay },
};
const late = [{ start: "06:00", end: "01:00" }];

const stations: PickupPlace[] = [
  {
    id: "8020-114",
    name: "Station 114",
    address: { line1: "Bahnhofgürtel 1", postalCode: "8020", city: "Graz", country: "AT" },
    distance: 230,
    hours: always,
    note: "Lockers up to 60 cm. You get a code by text message.",
  },
  {
    id: "8010-027",
    name: "Station 027",
    address: { line1: "Jakominiplatz 12", postalCode: "8010", city: "Graz", country: "AT" },
    distance: 1650,
    hours: {
      timeZone: "Europe/Vienna",
      week: { 0: late, 1: late, 2: late, 3: late, 4: late, 5: late, 6: late },
    },
    note: "In the hall of the underground car park.",
  },
  {
    id: "8010-031",
    name: "Station 031",
    address: { line1: "Sparkassenplatz 4", postalCode: "8010", city: "Graz", country: "AT" },
    distance: 1900,
    disabled: true,
    note: "Your parcel is too large for its lockers.",
  },
];

export default function PickupPickerParcelStations() {
  return (
    <Form
      className="flex w-full max-w-lg flex-col gap-4"
      onFormSubmit={({ station }) => toast.success(`Sent to station ${station}`)}
    >
      <Field name="station">
        <PickupPicker
          places={stations}
          required
          size="sm"
          units="km"
          labels={{ list: "Parcel stations" }}
        />
        <FieldError match="valueMissing">Choose a station.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send it there
      </Button>
    </Form>
  );
}
