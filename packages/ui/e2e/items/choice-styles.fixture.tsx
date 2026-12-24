// Frames put together from choiceClasses, as a card or an option of a list does it.
import { Checkbox, choiceClasses, RadioGroup, RadioGroupItem } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const { surface, size, selected, states, mark } = choiceClasses;
const card = `${surface} ${size.md} ${selected} ${states}`;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 24 }}>
    <button type="button">Before</button>
    <RadioGroup aria-label="Plan">
      {["Free", "Team"].map((plan) => (
        <label key={plan} data-slot="card" data-testid={plan} className={card}>
          <RadioGroupItem value={plan} />
          {plan}
        </label>
      ))}
    </RadioGroup>
    <label data-slot="card" data-testid="off" className={card}>
      <Checkbox disabled />
      Off
    </label>
    <div data-slot="card" data-testid="wrong" data-selected="" data-invalid="" className={card}>
      Wrong
    </div>
    <div data-slot="card" data-selected="" data-disabled="" className={card}>
      <span data-slot="mark" data-testid="off-mark" className={mark.square} />
      Off, chosen
    </div>
  </main>,
);
