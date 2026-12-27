import { CertificateField, Field, FieldLabel, Form } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { ecCertificate } from "../../test/certificates.js";

function CertificateInAForm() {
  return (
    <>
      <Form style={{ padding: 16 }}>
        <Field name="outer">
          <FieldLabel>Outer</FieldLabel>
          <CertificateField name="tls" parts={["certificate", "key"]} />
        </Field>
      </Form>
      <form id="second" style={{ padding: 16 }}>
        <CertificateField
          name="old"
          defaultValue={{ certificate: ecCertificate }}
          labels={{ certificate: "Old one", replaceCertificate: "Replace the old one" }}
        />
        <button type="reset">Reset</button>
      </form>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<CertificateInAForm />);
