import type { ApiCall, ApiField } from "./api-reference-page-data";

export interface ApiRequest {
  method: string;
  url: string;
  headers: readonly (readonly [name: string, value: string])[];
  body?: unknown;
}

/** A language that requests are written in. */
export interface ApiLanguage {
  name: string;
  /** What the highlighter takes it for. */
  language?: string;
  write: (request: ApiRequest) => string;
}

const isList = (type: string) => type.startsWith("array");

/** What stands for a field that must be there and has no example. */
const placeholderOf = ({ type, values }: ApiField): unknown => {
  if (values?.[0] !== undefined) return isList(type) ? [values[0]] : values[0];
  if (isList(type)) return [];
  if (/^(integer|number)/.test(type)) return 1;
  if (type.startsWith("boolean")) return true;
  return type.startsWith("object") ? {} : "text";
};

/** What the code has for a field: its example, or one put together from the fields in it. */
export const codeValueOf = (field: ApiField): unknown => {
  if (field.example !== undefined) return field.example;
  const inside = field.fields ?? field.choices?.[0]?.fields;
  const value = inside && exampleOf(inside);
  if (value && Object.keys(value).length > 0) return isList(field.type) ? [value] : value;
  return field.isRequired ? placeholderOf(field) : undefined;
};

/** Writes an object from the examples of its fields. What is optional and has none is left out. */
export function exampleOf(fields: readonly ApiField[]): Record<string, unknown> {
  return Object.fromEntries(
    fields
      .filter(({ deprecated }) => !deprecated)
      .map((field) => [field.name, codeValueOf(field)] as const)
      .filter(([, value]) => value !== undefined),
  );
}

/** The request of a call, with its examples in their places. */
export function requestOf(
  { method, path, inPath = [], inQuery = [], inHeaders = [], body, bodyExample }: ApiCall,
  base: string,
  credential: { name: string; value: string } | null,
): ApiRequest {
  // A place without an example stays one: a word of ours would look like an address.
  const places = Object.fromEntries(inPath.map(({ name, example }) => [name, example]));
  const query = new URLSearchParams(
    // A list is sent as its name again and again.
    Object.entries(exampleOf(inQuery)).flatMap(([name, value]) =>
      [value].flat().map((each) => [name, String(each)]),
    ),
  ).toString();
  const filled = path.replace(/\{(.+?)\}/g, (place, name: string) =>
    places[name] === undefined ? place : encodeURIComponent(String(places[name])),
  );
  return {
    method,
    url: `${base}${filled}${query && `?${query}`}`,
    headers: [
      ...(credential ? [[credential.name, credential.value] as const] : []),
      ...Object.entries(exampleOf(inHeaders)).map(
        ([name, value]) => [name, String(value)] as const,
      ),
      ...(body ? [["Content-Type", "application/json"] as const] : []),
    ],
    ...(body && { body: bodyExample ?? exampleOf(body) }),
  };
}

interface Style {
  step: string;
  list: readonly [string, string];
  map: readonly [string, string];
  /** An object with nothing in it, where the marks alone would mean a list. */
  emptyMap?: string;
  /** The name of a field with what stands behind it. */
  key: (name: string) => string;
  /** A word, a number, yes, no or nothing. */
  value: (value: unknown) => string;
}

/** Writes data as a language does, an entry to a line. */
function literal(value: unknown, style: Style, indent = ""): string {
  const isArray = Array.isArray(value);
  if (!isArray && (typeof value !== "object" || value === null)) return style.value(value);
  const [open, close] = isArray ? style.list : style.map;
  const inner = `${indent}${style.step}`;
  const entries = isArray
    ? value.map((each) => literal(each, style, inner))
    : Object.entries(value as object).map(
        ([name, each]) => `${style.key(name)}${literal(each, style, inner)}`,
      );
  if (entries.length === 0) return (!isArray && style.emptyMap) || `${open}${close}`;
  return `${open}\n${entries.map((entry) => `${inner}${entry},\n`).join("")}${indent}${close}`;
}

const quoted = (value: unknown) => JSON.stringify(value);

const script: Style = {
  step: "  ",
  list: ["[", "]"],
  map: ["{", "}"],
  key: (name) => `${/^[A-Za-z_$][\w$]*$/.test(name) ? name : quoted(name)}: `,
  value: quoted,
};
const python: Style = {
  step: "    ",
  list: ["[", "]"],
  map: ["{", "}"],
  key: (name) => `${quoted(name)}: `,
  value: (value) =>
    value === null
      ? "None"
      : typeof value === "boolean"
        ? value
          ? "True"
          : "False"
        : quoted(value),
};
const phpWord = (value: string) => `'${value.replace(/[\\']/g, "\\$&")}'`;
const php: Style = {
  step: "    ",
  list: ["[", "]"],
  map: ["[", "]"],
  emptyMap: "new stdClass()",
  key: (name) => `${phpWord(name)} => `,
  value: (value) => (typeof value === "string" ? phpWord(value) : quoted(value)),
};
const shellWord = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;

/** Yours to change: another language is a name and a function that writes a request. */
export const languages: ApiLanguage[] = [
  {
    name: "cURL",
    language: "bash",
    write: ({ method, url, headers, body }) =>
      [
        `curl ${method === "GET" ? "" : `-X ${method} `}${shellWord(url)}`,
        ...headers.map(([name, value]) => `-H ${shellWord(`${name}: ${value}`)}`),
        ...(body === undefined ? [] : [`-d ${shellWord(JSON.stringify(body, null, 2))}`]),
      ].join(" \\\n  "),
  },
  {
    name: "JavaScript",
    language: "js",
    write: ({ method, url, headers, body }) => {
      const lines = [
        ...(method === "GET" ? [] : [`method: ${quoted(method)}`]),
        `headers: ${literal(Object.fromEntries(headers), script, "  ")}`,
        ...(body === undefined ? [] : [`body: JSON.stringify(${literal(body, script, "  ")})`]),
      ];
      return `const response = await fetch(${quoted(url)}, {\n${lines.map((line) => `  ${line},\n`).join("")}});`;
    },
  },
  {
    name: "Python",
    language: "python",
    write: ({ method, url, headers, body }) => {
      const lines = [
        quoted(url),
        `headers=${literal(Object.fromEntries(headers), python, "    ")}`,
        ...(body === undefined ? [] : [`json=${literal(body, python, "    ")}`]),
      ];
      return `import requests\n\nresponse = requests.${method.toLowerCase()}(\n${lines.map((line) => `    ${line},\n`).join("")})`;
    },
  },
  {
    name: "PHP",
    // The highlighter has no PHP, and reads this much of it as JavaScript.
    language: "js",
    write: ({ method, url, headers, body }) => {
      const options = {
        headers: Object.fromEntries(headers),
        ...(body === undefined ? {} : { json: body }),
      };
      return `$client = new GuzzleHttp\\Client();\n\n$response = $client->request(${phpWord(method)}, ${phpWord(url)}, ${literal(options, php)});`;
    },
  },
];
