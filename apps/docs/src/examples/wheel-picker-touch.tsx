"use client";

import { Field, FieldLabel, TimeField, TimeWheel, useMediaQuery } from "glowyx-ui";
import { useState } from "react";

export default function WheelPickerTouch() {
  const isTouch = useMediaQuery("(pointer: coarse)");
  const [time, setTime] = useState<string | null>("19:30");
  const props = {
    name: "table",
    locale: "en-GB",
    minuteStep: 15,
    min: "17:00",
    max: "22:00",
    value: time,
    onValueChange: setTime,
  };
  return (
    <Field className="w-full max-w-60">
      <FieldLabel>Table for two at</FieldLabel>
      {isTouch ? <TimeWheel {...props} visibleItems={3} size="lg" /> : <TimeField {...props} />}
    </Field>
  );
}
