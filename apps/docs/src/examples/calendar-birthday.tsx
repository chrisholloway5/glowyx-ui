import { Calendar, Field, FieldLabel } from "glowyx-ui";

export default function CalendarBirthday() {
  return (
    <Field name="born" className="w-fit">
      <FieldLabel>Date of birth</FieldLabel>
      <Calendar caption="menus" min="1920-01-01" max="2026-12-24" defaultMonth="1990-06" />
    </Field>
  );
}
