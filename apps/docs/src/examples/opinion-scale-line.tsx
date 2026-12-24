import { Field, FieldLabel, OpinionScale } from "glowyx-ui";

export default function OpinionScaleLine() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>How was the pace of the course?</FieldLabel>
      <OpinionScale
        shape="line"
        min={1}
        max={7}
        defaultValue={5}
        startLabel="Too slow"
        centerLabel="Just right"
        endLabel="Too fast"
      />
    </Field>
  );
}
