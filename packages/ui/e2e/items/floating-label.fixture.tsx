import {
  FloatingField,
  Input,
  NativeSelect,
  NativeSelectOption,
  PasswordField,
  PhoneInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "glowyx-ui";
import type { CSSProperties } from "react";

const long = "Allergies and medicines that the kitchen should know about before you come";

export const Forms = () => (
  <main style={{ padding: 20, width: 300 }}>
    <form>
      {(["inside", "border"] as const).map((variant) => (
        <div key={variant} style={{ display: "grid", gap: 16, marginBottom: 16 }}>
          <FloatingField variant={variant} label={`Email ${variant}`}>
            <Input placeholder="you@example.com" />
          </FloatingField>
          <FloatingField variant={variant} label={`Filled ${variant}`}>
            <Input defaultValue="Ines" />
          </FloatingField>
          <FloatingField variant={variant} label={`${long} ${variant}`}>
            <Input />
          </FloatingField>
          <FloatingField variant={variant} label={`Note ${variant}`}>
            <Textarea />
          </FloatingField>
        </div>
      ))}
      <FloatingField label="Password">
        <PasswordField />
      </FloatingField>
      <FloatingField label="Phone">
        <PhoneInput defaultCountry="NL" />
      </FloatingField>
      <FloatingField label="Nights">
        <NativeSelect placeholder="Choose">
          <NativeSelectOption value="1">1 night</NativeSelectOption>
        </NativeSelect>
      </FloatingField>
      <FloatingField label="Room">
        <Select items={{ attic: "Attic" }}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a room" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="attic">Attic</SelectItem>
          </SelectContent>
        </Select>
      </FloatingField>
      <button type="reset">Reset</button>
    </form>
  </main>
);

/** What the class `fields-underline` says of a page's fields, and what a page with more room in them says. */
const underline = {
  "--glowyx-fields-line": "transparent",
  "--glowyx-fields-line-below": "#000",
  "--glowyx-fields-pad": "0px",
  "--glowyx-fields-corner": "0px",
} as CSSProperties;

export const Underlined = () => (
  <main style={{ padding: 20, width: 300 }}>
    <div style={underline}>
      <FloatingField label="Email">
        <Input />
      </FloatingField>
    </div>
    <div style={{ "--glowyx-pad-field-md": "24px" } as CSSProperties}>
      <FloatingField label="Roomy">
        <Input />
      </FloatingField>
    </div>
  </main>
);
