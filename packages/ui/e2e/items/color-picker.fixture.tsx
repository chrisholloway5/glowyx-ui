// Pickers in an app without Tailwind, for color-picker.spec.ts.
import {
  Button,
  ColorField,
  ColorPicker,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Inline({ dir }: { dir: "ltr" | "rtl" }) {
  const [value, setValue] = useState<string | null>("#ff0000");
  const [saved, setSaved] = useState<string[]>([]);
  return (
    <section dir={dir}>
      <ColorPicker
        aria-label={dir}
        value={value}
        onValueChange={setValue}
        onValueCommitted={(value) => setSaved((saved) => [...saved, value ?? "none"])}
      />
      <output aria-label={`${dir} saved`}>{saved.join(" ")}</output>
    </section>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <ColorField aria-label="Accent" defaultValue="#1d4ed8" />
    <Dialog>
      <DialogTrigger render={<Button />}>Edit</DialogTrigger>
      <DialogContent>
        <DialogTitle>Label</DialogTitle>
        <ColorField aria-label="Label colour" defaultValue="#1d4ed8" />
      </DialogContent>
    </Dialog>
    <Inline dir="ltr" />
    <Inline dir="rtl" />
    {/* Something to scroll to. */}
    <div style={{ height: 900 }} />
  </main>,
);
