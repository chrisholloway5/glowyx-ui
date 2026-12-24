// A form under a header that sticks, with a field in a closed section and a server that says no:
// error-summary.spec.ts sends it and follows the links.
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  ErrorSummary,
  type ErrorSummaryError,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [refused, setRefused] = useState<ErrorSummaryError[]>([]);
  return (
    <main>
      <header style={{ position: "sticky", top: 0, height: 64, zIndex: 1, background: "silver" }}>
        Shop
      </header>
      <Form
        errors={Object.fromEntries(refused.map(({ name, message }) => [name, message]))}
        onFormSubmit={async () => {
          await new Promise((done) => setTimeout(done, 100));
          setRefused([{ name: "email", message: "We know this address already." }]);
        }}
      >
        <ErrorSummary errors={refused} />
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input required />
          <FieldError />
        </Field>
        <div style={{ height: 1500 }} />
        <Accordion keepMounted>
          <AccordionItem value="more">
            <AccordionTrigger>In an emergency</AccordionTrigger>
            <AccordionContent>
              <Field name="phone">
                <FieldLabel>Phone</FieldLabel>
                <Input required />
                <FieldError />
              </Field>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Button type="submit">Send</Button>
      </Form>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
