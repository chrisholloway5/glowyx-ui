import { ChoiceChip, ChoiceChips, Field, FieldLabel } from "glowyx-ui";

const topics = [
  "Architecture",
  "Astronomy",
  "Baking",
  "Birds",
  "Chess",
  "Cinema",
  "Cycling",
  "Drawing",
  "Economics",
  "Gardening",
  "History",
  "Jazz",
  "Languages",
  "Maps",
  "Medicine",
  "Mountains",
  "Painting",
  "Philosophy",
  "Photography",
  "Physics",
  "Poetry",
  "Pottery",
  "Rivers",
  "Sailing",
  "Theatre",
  "Trains",
  "Typography",
  "Volcanoes",
  "Weaving",
  "Woodwork",
];

export default function ChoiceChipsMore() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>What would you like to read about?</FieldLabel>
      <ChoiceChips multiple overflow="more" limit={8} defaultValue={["Birds", "Maps"]}>
        {topics.map((topic) => (
          <ChoiceChip key={topic} value={topic}>
            {topic}
          </ChoiceChip>
        ))}
      </ChoiceChips>
    </Field>
  );
}
