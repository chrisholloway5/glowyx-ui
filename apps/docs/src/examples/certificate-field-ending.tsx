import { CertificateField } from "glowyx-ui";

export default function CertificateFieldEnding() {
  return (
    <CertificateField
      stored={{
        subject: "app.example.com",
        issuer: "Quiet Harbour Signing",
        names: ["app.example.com", "www.app.example.com"],
        from: "2025-03-10T00:00:00Z",
        to: "2026-03-10T00:00:00Z",
        serial: "40:CE:CE:14:74:22:49:36",
      }}
      className="w-full max-w-lg"
    />
  );
}
