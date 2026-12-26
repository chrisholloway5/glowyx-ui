/**
 * What a Request Builder does with a request: it takes an address apart and puts it together again, fills
 * in variables, finds secrets, and writes the request as a command or as code.
 * Kept free of "use client" so any module can import it.
 */

/** A parameter, a header or a field of a form. */
export interface RequestPair {
  /** Tells it from the others. */
  id: string;
  key: string;
  value: string;
  /** Its value is shown as dots and left out of copied text. */
  secret?: boolean | undefined;
  /** Stays in the list, and isn't sent. */
  off?: boolean | undefined;
}

export type RequestAuth =
  | { type: "none" }
  | { type: "bearer"; token: string }
  | { type: "basic"; username: string; password: string }
  /** A header with a name of your own. Never a parameter: an address is written down on its way. */
  | { type: "key"; name: string; value: string };

export type RequestBody =
  | { kind: "json" | "text"; text: string }
  | { kind: "form"; pairs: readonly RequestPair[] }
  | { kind: "file"; file: File | null };

/** A request as people put it together. */
export interface RequestValue {
  method: string;
  /** The address without its parameters. Those that are in it all the same count too. */
  url: string;
  query?: readonly RequestPair[] | undefined;
  headers?: readonly RequestPair[] | undefined;
  auth?: RequestAuth | undefined;
  body?: RequestBody | undefined;
}

/** What `{{name}}` stands for. A secret one is never written into copied text. */
export type RequestVariable = string | { value: string; secret: true };
export type RequestVariables = Readonly<Record<string, RequestVariable>>;

/** A request that is ready to be sent, as `fetch` takes it. */
export interface ReadyRequest {
  method: string;
  /** With its parameters. */
  url: string;
  headers: [name: string, value: string][];
  body: string | File | undefined;
}

// ---- Variables.

const variable = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** Every text of a request that may hold a variable. */
function textsOf({ url, query = [], headers = [], auth, body }: RequestValue): string[] {
  const pairs = [...query, ...headers, ...(body?.kind === "form" ? body.pairs : [])];
  return [
    url,
    ...pairs.filter(({ off }) => !off).flatMap(({ key, value }) => [key, value]),
    ...(auth?.type === "bearer" ? [auth.token] : []),
    ...(auth?.type === "basic" ? [auth.username, auth.password] : []),
    ...(auth?.type === "key" ? [auth.name, auth.value] : []),
    ...(body?.kind === "json" || body?.kind === "text" ? [body.text] : []),
  ];
}

/** The names in `{{…}}` that have no value, each once. */
export function unknownVariables(
  request: RequestValue,
  variables: RequestVariables = {},
): string[] {
  const names = textsOf(request).flatMap((text) =>
    [...text.matchAll(variable)].map(([, name = ""]) => name),
  );
  return [...new Set(names)].filter((name) => !Object.hasOwn(variables, name));
}

// ---- The address.

/** Only what would end the part or mean something else, so that an address stays readable. */
const encodeWith = (signs: RegExp) => (text: string) =>
  text.replace(signs, (sign) => encodeURIComponent(sign));
