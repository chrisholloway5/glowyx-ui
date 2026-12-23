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

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "plum", label: "Plum" },
];

export default function SelectBasic() {
  return (
    <Field className="w-full max-w-sm">
      <Select items={fruits}>
        <SelectFieldLabel>Fruit</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          {fruits.map((fruit) => (
            <SelectItem key={fruit.value} value={fruit.value}>
              {fruit.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>We ship it fresh.</FieldDescription>
    </Field>
  );
}
