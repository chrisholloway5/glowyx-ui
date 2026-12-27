import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  TreeSelect,
  TreeSelectContent,
  TreeSelectTrigger,
} from "glowyx-ui";

/** Each line is a group and what is in it. */
const groups: Record<string, Record<string, string[]>> = {
  Home: {
    Kitchen: ["Pans", "Knives", "Storage jars", "Tea towels"],
    Bedroom: ["Pillows", "Blankets", "Bedside lamps"],
    Lighting: ["Desk lamps", "Floor lamps", "Bulbs"],
  },
  Garden: {
    Tools: ["Spades", "Shears", "Watering cans"],
    Plants: ["Seeds", "Bulbs and tubers", "Pots"],
  },
  Outdoors: {
    Camping: ["Tents", "Sleeping bags", "Head lamps"],
    Cycling: ["Helmets", "Bike lamps", "Locks"],
  },
};

const categories = Object.entries(groups).map(([label, below]) => ({
  value: label,
  label,
  children: Object.entries(below).map(([name, ends]) => ({
    value: `${label}/${name}`,
    label: name,
    children: ends.map((end) => ({ value: `${label}/${name}/${end}`, label: end })),
  })),
}));

export default function TreeSelectPath() {
  return (
    <Field name="category" className="w-full max-w-sm">
      <FieldLabel>Category of the product</FieldLabel>
      <TreeSelect
        options={categories}
        selectable="leaves"
        defaultValue="Home/Lighting/Desk lamps"
        required
      >
        <TreeSelectTrigger display="path" placeholder="Choose a category" />
        <TreeSelectContent />
      </TreeSelect>
      <FieldDescription>Search for “lamps” to see all four places.</FieldDescription>
      <FieldError match="valueMissing">Choose a category.</FieldError>
    </Field>
  );
}
