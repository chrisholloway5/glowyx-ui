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

/** Controls at every edge of the panels, where a panel that clips could cut their focus rings. */
function Edges() {
  return (
    <>
      <div data-testid="edges-accordion">
        <Accordion multiple>
          <Section name="Fields">
            <Input aria-label="First" />
            <Checkbox aria-label="Last" style={{ display: "block" }} />
          </Section>
          <Section name="Nested">
            <Accordion>
              <Section name="Inner">Text</Section>
            </Accordion>
          </Section>
        </Accordion>
        <hr style={{ margin: 0 }} />
      </div>
      {["goes", "stays"].map((kind) => (
        <div key={kind} data-testid={`edges-collapsible-${kind}`}>
          <Collapsible>
            <CollapsibleTrigger style={{ display: "block", height: 40 }}>More</CollapsibleTrigger>
            <CollapsibleContent hiddenUntilFound={kind === "stays"}>
              <Input aria-label="First" />
              <Checkbox aria-label="Last" style={{ display: "block" }} />
            </CollapsibleContent>
          </Collapsible>
          <hr style={{ margin: 0 }} />
        </div>
      ))}
      {/* Edge to edge, with the caller's own padding on both parts. */}
      <div data-testid="edges-padded" style={{ marginInline: "calc(50% - 50vw)" }}>
        <Accordion defaultValue={["a"]}>
          <AccordionItem value="a">
            <AccordionTrigger className="px-4">Padded</AccordionTrigger>
            <AccordionContent className="px-4">Answer</AccordionContent>
          </AccordionItem>
        </Accordion>
        <Collapsible defaultOpen>
          <CollapsibleTrigger>More</CollapsibleTrigger>
          <CollapsibleContent className="px-4">Content</CollapsibleContent>
        </Collapsible>
      </div>
    </>
  );
}

function States() {
  return (
    <div data-testid="states">
      <Accordion defaultValue={["open"]}>
        {["Open", "Closed", "Off"].map((name) => (
          <AccordionItem key={name} value={name.toLowerCase()} disabled={name === "Off"}>
            <AccordionTrigger>{name}</AccordionTrigger>
            <AccordionContent>Text</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Collapsible disabled>
        <CollapsibleTrigger>Off too</CollapsibleTrigger>
      </Collapsible>
    </div>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 24, width: 280, marginInline: "auto" }}>
      <PlainForms />
      <BaseForms />
      <Edges />
      <States />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
