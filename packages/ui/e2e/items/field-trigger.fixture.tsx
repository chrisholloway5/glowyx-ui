import {
  FieldTrigger,
  FieldTriggerValue,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Select,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const sizes = ["sm", "md", "lg"] as const;
const topics = ["Travel", "Food", "Music", "Film", "Gardening"];

/** Each size of the library's own select, and of ours beside it. */
function Sizes() {
  return sizes.map((size) => (
    <div key={size} style={{ display: "grid", gap: 8, width: 200, margin: 8 }}>
      <Select defaultValue="Travel">
        <SelectTrigger size={size} aria-label={`select ${size}`}>
          <SelectValue />
        </SelectTrigger>
      </Select>
      <FieldTrigger size={size} aria-label={`text ${size}`} showClear>
        <FieldTriggerValue>Travel</FieldTriggerValue>
      </FieldTrigger>
      <FieldTrigger size={size} aria-label={`chips ${size}`}>
        <FieldTriggerValue chips={topics} />
      </FieldTrigger>
    </div>
  ));
}

function Color() {
  const [color, setColor] = useState<string | null>("Amber");
  return (
    <div style={{ width: 240, margin: 16 }}>
      <Popover>
        <PopoverTrigger
          render={
            <FieldTrigger
              aria-label="Color"
              placeholder="Choose a color"
              showClear
              onClear={() => setColor(null)}
            >
              <FieldTriggerValue>{color}</FieldTriggerValue>
            </FieldTrigger>
          }
        />
        <PopoverContent style={{ width: "var(--anchor-width)" }}>
          <PopoverTitle>Colors</PopoverTitle>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Amounts, and what stands there while there is none. */
function Amounts() {
  return (
    <div style={{ width: 240, margin: 16 }}>
      <FieldTrigger aria-label="Sum" align="end">
        <FieldTriggerValue data-testid="sum">
          <span>12.00</span>
        </FieldTriggerValue>
      </FieldTrigger>
      <FieldTrigger aria-label="No sum" align="end" placeholder="0.00" />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div>
    <Color />
    <Sizes />
    <Amounts />
  </div>,
);
