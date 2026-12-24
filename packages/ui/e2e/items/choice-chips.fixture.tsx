import { ChoiceChip, ChoiceChips, Field, FieldLabel } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cities = ["Oslo", "Bergen", "Malmö", "Lund", "Turku", "Espoo", "Aarhus", "Odense", "Umeå"];
const chips = cities.map((name) => (
  <ChoiceChip key={name} value={name}>
    {name}
  </ChoiceChip>
));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 300 }}>
    <ChoiceChips aria-label="Wrap" multiple>
      {chips}
    </ChoiceChips>
    <ChoiceChips aria-label="Scroll" overflow="scroll" defaultValue="Aarhus">
      {chips}
    </ChoiceChips>
    <ChoiceChips aria-label="More" overflow="more" limit={3}>
      {chips}
    </ChoiceChips>
    <Field disabled>
      <FieldLabel>Closed</FieldLabel>
      <ChoiceChips overflow="scroll">{chips}</ChoiceChips>
    </Field>
    <div style={{ height: 2000 }} />
  </main>,
);
