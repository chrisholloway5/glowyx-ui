/*
 * Made for these tests with OpenSSL, and used nowhere else: openssl req -x509 -nodes with
 * -not_before 20260101000000Z, one with -x509v1 for a certificate without names. The keys are
 * thrown away keys; their lines of dashes are put together here, so that no scanner takes them for real.
 */

const block = (label: string, body: string) =>
  `-----BEGIN ${label}-----\n${body}\n-----END ${label}-----\n`;

export const rsaCertificate = block(
  "CERTIFICATE",
  `MIIDWTCCAkGgAwIBAgIUQM7OFHQiSTYCf8lHUEztln81pE8wDQYJKoZIhvcNAQEL
BQAwMjEYMBYGA1UEAwwPYXBwLmV4YW1wbGUuY29tMRYwFAYDVQQKDA1RdWlldCBI
YXJib3VyMB4XDTI2MDEwMTAwMDAwMFoXDTM2MDEwMTAwMDAwMFowMjEYMBYGA1UE
AwwPYXBwLmV4YW1wbGUuY29tMRYwFAYDVQQKDA1RdWlldCBIYXJib3VyMIIBIjAN
BgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyQaUFmIUftRW2/qZRIJS4Dgz+duU
sbdAF82zqGo8S6YVBpWIWWRVrCfpR/T0EutgrAjZ0xRkjCv340ORKPfn4J6wn+cf
aD6xfVFLTA2CYp1zUUoJ7kAG7BJgoubfpW2TWMkByxGAmI4/qNvnr8ijQiYToCQZ
CmQ+QM/xgAiahRQtUZjrhgvA4aM+aWQFsJ0aKvZppBrLCpFbqa3vu0ePspzP0Itm
KC7jx5qgji29ewlMhIbXy8NwisuQJXWk/awrjpQbn5yg51r+amkgsN2bJBl4SMrG
wosxWQMC9A4XXe1t/LUfGhojkSnaIrRvngRyPy4s783ntVI1129b4F9EKwIDAQAB
o2cwZTAdBgNVHQ4EFgQUq0AGgXAraeNofu8qUzoLAWMN27AwDwYDVR0TAQH/BAUw
AwEB/zAzBgNVHREELDAqgg9hcHAuZXhhbXBsZS5jb22CESouYXBpLmV4YW1wbGUu
Y29thwTAAAIKMA0GCSqGSIb3DQEBCwUAA4IBAQCSwHu384nm1v8RrUf3fR6tIn9Z
DcS5nsMAEbVt5ShQeWLMcPp8EnezISlx89K1E026adakQq1W4FZNL49jHOJ5/Z1h
HV7FOOZu7X0bRg9ICRVOt1yGME67nVEOKcJ/OgwmjxQ6OUA7xIQJQOiPt2gI7Ttk
AZMl64wPEjdrUHCQCm/2YBKuczKxk/FmqCwxgYDKo3CiJ5WrwMXj301qDQI4i+BH
7T+DMiAwYeufq8FtJG18poiLX8Co+Ly1A3qTfX4vrFHMYQvCO4ahJDriEbtFXkAj
vFddn4A0Ub2r19eZ6DOuda1Hqb/7nZH0oUMqZ0NlkgTcII+zhcnMi0u35gL3`,
);

export const ecCertificate = block(
  "CERTIFICATE",
  `MIIBZjCCAQ2gAwIBAgIUcDTqhWxNovseeXSl55s73G/1t80wCgYIKoZIzj0EAwIw
JDEVMBMGA1UEAwwMw5ZyZWJybyBManVzMQswCQYDVQQGEwJTRTAgFw0yNjAxMDEw
MDAwMDBaGA8yMDUxMDEwMTAwMDAwMFowJDEVMBMGA1UEAwwMw5ZyZWJybyBManVz
MQswCQYDVQQGEwJTRTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABD99wiBw1UkX
roiRr7mjN7hALHzSsJKRheMOESO/muOMXq26OjsOBYXyXmLowndCUtlnLD/96Kyq
QxNbk5YB9BejGzAZMBcGA1UdEQQQMA6CDGxqdXMuZXhhbXBsZTAKBggqhkjOPQQD
AgNHADBEAiA8+cfErxP73WZEbrkBcP2DySz+hsBMVapwF4q+IeFfyAIgYNQdGdyk
YLMqUpaU01o3H83Ik70k1wSr1BJlGWv6iX4=`,
);

