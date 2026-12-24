"use client";

import { cn } from "cn";
import { Field, FieldDescription, FieldError, FieldLabel, Input } from "glowyx-ui";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { swatchClass } from "./chosen";
import { canvasTells, isColor, paintedHex, readHex } from "./read-color";

const NO_COLOR = "That isn't a colour. Try #2351de, teal or oklch(0.6 0.2 30).";
const HIDDEN = "This browser hides what colour that is. Type it as a hex, such as #2351de.";

export interface ColorFieldProps {
  label: string;
  /** For a label in code type, or "sr-only" in a list that has a heading of its own. */
  labelClassName?: string;
  description?: ReactNode;
  /** The last good colour. */
  value: string;
  /** Called with every good colour, typed or picked, and never with a mistake. */
  onValueChange: (color: string) => void;
  /** `hex`: whatever is typed comes out as a hex. `css`: it comes out as typed, `var(--…)` too. */
  format: "hex" | "css";
}

/** A colour: the browser's own picker beside a field that takes any CSS colour. */
export function ColorField({
  label,
  labelClassName,
  description,
  value,
  onValueChange,
  format,
}: ColorFieldProps) {
  const picker = useRef<HTMLInputElement>(null);
  // What is being typed, for as long as `value` is the one that came of it: a colour from anywhere
  // else replaces it.
  const [draft, setDraft] = useState<{ text: string; value: string; wrong?: string }>();
  const typing = draft?.value === value ? draft : undefined;

  function type(text: string) {
    const known = isColor(text);
    const color = format === "hex" ? readHex(text) : known ? text.trim() : undefined;
    if (color !== undefined) {
      setDraft({ text, value: color });
      onValueChange(color);
      return;
    }
    const hidden = known && !/var\(/i.test(text) && !canvasTells();
    setDraft({ text, value, wrong: hidden ? HIDDEN : NO_COLOR });
  }

  // The picker knows only hexes. What a var() paints depends on the page, so it is asked again each
  // time the picker gets the focus.
  const tellPicker = useCallback(() => {
    if (picker.current)
      picker.current.value = (format === "hex" ? readHex(value) : paintedHex(value)) ?? "#808080";
  }, [format, value]);
  useEffect(tellPicker, [tellPicker]);

  return (
    <Field invalid={typing?.wrong !== undefined}>
      <FieldLabel className={labelClassName}>{label}</FieldLabel>
      <div className="flex gap-2">
        <span
          data-swatch=""
          className={cn(
            swatchClass,
            "relative size-10 shrink-0 rounded-md has-focus-visible:ring-[3px] has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
          )}
          style={{ backgroundColor: value }}
        >
          <input
            ref={picker}
            type="color"
            aria-label={`${label}, picker`}
            defaultValue={format === "hex" ? value : undefined}
            onFocus={tellPicker}
            onInput={(event) => type(event.currentTarget.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </span>
        <Input
          value={typing?.text ?? value}
          onValueChange={type}
          onBlur={() => {
            if (typing && !typing.wrong) setDraft(undefined);
          }}
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          className="font-mono"
        />
      </div>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError>{typing?.wrong}</FieldError>
    </Field>
  );
}
