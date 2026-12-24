"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Progress,
  ProgressLabel,
  RadioGroup,
  RadioGroupItem,
  ThemeScope,
  type ThemeSettings,
  themeSettings,
} from "glowyx-ui";
import { useState } from "react";

export default function PresetBrandSetting() {
  const [brand, setBrand] = useState<ThemeSettings["brand"]>("teal");
  return (
    <ThemeScope brand={brand} className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Main colour</CardTitle>
          <CardDescription>
            Now it is <strong>{brand}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <RadioGroup
            aria-label="Main colour"
            value={brand}
            onValueChange={setBrand}
            className="grid grid-cols-6 justify-items-center gap-3"
          >
            {themeSettings.brand.map((name) => (
              // Each swatch wears its own class, so it shows its colour by day and by night.
              <ThemeScope key={name} brand={name}>
                <RadioGroupItem
                  value={name}
                  aria-label={name}
                  className="size-8 border-primary bg-primary"
                />
              </ThemeScope>
            ))}
          </RadioGroup>
          <Progress value={64}>
            <ProgressLabel>Storage used</ProgressLabel>
          </Progress>
        </CardContent>
        <CardFooter>
          <Button>Save</Button>
        </CardFooter>
      </Card>
    </ThemeScope>
  );
}
