import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "certificate-field-read",
  title: "Certificate Reader",
  description: "Reads what a PEM certificate says, and whether a private key goes with it.",
  exports: ["CertificateInfo", "CertificateProblem", "readCertificate"],
} as const satisfies Item;