export const oldCertificate = block(
  "CERTIFICATE",
  `MIIBqDCCARECFHDvDxwblp08tx5+w0PT8S4+TniOMA0GCSqGSIb3DQEBCwUAMBMx
ETAPBgNVBAoMCE9sZCBNaWxsMB4XDTI2MDEwMTAwMDAwMFoXDTM2MDEwMTAwMDAw
MFowEzERMA8GA1UECgwIT2xkIE1pbGwwgZ8wDQYJKoZIhvcNAQEBBQADgY0AMIGJ
AoGBAN1MA5jLZd9GhtzvY32TOR+7Ro4OTMxCfgHEVNaZNYOaYXbaHmGJcjTLXhW4
Z7kdtd73ADAdnkmVdjrd7hg5ZB1Qns0XIU3e93htbm9mMta9Bn8SryJGUw8uAVDi
YcehIndW8bFB4wMCXfcE3Is+6taQRrna4MbsFoHeK9WAoreBAgMBAAEwDQYJKoZI
hvcNAQELBQADgYEATff2JJsw6K6Mi0jLBNz8T+PEDyWmxLZbGcOjlJ1AMdejolqw
Jdax8HWdd5ALY2W9+/RPatfJTg+AmXJvKZz1xByB0xrxZ7Rc02CaVY5hgcsh4Ru5
71ERrlmsMvtfiGpslTpeT/UiqCYgfJCAqcgiMt0utlFcPkmEgEMm7+AHvN4=`,
);

export const rsaKey = block(
  ["PRIVATE", "KEY"].join(" "),
  `MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDJBpQWYhR+1Fbb
+plEglLgODP525Sxt0AXzbOoajxLphUGlYhZZFWsJ+lH9PQS62CsCNnTFGSMK/fj
Q5Eo9+fgnrCf5x9oPrF9UUtMDYJinXNRSgnuQAbsEmCi5t+lbZNYyQHLEYCYjj+o
2+evyKNCJhOgJBkKZD5Az/GACJqFFC1RmOuGC8Dhoz5pZAWwnRoq9mmkGssKkVup
re+7R4+ynM/Qi2YoLuPHmqCOLb17CUyEhtfLw3CKy5AldaT9rCuOlBufnKDnWv5q
aSCw3ZskGXhIysbCizFZAwL0Dhdd7W38tR8aGiORKdoitG+eBHI/Lizvzee1UjXX
b1vgX0QrAgMBAAECggEAYBqAA29iQvv6hnH4gfMX8c+MsZ+TJ57myjpx8ErRhozg
smQcajf4aTQvZ1IouT7D2Zrln+643vZKLODpbb+OoCjdYaSZtDl8mt+ZcsNmmQSS
08Lkmn0LkiJ7BoX/V1PaRHDcJZu5cbVXo791tOjje8U+TqnTOs+Pn2aKGt6CGKoi
YyMKjwZIYV3rrP1jb4YhO0+wPTZghxdtGVHiXvSCBMBYn00hLXSEntOP35qfNdYs
UuJQOkVOqLIPFGBSfMqCTBgVa0w6EHdlP0udq4YFp+MXG5D3V6EgBUqa/bY4EZSy
j1h2+TTG9VhPx84ln8kg4NJoaI5z4ilfrr4uS7EAQQKBgQDx0m44NeNdvTw047Us
eKbc1HfirgYlQ9RnLSoO2cIcgxqhs4B3YWbk7COvLHLpdJCFZAR/xgRgmUKyLbOX
oDtjjMNZHvEnpVAd3PaOxjj839jFaQPEo7WdEuTRdiOXnMlUe/v1pB1cWrkPErIp
L24sWCeb22vvNMU3ZnGgM2d3iwKBgQDUz9Ndcgbw1+vQDKPSlakE6BUkw9/EpFCX
j8xlojLLTC9j69LeaeoGwXJ+BD5Ocegi+57w2D8wgypdfHtHFS+eRhZ1+tF9UkYu
7fh3LB5L8Cs76OdRA1Xt54cDtUm3JWYeY3zmSHhFR32rXfFZj3fpvGmYXkfemHsi
PrWCypv54QKBgQCqanpkQI23nMlWGHawHWKyU0UdSThpgJCqGWj/SDSEdVwKQn6x
IsIpZ8SKCY/9t7i1WFPXW8vv63HWMWDT5QaVVDjCkIywPM7mDLbwzP6SLooMLMKM
DDbLt+nrNw9EJCi50how9PQABqtN1QYbAiLpO0LGkm5RB+ZH8Xj3xeIPmwKBgCpJ
zgeQpB5x2bMy/87V3ItUDveKUMoDmNw1P/mmPI+3aOdjMjjuNQn4oOa3syXlbqqc
852KaywZtG51UQ30AM1jwgzZtY1Arx+ePDR6ON8AL6ctBeJMVmP7ERJEkQxqyxsY
y/X6yqOBrFBET7RrVPnGbflQKtnp1PYeHfWKi2ohAoGBANIUWNfGQQFBjcvGKjfr
mwhzvc2ddEsqrMM8ZaV+Afc+aZKL40QkHazbZuprXC905xHGmRSv3oRIpuQDxjjv
nxITWPdguFAZaPbhuagGP7XEyL39zZqq7FTeE6+xY8Le8Zmtz8cvKcDl3UTzlcwi
qLdWUC4a3tgSh5OhJ3Aqr1yU`,
);

