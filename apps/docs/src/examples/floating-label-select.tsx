import {
  FloatingField,
  NativeSelect,
  NativeSelectOption,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "glowyx-ui";

const rooms = [
  { value: "garden", label: "Garden room" },
  { value: "tower", label: "Tower room" },
  { value: "attic", label: "Attic" },
];

export default function FloatingLabelSelect() {
  return (
    <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
      <FloatingField name="room" label="Room">
        <Select items={rooms}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a room" />
          </SelectTrigger>
          <SelectContent>
            {rooms.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FloatingField>
      <FloatingField name="nights" label="Nights">
        <NativeSelect placeholder="Choose">
          <NativeSelectOption value="1">1 night</NativeSelectOption>
          <NativeSelectOption value="2">2 nights</NativeSelectOption>
          <NativeSelectOption value="3">3 nights</NativeSelectOption>
        </NativeSelect>
      </FloatingField>
      <FloatingField name="wishes" label="Anything else?" className="sm:col-span-2">
        <Textarea />
      </FloatingField>
    </div>
  );
}
