"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

export default function PresetMotionSwitch() {
  const [motion, setMotion] = useState<NonNullable<ThemeScopeProps["motion"]>>("springy");

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <SegmentedControl aria-label="Motion" value={motion} onValueChange={setMotion} size="sm">
        <SegmentedControlItem value="none">None</SegmentedControlItem>
        <SegmentedControlItem value="calm">Calm</SegmentedControlItem>
        <SegmentedControlItem value="normal">Normal</SegmentedControlItem>
        <SegmentedControlItem value="quick">Quick</SegmentedControlItem>
        <SegmentedControlItem value="springy">Springy</SegmentedControlItem>
      </SegmentedControl>

      <ThemeScope motion={motion} className="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger render={<Button />}>Empty the bin</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Empty the bin?</DialogTitle>
              <DialogDescription>Twelve files are gone for good after that.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Keep them</DialogClose>
              <DialogClose render={<Button variant="destructive" />}>Empty it</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Menu>
          <MenuTrigger render={<Button variant="outline" />}>More</MenuTrigger>
          <MenuContent>
            <MenuItem>Restore all</MenuItem>
            <MenuItem>Sort by date</MenuItem>
          </MenuContent>
        </Menu>
      </ThemeScope>
    </div>
  );
}
