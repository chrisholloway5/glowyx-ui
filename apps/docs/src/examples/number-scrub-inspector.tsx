import { FieldVariantProvider, NumberFieldCompact } from "glowyx-ui";
import { BlendIcon, RotateCwIcon } from "lucide-react";

export default function NumberScrubInspector() {
  return (
    <FieldVariantProvider variant="soft">
      <fieldset className="grid w-full max-w-60 grid-cols-2 gap-2">
        <legend className="mb-2 font-medium text-sm">Frame</legend>
        <NumberFieldCompact label="Width" handle="W" unit="px" defaultValue={320} min={0} />
        <NumberFieldCompact label="Height" handle="H" unit="px" defaultValue={180} min={0} />
        <NumberFieldCompact label="Rotation" handle={<RotateCwIcon />} unit="°" defaultValue={0} />
        <NumberFieldCompact
          label="Opacity"
          handle={<BlendIcon />}
          unit="%"
          defaultValue={100}
          min={0}
          max={100}
        />
      </fieldset>
    </FieldVariantProvider>
  );
}
