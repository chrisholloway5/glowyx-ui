// Checkbox, Radio Group and Switch in forms that reset, and in every state: choices.spec.ts.
import {
  Button,
  Checkbox,
  CheckboxGroup,
  Combobox,
  ComboboxInput,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  NumberField,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from "glowyx-ui";
import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { formAction, useActionState } from "./form-action.ts";

declare global {
  interface Window {
    /** What each save sent, as "name=value" pairs. */
    saves: string[];
    /** How many controls were on after each change to the page, in the test that counts them. */
    steps: number[];
  }
}
window.saves = [];

/** One of everything, uncontrolled and controlled. `form` links the controls from outside a form. */
function Controls({ form }: { form?: string }) {
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [plan, setPlan] = useState("a");
  const [days, setDays] = useState(["mon"]);
  return (
    <>
      <Checkbox aria-label="Box on" name="box-on" form={form} defaultChecked />
      <Checkbox aria-label="Box off" name="box-off" form={form} />
      <Checkbox aria-label="Box mixed" name="box-mixed" form={form} indeterminate />
      <Checkbox
        aria-label="Box owned"
        name="box-owned"
        form={form}
        checked={checked}
        onCheckedChange={setChecked}
      />
      <CheckboxGroup aria-label="Toppings" allValues={["ham", "kale"]} defaultValue={["ham"]}>
        {/* It submits nothing, so nobody has a reason to link it to the form. */}
        <Checkbox aria-label="All toppings" parent />
        <Checkbox aria-label="Ham" name="topping" value="ham" form={form} />
        <Checkbox aria-label="Kale" name="topping" value="kale" form={form} />
      </CheckboxGroup>
      <CheckboxGroup aria-label="Days" value={days} onValueChange={setDays}>
        <Checkbox aria-label="Mon" name="day" value="mon" form={form} />
        <Checkbox aria-label="Tue" name="day" value="tue" form={form} />
      </CheckboxGroup>
      <RadioGroup aria-label="Size" name="size" form={form} defaultValue="s">
        <RadioGroupItem aria-label="Small" value="s" />
        <RadioGroupItem aria-label="Large" value="l" />
      </RadioGroup>
      <RadioGroup aria-label="Colour" name="colour" form={form}>
        <RadioGroupItem aria-label="Red" value="red" />
        <RadioGroupItem aria-label="Blue" value="blue" />
      </RadioGroup>
      <RadioGroup aria-label="Plan" name="plan" form={form} value={plan} onValueChange={setPlan}>
        <RadioGroupItem aria-label="Plan A" value="a" />
        <RadioGroupItem aria-label="Plan B" value="b" />
      </RadioGroup>
      <Switch aria-label="Switch on" name="switch-on" form={form} defaultChecked />
      <Switch aria-label="Switch off" name="switch-off" form={form} />
      <Switch
        aria-label="Switch owned"
        name="switch-owned"
        form={form}
        checked={on}
        onCheckedChange={setOn}
      />
      <Field name="switch-field">
        <FieldLabel>
          <Switch defaultChecked form={form} /> Switch in a field
        </FieldLabel>
      </Field>
    </>
  );
}

const save = (data: FormData) => {
  window.saves.push([...data].map(([name, value]) => `${name}=${value}`).join(" "));
};

/** Saves with a form action, and hands what it saved back as the new defaults. */
function Settings() {
  const [saved, setSaved] = useState({ weekly: true, topics: ["news"], plan: "a" });
  return (
    <form
      id="settings"
      data-testid="settings"
      {...formAction((data) => {
        save(data);
        setSaved({
          weekly: data.has("weekly"),
          topics: data.getAll("topic").map(String),
          plan: String(data.get("plan")),
        });
      })}
    >
      <Switch aria-label="Weekly" name="weekly" defaultChecked={saved.weekly} />
      <CheckboxGroup aria-label="Topics" defaultValue={saved.topics}>
        <Checkbox aria-label="News" name="topic" value="news" />
        <Checkbox aria-label="Offers" name="topic" value="offers" />
      </CheckboxGroup>
      <RadioGroup aria-label="Plan" name="plan" defaultValue={saved.plan}>
        <RadioGroupItem aria-label="Plan A" value="a" />
        <RadioGroupItem aria-label="Plan B" value="b" />
      </RadioGroup>
      <Button type="submit">Save</Button>
    </form>
  );
}

/** Puts the focus on the control in `form` that its `data-next` names, if it names one. */
const focusNext = (form: HTMLFormElement | null) =>
  form?.querySelector<HTMLElement>(`[aria-label="${form.dataset.next}"]`)?.focus();

/** A form as people write it: it saves, resets and says so above its fields, all in one step. */
function Saved() {
  const [saved, setSaved] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    if (saved) focusNext(form.current);
  }, [saved]);
  return (
    <form
      ref={form}
      id="saved"
      data-testid="saved"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        await new Promise((done) => setTimeout(done, 20));
        form.reset();
        setSaved(true);
      }}
    >
      {saved && <p role="status">Saved</p>}
      <Input aria-label="Email" />
      <Input aria-label="Name" />
      <Checkbox aria-label="News" name="news" />
      <Switch aria-label="Weekly" name="weekly" />
      <Button type="reset">Clear</Button>
      <Button type="submit">Send</Button>
    </form>
  );
}

