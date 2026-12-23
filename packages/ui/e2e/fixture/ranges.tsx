// Slider and Progress in each state that ranges.spec.ts looks at.
import { DirectionProvider } from "@base-ui/react/direction-provider";
import {
  Field,
  FieldError,
  Progress,
  ProgressLabel,
  ProgressValue,
  Slider,
  SliderLabel,
  SliderValue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const range = ["Minimum price", "Maximum price"];

/** A slider in a form, which says what it was told to commit. */
function Dragged({ controlled }: { controlled: boolean }) {
  const name = controlled ? "owned" : "own";
  const [value, setValue] = useState(20);
  const [committed, setCommitted] = useState<number[]>([]);
  return (
    <form data-testid={name}>
      <Slider
        name="level"
        aria-label={name}
        {...(controlled ? { value } : { defaultValue: 20 })}
        onValueChange={setValue}
        onValueCommitted={(next) => setCommitted((before) => [...before, next])}
      />
      <output>{committed.join()}</output>
    </form>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 24, width: 320, padding: 24 }}>
      <Slider data-testid="low" defaultValue={20} aria-label="Low" />
      <Slider data-testid="high" defaultValue={80} aria-label="High" />
      <Slider data-testid="labelled" defaultValue={40}>
        <SliderLabel>Zoom</SliderLabel>
        <SliderValue />
      </Slider>
      <span id="contrast">Contrast</span>
      <Slider data-testid="labelled-by" defaultValue={60} aria-labelledby="contrast" />
      <Slider data-testid="range" defaultValue={[20, 80]} aria-label="Price" thumbLabels={range} />
      <Slider data-testid="ends" defaultValue={[0, 100]} thumbLabels={range} />
      <Slider data-testid="upright" defaultValue={50} orientation="vertical" aria-label="Upright" />
      <Slider data-testid="disabled" defaultValue={50} disabled>
        <SliderLabel>Locked</SliderLabel>
        <SliderValue />
      </Slider>
      <Field invalid data-testid="invalid">
        <Slider defaultValue={10}>
          <SliderLabel>Volume</SliderLabel>
        </Slider>
        <FieldError match>Too low.</FieldError>
      </Field>
      <Field invalid data-testid="invalid-disabled">
        <Slider defaultValue={10} disabled aria-label="Refused" />
      </Field>
      <form data-testid="reset">
        <Slider name="price" defaultValue={[20, 80]} thumbLabels={["From", "To"]} />
        <button type="reset">Reset</button>
      </form>
      <form data-testid="action" action={async () => {}}>
        <Slider name="tip" defaultValue={10} aria-label="Tip" />
        <button type="submit">Save</button>
      </form>
      <Dragged controlled />
      <Dragged controlled={false} />
      <DirectionProvider direction={document.documentElement.dir === "rtl" ? "rtl" : "ltr"}>
        <Slider data-testid="directed" defaultValue={50} aria-label="Directed" />
      </DirectionProvider>
      <Progress data-testid="progress-low" value={20} aria-label="Low progress" />
      <Progress data-testid="progress-high" value={80} aria-label="High progress" />
      <Progress data-testid="progress-full" value={100} aria-label="Full progress" />
      <Progress data-testid="progress-labelled" value={40}>
        <ProgressLabel>Upload</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress data-testid="progress-busy" value={null}>
        <ProgressLabel>Preparing</ProgressLabel>
      </Progress>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
