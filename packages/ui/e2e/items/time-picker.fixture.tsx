import { TimePicker, TimePickerContent, TimePickerField, TimePickerTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 20, padding: 20, width: 280, minHeight: 2000 }}>
    <TimePicker locale="en-GB" defaultValue="14:30">
      <TimePickerField aria-label="Pick-up" />
      <TimePickerContent />
    </TimePicker>
    <TimePicker locale="en-GB" step={1} defaultValue="06:42">
      <TimePickerTrigger aria-label="Alarm" />
      <TimePickerContent />
    </TimePicker>
    <TimePicker locale="en-US" step={5} defaultValue="06:40">
      <TimePickerTrigger aria-label="Medicine" />
      <TimePickerContent />
    </TimePicker>
  </div>,
);