/** A form whose server finds something wrong with every answer. */
function Rejected() {
  const [errors, action] = useActionState(
    async (): Promise<Record<string, string>> => ({
      plan: "Plan is sold out",
      topics: "Topics are closed",
      weekly: "Weekly is over",
      email: "Email is taken",
    }),
    {},
  );
  return (
    <Form data-testid="rejected" errors={errors} {...formAction(action)}>
      <Field name="plan">
        <RadioGroup aria-label="Plan">
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
        <FieldError />
      </Field>
      <Field name="topics">
        <CheckboxGroup aria-label="Topics">
          <Checkbox aria-label="News" value="news" />
        </CheckboxGroup>
        <FieldError />
      </Field>
      <Field name="weekly">
        <Switch aria-label="Weekly" />
        <FieldError />
      </Field>
      <Field name="email">
        <Input aria-label="Email" />
        <FieldError />
      </Field>
      <Button type="submit">Send</Button>
    </Form>
  );
}

/** A form that saves, and then takes the person to the control that `data-next` names. */
function Next() {
  const [saves, action] = useActionState(async (count: number) => count + 1, 0);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (saves > 0) focusNext(form.current);
  }, [saves]);
  return (
    <form ref={form} data-testid="next" data-saves={saves} {...formAction(action)}>
      <Field name="email">
        <Input aria-label="Email" />
      </Field>
      <Field name="city">
        <Input aria-label="City" />
      </Field>
      <Checkbox aria-label="News" />
      <Switch aria-label="Weekly" />
      <RadioGroup aria-label="Plan">
        <RadioGroupItem aria-label="Pro" value="pro" />
        <RadioGroupItem aria-label="Another" value="another" />
        <Input aria-label="Which plan" />
      </RadioGroup>
      <NumberField aria-label="Seats" />
      <Select items={["Red", "Blue"]}>
        <SelectTrigger aria-label="Colour">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <Combobox items={["Paris", "Rome"]}>
        <ComboboxInput aria-label="Trip" />
      </Combobox>
      <Slider thumbLabels={["Volume"]} />
      <Button type="submit">Send</Button>
    </form>
  );
}

