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
  Switch,
  ThemeProvider,
  ThemeScope,
  useTheme,
} from "glowyx-ui";

function Appearance() {
  const { mode, resolvedMode, settings, setMode, setSettings, reset } = useTheme();
  return (
    // Not needed when the provider goes round your whole app: it changes the page itself.
    <ThemeScope mode={resolvedMode} {...settings} className="w-full max-w-sm bg-transparent">
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>On this device only.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field className="flex-row items-center justify-between gap-4">
            <FieldLabel>Same as the device</FieldLabel>
            <Switch
              checked={mode === "system"}
              onCheckedChange={(on) => setMode(on ? "system" : (resolvedMode ?? "light"))}
            />
          </Field>
          <Field className="flex-row items-center justify-between gap-4">
            <FieldLabel>Dark mode</FieldLabel>
            <Switch
              checked={resolvedMode === "dark"}
              onCheckedChange={(on) => setMode(on ? "dark" : "light")}
            />
          </Field>
          <Field className="flex-row items-center justify-between gap-4">
            <FieldLabel>Wireframe</FieldLabel>
            <Switch
              checked={settings.wireframe === true}
              onCheckedChange={(wireframe) => setSettings({ wireframe })}
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button variant="outline" onClick={reset}>
            Back to the defaults
          </Button>
        </CardFooter>
      </Card>
    </ThemeScope>
  );
}

export default function ThemeProviderSettings() {
  return (
    <ThemeProvider applyTo="none" storageKey="example-appearance">
      <Appearance />
    </ThemeProvider>
  );
}
