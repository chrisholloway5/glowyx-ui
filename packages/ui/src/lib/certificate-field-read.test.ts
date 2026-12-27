import { describe, expect, it } from "vitest";
import {
  ecCertificate,
  ecKey,
  ecKeyOne,
  oldCertificate,
  rsaCertificate,
  rsaKey,
  rsaKeyOne,
} from "../../test/certificates.js";
import { countCertificates, matchKey, readCertificate } from "./certificate-field-read.js";

const info = (pem: string) => {
  const read = readCertificate(pem);
  if ("error" in read) throw new Error(read.error);
  return read;
};

describe("readCertificate", () => {
  it("reads an RSA certificate with its names and addresses", () => {
    expect(info(rsaCertificate)).toEqual({
      subject: "app.example.com",
      issuer: "app.example.com",
      names: ["app.example.com", "*.api.example.com", "192.0.2.10"],
      from: "2026-01-01T00:00:00Z",
      to: "2036-01-01T00:00:00Z",
      serial: "40:CE:CE:14:74:22:49:36:02:7F:C9:47:50:4C:ED:96:7F:35:A4:4F",
    });
  });

  it("reads letters beyond ASCII and a year after 2049", () => {
    const read = info(ecCertificate);
    expect(read.subject).toBe("Örebro Ljus");
    expect(read.to).toBe("2051-01-01T00:00:00Z");
    expect(read.names).toEqual(["ljus.example"]);
  });

  it("reads the first version, without names, by its organisation", () => {
    const read = info(oldCertificate);
    expect(read.subject).toBe("Old Mill");
    expect(read.names).toEqual([]);
  });

  it("takes Windows line ends and blanks around the lines", () => {
    const windows = `\r\n\r\n   ${rsaCertificate.replaceAll("\n", "  \r\n  ")}`;
    expect(info(windows).subject).toBe("app.example.com");
  });

  it("takes the first of a chain and counts it", () => {
    const chain = `${ecCertificate}${rsaCertificate}`;
    expect(info(chain).subject).toBe("Örebro Ljus");
    expect(countCertificates(chain)).toBe(2);
  });

  it("says what is wrong", () => {
    expect(readCertificate("hello")).toEqual({ error: "not-pem" });
    expect(readCertificate(rsaKey)).toEqual({ error: "key-instead" });
    const broken = rsaCertificate.replace("MII", "!!!");
    expect(readCertificate(broken)).toEqual({ error: "broken" });
    const cut = rsaCertificate.replace(/\n[^\n]+\n-----END/, "\n-----END");
    expect(readCertificate(cut)).toEqual({ error: "broken" });
    expect(readCertificate("-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----")).toEqual(
      {
        error: "broken",
      },
    );
  });
});

describe("matchKey", () => {
  it("finds the key of an RSA certificate in both its forms", () => {
    expect(matchKey(rsaCertificate, rsaKey)).toBe("fits");
    expect(matchKey(rsaCertificate, rsaKeyOne)).toBe("fits");
  });

  it("finds the key of an elliptic curve in both its forms", () => {
    expect(matchKey(ecCertificate, ecKey)).toBe("fits");
    expect(matchKey(ecCertificate, ecKeyOne)).toBe("fits");
  });

  it("sees a key of another certificate", () => {
    expect(matchKey(rsaCertificate, ecKey)).toBe("differs");
    expect(matchKey(ecCertificate, rsaKeyOne)).toBe("differs");
  });

  it("sees a key of the same kind and length that isn't the one", () => {
    const lines = ecKeyOne.split("\n");
    const at = lines.findIndex((line) => line.startsWith("-----END")) - 1;
    const last = lines[at] as string;
    lines[at] = `${last.startsWith("A") ? "B" : "A"}${last.slice(1)}`;
    expect(matchKey(ecCertificate, lines.join("\n"))).toBe("differs");
  });

  it("says that it doesn't know where a file says too little", () => {
    expect(matchKey("nothing", rsaKey)).toBe("unknown");
    expect(matchKey(rsaCertificate, "nothing")).toBe("unknown");
    expect(matchKey(rsaCertificate, rsaKey.replace("MII", "!!!"))).toBe("unknown");
  });
});