/** Asks for an answer in every way there is, and saves with a form action. */
function Accepted() {
  const [saves, setSaves] = useState(0);
  return (
    <Form data-testid="accepted" data-saves={saves} {...formAction(() => setSaves((n) => n + 1))}>
      <Field name="plan" validate={(value) => (value ? null : "Choose a plan")}>
        <RadioGroup aria-label="Plan">
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
        <FieldError />
      </Field>
      <Field name="topics" validate={(value) => ((value as string[]).length ? null : "Choose one")}>
        <CheckboxGroup aria-label="Topics">
          <Checkbox aria-label="News" value="news" />
        </CheckboxGroup>
        <FieldError />
      </Field>
      <Field name="terms">
        <CheckboxGroup aria-label="Terms">
          <Checkbox aria-label="Agree" value="agree" required />
        </CheckboxGroup>
        <FieldError>Agree first</FieldError>
      </Field>
      <Field name="size">
        <RadioGroup aria-label="Size">
          <RadioGroupItem aria-label="Large" value="l" required />
        </RadioGroup>
        <FieldError>Choose a size</FieldError>
      </Field>
      <Field name="colour">
        <RadioGroup aria-label="Colour" required>
          <RadioGroupItem aria-label="Red" value="red" />
        </RadioGroup>
        <FieldError>Choose a colour</FieldError>
      </Field>
      <Field name="weekly">
        <Switch aria-label="Weekly" required />
        <FieldError>Turn it on</FieldError>
      </Field>
      <Field name="email">
        <Input aria-label="Email" required />
        <FieldError>Enter an address</FieldError>
      </Field>
      <Button type="submit">Send</Button>
      <Button type="reset">Reset</Button>
    </Form>
  );
}

const modes = {
  plain: {},
  disabled: { disabled: true },
  invalid: { "aria-invalid": true },
  readonly: { readOnly: true },
};

/** Every control in every state, each in a box of its own: `checkbox-on-disabled` and so on. */
function States() {
  return Object.entries(modes).map(([mode, props]) => (
    <div key={mode} style={{ display: "flex" }}>
      {(
        [
          ["checkbox-off", <Checkbox key="off" aria-label="Off" {...props} />],
          ["checkbox-on", <Checkbox key="on" aria-label="On" defaultChecked {...props} />],
          ["checkbox-mixed", <Checkbox key="mixed" aria-label="Mixed" indeterminate {...props} />],
          ["radio-off", <RadioGroupItem key="off" aria-label="Off" value="off" {...props} />],
          ["radio-on", <RadioGroupItem key="on" aria-label="On" value="on" {...props} />],
          ["switch-off", <Switch key="off" aria-label="Off" {...props} />],
          ["switch-on", <Switch key="on" aria-label="On" defaultChecked {...props} />],
        ] as const
      ).map(([state, control]) => (
        <div key={state} data-testid={`${state}-${mode}`} style={{ padding: 8, height: 40 }}>
          {state.startsWith("radio") ? (
            <RadioGroup aria-label={state} defaultValue="on">
              {control}
            </RadioGroup>
          ) : (
            control
          )}
        </div>
      ))}
    </div>
  ));
}

/** Without a Field or a flex box round them: in lines of text, each with a word beside it. */
function Lines() {
  return (
    <div data-testid="lines">
      <p>
        <Checkbox aria-label="Box in a line" /> <b>News</b>
      </p>
      <RadioGroup aria-label="In a line" style={{ display: "block" }}>
        <RadioGroupItem aria-label="Radio in a line" value="a" /> <b>Weekly</b>
      </RadioGroup>
      <p>
        <Switch aria-label="Switch in a line" /> <b>Offers</b>
      </p>
    </div>
  );
}

function App() {
  const formProps: ComponentProps<"form"> = { style: { display: "grid", gap: 8, width: 320 } };
  return (
    <main style={{ display: "grid", gap: 24 }}>
      <div>
        <States />
      </div>
      <Lines />

      <form {...formProps} id="inside" data-testid="inside">
        <Controls />
        <Input aria-label="Note" name="note" defaultValue="" />
        <Button type="reset">Reset</Button>
      </form>

      <form {...formProps} id="linked" data-testid="linked">
        <Button type="reset">Reset</Button>
      </form>
      <div data-testid="outside">
        <Controls form="linked" />
      </div>

      <form
        {...formProps}
        id="refused"
        data-testid="refused"
        onReset={(event) => event.preventDefault()}
      >
        <Controls />
        <Button type="reset">Reset</Button>
      </form>

      <form {...formProps} id="action" data-testid="action" {...formAction(save)}>
        <Controls />
        <Button type="submit">Save</Button>
      </form>

      <Settings />
      <Saved />
      <Rejected />
      <Accepted />
      <Next />

      <div onReset={(event) => event.stopPropagation()}>
        <form {...formProps} id="stopped" data-testid="stopped">
          <Controls />
          <Button type="reset">Reset</Button>
        </form>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
