import {
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldInUse,
  FieldLabel,
  Form,
  Input,
  NumberField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  TagsInput,
  Textarea,
} from "glowyx-ui";
import { type ReactElement, useState } from "react";

export function Theirs() {
  const [by, setBy] = useState<{ id: string; name: string } | null>(null);
  const [value, setValue] = useState("Summer");
  return (
    <div style={{ padding: 24, width: 280 }}>
      <Form
        onFormSubmit={(values) => {
          document.body.dataset.sent = String(values.title);
        }}
      >
        <FieldInUse by={by}>
          <Field name="title">
            <FieldLabel>Title</FieldLabel>
            <Input value={value} onChange={(event) => setValue(event.target.value)} />
          </Field>
        </FieldInUse>
      </Form>
      {/* The other person's doing: nobody presses anything here. */}
      <div data-testid="arrive" onPointerEnter={() => setBy({ id: "ben", name: "Ben" })}>
        Ben arrives
      </div>
      <div data-testid="type" onPointerEnter={() => setValue("Summer plan for everybody")}>
        Ben types
      </div>
    </div>
  );
}

const fruits = ["Apple", "Apricot", "Banana"];

/** One of each kind of control. What any of them changes is written on the body. */
export const Kinds = () => <AllKinds isTold={false} />;
/** The same, and each is told by its own readOnly. */
export const KindsTold = () => <AllKinds isTold />;

function AllKinds({ isTold }: { isTold: boolean }) {
  const [by, setBy] = useState<{ id: string; name: string } | null>(null);
  const tell = (name: string) => () => {
    document.body.dataset.changed = `${document.body.dataset.changed ?? ""} ${name}`;
  };
  const kinds = (readOnly: boolean | undefined): Record<string, ReactElement> => ({
    Text: <Input defaultValue="one two" readOnly={readOnly} onChange={tell("Text")} />,
    Area: <Textarea defaultValue="one two" readOnly={readOnly} onChange={tell("Area")} />,
    Number: (
      <NumberField
        defaultValue={2}
        readOnly={readOnly}
        onValueChange={tell("Number")}
        locale="en-US"
      />
    ),
    Tags: <TagsInput defaultValue={["a", "b"]} readOnly={readOnly} onValueChange={tell("Tags")} />,
    Day: (
      <DatePicker
        defaultValue="2026-12-24"
        readOnly={readOnly}
        onValueChange={tell("Day")}
        locale="en-GB"
      >
        <DatePickerField />
        <DatePickerContent />
      </DatePicker>
    ),
    Fruit: (
      <Combobox
        items={fruits}
        readOnly={readOnly}
        defaultValue="Apple"
        onValueChange={tell("Fruit")}
      >
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxList>
            {(fruit: string) => (
              <ComboboxItem key={fruit} value={fruit}>
                {fruit}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    ),
    Size: (
      <Select defaultValue="s" readOnly={readOnly} onValueChange={tell("Size")}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="s">Small</SelectItem>
          <SelectItem value="l">Large</SelectItem>
        </SelectContent>
      </Select>
    ),
    Sent: <Checkbox readOnly={readOnly} onCheckedChange={tell("Sent")} />,
    On: <Switch readOnly={readOnly} onCheckedChange={tell("On")} />,
    Volume: <Slider disabled={readOnly} defaultValue={50} onValueChange={tell("Volume")} />,
    File: <input type="file" disabled={readOnly} onChange={tell("File")} />,
    Range: <input type="range" onChange={tell("Range")} disabled={readOnly} />,
  });
  const field = (name: string, readOnly?: boolean) => (
    <Field>
      <FieldLabel>{name}</FieldLabel>
      {kinds(readOnly)[name]}
    </Field>
  );
  return (
    <div style={{ padding: 24, width: 320, display: "grid", gap: 12 }}>
      <div data-testid="arrive" onPointerEnter={() => setBy({ id: "ben", name: "Ben" })}>
        Ben arrives
      </div>
      {Object.keys(kinds(false)).map((name) => (
        <FieldInUse key={name} by={by} data-testid={name} onClaim={tell(`claim-${name}`)}>
          {isTold ? ({ readOnly }) => field(name, readOnly) : field(name)}
        </FieldInUse>
      ))}
    </div>
  );
}
