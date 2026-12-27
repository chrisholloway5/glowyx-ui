import { Field, FieldLabel, Form, RecoveryPhraseField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function RecoveryPhraseInAForm() {
  return (
    <Form style={{ padding: 16 }}>
      <Field name="outer">
        <FieldLabel>Outer</FieldLabel>
        <RecoveryPhraseField name="phrase" length={3} />
      </Field>
    </Form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<RecoveryPhraseInAForm />);
