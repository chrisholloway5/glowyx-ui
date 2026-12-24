import {
  Button,
  Field,
  FieldLabel,
  Form,
  FormActions,
  FormGrid,
  FormSection,
  FormSectionContent,
  FormSectionHeader,
  FormSectionTitle,
  Input,
  Textarea,
} from "glowyx-ui";

export default function FormLayoutSticky() {
  return (
    // The buttons stay at the foot of whatever scrolls: here this box, in your app often the page.
    <section aria-label="New event" className="h-96 w-full max-w-xl overflow-y-auto px-2">
      <Form aria-label="Event">
        <FormSection>
          <FormSectionHeader>
            <FormSectionTitle render={<h4 />}>The event</FormSectionTitle>
          </FormSectionHeader>
          <FormSectionContent>
            <Field name="title">
              <FieldLabel>Title</FieldLabel>
              <Input />
            </Field>
            <Field name="summary">
              <FieldLabel>Summary</FieldLabel>
              <Textarea rows={3} />
            </Field>
          </FormSectionContent>
        </FormSection>
        <FormSection>
          <FormSectionHeader>
            <FormSectionTitle render={<h4 />}>The place</FormSectionTitle>
          </FormSectionHeader>
          <FormGrid>
            <Field name="venue">
              <FieldLabel>Venue</FieldLabel>
              <Input />
            </Field>
            <Field name="room">
              <FieldLabel>Room</FieldLabel>
              <Input />
            </Field>
            <Field name="seats">
              <FieldLabel>Seats</FieldLabel>
              <Input inputMode="numeric" />
            </Field>
            <Field name="contact">
              <FieldLabel>Contact</FieldLabel>
              <Input type="email" />
            </Field>
          </FormGrid>
        </FormSection>
        <FormActions sticky align="between">
          <Button variant="ghost">Discard</Button>
          <Button variant="outline">Save draft</Button>
          <Button type="submit">Publish</Button>
        </FormActions>
      </Form>
    </section>
  );
}
