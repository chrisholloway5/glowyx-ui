import { Field, FieldLabel, OpinionScale } from "glowyx-ui";

const points = [
  { value: 1, label: "Disagree strongly" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neither" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Agree strongly" },
];

export default function OpinionScaleAgree() {
  return (
    <Field className="w-full max-w-xl">
      <FieldLabel>My manager listens to me.</FieldLabel>
      <OpinionScale points={points} />
    </Field>
  );
}
