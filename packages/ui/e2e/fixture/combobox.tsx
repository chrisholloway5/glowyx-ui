// The Comboboxes that combobox.spec.ts measures, with the controls they stand beside in a form.
import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxList,
  type ComboboxProps,
  Select,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cities = ["Lisbon", "Porto", "Faro"];

function City({
  input,
  ...props
}: Partial<ComboboxProps<string>> & { input: ComboboxInputProps & { "data-testid": string } }) {
  return (
    <Combobox items={cities} defaultValue="Lisbon" {...props}>
      <ComboboxInput aria-label={input["data-testid"]} showClear {...input} />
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
  );
}

function App() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size}>
          <City input={{ "data-testid": size, size }} />
          <Button data-testid={`button-${size}`} size={size}>
            Save
          </Button>
        </div>
      ))}
      <Select defaultValue="Lisbon">
        <SelectTrigger data-testid="select" aria-label="Select">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <City input={{ "data-testid": "default" }} />
      <City input={{ "data-testid": "own-height", className: "h-9 rounded-none" }} />
      <City input={{ "data-testid": "read-only" }} readOnly />
      <City input={{ "data-testid": "invalid", "aria-invalid": true }} />
      <City input={{ "data-testid": "disabled" }} disabled />
      <fieldset disabled style={{ border: 0, margin: 0, padding: 0 }}>
        <City input={{ "data-testid": "in-fieldset" }} />
      </fieldset>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("no #root");
createRoot(root).render(<App />);
