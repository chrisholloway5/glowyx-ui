import { CharacterCount, Field, FieldLabel, Input } from "glowyx-ui";

export default function CharacterCountThreshold() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field name="title">
        <FieldLabel>Title</FieldLabel>
        <Input defaultValue="Lemon tart with thyme" />
        <CharacterCount max={60} threshold={0.8} />
      </Field>
      <Field name="subtitle">
        <FieldLabel>Subtitle</FieldLabel>
        <Input defaultValue="Crisp, sour and ready in an hour" />
        <CharacterCount max={60} variant="bar" />
      </Field>
    </div>
  );
}
