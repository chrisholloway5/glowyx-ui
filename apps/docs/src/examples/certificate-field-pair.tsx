import { CertificateField } from "glowyx-ui";

export default function CertificateFieldPair() {
  return (
    <CertificateField
      name="tls"
      parts={["certificate", "key"]}
      expectedName="app.example.com"
      className="w-full max-w-lg"
    />
  );
}
