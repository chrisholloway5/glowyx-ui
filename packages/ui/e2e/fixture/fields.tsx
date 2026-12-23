// Input, Textarea and Number Field, for fields.spec.ts.
import { Button, Input, NumberField, Textarea } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const sizes = ["sm", "md", "lg"] as const;

function App() {
  return (
    <main style={{ display: "grid", gap: 16, maxWidth: 300 }}>
      {sizes.map((size) => (
        <div key={size}>
          <Button data-testid={`button-${size}`} size={size}>
            Save
          </Button>
          <Input data-testid={`input-${size}`} aria-label="Name" size={size} />
          <NumberField
            data-testid={`number-field-${size}`}
            aria-label="Guests"
            defaultValue={2}
            size={size}
          />
          <Input data-testid={`file-${size}`} aria-label="Photo" type="file" size={size} />
        </div>
      ))}
      <Input data-testid="input" aria-label="Name" />
      <Textarea data-testid="textarea" aria-label="Message" />
      <NumberField data-testid="number-field" aria-label="Guests" defaultValue={2} />
      {/* styles.css holds the class: a chart uses it. */}
      <NumberField
        data-testid="number-field-short"
        aria-label="Guests"
        defaultValue={2}
        className="h-8"
      />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
