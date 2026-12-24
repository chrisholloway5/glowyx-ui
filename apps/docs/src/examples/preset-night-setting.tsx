"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
  ThemeScope,
  type ThemeSettings,
} from "glowyx-ui";
import { useState } from "react";

export default function PresetNightSetting() {
  const [dark, setDark] = useState(true);
  const [night, setNight] = useState<ThemeSettings["night"]>("dim");
  return (
    <ThemeScope
      mode={dark ? "dark" : "light"}
      night={night}
      className="w-full max-w-sm rounded-xl border border-border p-2 sm:p-5"
    >
      <Card>
        <CardHeader>
          <CardTitle>Display</CardTitle>
          <CardDescription>
            {dark ? "How dark the dark mode is." : "Light, so there is no more to choose."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field className="flex-row items-center justify-between gap-4">
            <FieldLabel>Dark mode</FieldLabel>
            <Switch checked={dark} onCheckedChange={setDark} />
          </Field>
          <SegmentedControl
            aria-label="How dark"
            value={night}
            onValueChange={setNight}
            disabled={!dark}
          >
            <SegmentedControlItem value="dim">Dim</SegmentedControlItem>
            <SegmentedControlItem value="normal">Dark</SegmentedControlItem>
            <SegmentedControlItem value="black">Black</SegmentedControlItem>
          </SegmentedControl>
        </CardContent>
      </Card>
    </ThemeScope>
  );
}
