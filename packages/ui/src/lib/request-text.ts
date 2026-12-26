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

/** Its name still has the blanks around it: a pattern for them too would take minutes over a long row of blanks. */
const variable = /\{\{([^{}]*)\}\}/g;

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
    [...text.matchAll(variable)].map(([, name = ""]) => name.trim()),
  );
  return [...new Set(names)].filter((name) => name && !Object.hasOwn(variables, name));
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
  const [start = ""] = url.replace(userInfo, "$1").split(/[?#]/, 1);
  return (
    start.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]*/i, "").replace(/^\{\{[^{}]*\}\}(?=\/)/, "") || "/"
  );
}

// ---- Secrets.

const secretName =
  /(?:^|[-_.])(?:auth|authorization|cookie|credentials?|cv[cv]2?|jwt|key|otp|pass|pin|pwd|session|sig|signature)$|(?:passcode|passphrase|secrets?|sess(?:ion)?[-_]?id|token)$|passw(?:or)?ds?(?:[-_.]?(?:\d+|again|check|confirm\w*|repeat\w*|verif\w*))?$|^(?:x[-_])?api[-_]?key|(?:access|api|auth|client|private|secret)[-_]?keys?$|^sid$/i;

/** These are called keys or tokens as well, and open nothing. */
const openName =
  /(?:(?:foreign|idempotency|partition|primary|public|sort)[-_.]?key|(?:next|page)[-_.]?token)$/i;

/** Whether a header or a parameter with this name mostly holds a secret, such as "Authorization". */
export function isSecretName(name: string): boolean {
  // "apiKey" and "api_key" are the same name.
  const parted = name.trim().replace(/([a-z\d])([A-Z])/g, "$1_$2");
  return secretName.test(parted) && !openName.test(parted);
}

/** Whether the value of a pair is kept to itself. What people have said about it counts first. */
export const isSecretPair = ({ key, secret }: RequestPair): boolean => secret ?? isSecretName(key);

/**
 * "user:password@" before the name of a server. The last "@" ends it, as in a browser, which also takes it
 * with one slash or none.
 */
