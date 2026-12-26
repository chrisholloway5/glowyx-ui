import { Field, FieldError, FieldLabel, TimeRangeField } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

function Sent(props: ComponentProps<typeof TimeRangeField>) {
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent([...new FormData(event.currentTarget).values()].join(" "));
      }}
    >
      <div id="room" style={{ width: 340 }}>
        <Field name="hours">
          <FieldLabel>Hours</FieldLabel>
          <TimeRangeField names={["from", "to"]} {...props} />
          <FieldError />
        </Field>
      </div>
      <button type="submit">Save</button>
      <output>{sent}</output>
    </form>
  );
}

export const Twelve = () => <Sent locale="en-US" />;
/** AM and PM stand in front here, so the last digit leaves the time. */
export const Korean = () => <Sent locale="ko-KR" />;
export const Night = () => (
  <Sent
    locale="en-GB"
    allowOvernight
    showDuration
    defaultValue={{ start: "22:00", end: "06:15" }}
  />
);
export const Lists = () => (
  <Sent locale="en-GB" withList defaultValue={{ start: "09:00", end: "10:00" }} />
);
