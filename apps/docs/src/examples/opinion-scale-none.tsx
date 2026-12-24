import { Field, FieldLabel, OpinionScale } from "glowyx-ui";

export default function OpinionScaleNone() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>How good was the food in the canteen?</FieldLabel>
      <OpinionScale
        shape="circle"
        tone="sentiment"
        min={1}
        max={5}
        startLabel="Poor"
        endLabel="Excellent"
        allowNone
        noneLabel="I never eat there"
        clearable
      />
    </Field>
  );
}
