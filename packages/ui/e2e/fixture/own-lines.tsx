// Lines that an app gives our parts with a class, for both-stylesheets.spec.ts.
import {
  Stack,
  TimePicker,
  TimePickerColumns,
  TimePickerContent,
  TimePickerTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const Case = ({ name, children }: { name: string; children: ReactNode }) => (
  <section data-testid={name} style={{ width: 400 }}>
    {children}
  </section>
);

function App() {
  return (
    <main>
      <Case name="words">
        <Stack direction="row" className="divide-x divide-border">
          <span>One</span>
          <span>Two</span>
        </Stack>
      </Case>
      <Case name="parts">
        <Stack direction="row" className="divide-x divide-border">
          <Stack>One</Stack>
          <Stack>Two</Stack>
        </Stack>
      </Case>
      {["columns", "columns-without-lines"].map((name) => (
        <TimePicker key={name} aria-label={name} defaultOpen>
          <TimePickerTrigger />
          <TimePickerContent data-testid={name}>
            <TimePickerColumns className={name === "columns" ? "" : "divide-x-0"} />
          </TimePickerContent>
        </TimePicker>
      ))}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
