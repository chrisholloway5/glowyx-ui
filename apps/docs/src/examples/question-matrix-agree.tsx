import { Fieldset, FieldsetLegend, QuestionMatrix } from "glowyx-ui";

const statements = [
  { value: "goals", label: "I know what is expected of me" },
  { value: "tools", label: "I have the tools I need to do my work well" },
  { value: "time", label: "I can finish my work in the hours I have" },
  { value: "say", label: "My opinion counts when we decide something" },
  { value: "learn", label: "I learned something new in the last six months" },
  { value: "praise", label: "Good work is noticed" },
  { value: "help", label: "I know whom to ask when I am stuck" },
  { value: "stay", label: "I would like to be here in two years" },
];
const scale = [
  { value: "1", label: "Strongly disagree" },
  { value: "2", label: "Disagree" },
  { value: "3", label: "Neither" },
  { value: "4", label: "Agree" },
  { value: "5", label: "Strongly agree" },
];

export default function QuestionMatrixAgree() {
  return (
    <Fieldset className="w-full max-w-3xl">
      <FieldsetLegend>How much do you agree?</FieldsetLegend>
      <QuestionMatrix
        rows={statements}
        columns={scale}
        name="work"
        defaultValue={{ goals: "4", tools: "2" }}
      />
    </Fieldset>
  );
}
