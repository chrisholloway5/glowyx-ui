import {
  Field,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const items = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "carrot", label: "Carrot" },
  { value: "leek", label: "Leek" },
];

export default function SelectGroups() {
  return (
    <Field className="w-full max-w-sm">
      <Select items={items}>
        <SelectFieldLabel>Produce</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue placeholder="Pick something to order" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectGroupLabel>Fruit</SelectGroupLabel>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="pear">Pear</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectGroupLabel>Vegetables</SelectGroupLabel>
            <SelectItem value="carrot">Carrot</SelectItem>
            <SelectItem value="leek">Leek</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}
