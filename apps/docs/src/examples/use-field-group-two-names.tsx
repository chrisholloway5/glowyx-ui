"use client";

import {
  Button,
  Field,
  FieldError,
  FieldGroupInput,
  FieldLabel,
  Form,
  useFieldGroup,
} from "glowyx-ui";
import { useState } from "react";

const frame =
  "relative flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-base shadow-xs focus-within:outline-2 focus-within:outline-transparent focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring data-invalid:border-destructive data-invalid:focus-within:ring-destructive sm:text-sm";

const part = "h-full min-w-0 flex-1 bg-background tabular-nums outline-none";
const times = ["", ...Array.from({ length: 14 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`)];

function OpeningHours() {
  const { value, setValue, rootProps, partProps, inputProps } = useFieldGroup({
    name: ["opens", "closes"],
    defaultValue: ["09:00", "17:00"],
    required: true,
    message: ([opens, closes]) =>
      opens && closes && closes <= opens ? "Closing time has to be after opening time." : undefined,
  });
  const [opens = null, closes = null] = value;

  return (
    <div {...rootProps} className={frame}>
      <select
        {...partProps}
        aria-label="Opens"
        className={part}
        value={opens ?? ""}
        onChange={(event) => setValue([event.target.value, closes])}
      >
        {times.map((time) => (
          <option key={time} value={time}>
            {time || "Opens"}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="text-muted-foreground">
        to
      </span>
      <select
        {...partProps}
        aria-label="Closes"
        className={part}
        value={closes ?? ""}
        onChange={(event) => setValue([opens, event.target.value])}
      >
        {times.map((time) => (
          <option key={time} value={time}>
            {time || "Closes"}
          </option>
        ))}
      </select>
      <FieldGroupInput {...inputProps} />
    </div>
  );
}

export default function UseFieldGroupTwoNames() {
  const [sent, setSent] = useState("");
  return (
    <Form
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(`opens=${data.get("opens")}, closes=${data.get("closes")}`);
      }}
      onReset={() => setSent("")}
    >
      <Field name="hours">
        <FieldLabel>Opening hours</FieldLabel>
        <OpeningHours />
        <FieldError />
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="reset" variant="outline">
          Reset
        </Button>
      </div>
      <p role="status" className="text-sm empty:-mt-6">
        {sent && `Sent: ${sent}`}
      </p>
    </Form>
  );
}
