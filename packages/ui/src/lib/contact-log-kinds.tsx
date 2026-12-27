"use client";

import { cn } from "cn";
import type { ReactNode, RefObject } from "react";

const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

export interface ContactLogKindsProps {
  title: string;
  kinds: readonly { id: string; label: string; icon?: ReactNode | undefined }[];
  value: string | undefined;
  /** The name of the radio group, one to each form. */
  name: string;
  /** Gets the radio that is chosen. */
  chosenRef: RefObject<HTMLInputElement | null>;
  onChange: (kind: string) => void;
}

/** The kind of a contact in a Contact Log, as radios. */
export function ContactLogKinds({
  title,
  kinds,
  value,
  name,
  chosenRef,
  onChange,
}: ContactLogKindsProps) {
  return (
    <fieldset data-slot="contact-log-kinds" className="flex min-w-0 flex-wrap gap-2">
      <legend data-slot="contact-log-legend" className="mb-1 font-medium">
        {title}
      </legend>
      {kinds.map((one) => (
        <label
          data-slot="contact-log-choice"
          key={one.id}
          className={cn(
            "flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1",
            one.id === value ? "border-2 border-primary bg-primary/10" : "border-border",
          )}
        >
          <input
            data-slot="contact-log-radio"
            ref={one.id === value ? (chosenRef as RefObject<HTMLInputElement>) : undefined}
            type="radio"
            name={name}
            value={one.id}
            checked={one.id === value}
            onChange={() => onChange(one.id)}
            className={ring}
          />
          {one.icon && (
            <span data-slot="contact-log-text" aria-hidden="true" className="[&>svg]:size-4">
              {one.icon}
            </span>
          )}
          <span data-slot="contact-log-text" className="min-w-0 wrap-anywhere">
            {one.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
