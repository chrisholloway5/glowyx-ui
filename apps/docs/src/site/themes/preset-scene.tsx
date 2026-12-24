"use client";

import { cn } from "cn";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Switch,
} from "glowyx-ui";
import { useId } from "react";

/** The ring that a field has while it is focused, in the words that the focus presets look for. */
const drawnFocus =
  "data-focused:border-ring data-focused:ring-(length:--glowyx-ring-width,3px) data-focused:ring-ring";

/**
 * A small form that wears a preset's class. The same form for each class of a preset, so that what
 * differs is the class. `still`, on a card, it can only be looked at. `focused` draws its field as it
 * is while somebody types in it: a preset for the focus shows nothing otherwise.
 */
export function PresetScene({
  name,
  darkOnly = false,
  still = false,
  focused = false,
  className,
}: {
  name: string;
  darkOnly?: boolean;
  still?: boolean;
  focused?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      className={cn(
        "min-w-0 bg-background text-foreground forced-color-adjust-none",
        darkOnly && "dark",
        name,
        className,
      )}
      {...(still
        ? { inert: true, "aria-hidden": true }
        : { role: "group", "aria-label": `A form with the class ${name}` })}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            Delivery <Badge variant="secondary">Draft</Badge>
          </CardTitle>
          {still ? null : <CardDescription>Goes out on Thursday.</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field>
            <FieldLabel>Street</FieldLabel>
            <Input
              defaultValue="14 Quay Road"
              autoComplete="off"
              {...(focused ? { "data-focused": "", className: drawnFocus } : {})}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-2">
              <Button size="sm">Save</Button>
              <Button size="sm" variant="outline">
                Cancel
              </Button>
            </span>
            {still ? null : (
              <span className="flex items-center gap-2 text-sm">
                <Switch id={id} defaultChecked />
                <label htmlFor={id}>Gift</label>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
