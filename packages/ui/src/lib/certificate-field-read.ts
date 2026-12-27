/*
 * Reads what a certificate or a private key says about itself, from its PEM text. It checks no
 * signature and no chain. Only the fields below are read; nothing else is guessed.
 */

/** What a certificate says. An empty text is a field that the certificate doesn't have. */
export interface CertificateInfo {
  /** The common name of whom it is for, or else the organisation. */
  subject: string;
  /** The same of who gave it out. */
  issuer: string;
  /** The names and addresses it holds for: its subject alternative names. */
  names: string[];
  /** When it begins to hold, such as "2026-01-01T00:00:00Z". */
  from: string;
  /** When it ends. */
  to: string;
  /** Its number, in pairs: "40:CE:…". */
  serial: string;
  /** A short form of the whole, when the one who tells you has it. */
  fingerprint?: string | undefined;
}

export type CertificateProblem = "not-pem" | "key-instead" | "broken";

interface Node {
  tag: number;
  body: Uint8Array;
}

/** A PEM block: its label and the text between the lines. */
function blocks(pem: string): { label: string; text: string }[] {
  const found: { label: string; text: string }[] = [];
  let open: { label: string; lines: string[] } | null = null;
  for (const raw of pem.split("\n")) {
    const line = raw.trim();
    const edge = /^-----(BEGIN|END) ([A-Z0-9 ]+)-----$/.exec(line);
    if (edge?.[1] === "BEGIN") open = { label: edge[2] as string, lines: [] };
    else if (edge && open && edge[2] === open.label) {
      found.push({ label: open.label, text: open.lines.join("\n") });
      open = null;
    } else open?.lines.push(line);
  }
  return found;
}

function bytesOf(base64: string): Uint8Array {
  const clean = base64.replace(/\s/g, "");
  // `atob` throws for every other sign, but takes a text without the signs at its end. Servers don't.
  if (clean.length % 4 !== 0) throw new Error("base64");
  return Uint8Array.from(atob(clean), (letter) => letter.charCodeAt(0));
}

/** The values that stand one after the other in `bytes`, in DER. */
function read(bytes: Uint8Array): Node[] {
  const nodes: Node[] = [];
  let at = 0;
  const next = () => {
    if (at >= bytes.length) throw new Error("short");
    return bytes[at++] as number;
  };
  while (at < bytes.length) {
    const tag = next();
    let length = next();
    if (length > 127) {
      const count = length & 127;
      if (count === 0 || count > 4) throw new Error("length");
      length = 0;
      for (let i = 0; i < count; i++) length = length * 256 + next();
    }
    if (at + length > bytes.length) throw new Error("short");
    nodes.push({ tag, body: bytes.subarray(at, at + length) });
    at += length;
  }
  return nodes;
}

const SEQUENCE = 0x30;

