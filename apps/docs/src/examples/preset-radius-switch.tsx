"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  ThemeScope,
  themeSettings,
} from "glowyx-ui";
import { useState } from "react";

const styles = themeSettings.corners.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

export default function PresetRadiusSwitch() {
  const [corners, setCorners] = useState<(typeof styles)[number]["value"]>("square");

  return (
    <ThemeScope corners={corners} className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Look</CardTitle>
          <CardDescription>The card, its menu and all that is in it follow.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Select
            items={styles}
            value={corners}
            onValueChange={(value) => value && setCorners(value)}
          >
            <SelectTrigger aria-label="Corners">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {styles.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input aria-label="Name of the shop" defaultValue="Harbour Books" autoComplete="off" />
          <Label>
            <Switch defaultChecked /> Open on Sundays
          </Label>
          <Button className="self-start">Save</Button>
        </CardContent>
      </Card>
    </ThemeScope>
  );
}
