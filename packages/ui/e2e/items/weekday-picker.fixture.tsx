import { Field, FieldLabel, WeekdayPicker } from "glowyx-ui";

export function Narrow() {
  return (
    <div id="room" style={{ width: 256 }}>
      <WeekdayPicker aria-label="Repeat on" defaultValue={[1, 2]} locale="en-GB" />
    </div>
  );
}

export function Long() {
  return (
    <div id="room" style={{ width: 256 }}>
      <WeekdayPicker aria-label="Repeat on" dayStyle="long" size="lg" locale="de" />
    </div>
  );
}

export function InField() {
  return (
    <form>
      <Field name="days">
        <FieldLabel>Repeat on</FieldLabel>
        <WeekdayPicker required locale="en-GB" />
      </Field>
      <button type="submit">Save</button>
    </form>
  );
}