function inside(node: Node | undefined, tag = SEQUENCE): Node[] {
  if (node?.tag !== tag) throw new Error("kind");
  return read(node.body);
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(":");

/** A number without the zero that only says it isn't negative. The number 0 keeps its own. */
const unsigned = (bytes: Uint8Array) =>
  bytes[0] === 0 && bytes.length > 1 ? bytes.subarray(1) : bytes;

/**
 * A name with a mark for each sign that can't be seen or that turns the text round: a line end in a
 * name would look like two names, and a zero has passed for the end of one.
 */
const visible = (text: string) =>
  text.replace(/[\p{Cc}\u061C\u200E\u200F\u2028-\u202E\u2066-\u2069]/gu, "\uFFFD");

/** UTF8String, PrintableString, IA5String, T61String and BMPString. Others say nothing. */
function textOf({ tag, body }: Node): string {
  if (tag === 0x0c) return new TextDecoder().decode(body);
  if (tag === 0x13 || tag === 0x16 || tag === 0x14) return String.fromCharCode(...body);
  if (tag !== 0x1e) return "";
  let text = "";
  for (let i = 0; i + 1 < body.length; i += 2) {
    text += String.fromCharCode((body[i] as number) * 256 + (body[i + 1] as number));
  }
  return text;
}

/** The common name (2.5.4.3), or else the organisation (2.5.4.10). */
function nameOf(node: Node | undefined): string {
  const fields = new Map<string, string>();
  for (const set of inside(node)) {
    for (const pair of inside(set, 0x31)) {
      const [id, value] = inside(pair);
      if (id && value) fields.set(hex(id.body), visible(textOf(value)));
    }
  }
  return fields.get("55:04:03") || fields.get("55:04:0A") || "";
}

function timeOf(node: Node | undefined): string {
  const text = node ? String.fromCharCode(...node.body) : "";
  const short = node?.tag === 0x17;
  const whole = short ? `${text < "5" ? "20" : "19"}${text}` : text;
  const parts = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/.exec(whole);
  if (!parts || (!short && node?.tag !== 0x18)) throw new Error("time");
  const [, year, month, day, hour, minute, second] = parts;
  const time = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  // A 30th of February is another day in one browser and none in the next.
  if (new Date(`${time}Z`).toISOString() !== `${time}.000Z`) throw new Error("time");
  return `${time}Z`;
}

/** An address of four or sixteen bytes. Any other isn't one. */
function address(bytes: Uint8Array): string[] {
  if (bytes.length === 4) return [bytes.join(".")];
  if (bytes.length !== 16) return [];
  const groups = [];
  for (let i = 0; i < 16; i += 2) {
    groups.push(((bytes[i] as number) * 256 + (bytes[i + 1] as number)).toString(16));
  }
  return [groups.join(":")];
}

/** Subject alternative names (2.5.29.17): domains and addresses. */
function namesOf(extensions: Node | undefined): string[] {
  if (!extensions) return [];
  for (const extension of inside(read(extensions.body)[0])) {
    const parts = inside(extension);
    if (!parts[0] || hex(parts[0].body) !== "55:1D:11") continue;
    const value = parts.at(-1) as Node;
    return inside(read(value.body)[0]).flatMap(({ tag, body }) =>
      tag === 0x82 ? [visible(String.fromCharCode(...body))] : tag === 0x87 ? address(body) : [],
    );
  }
  return [];
}

/** The parts of the first certificate, and how many stand in the text. */
function certificate(
  pem: string,
): { parts: Node[]; count: number } | { error: CertificateProblem } {
  const found = blocks(pem);
  const certificates = found.filter(({ label }) => label === "CERTIFICATE");
  if (!certificates[0]) {
    const key = found.some(({ label }) => label.endsWith("PRIVATE KEY"));
    return { error: key ? "key-instead" : "not-pem" };
  }
  const [whole] = read(bytesOf(certificates[0].text));
  const [tbs] = inside(whole);
  const parts = inside(tbs);
  // The version stands in front, but not in a certificate of the first version.
  return { parts: parts[0]?.tag === 0xa0 ? parts.slice(1) : parts, count: certificates.length };
}

/**
 * Reads the first certificate of a PEM text. A chain is in the order of the file: the first counts.
 */
export function readCertificate(pem: string): CertificateInfo | { error: CertificateProblem } {
  try {
    const found = certificate(pem);
    if ("error" in found) return found;
    const [serial, , issuer, validity, subject, , ...rest] = found.parts;
    const [from, to] = inside(validity);
    if (serial?.tag !== 0x02) return { error: "broken" };
    return {
      subject: nameOf(subject),
      issuer: nameOf(issuer),
      names: namesOf(rest.find(({ tag }) => tag === 0xa3)),
      from: timeOf(from),
      to: timeOf(to),
      serial: hex(unsigned(serial.body)),
    };
  } catch {
    return { error: "broken" };
  }
}

/** How many certificates the text holds. */
export function countCertificates(pem: string): number {
  return blocks(pem).filter(({ label }) => label === "CERTIFICATE").length;
}

/** An RSA key by its modulus. */
function rsa(modulus: Node | undefined): string[] {
  if (modulus?.tag !== 0x02 || modulus.body.length < 2) throw new Error("key");
  return [`rsa ${hex(unsigned(modulus.body))}`];
}

/**
 * An elliptic curve's key by its point: as it is written and, when that is the long form, in the
 * short one too, which has one coordinate and whether the other is odd.
 */
function curve(bits: Uint8Array): string[] {
  const point = bits.subarray(1);
  if (point.length < 3) throw new Error("key");
  const written = `ec ${hex(point)}`;
  if (point[0] !== 4) return [written];
  const short = point.slice(0, (point.length + 1) / 2);
  short[0] = 2 + ((point.at(-1) as number) & 1);
  return [written, `ec ${hex(short)}`];
}

/** The public half as the certificate has it, in each way to write it. */
function publicOfCertificate(spki: Node | undefined): string[] {
  const [algorithm, bits] = inside(spki);
  const [id] = inside(algorithm);
  if (bits?.tag !== 0x03 || !id) throw new Error("key");
  // 1.2.840.113549.1.1.1 is RSA, 1.2.840.10045.2.1 is an elliptic curve.
  if (hex(id.body) === "2A:86:48:86:F7:0D:01:01:01") {
    return rsa(inside(read(bits.body.subarray(1))[0])[0]);
  }
  if (hex(id.body) === "2A:86:48:CE:3D:02:01") return curve(bits.body);
  throw new Error("kind");
}

/** The public half that a private key carries beside its secret. */
function publicOfKey(pem: string): string[] {
  const key = blocks(pem).find(({ label }) => label.endsWith("PRIVATE KEY"));
  if (!key) throw new Error("key");
  let parts = inside(read(bytesOf(key.text))[0]);
  // PKCS #8 wraps the key of one kind: version, algorithm, bytes.
  if (parts[1]?.tag === SEQUENCE && parts[2]?.tag === 0x04) parts = inside(read(parts[2].body)[0]);
  // SEC 1, an elliptic curve: version, secret, curve, point.
  if (parts[1]?.tag === 0x04) {
    const [bits] = inside(
      parts.find(({ tag }) => tag === 0xa1),
      0xa1,
    );
    if (!bits) throw new Error("no point");
    return curve(bits.body);
  }
  // PKCS #1, RSA: version, modulus, exponent and the secret numbers.
  if (parts.length < 9) throw new Error("kind");
  return rsa(parts[1]);
}

/**
 * Whether certificate and key belong together: the public half in the key file is the one in the
 * certificate. `"unknown"` when a file doesn't say, such as for a kind of key that isn't read.
 */
export function matchKey(certificatePem: string, keyPem: string): "fits" | "differs" | "unknown" {
  try {
    const found = certificate(certificatePem);
    if ("error" in found) return "unknown";
    const own = publicOfKey(keyPem);
    const other = publicOfCertificate(found.parts[5]);
    // The short form counts only where one of them has no other.
    const at = own.length === other.length ? 0 : -1;
    return own.at(at) === other.at(at) ? "fits" : "differs";
  } catch {
    return "unknown";
  }
}
