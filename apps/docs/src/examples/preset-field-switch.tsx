"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldError,
  FieldLabel,
  Input,
  SegmentedControl,
  SegmentedControlItem,
  ThemeScope,
  type ThemeScopeProps,
} from "glowyx-ui";
import { useState } from "react";

export default function PresetFieldSwitch() {
  const [fields, setFields] = useState<NonNullable<ThemeScopeProps["fields"]>>("filled");

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <SegmentedControl aria-label="Fields" value={fields} onValueChange={setFields} size="sm">
        <SegmentedControlItem value="outline">Outline</SegmentedControlItem>
        <SegmentedControlItem value="filled">Filled</SegmentedControlItem>
        <SegmentedControlItem value="underline">Underline</SegmentedControlItem>
        <SegmentedControlItem value="plain">Plain</SegmentedControlItem>
      </SegmentedControl>

      <ThemeScope fields={fields}>
        <Card className="bg-muted">
          <CardHeader>
            <CardTitle>Join the club</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue="Ben Okafor" autoComplete="off" />
            </Field>
            <Field invalid>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" defaultValue="ben@" autoComplete="off" />
              <FieldError match>Enter the whole address.</FieldError>
            </Field>
            <Button className="self-start">Join</Button>
          </CardContent>
        </Card>
      </ThemeScope>
    </div>
  );
}
