import { TagGroup } from "glowyx-ui";

const languages = [
  "Danish",
  "Dutch",
  "English",
  "Finnish",
  "German",
  "Icelandic",
  "Norwegian",
  "Swedish",
];

export default function TagTooMany() {
  return (
    <TagGroup
      label="Languages"
      max={3}
      variant="outline"
      items={languages.map((language) => ({ value: language, label: language }))}
    />
  );
}