const userInfo = /^((?:[a-z][a-z\d+.-]*:[\\/]*|[\\/]{2})?)([^\\/?#:]*)(?::([^\\/?#]*))?@/i;

/**
 * What in the address is a secret, by its name. "password" is one before the server's name, and "user" is
 * what stands there alone: with many services that is the token.
 */
export const secretsInAddress = (
  { url, query }: RequestValue,
  variables?: RequestVariables,
): string[] => secretsOf({ method: "GET", url, query }, variables);

/** Stands in copied text where a secret was. */
const HIDDEN = "<secret>";

/**
 * The parts of JSON: a variable, a text or another value, each with the colon behind it if it is a name, and
 * the signs between them. A text ends with its line, so that one that isn't done spoils no more than that.
 */
const jsonPart = /\{\{[^{}]*\}\}|("(?:[^"\\\n]|\\[\s\S])*"?|[^\s"[\]{},:]+)(\s*:)?|[[\]{},]/g;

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
  /** The names of what is left out. */
  const left = new Set<string>();
  /** And what it is. */
  const values = new Set<string>();
  // Not `variables[name]` alone: every object has a "constructor".
  const known = (name: string) => (Object.hasOwn(variables, name) ? variables[name] : undefined);
  const fill = (text: string) =>
    text.replace(variable, (whole, name: string) => {
      const value = known(name.trim());
      return typeof value === "object" ? value.value : (value ?? whole);
    });
  /**
   * Puts the values in the place of `{{name}}`. What nobody knows stays as it is, and so does a secret:
   * one that is marked, one whose name says so, and any that stands where a secret belongs.
   */
  const write = (text: string, isSecret = false) =>
    secrets
      ? fill(text)
      : text.replace(variable, (whole, inner: string) => {
          const name = inner.trim();
          const value = known(name);
          if (value === undefined) return whole;
          if (typeof value === "string" && !isSecret && !isSecretName(name)) return value;
          left.add(name);
          values.add(fill(whole));
          return whole;
        });
  /** For a text that is a secret. A variable is none itself, only what it stands for. */
  const hide = (name: string, text: string) => {
    if (secrets || text.replace(variable, "").trim() === "") return write(text, true);
    const [scheme] = /^(?:Bearer|Basic|Digest|Token) /i.exec(text) ?? [""];
    if (scheme && text.slice(scheme.length).replace(variable, "").trim() === "") {
      return write(text, true);
    }
    left.add(name || HIDDEN);
    values.add(fill(text)).add(fill(text.slice(scheme.length)));
    return `${scheme}${HIDDEN}`;
  };
  const writePair = (pair: RequestPair): RequestPair => {
    const key = write(pair.key).trim();
    const { value } = pair;
    return {
      ...pair,
      key,
      value: isSecretPair({ ...pair, key }) ? hide(key, value) : write(value),
    };
  };
  const writeUser = (address: string) =>
    address.replace(userInfo, (whole, scheme: string, user: string, password?: string) => {
      if (password) return `${scheme}${user}:${hide("password", password)}@`;
      return user ? `${scheme}${hide("user", user)}@` : whole;
    });
  /** Leaves out what stands behind a secret name, in "a=1&token=b" and in the lines of an .env file. */
  const writeFields = (text: string) =>
    text.includes("=")
      ? text
          .split(/([\s&?;"]+)/)
          .map((part) => {
            const at = part.indexOf("=");
            const name = part.slice(0, Math.max(0, at));
            return isSecretName(name) && at < part.length - 1
              ? `${name}=${hide(name, part.slice(at + 1))}`
              : write(part);
          })
          .join("")
      : write(text);
  /** The same in JSON and what looks like it. All that is below a secret name is secret, whatever its kind. */
  const writeText = (text: string) => {
    if (secrets) return fill(text);
    let depth = 0;
    /** The secret name we are below, and how deep it stands. */
    let inside: { name: string; depth: number } | null = null;
    return text.replace(jsonPart, (whole, part?: string, colon?: string) => {
      if (part === undefined) {
        if (whole.length > 1) return write(whole, inside !== null);
        if (/[[{]/.test(whole)) depth += 1;
        else if (whole !== ",") depth -= 1;
        if (inside && (whole === "," ? depth === inside.depth : depth < inside.depth))
          inside = null;
        return whole;
      }
      const bare = part.replace(/^"|"$/g, "");
      if (colon !== undefined) {
        if (!inside || depth <= inside.depth)
          inside = isSecretName(bare) ? { name: bare, depth } : null;
        return write(whole);
      }
      if (!inside || /^(?:true|false|null)$/.test(part)) return writeFields(whole);
      return `"${hide(inside.name, bare)}"`;
    });
  };

  // Before the variables are filled in, as one may be the password, and after it, as one may bring it.
  const start = secrets
    ? fill(request.url.trim())
    : writeUser(write(writeUser(request.url.trim())));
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
      const value = toBase64(fill(`${auth.username}:${auth.password}`));
      if (!secrets) values.add(fill(auth.password));
      headers.push(["Authorization", `Basic ${hide("password", value)}`]);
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
      sent = writeText(body.text);
      type = contentTypes[body.kind];
    }
    if (!sent) sent = undefined;
    else if (type && !has("content-type")) headers.unshift(["Content-Type", type]);
  }
  const address = joinAddress(url, query.map(writePair));
  return {
    ready: { method: method.trim() || "GET", url: address, headers, body: sent } as ReadyRequest,
    left: [...left],
    values: [...values],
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

/**
 * Takes a request's secrets out of a text that came of it, such as an error: browsers write the whole address
 * into some of theirs, and the header that they don't like.
 */
export function hideSecrets(
  text: string,
  request: RequestValue,
  variables?: RequestVariables,
): string {
  const address = new URL("https://a");
  return (
    make(request, { variables, secrets: false })
      .values.flatMap((value) => {
        address.password = value;
        address.pathname = value;
        address.search = encodeValue(value);
        const { password, pathname, search } = address;
        return [value, encodeValue(value), password, pathname.slice(1), search.slice(1)];
      })
      // Of one or two signs nobody could tell whether they are the secret.
      .filter((way) => way.length > 2)
      .sort((a, b) => b.length - a.length)
      .reduce((all, way) => all.replaceAll(way, HIDDEN), text)
  );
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
