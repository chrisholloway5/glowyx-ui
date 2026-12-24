"use client";

import { Button, PaymentFieldFrame, useTokenStyles } from "glowyx-ui";
import { useRef, useState } from "react";

export default function PaymentFieldFrameTheme() {
  const [dark, setDark] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // Without an element it reads the page's own colours.
  const styles = useTokenStyles(card);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <div
        ref={card}
        className={`${dark ? "dark " : ""}flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground`}
      >
        <PaymentFieldFrame label="Card number">
          {/* Stands in for your provider's frame, which takes such values in its style options. */}
          <span
            className="block"
            style={{
              color: styles?.color,
              fontFamily: styles?.fontFamily,
              fontSize: styles?.fontSize,
            }}
          >
            4242 4242 4242 4242
          </span>
        </PaymentFieldFrame>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
          {(["color", "placeholderColor", "errorColor", "fontSize"] as const).map((name) => (
            <div key={name} className="contents">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-mono">{styles?.[name] ?? "…"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Button variant="outline" size="sm" onClick={() => setDark(!dark)}>
        {dark ? "Make it light" : "Make it dark"}
      </Button>
    </div>
  );
}
