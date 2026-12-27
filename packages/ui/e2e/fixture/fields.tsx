// Input, Textarea, Number Field and Label, for fields.spec.ts.
import {
  Button,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Label,
  NumberField,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { formAction } from "./form-action.ts";

const sizes = ["sm", "md", "lg"] as const;

const states = [
  ["valid", {}],
  ["read-only", { readOnly: true }],
  ["invalid", { "aria-invalid": true }],
  ["disabled", { disabled: true }],
] as const;

/** React resets the form itself once the action is done. */
function Saved() {
  const [saves, setSaves] = useState<string[]>([]);
  const [code, setCode] = useState("");
  return (
    <form
      data-testid="form"
      {...formAction((data) => {
        const save = ["guests", "name", "note", "code"].map((key) => `${key}=${data.get(key)}`);
        setSaves((all) => [...all, save.join(" ")]);
      })}
    >
      <NumberField aria-label="Saved guests" name="guests" defaultValue={2} />
      <Input aria-label="Saved name" name="name" defaultValue="Ada" />
      <Textarea aria-label="Saved note" name="note" defaultValue="Hello" />
      <Input aria-label="Saved code" name="code" value={code} onValueChange={setCode} />
      <Button type="submit">Send</Button>
      <Button type="reset">Start again</Button>
      <output data-testid="saves">{saves.join(", ")}</output>
    </form>
  );
}

const gap = { display: "flex", gap: 8, width: 304 } as const;

/** Rows as narrow as a phone, where a field has to give way. */
function NarrowRows() {
  const number = <NumberField aria-label="Guests" defaultValue={2} />;
  return (
    <>
      <div data-testid="row-button" style={gap}>
        <NumberField aria-label="Guests" defaultValue={2} size="lg" />
        <Button size="lg" style={{ flexShrink: 0 }}>
          Add to basket
        </Button>
      </div>
      <div data-testid="row-two" style={gap}>
        {number}
        {number}
      </div>
      <div data-testid="row-wrapped" style={gap}>
        <div style={{ flex: 1 }}>{number}</div>
        <div style={{ flex: 1 }}>{number}</div>
      </div>
      <div
        data-testid="row-grid"
        style={{ ...gap, display: "grid", gridTemplateColumns: "1fr 1fr" }}
      >
        {number}
        {number}
      </div>
    </>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, maxWidth: 300 }}>
      {sizes.map((size) => (
        <div key={size}>
          <Button data-testid={`button-${size}`} size={size}>
            Save
          </Button>
          <Input data-testid={`input-${size}`} aria-label="Name" size={size} />
          <NumberField
            data-testid={`number-field-${size}`}
            aria-label="Guests"
            defaultValue={2}
            size={size}
          />
          <Input data-testid={`file-${size}`} aria-label="Photo" type="file" size={size} />
        </div>
      ))}
      <Input data-testid="input" aria-label="Name" />
      <Textarea data-testid="textarea" aria-label="Message" />
      <NumberField data-testid="number-field" aria-label="Guests" defaultValue={2} />
      {/* styles.css holds the class: a chart uses it. */}
      <NumberField
        data-testid="number-field-short"
        aria-label="Guests"
        defaultValue={2}
        className="h-8"
      />
      <Saved />
      {states.map(([state, props]) => (
        <div key={state}>
          <Input data-testid={`input-${state}`} aria-label="Name" defaultValue="Ada" {...props} />
          <Textarea data-testid={`textarea-${state}`} aria-label="Message" {...props} />
          <NumberField
            data-testid={`number-field-${state}`}
            aria-label="Guests"
            defaultValue={2}
            {...props}
          />
        </div>
      ))}
      <NumberField data-testid="number-field-at-min" aria-label="Guests" defaultValue={1} min={1} />
      <NarrowRows />
      <NumberField
        data-testid="number-field-host"
        aria-label="Guests"
        defaultValue={2}
        className="host-look"
      />
      <Input data-testid="file-padded" aria-label="Photo" type="file" className="host-padding" />
      <Input data-testid="file-disabled" aria-label="Photo" type="file" disabled />
      <fieldset disabled>
        <Input data-testid="input-fieldset" aria-label="Name" />
        <NumberField data-testid="number-field-fieldset" aria-label="Guests" defaultValue={2} />
        <NumberField
          data-testid="number-field-fieldset-at-min"
          aria-label="Guests"
          defaultValue={1}
          min={1}
        />
      </fieldset>
      <Label data-testid="label-around">
        <span>Rooms</span> <NumberField defaultValue={5} />
      </Label>
      <Label data-testid="label">
        <Checkbox /> Daily email
      </Label>
      <Label data-testid="label-disabled">
        <Checkbox disabled /> Weekly email
      </Label>
      <Field disabled>
        <FieldLabel data-testid="field-label-disabled">City</FieldLabel>
        <Input />
      </Field>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
