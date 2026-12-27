// Fields in a plain form and in Form, as a person meets them: form.spec.ts submits, types and leaves
// fields in each. The page's own elements have no classes.
import {
  Button,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  type FieldProps,
  Fieldset,
  FieldsetLegend,
  Form,
  Input,
  Label,
  NumberField,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import { formAction, useActionState } from "./form-action.ts";

type Mode = FieldProps["validationMode"];

function Fields({ mode }: { mode?: Mode }) {
  return (
    <>
      <Field validationMode={mode}>
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError>Enter your name.</FieldError>
      </Field>
      <Field validationMode={mode}>
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldError>Enter an email address.</FieldError>
      </Field>
      <Button type="submit">Send</Button>
    </>
  );
}

/** The same two fields in every setting Field's page describes. */
function Settings() {
  return (
    <>
      {([undefined, "onBlur", "onChange"] as const).map((mode) => (
        <div key={mode ?? "default"}>
          <form data-testid={`plain-${mode ?? "default"}`}>
            <Fields mode={mode} />
          </form>
          <Form data-testid={`form-${mode ?? "default"}`} validationMode={mode}>
            <Fields />
          </Form>
        </div>
      ))}
    </>
  );
}

function Part({ name, error, children }: { name: string; error: string; children: ReactNode }) {
  return (
    <Field name={name}>
      {children}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

/** One of each control that can be required. */
function EveryControl() {
  const [values, setValues] = useState("");
  return (
    <Form
      data-testid="every"
      data-values={values}
      onFormSubmit={(given) => setValues(JSON.stringify(given))}
    >
      <Part name="fruit" error="Pick a fruit.">
        <FieldLabel>Fruit</FieldLabel>
        <Select items={[{ value: "fig", label: "Fig" }]} required>
          <SelectTrigger>
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="fig">Fig</SelectItem>
          </SelectContent>
        </Select>
      </Part>
      <Part name="city" error="Pick a city.">
        <FieldLabel>City</FieldLabel>
        <Combobox items={["Lisbon"]} required>
          <ComboboxInput />
          <ComboboxContent>
            <ComboboxList>
              {(city: string) => (
                <ComboboxItem key={city} value={city}>
                  {city}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Part>
      <Part name="guests" error="Say how many.">
        <FieldLabel>Guests</FieldLabel>
        <NumberField required />
      </Part>
      <Part name="plan" error="Choose a plan.">
        <Fieldset render={<RadioGroup required />}>
          <FieldsetLegend>Plan</FieldsetLegend>
          <Label>
            <RadioGroupItem value="team" /> Team
          </Label>
        </Fieldset>
      </Part>
      <Part name="terms" error="Agree to the terms.">
        <FieldLabel>
          <Checkbox required /> I agree
        </FieldLabel>
      </Part>
      <Button type="submit">Send</Button>
    </Form>
  );
}

interface Saved {
  name: string;
  email: string;
  errors: Record<string, string>;
}

/** React 19: the form goes back to its defaults after each action. */
function Action() {
  const [saved, action] = useActionState(
    async (_previous: Saved, data: FormData): Promise<Saved> => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      const email = String(data.get("email"));
      return {
        name: String(data.get("name")),
        email,
        errors: email === "ada@example.com" ? { email: "Taken already." } : {},
      };
    },
    { name: "", email: "", errors: {} },
  );
  return (
    <Form
      data-testid="action"
      data-saved={saved.email}
      {...formAction(action)}
      errors={saved.errors}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue={saved.name} />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue={saved.email} />
        <FieldError />
      </Field>
      <Button type="submit">Send</Button>
    </Form>
  );
}

/** One option of each kind with a description, and one whose description has a class of the page. */
function Options() {
  const option = (name: string, control: ReactNode, className?: string) => (
    <FieldItem data-testid={name}>
      <FieldLabel>
        {control}
        <span>{name}</span>
      </FieldLabel>
      <FieldDescription className={className}>Read it first.</FieldDescription>
      <FieldError match className={className}>
        Turn it on.
      </FieldError>
    </FieldItem>
  );
  return (
    <Field>
      {option("checkbox", <Checkbox />)}
      {option("switch", <Switch />)}
      {option("caller", <Switch />, "flush")}
      <Fieldset render={<RadioGroup />}>
        <FieldsetLegend>Storage</FieldsetLegend>
        {option("radio", <RadioGroupItem value="ssd" />)}
      </Fieldset>
    </Field>
  );
}

const longWord = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamten";

/** Options whose text takes several lines on a phone. */
function LongOptions() {
  const sentence = "I agree to the Terms of Service and the Privacy Policy of this shop";
  return (
    <Field data-testid="long-options">
      <FieldLabel>
        <Checkbox />
        <span>{sentence}</span>
      </FieldLabel>
      <RadioGroup aria-label="Terms">
        <FieldLabel>
          <RadioGroupItem value="yes" />
          <span>{sentence}</span>
        </FieldLabel>
      </RadioGroup>
    </Field>
  );
}

/** Labels with tall lines. The last control has a margin of its own: a class of the page's, and Tailwind's. */
function TallOptions() {
  const tall = { fontSize: 16, lineHeight: 1.75 };
  return (
    <div data-testid="tall-options">
      <Field>
        <FieldLabel style={tall}>
          <Checkbox />
          <span>I agree</span>
        </FieldLabel>
      </Field>
      <Field>
        <RadioGroup aria-label="Plan">
          <FieldLabel style={tall}>
            <RadioGroupItem value="team" />
            <span>Team</span>
          </FieldLabel>
        </RadioGroup>
      </Field>
      <Field>
        <FieldLabel style={tall}>
          <Checkbox className="lower mt-[3px]" />
          <span>Send me news</span>
        </FieldLabel>
      </Field>
    </div>
  );
}

/** A word wider than a phone in every text part, and fields laid out in a row. */
function LongText() {
  return (
    <>
      <Fieldset data-testid="long">
        <FieldsetLegend>{longWord}</FieldsetLegend>
        <Field invalid>
          <FieldLabel>{longWord}</FieldLabel>
          <Input />
          <FieldDescription>{longWord}</FieldDescription>
          <FieldError>{longWord}</FieldError>
        </Field>
        <Fieldset render={<RadioGroup />}>
          <FieldsetLegend>{longWord}</FieldsetLegend>
        </Fieldset>
      </Fieldset>
      <Field className="flex-row">
        <FieldLabel>Width</FieldLabel>
        <Input />
      </Field>
      <Field className="sm:flex-row">
        <FieldLabel>Height</FieldLabel>
        <Input />
      </Field>
      <Fieldset className="flex-row">
        <FieldsetLegend>Dimensions</FieldsetLegend>
        <Input aria-label="Width and height" />
      </Fieldset>
      <Field className="settings">
        <FieldLabel>Depth</FieldLabel>
        <Input />
      </Field>
      <Field style={{ flexDirection: "row" }}>
        <FieldLabel>Weight</FieldLabel>
        <Input />
      </Field>
      <Fieldset style={{ flexDirection: "row" }}>
        <FieldsetLegend>Volume</FieldsetLegend>
        <Input aria-label="Litres" />
      </Fieldset>
      <Field data-testid="sentence" style={{ flexDirection: "row" }}>
        <FieldLabel>Send me a summary of everything that happened in the last week</FieldLabel>
        <Switch />
      </Field>
    </>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Settings />
      <EveryControl />
      <Action />
      <Form data-testid="lines" className="lines">
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input />
        </Field>
        <Button type="submit">Send</Button>
      </Form>
      <Options />
      <LongOptions />
      <TallOptions />
      <LongText />
    </>,
  );
}
