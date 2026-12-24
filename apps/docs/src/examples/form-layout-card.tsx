import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Form,
  FormActions,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  Input,
} from "glowyx-ui";

export default function FormLayoutCard() {
  return (
    <Form aria-label="Project" className="w-full max-w-xl">
      <FormSection layout="card">
        <FormSectionHeader>
          <FormSectionTitle render={<h4 />}>Project address</FormSectionTitle>
          <FormSectionDescription>
            Links to the old address stop working once you change it.
          </FormSectionDescription>
        </FormSectionHeader>
        <FormSectionContent>
          <Field name="address">
            <FieldLabel>Address</FieldLabel>
            <Input defaultValue="spring-garden" autoCapitalize="none" spellCheck={false} />
            <FieldDescription>Small letters, numbers and hyphens.</FieldDescription>
          </Field>
        </FormSectionContent>
        <FormActions align="end">
          <Button type="reset" variant="outline">
            Undo
          </Button>
          <Button type="submit">Save address</Button>
        </FormActions>
      </FormSection>
    </Form>
  );
}
