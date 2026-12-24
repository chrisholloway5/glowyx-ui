"use client";

import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SegmentedControl,
  SegmentedControlItem,
  ThemeScope,
  type ThemeScopeProps,
} from "glowyx-ui";
import { useState } from "react";

export default function PresetShadowSwitch() {
  const [depth, setDepth] = useState<NonNullable<ThemeScopeProps["depth"]>>("soft");

  return (
    <div className="flex w-full max-w-md flex-col gap-8">
      <SegmentedControl aria-label="Depth" value={depth} onValueChange={setDepth} size="sm">
        <SegmentedControlItem value="flat">Flat</SegmentedControlItem>
        <SegmentedControlItem value="line">Line</SegmentedControlItem>
        <SegmentedControlItem value="quiet">Quiet</SegmentedControlItem>
        <SegmentedControlItem value="soft">Soft</SegmentedControlItem>
        <SegmentedControlItem value="deep">Deep</SegmentedControlItem>
        <SegmentedControlItem value="hard">Hard</SegmentedControlItem>
      </SegmentedControl>

      <ThemeScope depth={depth}>
        <Card>
          <CardHeader>
            <CardTitle>Invite somebody</CardTitle>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" placeholder="ana@example.com" autoComplete="off" />
            </Field>
          </CardContent>
          <CardFooter className="gap-3">
            <Button>Send</Button>
            <Menu>
              <MenuTrigger render={<Button variant="outline" />}>Role</MenuTrigger>
              <MenuContent>
                <MenuItem>May read</MenuItem>
                <MenuItem>May write</MenuItem>
              </MenuContent>
            </Menu>
          </CardFooter>
        </Card>
      </ThemeScope>
    </div>
  );
}
