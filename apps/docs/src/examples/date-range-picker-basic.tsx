import {
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "glowyx-ui";

export default function DateRangePickerBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Your stay</FieldLabel>
      <DateRangePicker
        names={["from", "to"]}
        locale="en-GB"
        min="2027-03-01"
        max="2027-10-31"
        minDays={3}
        defaultValue={{ start: "2027-03-18", end: "2027-03-23" }}
      >
        <DateRangePickerField showLength />
        <DateRangePickerContent />
      </DateRangePicker>
      <FieldDescription>From March to October, two nights at least.</FieldDescription>
      <FieldError />
    </Field>
  );
}
