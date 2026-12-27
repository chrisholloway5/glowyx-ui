import { CertificateField, Field, FieldLabel, Form } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function CertificateInAForm() {
  return (
    <Form style={{ padding: 16 }}>
      <Field name="outer">
        <FieldLabel>Outer</FieldLabel>
        <CertificateField name="tls" parts={["certificate", "key"]} />
      </Field>
    </Form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<CertificateInAForm />);
