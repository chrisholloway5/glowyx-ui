"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Progress,
  ProgressLabel,
  ProgressValue,
  Switch,
} from "glowyx-ui";
import { type CSSProperties, useId } from "react";

/** A variable's name without its dashes, its value by day, and by night where that differs. */
export type ValueRow = readonly [name: string, light: string, dark?: string];

export const valuesOf = (rows: readonly ValueRow[], mode: "light" | "dark"): CSSProperties =>
  Object.fromEntries(
    rows.map(([name, light, dark = light]) => [`--${name}`, mode === "dark" ? dark : light]),
  );

const bars = ["h-2/5", "h-3/5", "h-1/2", "h-4/5", "h-full"];

function Scene({ mode, rows }: { mode: "light" | "dark"; rows: readonly ValueRow[] }) {
  const id = useId();
  const title = mode === "dark" ? "Dark" : "Light";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls
    <div
      role="group"
      aria-label={title}
      className={`${mode === "dark" ? "dark " : ""}@container flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-background p-5 text-foreground forced-color-adjust-none sm:p-6 [.wireframe_&]:grayscale`}
      style={{ ...valuesOf(rows, mode), colorScheme: mode }}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="me-auto flex min-w-0 flex-col">
          <p className="font-bold text-xl tracking-tight">Harbour bakery</p>
          <p className="text-muted-foreground text-sm">Orders for Thursday morning</p>
        </div>
        <Button size="sm" variant="outline">
          Print list
        </Button>
        <Button size="sm">New order</Button>
      </div>
      <div className="grid gap-5 @md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Loaves this week</CardDescription>
            <CardTitle className="flex items-center gap-2 text-3xl tabular-nums">
              1,284 <Badge variant="success">+12%</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div aria-hidden="true" className="flex h-28 items-end gap-2">
              {bars.map((height, at) => (
                <span
                  key={height}
                  className={`flex-1 rounded-t-[calc(var(--radius)*0.4)] ${height}`}
                  style={{ background: `var(--chart-${at + 1})` }}
                />
              ))}
            </div>
            <Progress value={61}>
              <ProgressLabel>Baked</ProgressLabel>
              <ProgressValue />
            </Progress>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Rye, sliced</CardTitle>
            <CardDescription>Collected at the back door.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue="Ada Moreau" autoComplete="off" />
            </Field>
            <div className="flex flex-col gap-3 text-sm">
              <span className="flex items-center gap-3">
                <Switch id={`${id}remind`} defaultChecked />
                <label htmlFor={`${id}remind`}>Remind me at six</label>
              </span>
              <span className="flex items-center gap-3">
                <Checkbox id={`${id}paid`} defaultChecked />
                <label htmlFor={`${id}paid`}>Paid already</label>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>New</Badge>
              <Badge variant="secondary">Pickup</Badge>
              <Badge variant="warning">Low flour</Badge>
              <Badge variant="error">Late</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
      <p className="rounded-lg bg-accent px-4 py-3 text-accent-foreground text-sm">
        The oven is free from half past four.{" "}
        <span className="font-semibold underline underline-offset-4">Plan a second batch</span>
      </p>
    </div>
  );
}

/** A theme on real components, by day and by night, whatever the page around it wears. */
export function ThemeShow({ rows }: { rows: readonly ValueRow[] }) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Scene mode="light" rows={rows} />
      <Scene mode="dark" rows={rows} />
    </div>
  );
}
