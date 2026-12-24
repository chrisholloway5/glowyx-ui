"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldGroupInput,
  FieldLabel,
  Form,
  useFieldGroup,
} from "glowyx-ui";
import { useState } from "react";

const frame =
  "relative flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-base shadow-xs focus-within:outline-2 focus-within:outline-transparent focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring data-invalid:border-destructive data-invalid:focus-within:ring-destructive sm:text-sm";
const part =
  "h-full w-full min-w-0 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground";

function PriceRange() {
  const { value, setValue, rootProps, partProps, inputProps } = useFieldGroup({
    name: ["min", "max"],
    required: "any",
    message: ([min, max]) =>
      min && max && Number(max) < Number(min)
        ? "The highest price is below the lowest."
        : undefined,
  });
  const [min = null, max = null] = value;

  return (
    <div {...rootProps} className={frame}>
      <span aria-hidden="true">£</span>
      <input
        {...partProps}
        aria-label="Lowest, in pounds"
        className={part}
        inputMode="numeric"
        placeholder="Lowest"
        value={min ?? ""}
        onChange={(event) => setValue([event.target.value.replace(/\D/g, ""), max])}
      />
      <span aria-hidden="true">£</span>
      <input
        {...partProps}
        aria-label="Highest, in pounds"
        className={part}
        inputMode="numeric"
        placeholder="Highest"
        value={max ?? ""}
        onChange={(event) => setValue([min, event.target.value.replace(/\D/g, "")])}
      />
      <FieldGroupInput {...inputProps} />
    </div>
  );
}

export default function UseFieldGroupAny() {
  const [sent, setSent] = useState("");
  return (
    <Form
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent([...data].map(([name, price]) => `${name} £${price}`).join(", "));
      }}
    >
      <Field name="price">
        <FieldLabel>Price</FieldLabel>
        <PriceRange />
        <FieldDescription>One of the two is enough.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit">Filter</Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent && `Shown: ${sent}`}
      </p>
    </Form>
  );
}
