"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Spinner,
} from "glowyx-ui";
import { AtSign, Check } from "lucide-react";
import { useEffect, useState } from "react";

const taken = ["ana", "sam", "maria"];

export default function InputGroupLoading() {
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState<"free" | "taken" | null>(null);

  // Stands in for a request to your server.
  useEffect(() => {
    if (!name) return;
    const timer = setTimeout(() => setAnswer(taken.includes(name) ? "taken" : "free"), 900);
    return () => clearTimeout(timer);
  }, [name]);

  return (
    <Field invalid={answer === "taken"} className="w-full max-w-sm">
      <FieldLabel>User name</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <AtSign aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          autoCapitalize="none"
          autoComplete="username"
          spellCheck={false}
          value={name}
          onValueChange={(next) => {
            setName(next.trim().toLowerCase());
            setAnswer(null);
          }}
        />
        <InputGroupAddon align="end">
          {name && !answer && <Spinner label="Checking the name" />}
          {answer === "free" && <Check aria-hidden="true" />}
        </InputGroupAddon>
      </InputGroup>
      <FieldError>That name is taken.</FieldError>
      <FieldDescription aria-live="polite">
        {answer === "free" ? `${name} is yours if you want it.` : "Try ana, which is taken."}
      </FieldDescription>
    </Field>
  );
}