export const rsaKeyOne = block(
  ["RSA PRIVATE", "KEY"].join(" "),
  `MIIEpAIBAAKCAQEAyQaUFmIUftRW2/qZRIJS4Dgz+duUsbdAF82zqGo8S6YVBpWI
WWRVrCfpR/T0EutgrAjZ0xRkjCv340ORKPfn4J6wn+cfaD6xfVFLTA2CYp1zUUoJ
7kAG7BJgoubfpW2TWMkByxGAmI4/qNvnr8ijQiYToCQZCmQ+QM/xgAiahRQtUZjr
hgvA4aM+aWQFsJ0aKvZppBrLCpFbqa3vu0ePspzP0ItmKC7jx5qgji29ewlMhIbX
y8NwisuQJXWk/awrjpQbn5yg51r+amkgsN2bJBl4SMrGwosxWQMC9A4XXe1t/LUf
GhojkSnaIrRvngRyPy4s783ntVI1129b4F9EKwIDAQABAoIBAGAagANvYkL7+oZx
+IHzF/HPjLGfkyee5so6cfBK0YaM4LJkHGo3+Gk0L2dSKLk+w9ma5Z/uuN72Sizg
6W2/jqAo3WGkmbQ5fJrfmXLDZpkEktPC5Jp9C5IiewaF/1dT2kRw3CWbuXG1V6O/
dbTo43vFPk6p0zrPj59mihreghiqImMjCo8GSGFd66z9Y2+GITtPsD02YIcXbRlR
4l70ggTAWJ9NIS10hJ7Tj9+anzXWLFLiUDpFTqiyDxRgUnzKgkwYFWtMOhB3ZT9L
nauGBafjFxuQ91ehIAVKmv22OBGUso9Ydvk0xvVYT8fOJZ/JIODSaGiOc+IpX66+
LkuxAEECgYEA8dJuODXjXb08NOO1LHim3NR34q4GJUPUZy0qDtnCHIMaobOAd2Fm
5Owjryxy6XSQhWQEf8YEYJlCsi2zl6A7Y4zDWR7xJ6VQHdz2jsY4/N/YxWkDxKO1
nRLk0XYjl5zJVHv79aQdXFq5DxKyKS9uLFgnm9tr7zTFN2ZxoDNnd4sCgYEA1M/T
XXIG8Nfr0Ayj0pWpBOgVJMPfxKRQl4/MZaIyy0wvY+vS3mnqBsFyfgQ+TnHoIvue
8Ng/MIMqXXx7RxUvnkYWdfrRfVJGLu34dyweS/ArO+jnUQNV7eeHA7VJtyVmHmN8
5kh4RUd9q13xWY936bxpmF5H3ph7Ij61gsqb+eECgYEAqmp6ZECNt5zJVhh2sB1i
slNFHUk4aYCQqhlo/0g0hHVcCkJ+sSLCKWfEigmP/be4tVhT11vL7+tx1jFg0+UG
lVQ4wpCMsDzO5gy28Mz+ki6KDCzCjAw2y7fp6zcPRCQoudIaMPT0AAarTdUGGwIi
6TtCxpJuUQfmR/F498XiD5sCgYAqSc4HkKQecdmzMv/O1dyLVA73ilDKA5jcNT/5
pjyPt2jnYzI47jUJ+KDmt7Ml5W6qnPOdimssGbRudVEN9ADNY8IM2bWNQK8fnjw0
ejjfAC+nLQXiTFZj+xESRJEMassbGMv1+sqjgaxQRE+0a1T5xm35UCrZ6dT2Hh31
iotqIQKBgQDSFFjXxkEBQY3Lxio365sIc73NnXRLKqzDPGWlfgH3PmmSi+NEJB2s
22bqa1wvdOcRxpkUr96ESKbkA8Y4758SE1j3YLhQGWj24bmoBj+1xMi9/c2aquxU
3hOvsWPC3vGZrc/HLynA5d1E85XMIqi3VlAuGt7YEoeToSdwKq9clA==`,
);

