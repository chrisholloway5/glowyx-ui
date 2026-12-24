"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Label,
  Link,
  SegmentedControl,
  SegmentedControlItem,
  ThemeScope,
  type ThemeScopeProps,
} from "glowyx-ui";
import { useState } from "react";

export default function PresetFocusSwitch() {
  const [focus, setFocus] = useState<NonNullable<ThemeScopeProps["focus"]>>("double");

  return (
    <ThemeScope focus={focus} className="flex w-full max-w-md flex-col gap-5">
      <SegmentedControl aria-label="Focus style" value={focus} onValueChange={setFocus} size="sm">
        <SegmentedControlItem value="ring">Ring</SegmentedControlItem>
        <SegmentedControlItem value="double">Double</SegmentedControlItem>
        <SegmentedControlItem value="block">Block</SegmentedControlItem>
        <SegmentedControlItem value="inset">Inset</SegmentedControlItem>
        <SegmentedControlItem value="glow">Glow</SegmentedControlItem>
      </SegmentedControl>

      <Card>
        <CardHeader>
          <CardTitle>Press Tab to go through it</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" autoComplete="off" />
          </Field>
          <Label>
            <Checkbox /> Send me the news
          </Label>
          <p className="text-sm">
            We keep it to ourselves. <Link href="#privacy">Read how</Link>
          </p>
          <div className="flex flex-wrap gap-3">
            <Button>Join</Button>
            <Button variant="outline">Not now</Button>
          </div>
        </CardContent>
      </Card>
    </ThemeScope>
  );
}
