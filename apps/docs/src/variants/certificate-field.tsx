import { CertificateField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/certificate-field.ts";

export default function CertificateFieldVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <CertificateField
      size={size}
      now="2027-03-01T12:00:00Z"
      stored={{
        subject: "app.example.com",
        issuer: "Quiet Harbour Signing",
        names: ["app.example.com"],
        from: "2026-03-10T00:00:00Z",
        to: "2027-03-10T00:00:00Z",
        serial: "40:CE",
      }}
    />
  );
}
