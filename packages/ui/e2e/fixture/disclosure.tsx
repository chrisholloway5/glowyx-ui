// Accordions and Collapsibles that hold what matters while it is out of sight: disclosure.spec.ts.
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
  Form,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

/** Asks whether it is valid as it appears and at each key, to enable its button. */
function AskingForm() {
  const form = useRef<HTMLFormElement>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(form.current?.checkValidity() ?? false), []);
  return (
    <form
      ref={form}
      data-testid="asking"
      onSubmit={stay}
      onInput={(event) => setOk(event.currentTarget.checkValidity())}
    >
      <Accordion defaultValue={["You"]}>
        <Section name="You">
          <Input aria-label="Name" required />
        </Section>
        <Section name="Shipping">
          <Input aria-label="Postcode" required />
        </Section>
      </Accordion>
      <button type="submit" disabled={!ok}>
        Order
      </button>
    </form>
  );
}

/** Draws its own messages in place of the browser's, which then doesn't focus the field either. */
function OwnMessages() {
  const [message, setMessage] = useState("");
  return (
    <form data-testid="own-messages" onSubmit={stay}>
      <Collapsible>
        <CollapsibleTrigger>Shipping</CollapsibleTrigger>
        <CollapsibleContent keepMounted>
          <Input
            aria-label="Postcode"
            required
            onInvalid={(event) => {
              event.preventDefault();
              setMessage("Where to?");
            }}
          />
          {message}
        </CollapsibleContent>
      </Collapsible>
      <button type="submit">Order</button>
    </form>
  );
}

/** A server that takes a moment to refuse a field, in a form that marks its fields itself. */
function LateForm({ id, multiple = false }: { id: string; multiple?: boolean }) {
  const [refused, setRefused] = useState(false);
  return (
    <form
      noValidate
      data-testid={id}
      onSubmit={(event) => {
        event.preventDefault();
        setTimeout(() => setRefused(true), 600);
      }}
    >
      <p>Delivery</p>
      <Input aria-label="Email" />
      <Accordion multiple={multiple} defaultValue={["You"]}>
        <Section name="You">
          <Input aria-label="Name" />
        </Section>
        <Section name="Shipping">
          <Input aria-label="Postcode" aria-invalid={refused} />
        </Section>
      </Accordion>
      <button type="submit">Order</button>
    </form>
  );
}

/** Sections in a shadow root, which the events of a form don't leave. */
function InShadow() {
  const host = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  useEffect(() => {
    setRoot(host.current?.shadowRoot ?? host.current?.attachShadow({ mode: "open" }) ?? null);
  }, []);
  const form = (id: string, marks: boolean) => (
    <form data-testid={id} noValidate={marks} onSubmit={stay}>
      <Accordion>
        <Section name="Shipping">
          <Input aria-label="Postcode" required aria-invalid={marks} />
        </Section>
      </Accordion>
      <button type="submit">Order</button>
    </form>
  );
  return (
    <div ref={host}>
      {root && createPortal([form("shadow", false), form("shadow-marked", true)], root)}
    </div>
  );
}

/** A long section is open, and the one after it has the field to fill in. */
function TallForm({ id, base }: { id: string; base?: boolean }) {
  const Element = base ? Form : "form";
  return (
    <Element data-testid={id} onSubmit={stay}>
      <Accordion defaultValue={["You"]}>
        <Section name="You">
          <div style={{ height: 1200 }}>Long</div>
        </Section>
        <Section name="Shipping">
          <RequiredField name="Postcode" />
        </Section>
      </Accordion>
      <button type="submit">Order</button>
      <div style={{ height: 1200 }} />
    </Element>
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

const spacing = ["ps-4", "pl-4", "px-4", "p-4", "mx-4", "mt-2", "my-2", "w-full", "md:px-6"];

/** The caller's own spacing on each part. None of it meets padding or margins of ours. */
function Spacing() {
  return ["", ...spacing, "rounded-md border p-4"].map((className) => (
    <div key={className} data-testid={`spacing ${className}`}>
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger className={className}>Question</AccordionTrigger>
          <AccordionContent className={className}>
            <div>Answer</div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Collapsible defaultOpen>
        <CollapsibleTrigger style={{ display: "block", width: "100%", height: 32 }}>
          More
        </CollapsibleTrigger>
        <CollapsibleContent className={className}>
          <div>Content</div>
        </CollapsibleContent>
      </Collapsible>
      <hr style={{ margin: 0 }} />
    </div>
  ));
}

/** Boxes that scroll, with no padding of their own. */
function Scrollers() {
  return (
    <>
      <div data-testid="scroller-accordion" style={{ height: 120, overflowY: "auto" }}>
        <Accordion defaultValue={["Fields"]}>
          <Section name="Fields">
            <Input aria-label="First" />
          </Section>
          <Section name="More">Text</Section>
        </Accordion>
      </div>
      <div data-testid="scroller-collapsible" style={{ height: 60, overflowY: "auto" }}>
        <Collapsible defaultOpen>
          <CollapsibleTrigger>More</CollapsibleTrigger>
          <CollapsibleContent>
            <Input aria-label="First" />
          </CollapsibleContent>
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
      <fieldset disabled style={{ border: 0, margin: 0, padding: 0 }}>
        <Accordion>
          <AccordionItem value="fieldset">
            <AccordionTrigger>Off by fieldset</AccordionTrigger>
            <AccordionContent>Text</AccordionContent>
          </AccordionItem>
        </Accordion>
        <Collapsible>
          <CollapsibleTrigger>Off by fieldset too</CollapsibleTrigger>
        </Collapsible>
      </fieldset>
    </div>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 24, width: 280, marginInline: "auto" }}>
      <PlainForms />
      <BaseForms />
      <AskingForm />
      <OwnMessages />
      <LateForm id="late" />
      <LateForm id="late-multiple" multiple />
      <InShadow />
      <Edges />
      <Spacing />
      <Scrollers />
      <States />
      <TallForm id="tall" />
      <TallForm id="tall-form" base />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
