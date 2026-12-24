import {
  Button,
  Field,
  FieldLabel,
  FormActions,
  FormGrid,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  Input,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type formLayout from "../content/items/form-layout.ts";

const labels = ["First name", "Last name", "Email", "Phone"];

export default function FormLayoutVariant({
  layout,
  columns,
  gap,
  actions,
}: CombinationOf<typeof formLayout>) {
  const sticky = actions === "sticky";
  return (
    <FormSection layout={layout} className="w-160 max-w-full">
      <FormSectionHeader>
        <FormSectionTitle>Your details</FormSectionTitle>
        <FormSectionDescription>We use them for this order only.</FormSectionDescription>
      </FormSectionHeader>
      <FormSectionContent>
        <FormGrid columns={columns} gap={gap} minField="6rem">
          {labels.slice(0, Math.max(2, columns)).map((label) => (
            <Field key={label}>
              <FieldLabel>{label}</FieldLabel>
              <Input />
            </Field>
          ))}
        </FormGrid>
      </FormSectionContent>
      <FormActions align={sticky ? "end" : actions} sticky={sticky}>
        <Button variant="outline">Cancel</Button>
        <Button type="submit">Save</Button>
      </FormActions>
    </FormSection>
  );
}
