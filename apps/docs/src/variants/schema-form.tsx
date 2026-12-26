import { type FormFieldSpec, type FormSpec, SchemaForm } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type schemaForm from "../content/items/schema-form.ts";

const about: FormFieldSpec[] = [
  { name: "name", label: "Name", required: true },
  { name: "team", label: "Team", kind: "select", options: ["Sales", "Support"] },
];
const news: FormFieldSpec[] = [{ name: "news", label: "Send me news", kind: "switch" }];
const inSections: FormSpec = [
  { title: "About you", description: "Your team sees this.", fields: about },
  { title: "Messages", fields: news },
];

export default function SchemaFormVariant({
  size,
  columns,
  sections,
  state,
}: CombinationOf<typeof schemaForm>) {
  return (
    <SchemaForm
      aria-label="Profile"
      fields={sections === "none" ? [...about, ...news] : inSections}
      sectionLayout={sections === "none" ? undefined : sections}
      columns={columns}
      size={size}
      defaultValues={state === "default" ? undefined : { name: "Ada Hill", team: "Support" }}
      errors={state === "invalid" ? { name: "This name is taken." } : undefined}
      loading={state === "submitting"}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      // Wide enough for a title beside its fields.
      className={sections === "aside" ? "w-2xl max-w-full" : "w-lg max-w-full"}
    />
  );
}
