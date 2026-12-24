"use client";

import {
  AddToCartButton,
  Fieldset,
  FieldsetLegend,
  InlineMessage,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useRef, useState } from "react";

const sizes = ["S", "M", "L", "XL"];

export default function AddToCartButtonMissingSize() {
  const [size, setSize] = useState<string[]>([]);
  const [asked, setAsked] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-5">
      <Fieldset>
        <FieldsetLegend>Size</FieldsetLegend>
        <ToggleGroup
          ref={picker}
          aria-label="Size"
          variant="outline"
          value={size}
          onValueChange={setSize}
        >
          {sizes.map((name) => (
            <Toggle key={name} value={name}>
              {name}
            </Toggle>
          ))}
        </ToggleGroup>
        <InlineMessage live="polite" tone="error">
          {asked && size.length === 0 ? "Choose a size." : null}
        </InlineMessage>
      </Fieldset>
      <AddToCartButton
        fullWidth
        itemName="Linen shirt"
        availability={size.length > 0 ? "available" : "choose"}
        labels={{ choose: "Choose a size" }}
        onUnavailablePress={() => {
          setAsked(true);
          picker.current?.querySelector("button")?.focus();
        }}
        onAdd={() => new Promise((resolve) => setTimeout(resolve, 800))}
      />
    </div>
  );
}
