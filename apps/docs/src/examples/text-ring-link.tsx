import { TextRing } from "glowyx-ui";
import { ArrowDown } from "lucide-react";

export default function TextRingLink() {
  return (
    <div className="flex w-full max-w-lg items-end justify-between gap-6">
      <div>
        <h3 className="font-semibold text-3xl tracking-tight sm:text-4xl">
          Bread from this street
        </h3>
        <p className="mt-3 text-muted-foreground">
          Baked from four in the morning, sold from seven until it is gone.
        </p>
      </div>
      <TextRing text="Our loaves" spin="scroll" size="sm" render={<a href="#our-loaves" />}>
        <ArrowDown aria-hidden="true" />
      </TextRing>
    </div>
  );
}
