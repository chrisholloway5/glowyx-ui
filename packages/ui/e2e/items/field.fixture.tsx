import {
  Checkbox,
  CheckboxGroup,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  Input,
  RadioGroup,
  RadioGroupItem,
  Slider,
  Switch,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const InForm = ({ children }: { children: ReactNode }) => {
  const [values, setValues] = useState("");
  return (
    <Form style={{ width: 280 }} onFormSubmit={(all) => setValues(JSON.stringify(all))}>
      {children}
      <button type="submit">Send</button>
      <output>{values}</output>
    </Form>
  );
};

const topics = ["Tips", "Offers"];
const plans = ["Free", "Pro"];

/** As the docs say it: a Field for each control, and a FieldItem for each option. */
export const Apart = () => (
  <InForm>
    <Field name="email">
      <FieldLabel>Email</FieldLabel>
      <Input required />
      <FieldError />
    </Field>
    <Field name="news">
      <FieldLabel>
        <Checkbox /> News
      </FieldLabel>
    </Field>
    <Field name="texts">
      <FieldLabel>
        <Switch uncheckedValue="no" /> Texts
      </FieldLabel>
    </Field>
    <Field name="plan">
      <FieldLabel>Plan</FieldLabel>
      <RadioGroup>
        {plans.map((plan) => (
          <FieldItem key={plan}>
            <FieldLabel>
              <RadioGroupItem value={plan} /> {plan}
            </FieldLabel>
          </FieldItem>
        ))}
      </RadioGroup>
    </Field>
    <Field name="topics">
      <FieldLabel>Topics</FieldLabel>
      <CheckboxGroup>
        {topics.map((topic) => (
          <FieldItem key={topic}>
            <FieldLabel>
              <Checkbox value={topic} /> {topic}
            </FieldLabel>
          </FieldItem>
        ))}
      </CheckboxGroup>
    </Field>
    <Field name="bass">
      <FieldLabel>Bass</FieldLabel>
      <Slider defaultValue={10} />
    </Field>
    <Field name="terms">
      <FieldLabel>
        <Checkbox required value="yes" /> Terms
      </FieldLabel>
      <FieldError />
    </Field>
  </InForm>
);

/** Two boxes in one Field, which is a mistake. */
export const Together = () => (
  <InForm>
    <Field>
      <FieldLabel>
        <Checkbox name="news" /> News
      </FieldLabel>
      <FieldLabel>
        <Checkbox name="offers" /> Offers
      </FieldLabel>
    </Field>
  </InForm>
);

/** A second control that comes when the first is ticked. */
export const Later = () => {
  const [isOther, setOther] = useState(false);
  return (
    <InForm>
      <Field>
        <Checkbox name="other" aria-label="Something else" onCheckedChange={setOther} />
        {isOther && <Input name="what" aria-label="What else" />}
      </Field>
    </InForm>
  );
};
