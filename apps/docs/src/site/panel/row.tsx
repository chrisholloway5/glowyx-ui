"use client";

import type { ReactNode } from "react";
import { WithBreaks } from "../with-breaks";
import { type Control, controlId, TEXT } from "./control.ts";

/** What each kind of control is drawn from. */
export interface ControlProps {
  control: Control;
  value: unknown;
  /** `undefined` leaves the prop out again. */
  onChange: (value: unknown) => void;
}

/** Whether the prop can be left out for good: nothing says what it is without. */
export const isOptional = ({ start, default: usual }: Control) =>
  start === undefined && usual === undefined;

/** The `id` of a control's name. */
export const nameId = ({ part, prop }: Control) => `${controlId(part, prop)}-name`;

export function Name({ control, id = nameId(control) }: { control: Control; id?: string }) {
  if (control.prop === TEXT) {
    return (
      <span id={id} className="text-code">
        Text
      </span>
    );
  }
  return (
    // Large text puts what stands beside a name under it, before the name breaks.
    <span id={id} className="wrap-break-word max-w-full font-mono text-code">
      <WithBreaks>{control.prop}</WithBreaks>
    </span>
  );
}

/** A control under its name. */
export function Row({
  control,
  aside,
  children,
}: {
  control: Control;
  /** At the end of the name's line. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Name control={control} />
        {aside}
      </div>
      {children}
    </div>
  );
}
