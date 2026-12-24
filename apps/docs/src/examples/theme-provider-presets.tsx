"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  RadioGroup,
  RadioGroupItem,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
  ThemeProvider,
  ThemeScope,
  themeSettings,
  useTheme,
} from "glowyx-ui";

function Look() {
  const { resolvedMode, settings, setMode, setSettings, reset } = useTheme();
  const { brand, gray, night = "normal" } = settings;
  return (
    // Not needed when the provider goes round your whole app: it changes the page itself.
    <ThemeScope mode={resolvedMode} {...settings} className="w-full max-w-sm bg-transparent">
      <Card>
        <CardHeader>
          <CardTitle>Colours</CardTitle>
          <CardDescription>On this device only.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <RadioGroup
            aria-label="Main colour"
            value={brand ?? null}
            onValueChange={(value) => setSettings({ brand: value as typeof brand })}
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
          <RadioGroup
            aria-label="Grey"
            value={gray ?? null}
            onValueChange={(value) => setSettings({ gray: value as typeof gray })}
            className="grid grid-cols-6 justify-items-center gap-3"
          >
            {themeSettings.gray.map((name) => (
              <ThemeScope key={name} gray={name}>
                <RadioGroupItem
                  value={name}
                  aria-label={name}
                  className="size-8 border-input bg-secondary"
                />
              </ThemeScope>
            ))}
          </RadioGroup>
          <Field className="flex-row items-center justify-between gap-4">
            <FieldLabel>Dark mode</FieldLabel>
            <Switch
              checked={resolvedMode === "dark"}
              onCheckedChange={(on) => setMode(on ? "dark" : "light")}
            />
          </Field>
          <SegmentedControl
            aria-label="How dark"
            value={night}
            onValueChange={(value) => setSettings({ night: value as typeof night })}
            disabled={resolvedMode !== "dark"}
          >
            <SegmentedControlItem value="dim">Dim</SegmentedControlItem>
            <SegmentedControlItem value="normal">Dark</SegmentedControlItem>
            <SegmentedControlItem value="black">Black</SegmentedControlItem>
          </SegmentedControl>
        </CardContent>
        <CardFooter>
          <Button onClick={reset}>Back to the defaults</Button>
        </CardFooter>
      </Card>
    </ThemeScope>
  );
}

export default function ThemeProviderPresets() {
  return (
    <ThemeProvider
      applyTo="none"
      storageKey="example-colours"
      defaultSettings={{ brand: "teal", gray: "sand" }}
    >
      <Look />
    </ThemeProvider>
  );
}
