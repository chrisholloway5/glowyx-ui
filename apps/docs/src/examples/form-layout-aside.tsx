import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Form,
  FormActions,
  FormGrid,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  Input,
  Textarea,
} from "glowyx-ui";

export default function FormLayoutAside() {
  return (
    <Form aria-label="Profile" className="w-full">
      <FormSection layout="aside">
        <FormSectionHeader>
          <FormSectionTitle render={<h4 />}>About you</FormSectionTitle>
          <FormSectionDescription>
            Shown on your public page, where everybody can read it.
          </FormSectionDescription>
        </FormSectionHeader>
        <FormSectionContent>
          <FormGrid>
            <Field name="firstName">
              <FieldLabel>First name</FieldLabel>
              <Input autoComplete="given-name" />
            </Field>
            <Field name="lastName">
              <FieldLabel>Last name</FieldLabel>
              <Input autoComplete="family-name" />
            </Field>
          </FormGrid>
          <Field name="about">
            <FieldLabel>What you do</FieldLabel>
            <Textarea rows={3} />
            <FieldDescription>Two or three sentences are enough.</FieldDescription>
          </Field>
        </FormSectionContent>
      </FormSection>
      <FormSection layout="aside">
        <FormSectionHeader>
          <FormSectionTitle render={<h4 />}>How to reach you</FormSectionTitle>
          <FormSectionDescription>Only your team sees these.</FormSectionDescription>
        </FormSectionHeader>
        <FormSectionContent>
          <Field name="email">
            <FieldLabel>Email</FieldLabel>
            <Input type="email" autoComplete="email" />
          </Field>
          <Field name="phone">
            <FieldLabel>Phone</FieldLabel>
            <Input type="tel" autoComplete="tel" />
          </Field>
        </FormSectionContent>
        <FormActions>
          <Button type="submit">Save profile</Button>
        </FormActions>
      </FormSection>
    </Form>
  );
}
