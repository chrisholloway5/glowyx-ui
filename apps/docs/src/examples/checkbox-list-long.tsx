import { CheckboxList, Field, FieldLabel } from "glowyx-ui";

const languages = [
  "Arabic",
  "Bengali",
  "Bulgarian",
  "Catalan",
  "Croatian",
  "Czech",
  "Danish",
  "Dutch",
  "English",
  "Estonian",
  "Finnish",
  "French",
  "German",
  "Greek",
  "Hebrew",
  "Hindi",
  "Hungarian",
  "Icelandic",
  "Italian",
  "Japanese",
  "Korean",
  "Norwegian",
  "Polish",
  "Portuguese",
  "Romanian",
  "Spanish",
  "Swedish",
  "Turkish",
  "Ukrainian",
  "Vietnamese",
];

export default function CheckboxListLong() {
  return (
    <Field name="languages" className="w-full max-w-md">
      <FieldLabel>Which languages do you translate from?</FieldLabel>
      <CheckboxList
        columns={2}
        limit={8}
        options={languages.map((name) => ({ value: name, label: name }))}
        defaultValue={["Danish", "Swedish"]}
        labels={{ search: "Search languages" }}
      />
    </Field>
  );
}
