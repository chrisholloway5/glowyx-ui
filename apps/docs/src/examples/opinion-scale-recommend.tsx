import { Field, FieldLabel, OpinionScale } from "glowyx-ui";

export default function OpinionScaleRecommend() {
  return (
    <Field className="w-full max-w-lg">
      <FieldLabel>How likely are you to recommend us to a friend?</FieldLabel>
      <OpinionScale startLabel="Not likely at all" endLabel="Very likely" />
    </Field>
  );
}
