import {
  Field,
  FieldDescription,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const days = [
  { value: "mon", label: "Monday" },
  { value: "tue", label: "Tuesday" },
  { value: "wed", label: "Wednesday" },
  { value: "thu", label: "Thursday" },
  { value: "fri", label: "Friday" },
];

export default function SelectMultiple() {
  return (
    <Field className="w-full max-w-sm">
      <Select items={days} multiple name="days" defaultValue={["mon", "thu"]}>
        <SelectFieldLabel>Delivery days</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue placeholder="Pick one or more days" />
        </SelectTrigger>
        <SelectContent>
          {days.map((day) => (
            <SelectItem key={day.value} value={day.value}>
              {day.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>We deliver before noon.</FieldDescription>
    </Field>
  );
}
