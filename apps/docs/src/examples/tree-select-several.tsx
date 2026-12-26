import {
  Field,
  FieldDescription,
  FieldLabel,
  TreeSelect,
  TreeSelectContent,
  TreeSelectTrigger,
} from "glowyx-ui";

const staff = [
  {
    value: "care",
    label: "Care",
    children: [
      { value: "ward-1", label: "Ward 1" },
      { value: "ward-2", label: "Ward 2" },
      { value: "night", label: "Night shift" },
    ],
  },
  {
    value: "kitchen",
    label: "Kitchen",
    children: [
      { value: "cooks", label: "Cooks" },
      { value: "service", label: "Service" },
    ],
  },
  { value: "drivers", label: "Drivers" },
  { value: "front-desk", label: "Front desk" },
];

export default function TreeSelectSeveral() {
  return (
    <Field name="teams" className="w-full max-w-sm">
      <FieldLabel>Who gets the message?</FieldLabel>
      <TreeSelect
        multiple
        options={staff}
        defaultValue={["ward-1", "ward-2", "night", "cooks"]}
        defaultExpanded="all"
      >
        <TreeSelectTrigger placeholder="Choose teams" clearable />
        <TreeSelectContent />
      </TreeSelect>
      <FieldDescription>A whole department shows as one.</FieldDescription>
    </Field>
  );
}
