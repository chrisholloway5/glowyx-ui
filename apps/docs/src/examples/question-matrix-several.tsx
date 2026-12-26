import { Fieldset, FieldsetLegend, QuestionMatrix } from "glowyx-ui";

const tasks = [
  { value: "read", label: "Read the news" },
  { value: "pay", label: "Pay a bill" },
  { value: "book", label: "Book a trip", description: "Trains, flights and hotels" },
  { value: "film", label: "Watch a film" },
];
const devices = [
  { value: "phone", label: "Phone" },
  { value: "tablet", label: "Tablet" },
  { value: "computer", label: "Computer" },
];

export default function QuestionMatrixSeveral() {
  return (
    <Fieldset className="w-full max-w-2xl">
      <FieldsetLegend>What do you use for each of these?</FieldsetLegend>
      <QuestionMatrix
        type="checkbox"
        rows={tasks}
        columns={devices}
        notApplicable={{ label: "I don't do this" }}
        defaultValue={{ read: ["phone", "tablet"], pay: ["computer"] }}
      />
    </Fieldset>
  );
}
