import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  ErrorSummary,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";

export default function ErrorSummaryCollapsed() {
  return (
    <Form aria-label="Trip" className="w-full max-w-sm">
      <ErrorSummary variant="outline" />
      <Field name="destination">
        <FieldLabel>Where to?</FieldLabel>
        <Input required />
        <FieldError>Enter a town or an airport.</FieldError>
      </Field>
      <Accordion>
        <AccordionItem value="contact">
          <AccordionTrigger>In an emergency</AccordionTrigger>
          <AccordionContent>
            <Field name="phone">
              <FieldLabel>Phone of a relative</FieldLabel>
              <Input type="tel" required />
              <FieldError>Enter a phone number.</FieldError>
            </Field>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Button type="submit" className="self-start">
        Book the trip
      </Button>
    </Form>
  );
}
