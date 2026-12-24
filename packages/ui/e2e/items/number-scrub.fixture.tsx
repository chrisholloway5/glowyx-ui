import { Field, FieldLabel, NumberField, NumberFieldCompact, NumberScrub } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Scene() {
  return (
    <div style={{ width: 200, padding: 20, height: 2000 }}>
      <NumberFieldCompact
        label="Width"
        handle="W"
        unit="px"
        defaultValue={320}
        expression
        locale="en-US"
        onValueCommitted={(value) => {
          (document.querySelector("output") as HTMLElement).textContent += `${value} `;
        }}
      />
      <Field>
        <FieldLabel>
          <NumberScrub>Budget</NumberScrub>
        </FieldLabel>
        <NumberField defaultValue={10} />
      </Field>
      <output />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Scene />);
