import {
  AccessListAdd,
  Field,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <AccessListAdd
        rights={[{ id: "view", label: "Can view and comment on everything in the folder" }]}
        picker={({ value, onValueChange }) => (
          <Field>
            <FieldLabel>People to add</FieldLabel>
            <MultiSelect items={["Ana", "Ben"]} value={value} onValueChange={onValueChange}>
              <MultiSelectField />
              <MultiSelectContent />
            </MultiSelect>
          </Field>
        )}
        onAdd={() => {}}
      />
    </div>,
  );
