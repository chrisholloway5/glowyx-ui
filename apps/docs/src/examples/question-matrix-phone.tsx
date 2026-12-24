import { Fieldset, FieldsetLegend, QuestionMatrix } from "glowyx-ui";

const statements = [
  { value: "find", label: "I found what I was looking for" },
  { value: "easy", label: "It was easy to order" },
];
const scale = [
  { value: "no", label: "Disagree" },
  { value: "so", label: "Neither" },
  { value: "yes", label: "Agree" },
];

export default function QuestionMatrixPhone() {
  return (
    <Fieldset className="w-full max-w-80">
      <FieldsetLegend>How did it go?</FieldsetLegend>
      <QuestionMatrix rows={statements} columns={scale} defaultValue={{ find: "yes" }} />
    </Fieldset>
  );
}
