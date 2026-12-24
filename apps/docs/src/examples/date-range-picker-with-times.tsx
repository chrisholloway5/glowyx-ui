import {
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "glowyx-ui";

export default function DateRangePickerWithTimes() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-md">
      <FieldLabel>Maintenance</FieldLabel>
      <DateRangePicker
        granularity="minute"
        locale="en-GB"
        minuteStep={15}
        maxDays={3}
        defaultTimes={["22:00", "06:00"]}
        defaultValue={{ start: "2027-02-06T22:00", end: "2027-02-07T04:30" }}
      >
        <DateRangePickerField />
        <DateRangePickerContent />
      </DateRangePicker>
      <FieldDescription>In the time of the data centre, three days at most.</FieldDescription>
      <FieldError />
    </Field>
  );
}
