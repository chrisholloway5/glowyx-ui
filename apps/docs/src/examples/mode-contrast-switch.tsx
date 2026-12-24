"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Link,
  SegmentedControl,
  SegmentedControlItem,
  ThemeScope,
} from "glowyx-ui";
import { useState } from "react";

const choices = [
  { value: "system", label: "Like my system" },
  { value: "normal", label: "Normal" },
  { value: "more", label: "More" },
] as const;

export default function ModeContrastSwitch() {
  const [contrast, setContrast] = useState<(typeof choices)[number]["value"]>("more");
  return (
    <ThemeScope contrast={contrast} className="flex w-full max-w-md flex-col gap-4">
      <SegmentedControl
        aria-label="Contrast"
        value={contrast}
        onValueChange={(value) => setContrast(value as typeof contrast)}
      >
        {choices.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <Card>
        <CardHeader>
          <CardTitle>
            Night train to Vienna <Badge variant="success">On time</Badge>
          </CardTitle>
          <CardDescription>Platform 4, coach 21. Boarding starts at 21:40.</CardDescription>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel>Name on the ticket</FieldLabel>
            <Input placeholder="As in your passport" />
          </Field>
        </CardContent>
        <CardFooter className="flex-wrap gap-3">
          <Button>Save</Button>
          <Button variant="secondary">Change seat</Button>
          <Button disabled>Cancel</Button>
          <Link href="#rules" variant="quiet">
            Rules
          </Link>
        </CardFooter>
      </Card>
    </ThemeScope>
  );
}
