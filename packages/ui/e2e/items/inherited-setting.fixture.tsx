import {
  Checkbox,
  Field,
  FieldLabel,
  Form,
  InheritedSetting,
  NumberField,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <InheritedSetting
        above={{ value: false, from: "Hauptverwaltungsstandortkonfiguration" }}
        format={(value) => (value ? "on" : "off")}
      >
        {({ value, onValueChange }) => (
          <Switch aria-label="Mail" checked={value} onCheckedChange={onValueChange} />
        )}
      </InheritedSetting>
      {/* Every kind of control, in a form and its fields. */}
      <Form>
        <Field name="level">
          <FieldLabel>Level</FieldLabel>
          <InheritedSetting data-testid="slider" above={{ value: 40, from: "Us" }} format={String}>
            {({ value, onValueChange }) => (
              <Slider value={value} onValueChange={(next) => onValueChange(next as number)} />
            )}
          </InheritedSetting>
        </Field>
        <InheritedSetting data-testid="radio" above={{ value: "b", from: "Us" }} format={String}>
          {({ value, onValueChange }) => (
            <RadioGroup
              aria-label="Plan"
              value={value}
              onValueChange={(next) => onValueChange(next as string)}
            >
              <RadioGroupItem value="a" aria-label="A" />
              <RadioGroupItem value="b" aria-label="B" />
            </RadioGroup>
          )}
        </InheritedSetting>
        <Field name="tick">
          <FieldLabel>Tick</FieldLabel>
          <InheritedSetting
            data-testid="checkbox"
            above={{ value: false, from: "Us" }}
            format={String}
          >
            {({ value, onValueChange }) => (
              <Checkbox checked={value} onCheckedChange={onValueChange} />
            )}
          </InheritedSetting>
        </Field>
        <Field name="days">
          <FieldLabel>Days</FieldLabel>
          <InheritedSetting data-testid="number" above={{ value: 30, from: "Us" }} format={String}>
            {({ value, onValueChange }) => (
              <NumberField value={value} onValueChange={(next) => onValueChange(next ?? 0)} />
            )}
          </InheritedSetting>
        </Field>
        <InheritedSetting data-testid="select" above={{ value: "de", from: "Us" }} format={String}>
          {({ value, onValueChange }) => (
            <Select value={value} onValueChange={(next) => onValueChange(next as string)}>
              <SelectTrigger aria-label="Language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="de">de</SelectItem>
                <SelectItem value="en">en</SelectItem>
              </SelectContent>
            </Select>
          )}
        </InheritedSetting>
      </Form>
    </div>,
  );