const encodeKey = encodeWith(/[%&#+=\s]/g);
const encodeValue = encodeWith(/[%&#+\s]/g);

function decode(text: string): string {
  const spaced = text.replaceAll("+", " ");
  try {
    return decodeURIComponent(spaced);
  } catch {
    // A "%" that nobody has encoded, as in "100%".
    return spaced;
  }
}

const encodeField = (text: string) => new URLSearchParams([["", text]]).toString().slice(1);

/** Keeps `{{a b}}` whole, which is no part of an address yet, and what stands for a secret. */
const outsideVariables = (text: string, change: (part: string) => string) =>
  text
    .split(/(\{\{[^{}]*\}\}|<secret>)/)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join("");

/** The parameters of an address, with the text before them. What follows "#" is never sent. */
export function splitAddress(address: string): {
  url: string;
  pairs: { key: string; value: string }[];
} {
  const [sent = ""] = address.split("#", 1);
  const at = sent.indexOf("?");
  if (at < 0) return { url: sent, pairs: [] };
  const pairs = sent
    .slice(at + 1)
    .split("&")
    .filter((part) => part !== "")
    .map((part) => {
      const [, key = "", value = ""] = /^([^=]*)=?([\s\S]*)$/.exec(part) ?? [];
      return { key: decode(key), value: decode(value) };
    });
  return { url: sent.slice(0, at), pairs };
}

const isSent = ({ key, value, off }: RequestPair) => !off && (key.trim() !== "" || value !== "");

/** The address with its parameters, but for those that are switched off. */
export function joinAddress(url: string, query: readonly RequestPair[] = []): string {
  const parts = query
    .filter(isSent)
    .map(
      ({ key, value }) =>
        `${outsideVariables(key, encodeKey)}=${outsideVariables(value, encodeValue)}`,
    );
  if (parts.length === 0) return url;
  const [start = ""] = url.split("#", 1);
  const mark = !start.includes("?") ? "?" : /[?&]$/.test(start) ? "" : "&";
  return `${start}${mark}${parts.join("&")}`;
}

/** The part of an address that names what is asked for: "/v1/orders". */
export function pathInAddress(url: string): string {
  const [start = ""] = url.split(/[?#]/, 1);
  return (
    start.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]*/i, "").replace(/^\{\{[^{}]*\}\}(?=\/)/, "") || "/"
  );
}

// ---- Secrets.

const secretName =
  /(?:^|[-_.])(?:auth|authorization|cookie|credentials?|key|passw(?:or)?d|passphrase|pwd|secret|session|sig|signature|token|jwt)$|^(?:x-)?api-?key|(?:access|api|auth|client|private|refresh|secret|session)_?(?:key|secret|token)$/i;

/** These are called keys as well, and open nothing. */
const openName = /(?:foreign|idempotency|partition|primary|public|sort)[-_.]?key$/i;

/** Whether a header or a parameter with this name mostly holds a secret, such as "Authorization". */
export function isSecretName(name: string): boolean {
  // "apiKey" and "api_key" are the same name.
  const parted = name.trim().replace(/([a-z\d])([A-Z])/g, "$1_$2");
  return secretName.test(parted) && !openName.test(parted);
}

/** Whether the value of a pair is kept to itself. What people have said about it counts first. */
export const isSecretPair = ({ key, secret }: RequestPair): boolean => secret ?? isSecretName(key);

/** "user:password@" before the name of a server. The last "@" ends it, as in a browser. */
const userInfo = /^([a-z][a-z\d+.-]*:\/\/)([^/?#:]*)(?::([^/?#]*))?@/i;

/**
 * What in the address is a secret, by its name. "password" is one before the server's name, and "user" is
 * what stands there alone: with many services that is the token.
 */
export function secretsInAddress({ url, query = [] }: RequestValue): string[] {
  const { pairs } = splitAddress(url);
  const names = [...pairs.map((pair) => ({ id: "", ...pair })), ...query]
    .filter((pair) => isSent(pair) && pair.value !== "" && isSecretPair(pair))
    .map(({ key }) => key.trim());
  const [, , user, password] = userInfo.exec(url) ?? [];
  return [...new Set([...(password ? ["password"] : user ? ["user"] : []), ...names])];
}

/** Stands in copied text where a secret was. */
const HIDDEN = "<secret>";

/** A name in JSON with a text as its value. */
const textField = /("((?:[^"\\]|\\[\s\S])*)"\s*:\s*)"((?:[^"\\]|\\[\s\S])*)"/g;

// ---- Ready to be sent.

interface ReadyOptions {
  variables?: RequestVariables | undefined;
  /** Whether secrets are written out. */
  secrets: boolean;
}

/** In UTF-8, as btoa alone can't take "é". */
function toBase64(text: string): string {
  return btoa(String.fromCodePoint(...new TextEncoder().encode(text)));
}

function authHeader(auth: RequestAuth | undefined): RequestPair | null {
  switch (auth?.type) {
    case "bearer":
      return auth.token.trim()
        ? { id: "", key: "Authorization", value: `Bearer ${auth.token.trim()}`, secret: true }
        : null;
    case "basic":
      return auth.username || auth.password
        ? { id: "", key: "Authorization", value: "Basic", secret: true }
        : null;
    case "key":
      return auth.name.trim() && auth.value
        ? { id: "", key: auth.name, value: auth.value, secret: true }
        : null;
    default:
      return null;
  }
}

const contentTypes = {
  json: "application/json",
  text: "text/plain;charset=UTF-8",
  form: "application/x-www-form-urlencoded",
};

/** GET and HEAD have no body: a browser refuses to send one. */
export const hasNoBody = (method: string): boolean => /^(?:GET|HEAD)$/i.test(method.trim());

function make(request: RequestValue, { variables = {}, secrets }: ReadyOptions) {
  const left = new Set<string>();
  /**
   * Puts the values in the place of `{{name}}`. What nobody knows stays as it is, and so does a secret.
   * Where a secret belongs, any variable is one, also if nobody has said so.
   */
  const write = (text: string, isSecret = false) =>
    text.replace(variable, (whole, name: string) => {
      // Not `variables[name]` alone: every object has a "constructor".
      const known = Object.hasOwn(variables, name) ? variables[name] : undefined;
      if (known === undefined) return whole;
      if (secrets || (typeof known === "string" && !isSecret)) {
        return typeof known === "string" ? known : known.value;
      }
      left.add(name);
      return whole;
    });
  const writePair = (pair: RequestPair): RequestPair => {
    const key = write(pair.key).trim();
    const isSecret = isSecretPair(pair);
    // A variable is no secret itself, only what it stands for.
    const bare = pair.value.replace(variable, "").trim();
    const isHidden = !secrets && isSecret && bare !== "" && bare !== "Bearer";
    if (!isHidden) return { ...pair, key, value: write(pair.value, isSecret) };
    left.add(key);
    const [scheme] = /^(?:Bearer|Basic|Digest|Token) /i.exec(pair.value) ?? [""];
    return { ...pair, key, value: `${scheme}${HIDDEN}` };
  };

  let start = write(request.url.trim());
  if (!secrets) {
    start = start.replace(userInfo, (whole, scheme: string, user: string, password?: string) => {
      if (!password && !user) return whole;
      left.add(password ? "password" : "user");
      return `${scheme}${password ? `${user}:` : ""}${HIDDEN}@`;
    });
  }
  const { url, pairs } = splitAddress(start);
  const query = [
    ...pairs.map((pair, i) => ({ id: `${i}`, ...pair })),
    ...(request.query ?? []),
  ].filter(isSent);

  const headers: [string, string][] = (request.headers ?? [])
    .filter((pair) => isSent(pair) && pair.key.trim() !== "")
    .map(writePair)
    .map(({ key, value }) => [key, value]);
  const has = (name: string) => headers.some(([key]) => key.toLowerCase() === name.toLowerCase());

  const { auth, body, method } = request;
  const own = authHeader(auth);
  // One that was written by hand among the headers counts, or there would be two.
  if (own && !has(write(own.key).trim())) {
    if (auth?.type === "basic") {
      if (!secrets) left.add("password");
      const value = secrets ? toBase64(`${write(auth.username)}:${write(auth.password)}`) : HIDDEN;
      headers.push(["Authorization", `Basic ${value}`]);
    } else {
      const { key, value } = writePair(own);
      headers.push([key, value]);
    }
  }

  let sent: ReadyRequest["body"];
  let type: string | undefined;
  if (body && !hasNoBody(method)) {
    if (body.kind === "file") {
      sent = body.file ?? undefined;
      type = body.file?.type || "application/octet-stream";
    } else if (body.kind === "form") {
      const fields = body.pairs.filter(isSent).map(writePair);
      // What is only looked at stays readable. What is sent is encoded to the last sign.
      const encode = (text: string) =>
        secrets ? encodeField(text) : outsideVariables(text, encodeField);
      sent = fields.map(({ key, value }) => `${encode(key)}=${encode(value)}`).join("&");
      type = contentTypes.form;
    } else {
      let at = 0;
      sent = "";
      for (const field of body.kind === "json" && !secrets ? body.text.matchAll(textField) : []) {
        const [whole, start = "", name = "", value = ""] = field;
        if (!isSecretName(name)) continue;
        const isVariable = value.replace(variable, "").trim() === "";
        if (!isVariable) left.add(name);
        sent += `${write(body.text.slice(at, field.index) + start)}"${isVariable ? write(value, true) : HIDDEN}"`;
        at = field.index + whole.length;
      }
      sent += write(body.text.slice(at));
      type = contentTypes[body.kind];
    }
    if (!sent) sent = undefined;
    else if (type && !has("content-type")) headers.unshift(["Content-Type", type]);
  }
  const address = joinAddress(url, query.map(writePair));
  return {
    ready: { method: method.trim() || "GET", url: address, headers, body: sent } as ReadyRequest,
    left: [...left],
  };
}

/** The request with its variables filled in, for `fetch(url, { method, headers, body })`. */
export function readyRequest(
  request: RequestValue,
  variables?: RequestVariables,
  /** Without `secrets` it is only for looking at. */
  { secrets = true }: { secrets?: boolean | undefined } = {},
): ReadyRequest {
  return make(request, { variables, secrets }).ready;
}

/** The names of the secrets that `requestToText` leaves out. */
export function secretsOf(request: RequestValue, variables?: RequestVariables): string[] {
  return make(request, { variables, secrets: false }).left;
}

// ---- As text.

/** For a shell such as bash or zsh: nothing in single quotes means anything but itself. */
const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

export interface RequestToTextOptions {
  /** What `{{name}}` stands for. Unknown ones are written as they are. */
  variables?: RequestVariables | undefined;
  /** Writes secrets out too. Default `false`: "<secret>" stands in their place. */
  secrets?: boolean | undefined;
}

/**
 * A request as a curl command for bash and zsh, or as code with `fetch`. Secrets are left out unless you
 * ask for them.
 */
export function requestToText(
  request: RequestValue,
  kind: "curl" | "fetch",
  { variables, secrets = false }: RequestToTextOptions = {},
): string {
  const { method, url, headers, body } = make(request, { variables, secrets }).ready;
  if (kind === "fetch") {
    const isFile = typeof body === "object";
    const entries = [
      ...(method === "GET" ? [] : [`  method: ${JSON.stringify(method)},`]),
      ...(headers.length > 0
        ? [
            "  headers: [",
            ...headers.map(
              (pair) => `    [${pair.map((text) => JSON.stringify(text)).join(", ")}],`,
            ),
            "  ],",
          ]
        : []),
      ...(body === undefined
        ? []
        : [
            isFile
              ? `  body: file, // ${JSON.stringify(body.name)}`
              : `  body: ${JSON.stringify(body)},`,
          ]),
    ];
    const options = entries.length > 0 ? `, {\n${entries.join("\n")}\n}` : "";
    return `const response = await fetch(${JSON.stringify(url)}${options});`;
  }
  const isHead = method.toUpperCase() === "HEAD";
  const parts = [
    // Brackets in an address would else mean several addresses to curl.
    `curl${/[[\]{}]/.test(url) ? " --globoff" : ""}${isHead ? " --head" : method === "GET" ? "" : ` --request ${quote(method)}`} --url ${quote(url)}`,
    ...headers.map(
      ([name, value]) =>
        // Without a value curl would take the header away, but for the semicolon.
        `--header ${quote(value === "" ? `${name};` : `${name}: ${value}`)}`,
    ),
    ...(body === undefined
      ? []
      : [
          typeof body === "string"
            ? // Not --data, for which a text that begins with "@" is a file.
              `--data-raw ${quote(body)}`
            : `--data-binary ${quote(`@${body.name}`)}`,
        ]),
  ];
  return parts.join(" \\\n  ");
}
