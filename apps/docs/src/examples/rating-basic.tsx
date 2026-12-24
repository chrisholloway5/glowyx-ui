import { Field, FieldLabel, Rating } from "glowyx-ui";

export default function RatingBasic() {
  return (
    <Field name="rating">
      <FieldLabel>How do you like the kettle?</FieldLabel>
      <Rating defaultValue={4} />
    </Field>
  );
}
