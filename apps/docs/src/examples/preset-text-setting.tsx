"use client";

import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Slider,
  SliderLabel,
  SliderMarks,
  ThemeScope,
} from "glowyx-ui";
import { useState } from "react";

const sizes = ["small", "normal", "large", "largest"] as const;
const names = ["Small", "Normal", "Large", "Largest"];

export default function PresetTextSetting() {
  const [size, setSize] = useState(2);

  return (
    <div className="flex w-full max-w-md flex-col gap-10">
      <Slider
        value={size}
        onValueChange={setSize}
        max={3}
        getAriaValueText={(_, at) => names[at] ?? ""}
      >
        <SliderLabel>Text size</SliderLabel>
        <SliderMarks values="steps" labels={names} />
      </Slider>

      <ThemeScope text={sizes[size]}>
        <Card>
          <CardHeader>
            <CardTitle>The night train to Vienna</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              It leaves at 21:40 from platform 7. Breakfast comes to your compartment half an hour
              before we arrive.
            </p>
          </CardContent>
          <CardFooter>
            <Button>Book a bed</Button>
          </CardFooter>
        </Card>
      </ThemeScope>
    </div>
  );
}
