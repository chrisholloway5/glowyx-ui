import { Field, FieldLabel, Form, RecoveryPhraseField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const words = ["apple", "bread", "cabin", "candle", "desk", "echo", "frost", "garden"];

function PhraseInAForm() {
  return (
    <Form style={{ padding: 8 }}>
      <Field name="outer">
        <FieldLabel>Outer</FieldLabel>
        <RecoveryPhraseField
          name="phrase"
          words={words}
          check={(phrase) => phrase[0] === "apple"}
        />
      </Field>
    </Form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<PhraseInAForm />);
