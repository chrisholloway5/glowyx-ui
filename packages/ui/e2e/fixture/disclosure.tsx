// Accordions and Collapsibles that hold what matters while it is out of sight: disclosure.spec.ts.
import { Form } from "@base-ui/react/form";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Field,
  FieldError,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { type FormEvent, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

const stay = (event: FormEvent) => event.preventDefault();

function Section({ name, children }: { name: string; children: ReactNode }) {
  return (
    <AccordionItem value={name}>
      <AccordionTrigger>{name}</AccordionTrigger>
      <AccordionContent>{children}</AccordionContent>
    </AccordionItem>
  );
}

function RequiredField({ name }: { name: string }) {
  return (
    <Field name={name}>
      <Input aria-label={name} required />
      <FieldError />
    </Field>
  );
}

function PlainForms() {
  const [heard, setHeard] = useState("nothing");
  const [open, setOpen] = useState<string[]>([]);
  return (
    <>
      <form data-testid="two" onSubmit={stay}>
        <Input aria-label="Email" required defaultValue="ana@example.com" />
        <Accordion>
          <Section name="Shipping">
            <Input aria-label="Postcode" required />
          </Section>
          <Section name="Billing">
            <Input aria-label="Card" required />
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </form>

      <form data-testid="outside-first" onSubmit={stay}>
        <Input aria-label="Email" required />
        <Accordion>
          <Section name="Shipping">
            <Input aria-label="Postcode" required />
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </form>

      <div data-testid="linked">
        <Accordion>
          <Section name="Shipping">
            <Input aria-label="Postcode" required form="linked" />
          </Section>
          <Section name="Billing">
            <Input aria-label="Card" required form="linked" />
          </Section>
        </Accordion>
        <form id="linked" onSubmit={stay}>
          <button type="submit">Order</button>
        </form>
      </div>

      <form data-testid="controls" onSubmit={stay}>
        <Accordion value={open} onValueChange={setOpen}>
          <Section name="Terms">
            <Checkbox aria-label="Agree" name="agree" required />
          </Section>
          <Section name="Country">
            <Select name="country" required>
              <SelectTrigger aria-label="Country">
                <SelectValue placeholder="Pick one" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pt">Portugal</SelectItem>
              </SelectContent>
            </Select>
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </form>

      <form data-testid="collapsible" onSubmit={stay}>
        <Collapsible>
          <CollapsibleTrigger>Kept</CollapsibleTrigger>
          <CollapsibleContent keepMounted onInvalidCapture={() => setHeard("the invalid event")}>
            <Input aria-label="Reference" required />
          </CollapsibleContent>
        </Collapsible>
        <Collapsible>
          <CollapsibleTrigger>Found</CollapsibleTrigger>
          <CollapsibleContent hiddenUntilFound>
            <Input aria-label="Note" required />
          </CollapsibleContent>
        </Collapsible>
        <button type="submit">Order</button>
        <output>{heard}</output>
      </form>

      <form data-testid="nested" onSubmit={stay}>
        <Accordion>
          <Section name="Delivery">
            <Accordion>
              <Section name="Shipping">
                <Input aria-label="Postcode" required />
              </Section>
            </Accordion>
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </form>
    </>
  );
}

function BaseForms() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <>
      <Form data-testid="form" onSubmit={stay}>
        <Accordion>
          <Section name="Shipping">
            <RequiredField name="Postcode" />
          </Section>
          <Section name="Billing">
            <RequiredField name="Card" />
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </Form>

      <Form data-testid="form-controls" onSubmit={stay}>
        <Collapsible>
          <CollapsibleTrigger>Terms</CollapsibleTrigger>
          <CollapsibleContent keepMounted>
            <Field name="agree">
              <Checkbox aria-label="Agree" required />
            </Field>
          </CollapsibleContent>
        </Collapsible>
        <Accordion>
          <Section name="Plan">
            <Field name="plan">
              <RadioGroup aria-label="Plan" required>
                <RadioGroupItem aria-label="Pro" value="pro" />
                <RadioGroupItem aria-label="Team" value="team" />
              </RadioGroup>
            </Field>
          </Section>
          <Section name="Code">
            <Field name="code" validate={(value) => (value === "ok" ? null : "Wrong code.")}>
              <Input aria-label="Code" defaultValue="no" />
              <FieldError />
            </Field>
          </Section>
        </Accordion>
        <button type="submit">Order</button>
      </Form>

      <Form
        data-testid="form-server"
        errors={errors}
        onSubmit={(event) => {
          event.preventDefault();
          setTimeout(() => setErrors({ Postcode: "We don't deliver there." }), 200);
        }}
      >
        <Accordion>
          <Section name="Shipping">
            <Field name="Postcode">
              <Input aria-label="Postcode" defaultValue="1000" />
              <FieldError />
            </Field>
          </Section>
        </Accordion>
        <Input aria-label="Email" />
        <button type="submit">Order</button>
      </Form>
    </>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 24, width: 320 }}>
      <PlainForms />
      <BaseForms />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
