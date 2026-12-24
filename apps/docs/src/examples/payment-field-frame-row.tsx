"use client";

import {
  Field,
  FieldLabel,
  Input,
  PaymentFieldFrame,
  PaymentFieldRow,
  PaymentMark,
  useTokenStyles,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const fields = [
  { name: "Card number", example: "1234 1234 1234 1234", digits: 16 },
  { name: "Expiry date", example: "MM / YY", digits: 4 },
  { name: "Security code", example: "CVC", digits: 3 },
];

/** Stands in for a frame of your payment provider. Its script tells you of the same events. */
function ProviderFrame({
  name,
  example,
  onFocusChange,
  onLengthChange,
}: {
  name: string;
  example: string;
  onFocusChange: (focused: boolean) => void;
  onLengthChange: (digits: number) => void;
}) {
  const place = useRef<HTMLDivElement>(null);
  const styles = useTokenStyles();
  const [body, setBody] = useState<HTMLElement | null>(null);
  const tell = useRef({ onFocusChange, onLengthChange });
  useEffect(() => {
    tell.current = { onFocusChange, onLengthChange };
  });

  useEffect(() => {
    const frame = document.createElement("iframe");
    frame.title = name;
    frame.style.cssText = "display:block;width:100%;height:20px;border:0";
    frame.srcdoc = `<!doctype html><html lang="en"><title>${name}</title><style>body{margin:0}input{display:block;box-sizing:border-box;width:100%;height:20px;padding:0;border:0;outline:0;background:none;color:inherit;font:inherit}input::placeholder{color:var(--placeholder);opacity:1}</style><input aria-label="${name}" placeholder="${example}" inputmode="numeric" autocomplete="off">`;
    frame.addEventListener("load", () => {
      setBody(frame.contentDocument?.body ?? null);
      const input = frame.contentDocument?.querySelector("input");
      input?.addEventListener("focus", () => tell.current.onFocusChange(true));
      input?.addEventListener("blur", () => tell.current.onFocusChange(false));
      input?.addEventListener("input", () =>
        tell.current.onLengthChange(input.value.replace(/\D/g, "").length),
      );
    });
    place.current?.append(frame);
    return () => frame.remove();
  }, [name, example]);

  // Yours is a call such as `field.update({ style })`.
  useEffect(() => {
    if (!body || !styles) return;
    const { color, fontFamily, fontSize, placeholderColor } = styles;
    Object.assign(body.style, { color, fontFamily, fontSize });
    body.style.setProperty("--placeholder", placeholderColor);
  }, [body, styles]);

  return <div ref={place} />;
}

export default function PaymentFieldFrameRow() {
  const row = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [lengths, setLengths] = useState<Record<string, number>>({});
  const [left, setLeft] = useState<readonly string[]>([]);

  const focus = (index: number) =>
    row.current
      ?.querySelectorAll("iframe")
      [index]?.contentDocument?.querySelector("input")
      ?.focus();

  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <Field>
        <FieldLabel>Name on the card</FieldLabel>
        <Input autoComplete="cc-name" />
      </Field>
      <PaymentFieldRow ref={row} label="Card details" onLabelPress={() => focus(0)}>
        {fields.map(({ name, example, digits }, index) => {
          const length = lengths[name] ?? 0;
          const isShort = left.includes(name) && length > 0 && length < digits;
          return (
            <PaymentFieldFrame
              key={name}
              label={name}
              focused={focused === name}
              error={isShort && `${name}: some digits are missing.`}
              start={index === 0 && <PaymentMark kind="card" size="sm" />}
              onLabelPress={() => focus(index)}
            >
              <ProviderFrame
                name={name}
                example={example}
                onFocusChange={(has) => {
                  setFocused(has ? name : null);
                  setLeft((names) =>
                    has ? names.filter((other) => other !== name) : [...names, name],
                  );
                }}
                onLengthChange={(count) => setLengths((all) => ({ ...all, [name]: count }))}
              />
            </PaymentFieldFrame>
          );
        })}
      </PaymentFieldRow>
    </div>
  );
}
