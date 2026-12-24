import {
  FloatingField,
  Input,
  NativeSelect,
  NativeSelectOption,
  PasswordField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "Allergies and medicines that the kitchen should know about before you come";

createRoot(document.getElementById("root") as HTMLElement).render(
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
  </main>,
);
