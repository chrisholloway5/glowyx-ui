import type { CertificateFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CertificateFieldOwnProps> = {
  value: {
    type: "{ certificate?: string; key?: string }",
    description: "The PEM texts. Use with onValueChange to control them.",
  },
  defaultValue: {
    type: "{ certificate?: string; key?: string }",
    description: "The texts at the start.",
  },
  onValueChange: {
    type: "(value, details: { info }) => void",
    description:
      "Runs when a text is pasted, typed, read from a file or taken away. info has the facts when the certificate could be read.",
  },
  parts: {
    type: 'readonly ("certificate" | "key")[]',
    default: '["certificate"]',
    description: "Which fields it asks for.",
  },
  expectedName: {
    type: "string",
    description: "A name the certificate has to cover. *. stands for one label.",
  },
  warnDays: {
    type: "number",
    default: "30",
    description: "How many days before the end it says that the end is near.",
  },
  stored: {
    type: "CertificateInfo",
    description: "What the server has: only its facts show, with Replace.",
  },
  name: {
    type: "string",
    description: "The name in a form. With both parts, name.certificate and name.key.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the space.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "A form does not send without a text in each part.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the fields and buttons out of use.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows, and changes nothing.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's",
    description: "The language of the dates.",
  },
  timeZone: {
    type: "string",
    default: "the reader's",
    description: "The time zone of the dates.",
  },
  now: {
    type: "string | number | Date",
    default: "the reader's clock",
    description:
      "The time on the server, for what its HTML says. In the browser the reader's clock counts.",
  },
  labels: {
    type: "Partial<Labels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "certificate-field",
  title: "Certificate Field",
  description:
    "Takes a certificate or key and says whose it is, until when it holds, and if both fit.",
  category: "forms",
  keywords: ["ssl certificate", "tls", "pem upload", "private key", "https settings"],
  imports: ["CertificateField"],
  usage:
    'export function Tls() {\n  return (\n    <CertificateField\n      name="tls"\n      parts={["certificate", "key"]}\n      expectedName="app.example.com"\n    />\n  );\n}',
  examples: ["certificate-field-basic", "certificate-field-pair", "certificate-field-ending"],
  exampleTitles: {
    "certificate-field-basic": "A certificate",
    "certificate-field-pair": "A certificate and its key",
    "certificate-field-ending": "What the server has, past its end",
  },
  notes: [
    {
      id: "checks",
      title: "What it checks",
      text: "It reads the certificate and compares the public half in the key file with the one in the certificate. It checks no signature, no chain of trust and no revocation, and it sends nothing anywhere. Check again on your server. Ed25519 and locked keys show as not checked. A file in DER form, which is no text, is not read.",
    },
    {
      id: "key",
      title: "The private key",
      text: "A key stands in its field while somebody types it, and nowhere in the page's HTML, neither here nor from a server. Once it has been added the page only says so, and a key that is not kept is forgotten. With name it is sent with the form, as name.key. Do not give a stored key back to the browser: pass stored with the facts your server read.",
    },
    {
      id: "reading",
      title: "Reading on your own",
      text: "readCertificate(pem) gives the same facts in your code, or what is wrong: not-pem, key-instead or broken.",
    },
  ],
  props: [{ component: "CertificateField", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  accessibility:
    "Each field has a label; what is wrong stands under it and is tied to it. The facts are a description list, and are said in one sentence when they come. After Replace the focus is in the field. Every state has a sign and words, not only a colour.",
} as const satisfies Item;
