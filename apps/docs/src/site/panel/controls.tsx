"use client";

import { Input, Switch, Toggle, ToggleGroup } from "glowyx-ui";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { chipClass } from "../chosen";
import { LoadFailed } from "../load-failed";
import { type Control, controlId } from "./control.ts";
import { type ControlProps, isOptional, Name, nameId, Row } from "./row";

function SwitchControl({ control, value, onChange }: ControlProps) {
  return (
    <label className="flex min-h-8 cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <Name control={control} />
      <Switch
        id={controlId(control.part, control.prop)}
        aria-labelledby={nameId(control)}
        checked={value === true}
        onCheckedChange={onChange}
      />
    </label>
  );
}

/** Every value in view, one press each. */
function Chips({ control, value, onChange }: ControlProps) {
  const { options = [] } = control;
  return (
    <Row control={control}>
      <ToggleGroup
        id={controlId(control.part, control.prop)}
        aria-labelledby={nameId(control)}
        size="sm"
        value={value === undefined ? [] : [String(value)]}
        onValueChange={([chosen]) => {
          // Pressed again, the chosen one stays, unless the prop can do without.
          if (chosen !== undefined) onChange(options.find((option) => String(option) === chosen));
          else if (isOptional(control)) onChange(undefined);
        }}
        className="flex-wrap gap-1"
      >
        {options.map((option) => (
          <Toggle
            key={String(option)}
            value={String(option)}
            className={`${chipClass} h-7 rounded-md border px-2 font-mono font-normal text-code`}
          >
            {String(option)}
          </Toggle>
        ))}
      </ToggleGroup>
    </Row>
  );
}

function TextControl({ control, value, onChange }: ControlProps) {
  return (
    <Row control={control}>
      <Input
        id={controlId(control.part, control.prop)}
        aria-labelledby={nameId(control)}
        size="sm"
        value={typeof value === "string" ? value : ""}
        onValueChange={onChange}
        autoComplete="off"
        spellCheck={false}
      />
    </Row>
  );
}

/**
 * The rarer ones come in files of their own, for the pages that have them. One that couldn't be
 * fetched stays so until the page is loaded again.
 */
const late = (load: () => Promise<{ default: ComponentType<ControlProps> }>) =>
  dynamic<ControlProps>(() => load().catch(() => ({ default: Failed })));

const Failed = ({ control }: ControlProps) => (
  <Row control={control}>
    <LoadFailed what="control" />
  </Row>
);

const drawn: Readonly<Record<Control["kind"], ComponentType<ControlProps>>> = {
  switch: SwitchControl,
  chips: Chips,
  presets: Chips,
  text: TextControl,
  select: late(() => import("./select-control")),
  slider: late(() => import("./slider-control")),
  number: late(() => import("./number-control")),
  colors: late(() => import("./colors-control")),
};

export function ControlFor(props: ControlProps) {
  const Drawn = drawn[props.control.kind];
  return <Drawn {...props} />;
}