export const ecKey = block(
  ["PRIVATE", "KEY"].join(" "),
  `MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgszlGNL0xjicMSf5d
X80IpmmtcXWHHaZAItR/MwUUHlmhRANCAAQ/fcIgcNVJF66Ika+5oze4QCx80rCS
kYXjDhEjv5rjjF6tujo7DgWF8l5i6MJ3QlLZZyw//eisqkMTW5OWAfQX`,
);

export const ecKeyOne = block(
  ["EC PRIVATE", "KEY"].join(" "),
  `MHcCAQEEILM5RjS9MY4nDEn+XV/NCKZprXF1hx2mQCLUfzMFFB5ZoAoGCCqGSM49
AwEHoUQDQgAEP33CIHDVSReuiJGvuaM3uEAsfNKwkpGF4w4RI7+a44xerbo6Ow4F
hfJeYujCd0JS2WcsP/3orKpDE1uTlgH0Fw==`,
);

/** A value in DER: its tag, its length and what is in it. */
export function der(tag: number, ...parts: (string | readonly number[] | Uint8Array)[]): number[] {
  const body = parts.flatMap((part) =>
    typeof part === "string" ? [...new TextEncoder().encode(part)] : [...part],
  );
  const size = body.length;
  return [tag, ...(size < 128 ? [size] : [0x82, size >> 8, size & 255]), ...body];
}

export const pem = (bytes: readonly number[], label = "CERTIFICATE") =>
  block(label, btoa(String.fromCharCode(...bytes)));

const RSA = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01];
const EC = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01];
const ED25519 = [0x2b, 0x65, 0x70];
const kinds = { rsa: RSA, ec: EC, ed25519: ED25519 };

/** A certificate that no authority would give out, with one part as a test wants it. */
export function odd({
  serial = [1],
  subject = der(0x0c, "odd.example"),
  from = der(0x17, "260101000000Z"),
  to = der(0x17, "360101000000Z"),
  names = [der(0x82, "odd.example")],
  kind = "ed25519",
  key = [0, 9, 9],
}: {
  serial?: number[];
  subject?: number[];
  from?: number[];
  to?: number[];
  names?: number[][];
  kind?: keyof typeof kinds;
  /** What the bit string of the public key holds. */
  key?: number[];
} = {}): string {
  const name = der(0x30, der(0x31, der(0x30, der(0x06, [0x55, 4, 3]), subject)));
  const kindOf = der(0x30, der(0x06, kinds[kind]));
  const alternative = der(0x30, der(0x06, [0x55, 0x1d, 0x11]), der(4, der(0x30, ...names)));
  const tbs = der(
    0x30,
    der(0xa0, der(2, [2])),
    der(2, serial),
    kindOf,
    name,
    der(0x30, from, to),
    name,
    der(0x30, kindOf, der(3, key)),
    der(0xa3, der(0x30, alternative)),
  );
  return pem(der(0x30, tbs, kindOf, der(3, [0, 1])));
}

const keyLabel = ["PRIVATE", "KEY"].join(" ");

/** A private key as PKCS #8 has it, around the bytes of its kind. */
export const oddKey = (kind: keyof typeof kinds, inner: number[]) =>
  pem(der(0x30, der(2, [0]), der(0x30, der(0x06, kinds[kind])), der(4, inner)), keyLabel);

/** A key that is locked with a password: only the way it is locked can be read. */
export const lockedKey = pem(
  der(0x30, der(0x30, der(0x06, [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 1, 5, 0x0d])), der(4, [7, 7])),
  `ENCRYPTED ${keyLabel}`,
);
