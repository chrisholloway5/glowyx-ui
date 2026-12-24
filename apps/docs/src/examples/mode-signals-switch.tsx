"use client";

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Field,
  FieldDescription,
  FieldLabel,
  Status,
  Switch,
  ThemeScope,
} from "glowyx-ui";
import { useState } from "react";

export default function ModeSignalsSwitch() {
  const [clear, setClear] = useState(true);
  return (
    <ThemeScope signals={clear} className="flex w-full max-w-md flex-col gap-4">
      <Field>
        <span className="flex items-center justify-between gap-4">
          <FieldLabel>Clear signal colours</FieldLabel>
          <Switch checked={clear} onCheckedChange={setClear} />
        </span>
        <FieldDescription>For eyes that mix up red and green.</FieldDescription>
      </Field>
      <Alert variant="success" role="none">
        <AlertTitle>The ferry is on time</AlertTitle>
        <AlertDescription>It leaves at 18:20 from pier 2.</AlertDescription>
      </Alert>
      <Alert variant="error" role="none">
        <AlertTitle>The 19:20 is cancelled</AlertTitle>
        <AlertDescription>Your ticket is good for the next one.</AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Status tone="success">Pier 1 is open</Status>
        <Status tone="warning">Pier 2 is full</Status>
        <Status tone="error">Pier 3 is closed</Status>
      </div>
    </ThemeScope>
  );
}
