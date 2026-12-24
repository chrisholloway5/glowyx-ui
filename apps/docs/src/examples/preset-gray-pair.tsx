"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RadioGroup,
  RadioGroupItem,
  ThemeScope,
  type ThemeSettings,
  themeSettings,
} from "glowyx-ui";
import { useState } from "react";

const brands = ["cobalt", "emerald", "vermilion", "violet", "amber", "rose"] as const;

export default function PresetGrayPair() {
  const [gray, setGray] = useState<ThemeSettings["gray"]>("sand");
  const [brand, setBrand] = useState<ThemeSettings["brand"]>("emerald");
  return (
    <ThemeScope
      gray={gray}
      brand={brand}
      className="flex w-full max-w-md flex-col gap-5 rounded-lg border border-border p-5"
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            Kitchen garden <Badge variant="secondary">Open</Badge>
          </CardTitle>
          <CardDescription>Seeds, tools and a hand from Thursday on.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button>Come by</Button>
        </CardContent>
      </Card>
      <RadioGroup
        aria-label="Grey"
        value={gray}
        onValueChange={setGray}
        className="flex-row flex-wrap items-center"
      >
        <span className="w-20 text-muted-foreground text-sm">{gray}</span>
        {themeSettings.gray.map((name) => (
          <ThemeScope key={name} gray={name} className="rounded-full">
            <RadioGroupItem
              value={name}
              aria-label={name}
              className="size-7 border-input bg-input data-checked:border-muted-foreground data-checked:bg-muted-foreground"
            />
          </ThemeScope>
        ))}
      </RadioGroup>
      <RadioGroup
        aria-label="Main colour"
        value={brand}
        onValueChange={setBrand}
        className="flex-row flex-wrap items-center"
      >
        <span className="w-20 text-muted-foreground text-sm">{brand}</span>
        {brands.map((name) => (
          <ThemeScope key={name} brand={name}>
            <RadioGroupItem
              value={name}
              aria-label={name}
              className="size-7 border-primary bg-primary"
            />
          </ThemeScope>
        ))}
      </RadioGroup>
    </ThemeScope>
  );
}
