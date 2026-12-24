import {
  Field,
  FieldDescription,
  FieldLabel,
  MonthPicker,
  MonthPickerContent,
  MonthPickerTrigger,
} from "glowyx-ui";

export default function MonthPickerRange() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Season</FieldLabel>
      <MonthPicker
        range
        names={["from", "to"]}
        locale="en-GB"
        defaultValue={{ start: "2027-03", end: "2027-08" }}
      >
        <MonthPickerTrigger />
        <MonthPickerContent />
      </MonthPicker>
      <FieldDescription>The boats are out of the water in the other months.</FieldDescription>
    </Field>
  );
}
