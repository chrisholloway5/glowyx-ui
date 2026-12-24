"use client";

import { Button, ButtonGroup, Field, FieldDescription, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function ButtonGroupWithInput() {
  const [applied, setApplied] = useState("");
  return (
    <form
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setApplied(String(new FormData(event.currentTarget).get("coupon") ?? "").trim());
      }}
    >
      <Field>
        <FieldLabel>Coupon code</FieldLabel>
        <ButtonGroup aria-label="Coupon">
          <Input name="coupon" autoComplete="off" placeholder="WINTER-15" />
          <Button type="submit" variant="outline">
            Apply
          </Button>
        </ButtonGroup>
        <FieldDescription aria-live="polite">
          {applied ? `${applied} is on your order.` : "One code for each order."}
        </FieldDescription>
      </Field>
    </form>
  );
}
