"use client";

import {
  Button,
  SegmentedControl,
  SegmentedControlItem,
  ThemeIcon,
  type ThemeRevealOptions,
  useThemeReveal,
} from "glowyx-ui";
import { useState } from "react";

type Shape = NonNullable<ThemeRevealOptions["shape"]>;

export default function UseThemeRevealShapes() {
  const [shape, setShape] = useState<Shape>("wipe");
  const reveal = useThemeReveal({ shape });
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl aria-label="Shape" value={shape} onValueChange={setShape}>
        <SegmentedControlItem value="circle">Circle</SegmentedControlItem>
        <SegmentedControlItem value="wipe">Wipe</SegmentedControlItem>
        <SegmentedControlItem value="fade">Fade</SegmentedControlItem>
      </SegmentedControl>
      <Button
        onClick={(event) =>
          reveal(() => document.documentElement.classList.toggle("dark"), event.currentTarget)
        }
      >
        <ThemeIcon shows="next" />
        Change the theme
      </Button>
    </div>
  );
}
