import {
  Field,
  FieldError,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Wizard,
  WizardActions,
  WizardProgress,
  type WizardProps,
  WizardStep,
  type WizardStepEntry,
  WizardTitle,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const steps: WizardStepEntry[] = [
  { value: "person", title: "You" },
  { value: "address", title: "Address" },
  { value: "check", title: "Check" },
];

const Page = ({ children }: { children?: ReactNode }) => (
  <main style={{ padding: 16 }}>{children}</main>
);

const Text = ({ name, label }: { name: string; label: string }) => (
  <Field name={name}>
    <FieldLabel>{label}</FieldLabel>
    <Input required />
    <FieldError />
  </Field>
);

/** What comes out of an answer, with the names of the files in it. */
const textOf = (values: unknown) =>
  JSON.stringify(values, (_, value) => (value instanceof File ? value.name : value));

const root = { "data-glowyx-wizard": "" };

function Order(props: Partial<WizardProps>) {
  const [sent, setSent] = useState("");
  return (
    <>
      <Wizard {...root} steps={steps} onComplete={(values) => setSent(textOf(values))} {...props}>
        <WizardProgress />
        <WizardStep value="person">
          <WizardTitle />
          <Text name="name" label="Name" />
          <Text name="email" label="E-mail" />
          <input type="file" name="photo" aria-label="Photo" />
        </WizardStep>
        <WizardStep value="address">
          <WizardTitle />
          <Text name="street" label="Street" />
        </WizardStep>
        <WizardStep value="check">
          <WizardTitle />
          <p>Is it right?</p>
        </WizardStep>
        <WizardActions />
      </Wizard>
      <output>{sent}</output>
    </>
  );
}

export const Plain = () => (
  <Page>
    <Order />
  </Page>
);

export const Side = () => (
  <Page>
    <Order layout="side" defaultStep="address" />
    <div style={{ height: 1200 }} />
  </Page>
);

/** More steps than the current one is high, and a message without a space in it. */
export const Tall = () => (
  <Page>
    <Wizard
      {...root}
      layout="side"
      steps={Array.from({ length: 9 }, (_, at) => ({ value: `${at}`, title: `Step ${at + 1}` }))}
    >
      <WizardProgress />
      <WizardStep value="0" validate={() => `No answer: https://${"shop".repeat(50)}`}>
        <WizardTitle />
      </WizardStep>
      <WizardActions />
    </Wizard>
  </Page>
);

export const History = () => (
  <Page>
    <Order history />
  </Page>
);

/** A step longer than the screen, under a header that stays. */
export const Long = () => (
  <>
    <header style={{ position: "sticky", top: 0, height: 60, background: "white", zIndex: 1 }}>
      Our shop
    </header>
    <Page>
      <div style={{ "--glowyx-sticky-top": "60px" } as object}>
        <Wizard {...root} steps={steps.slice(0, 2)}>
          <WizardProgress />
          <WizardStep value="person">
            <WizardTitle />
            <div style={{ height: 1400 }} />
            <Text name="name" label="Name" />
          </WizardStep>
          <WizardStep value="address">
            <WizardTitle />
            <div style={{ height: 1400 }} />
          </WizardStep>
          <WizardActions />
        </Wizard>
      </div>
    </Page>
  </>
);

/** The second step is for companies, as a list says that opens at the end of the page. */
export const Choices = () => (
  <Page>
    <Wizard
      {...root}
      steps={[
        { value: "kind", title: "Kind" },
        { value: "company", title: "Company", skip: ({ kind }) => kind?.kind !== "company" },
      ]}
    >
      <WizardProgress />
      <WizardStep value="kind">
        <WizardTitle />
        <Field name="kind">
          <FieldLabel>For whom?</FieldLabel>
          <Select defaultValue="me" items={{ me: "For me", company: "For a company" }}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="me">For me</SelectItem>
              <SelectItem value="company">For a company</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </WizardStep>
      <WizardStep value="company">
        <WizardTitle />
        <Text name="vat" label="VAT number" />
      </WizardStep>
      <WizardActions />
    </Wizard>
  </Page>
);

/** Its check waits for the test, which says so on the window. */
export const Slow = () => (
  <Page>
    <Wizard {...root} steps={steps}>
      <WizardProgress />
      <WizardStep value="person">
        <WizardTitle />
        <p>Hello</p>
      </WizardStep>
      <WizardStep
        value="address"
        validate={() =>
          new Promise((resolve) =>
            window.addEventListener("answer", (event) => resolve((event as CustomEvent).detail), {
              once: true,
            }),
          )
        }
      >
        <WizardTitle />
        <Text name="street" label="Street" />
      </WizardStep>
      <WizardStep value="check">
        <WizardTitle />
      </WizardStep>
      <WizardActions />
    </Wizard>
  </Page>
);
