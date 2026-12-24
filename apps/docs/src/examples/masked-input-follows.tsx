"use client";

import { Field, FieldDescription, FieldLabel, InputGroupAddon, MaskedInput } from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

/** Companies in Austria have a U after the country, those in the Netherlands a B near the end. */
function vatNumber(typed: string) {
  if (/^at/i.test(typed)) return "aa a0000 0000";
  if (/^nl/i.test(typed)) return "aa 0000 0000 0 a00";
  return "aa 000 000 000";
}

export default function MaskedInputFollows() {
  const [complete, setComplete] = useState(false);
  return (
    <Field name="vat" className="w-full max-w-sm">
      <FieldLabel>VAT number</FieldLabel>
      <MaskedInput
        mask={vatNumber}
        uppercase
        guide="rest"
        defaultValue="ATU12"
        onValueChange={(_, details) => setComplete(details.complete)}
      >
        <InputGroupAddon align="end" className={complete ? "text-success" : "invisible"}>
          <CheckIcon aria-hidden="true" />
        </InputGroupAddon>
      </MaskedInput>
      <FieldDescription>Begin with the country: DE, AT or NL.</FieldDescription>
    </Field>
  );
}
