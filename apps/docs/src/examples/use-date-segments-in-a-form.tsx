"use client";

import {
  DateSegment,
  DateSegmentLiteral,
  dateFieldOrder,
  Field,
  FieldDescription,
  FieldError,
  FieldGroupInput,
  FieldLabel,
  useDateSegments,
  useFieldGroup,
} from "glowyx-ui";
import { useState } from "react";

const parts = dateFieldOrder("en-GB", "day");

function Anniversary() {
  const [resets, setResets] = useState(0);
  const date = useDateSegments({ parts, locale: "en-GB", resets });
  const group = useFieldGroup({
    name: "anniversary",
    value: date.value,
    message: date.problem ? "Enter the day, the month and the year." : undefined,
  });
  if (group.resets !== resets) setResets(group.resets);

  return (
    <div
      {...group.rootProps}
      {...date.groupProps}
      // An English date runs from the left on a right-to-left page too.
      dir={date.dir}
      className="relative flex w-fit items-center border-input border-b-2 pb-1 text-xl focus-within:border-primary data-invalid:border-destructive"
    >
      {date.segments.map((segment, i) =>
        segment.type === "literal" ? (
          <DateSegmentLiteral
            // biome-ignore lint/suspicious/noArrayIndexKey: the texts have nothing but their place
            key={i}
            className="px-1 text-muted-foreground"
          >
            {segment.text}
          </DateSegmentLiteral>
        ) : (
          <DateSegment
            key={segment.type}
            segment={segment}
            {...group.partProps}
            className="rounded-sm px-1 focus-within:bg-primary focus-within:text-primary-foreground data-empty:not-focus-within:text-muted-foreground"
          />
        ),
      )}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
}

export default function UseDateSegmentsInAForm() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Anniversary</FieldLabel>
      <Anniversary />
      <FieldDescription>We send a card on that day.</FieldDescription>
      <FieldError />
    </Field>
  );
}
