// An Input, which takes the focus itself, and a Number Field, whose frame shows it, in each look.
import { Field, FieldVariantProvider, Input, NumberField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    {(["outline", "soft", "plain"] as const).map((look) => (
      <FieldVariantProvider key={look} variant={look}>
        <Input aria-label={`${look} box`} />
        <NumberField aria-label={`${look} frame`} />
        <Field invalid>
          <Input aria-label={`${look} box wrong`} />
          <NumberField aria-label={`${look} frame wrong`} />
        </Field>
        <Input aria-label={`${look} box off`} disabled />
        <NumberField aria-label={`${look} frame off`} disabled />
      </FieldVariantProvider>
    ))}
  </main>,
);
