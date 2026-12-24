import { CharacterCount, Field, FieldLabel, Textarea } from "glowyx-ui";

export default function CharacterCountWords() {
  return (
    <Field name="summary" className="w-full max-w-sm">
      <FieldLabel>Summary of your talk</FieldLabel>
      <Textarea
        rows={4}
        defaultValue="How a small library in a mountain village lends out tools, seeds and musical instruments."
      />
      <CharacterCount max={50} unit="words" />
    </Field>
  );
}
