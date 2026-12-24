import {
  DateWheel,
  Drawer,
  DrawerContent,
  DrawerTitle,
  TimeWheel,
  WheelPicker,
  WheelPickerColumn,
} from "glowyx-ui";
import { useState } from "react";

const letters = ["A", "B", "C", "D", "E", "F", "G", "H"].map((label) => ({ value: label, label }));

/** On a page that is long enough to scroll, with what each wheel has told. */
export function OnAPage() {
  const [told, setTold] = useState<string[]>([]);
  const tell = (value: string) => setTold((told) => [...told, value]);
  return (
    <main style={{ height: 3000, padding: 24 }}>
      <WheelPicker aria-label="Letters">
        <WheelPickerColumn
          aria-label="Letter"
          items={letters}
          defaultValue="A"
          onValueChange={tell}
        />
        <WheelPickerColumn
          aria-label="Round"
          items={letters}
          defaultValue="H"
          loop
          onValueChange={tell}
        />
      </WheelPicker>
      <DateWheel
        aria-label="Day"
        locale="en-GB"
        defaultValue="2026-01-31"
        max="2027-12-31"
        onValueChange={tell}
      />
      <output>{told.join(" ")}</output>
    </main>
  );
}

export function FromAServer() {
  return <TimeWheel aria-label="Alarm" locale="en-GB" defaultValue="17:42" />;
}

export function Hidden() {
  const [isOpen, setOpen] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div hidden={!isOpen}>
        <TimeWheel aria-label="Alarm" locale="en-GB" defaultValue="17:42" />
      </div>
    </main>
  );
}

export function InADrawer() {
  return (
    <Drawer defaultOpen side="bottom">
      <DrawerContent>
        <DrawerTitle>Alarm</DrawerTitle>
        <WheelPicker aria-label="Letters">
          <WheelPickerColumn aria-label="Letter" items={letters} defaultValue="A" />
        </WheelPicker>
      </DrawerContent>
    </Drawer>
  );
}
