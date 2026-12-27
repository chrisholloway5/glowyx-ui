import { describe, expect, it } from "vitest";
import {
  der,
  ecCertificate,
  ecKey,
  ecKeyOne,
  lockedKey,
  odd,
  oddKey,
  oldCertificate,
  pem,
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

const bytesOf = (text: string) =>
  Uint8Array.from(atob(text.split("\n").slice(1, -2).join("")), (letter) => letter.charCodeAt(0));

describe("readCertificate, with what no authority would give out", () => {
  it("reads no certificate that is cut, wherever it is cut, and never throws", () => {
    const whole = [...bytesOf(ecCertificate)];
    for (let end = 0; end < whole.length; end++) {
      expect(readCertificate(pem(whole.slice(0, end))), `cut at ${end}`).toEqual({
        error: "broken",
      });
    }
  });

  it("gives only moments that exist, whichever byte is wrong", () => {
    const whole = [...bytesOf(ecCertificate)];
    for (let at = 0; at < whole.length; at++) {
      for (const byte of [0, 0x30, 0x31, 0x39, 0x80, 0x84, 0xff, (whole[at] as number) ^ 1]) {
        const read = readCertificate(pem(whole.map((old, i) => (i === at ? byte : old))));
        if ("error" in read) continue;
        for (const day of [read.from, read.to]) {
          expect(new Date(day).toISOString(), `byte ${at}`).toBe(day.replace("Z", ".000Z"));
        }
      }
    }
  });

  it.each([
    ["a thirteenth month", der(0x17, "261301000000Z")],
    ["the 30th of February", der(0x17, "260230000000Z")],
    ["a 25th hour", der(0x18, "20260101250000Z")],
    ["a 61st second", der(0x17, "261231235960Z")],
    ["another time zone", der(0x17, "260101000000+0100")],
    ["a text", der(0x0c, "260101000000Z")],
    ["a text with the whole year", der(0x0c, "20260101000000Z")],
  ])("takes %s for broken", (_, to) => {
    expect(readCertificate(odd({ to }))).toEqual({ error: "broken" });
  });

  it("reads years before 1950 and after 2049", () => {
    const years = (from: number[], to: number[]) => {
      const read = info(odd({ from, to }));
      return [read.from.slice(0, 4), read.to.slice(0, 4)];
    };
    expect(years(der(0x17, "500101000000Z"), der(0x17, "491231235959Z"))).toEqual(["1950", "2049"]);
    expect(years(der(0x18, "19490101000000Z"), der(0x18, "99991231235959Z"))).toEqual([
      "1949",
      "9999",
    ]);
  });

  it("writes the number 0, which some old authorities have", () => {
    expect(info(odd({ serial: [0] })).serial).toBe("00");
    expect(info(odd({ serial: [0, 0x80] })).serial).toBe("80");
  });

  it("marks signs in a name that can't be seen, or that turn it round", () => {
    const names = [
      der(0x82, "app.example.com\0.evil.example"),
      der(0x82, "evil.example\napp.example.com"),
    ];
    const read = info(odd({ names, subject: der(0x0c, "\u202Emoc.elpmaxe\u2066") }));
    expect(read.names).toEqual([
      "app.example.com\uFFFD.evil.example",
      "evil.example\uFFFDapp.example.com",
    ]);
    expect(read.subject).toBe("\uFFFDmoc.elpmaxe\uFFFD");
    // Persian and Hindi names need the signs that join letters or keep them apart.
    expect(info(odd({ subject: der(0x0c, "می\u200Cخواهم") })).subject).toBe("می\u200Cخواهم");
  });

  it("reads the five kinds of text that names come in, and takes another for no name", () => {
    const named = (tag: number, text: string | number[]) =>
      info(odd({ subject: der(tag, text) })).subject;
    for (const tag of [0x0c, 0x13, 0x14, 0x16]) expect(named(tag, "Quiet Mill")).toBe("Quiet Mill");
    expect(named(0x1e, [0, 0xd6, 0x20, 0xac])).toBe("Ö€");
    expect(named(0x1c, "Quiet Mill")).toBe("");
    expect(info(odd({ subject: [] })).subject).toBe("");
  });

  it("takes something of another kind in the place of a part for broken", () => {
    const whole = [...bytesOf(odd())];
    expect(readCertificate(pem([0x31, ...whole.slice(1)]))).toEqual({ error: "broken" });
    const serial = [...bytesOf(odd({ serial: [0x55, 0x66] }))];
    const at = serial.findIndex((byte, i) => byte === 0x55 && serial[i + 1] === 0x66);
    expect(serial[at - 2]).toBe(2);
    serial[at - 2] = 4;
    expect(readCertificate(pem(serial))).toEqual({ error: "broken" });
  });

  it("reads addresses of four and sixteen bytes, and leaves others out", () => {
    const six = [0x20, 1, 0x0d, 0xb8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
    const names = [
      der(0x87, [192, 0, 2, 1]),
      der(0x87, six),
      der(0x87, [1, 2, 3, 4, 5]),
      der(0x87),
      // An e-mail address and a page aren't names of a server.
      der(0x81, "ana@example.com"),
      der(0x86, "https://example.com"),
    ];
    expect(info(odd({ names })).names).toEqual(["192.0.2.1", "2001:db8:0:0:0:0:0:1"]);
  });

  it("is broken when a length says more than there is, has no end or is as long as the earth", () => {
    for (const bytes of [
      [0x30, 0x80, 0, 0],
      [0x30, 0x84, 0xff, 0xff, 0xff, 0xff, 1],
      [0x30, 0x85, 0, 0, 0, 0, 1, 1],
      [0x30, 0x7f, 1],
      [0x30],
    ]) {
      expect(readCertificate(pem(bytes))).toEqual({ error: "broken" });
    }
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

  it("knows the point of a curve by its short form too", () => {
    const point = [4, ...Array(32).fill(7), ...Array(31).fill(9), 5];
    const short = [3, ...Array(32).fill(7)];
    const key = (own: number[]) =>
      oddKey("ec", der(0x30, der(2, [1]), der(4, [1, 2, 3]), der(0xa1, der(3, [0, ...own]))));
    const certificate = odd({ kind: "ec", key: [0, ...short] });
    expect(matchKey(certificate, key(point))).toBe("fits");
    expect(matchKey(certificate, key(short))).toBe("fits");
    expect(matchKey(certificate, key([2, ...short.slice(1)]))).toBe("differs");
    expect(matchKey(odd({ kind: "ec", key: [0, ...point] }), key(short))).toBe("fits");
  });

  it("says that it doesn't know of a locked key, and of Ed25519, whose file has only the secret", () => {
    const ed = oddKey("ed25519", der(4, Array(32).fill(7)));
    expect(matchKey(odd(), ed)).toBe("unknown");
    expect(matchKey(rsaCertificate, ed)).toBe("unknown");
    expect(matchKey(odd(), rsaKey)).toBe("unknown");
    expect(matchKey(rsaCertificate, lockedKey)).toBe("unknown");
    expect(matchKey(ecCertificate, lockedKey)).toBe("unknown");
    const words = "Proc-Type: 4,ENCRYPTED\nDEK-Info: AES-256-CBC,00\n\n";
    const old = rsaKeyOne.replace("-----\n", `-----\n${words}`);
    expect(matchKey(rsaCertificate, old)).toBe("unknown");
    // DSA, whose numbers stand where those of RSA do.
    const numbers = Array.from({ length: 6 }, () => der(2, [9, 9, 9]));
    const dsa = pem(der(0x30, ...numbers), ["DSA", "PRIVATE", "KEY"].join(" "));
    expect(matchKey(rsaCertificate, dsa)).toBe("unknown");
  });

  it("never finds that nothing fits nothing", () => {
    const empty = der(0x30, ...Array.from({ length: 9 }, () => der(2, [0])));
    const certificate = odd({ kind: "rsa", key: [0, ...der(0x30, der(2, [0]), der(2, [3]))] });
    expect(matchKey(certificate, oddKey("rsa", empty))).toBe("unknown");
    const none = der(0x30, der(2, [1]), der(4, [1]), der(0xa1, der(3, [0])));
    expect(matchKey(odd({ kind: "ec", key: [0] }), oddKey("ec", none))).toBe("unknown");
  });

  it("says that it doesn't know where a file says too little", () => {
    expect(matchKey("nothing", rsaKey)).toBe("unknown");
    expect(matchKey(rsaCertificate, "nothing")).toBe("unknown");
    expect(matchKey(rsaCertificate, rsaKey.replace("MII", "!!!"))).toBe("unknown");
  });

  it("wants the signs that fill the last line, as servers do", () => {
    expect(ecCertificate).toContain("iX4=\n");
    expect(readCertificate(ecCertificate.replace("iX4=", "iX4"))).toEqual({ error: "broken" });
    expect(readCertificate(ecCertificate.replace("iX4=", "iX4*"))).toEqual({ error: "broken" });
  });

  it("ends a block only at its own line, and once", () => {
    const end = "-----END CERTIFICATE-----\n";
    expect(countCertificates(rsaCertificate + end)).toBe(1);
    expect(countCertificates(end + rsaCertificate)).toBe(1);
    const other = rsaCertificate.replace("END CERTIFICATE", "END OTHER");
    expect(countCertificates(other)).toBe(0);
    expect(readCertificate(other)).toEqual({ error: "not-pem" });
  });
});
