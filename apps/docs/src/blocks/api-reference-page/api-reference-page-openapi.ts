import { codeValueOf } from "./api-reference-page-code";
import type {
  ApiAnswer,
  ApiCall,
  ApiField,
  ApiMethod,
  ApiResource,
} from "./api-reference-page-data";

type Json = Record<string, unknown>;

const plural = (type: string) =>
  type.replace(/\b(string|integer|number|boolean|object|array)\b/g, "$1s");

/** The words that it writes itself. All others are those of your file. */
const ourWords = {
  between: (from: number, to: number) => `From ${from} to ${to}`,
  atLeast: (from: number) => `At least ${from}`,
  atMost: (to: number) => `At most ${to}`,
  moreThan: (from: number) => `More than ${from}`,
  lessThan: (to: number) => `Less than ${to}`,
  stepsOf: (step: number) => `In steps of ${step}`,
  noneTwice: "No entry twice",
  each: (rule: string) => `Each entry: ${rule}`,
  needsOneOf: (names: readonly string[]) => `It needs ${names.join(" or ")}.`,
  any: "anything",
  anyName: "a-name-of-yours",
  characters: (rule: string) => `${rule} characters`,
  entries: (rule: string) => `${rule} entries`,
  pattern: (pattern: string) => `Matches \`${pattern}\``,
  mapOf: (type: string) => `object of ${plural(type)}, each under a name of your own`,
  or: " or ",
  listOf: (type: string) => `array of ${plural(type)}`,
};

const methods = ["get", "post", "put", "patch", "delete"] as const;
/** What would change the meaning of a field, and isn't read here. The rest of a file is passed over. */
const unread = [
  "not",
  "if",
  "prefixItems",
  "patternProperties",
  "dependentSchemas",
  "contains",
  "unevaluatedProperties",
  "$dynamicRef",
];

/** The letters of any language stay. */
const idOf = (words: string) =>
  words
    .replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1-$2")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

/**
 * Turns the common part of an OpenAPI 3.0 or 3.1 file into what the page draws. Run it in your build or on your
 * server. Where the file has something that it doesn't read, it stops and names the place, so the page never
 * leaves out a rule in silence. Webhooks and callbacks are no calls that somebody makes, and are passed over.
 * Words come as they are in the file: between backticks they are code, and other marks of Markdown stay marks.
 */
export function fromOpenApi(
  file: object,
  ownWords?: Partial<typeof ourWords>,
): { title: string; lead: string; base: string; resources: ApiResource[] } {
  const words = { ...ourWords, ...ownWords };
  const root = file as Json;
  const stop = (place: string, what: string): never => {
    throw new Error(`fromOpenApi: ${what} at ${place}`);
  };
  if (!String(root.openapi).startsWith("3."))
    stop("openapi", `version ${root.openapi ?? root.swagger ?? "unknown"} isn't read`);

  /** The page and its text have these. */
  const taken = new Set(["main", "api-text"]);
  /** An address that nothing else on the page has. */
  const addressOf = (name: string) => {
    const id = idOf(name) || "part";
    let own = id;
    for (let at = 2; taken.has(own); at++) own = `${id}-${at}`;
    taken.add(own);
    return own;
  };
  /** What an answer alone has isn't sent, and the other way round. */
  let leftOut: "readOnly" | "writeOnly" = "readOnly";

  /** Follows a reference within the file. */
  const follow = (
    raw: unknown,
    place: string,
    way: readonly string[] = [],
  ): { part: Json; way: readonly string[] } => {
    const part = (raw ?? {}) as Json;
    const ref = part.$ref;
    if (typeof ref !== "string") return { part, way };
    if (!ref.startsWith("#/")) return stop(place, `"${ref}" is in another file`);
    if (way.includes(ref)) return { part: { type: "object", title: ref.split("/").pop() }, way };
    let found: unknown = root;
    for (const step of ref.slice(2).split("/"))
      found = (found as Json | undefined)?.[
        decodeURIComponent(step).replaceAll("~1", "/").replaceAll("~0", "~")
      ];
    if (!found) return stop(place, `"${ref}" leads nowhere`);
    const beside = Object.fromEntries(Object.entries(part).filter(([name]) => name !== "$ref"));
    const next = follow(found, place, [...way, ref]);
    return { part: { title: ref.split("/").pop(), ...next.part, ...beside }, way: next.way };
  };

  /** Follows references, and makes one of what `allOf` has in several parts. */
  const schemaAt = (
    raw: unknown,
    place: string,
    before: readonly string[],
  ): { part: Json; way: readonly string[] } => {
    const { part, way } = follow(raw, place, before);
    const strange = unread.find((name) => name in part);
    if (strange) stop(place, `"${strange}" isn't read`);
    if (!Array.isArray(part.allOf)) return { part, way };
    const { allOf, ...own } = part;
    const parts = [
      ...(allOf as unknown[]).map((each, at) => schemaAt(each, `${place}.allOf.${at}`, way).part),
      own,
    ];
    return {
      way,
      part: {
        ...Object.assign({}, ...parts),
        properties: Object.assign({}, ...parts.map(({ properties }) => properties)),
        required: parts.flatMap(({ required }) => (required as string[]) ?? []),
      },
    };
  };

  const rangeOf = (from: unknown, to: unknown) =>
    typeof from === "number" && typeof to === "number"
      ? from === to
        ? String(from)
        : words.between(from, to)
      : typeof from === "number"
        ? words.atLeast(from)
        : typeof to === "number"
          ? words.atMost(to)
          : undefined;

  /** The rule for a number. In 3.0 `exclusiveMinimum` is yes or no, and belongs to `minimum`. */
  const numbersOf = ({ minimum, maximum, exclusiveMinimum, exclusiveMaximum }: Json) => {
    const above = exclusiveMinimum === true ? minimum : exclusiveMinimum;
    const below = exclusiveMaximum === true ? maximum : exclusiveMaximum;
    return [
      typeof above === "number" && words.moreThan(above),
      rangeOf(typeof above !== "number" && minimum, typeof below !== "number" && maximum),
      typeof below === "number" && words.lessThan(below),
    ];
  };

  const choicesOf = (part: Json, place: string, way: readonly string[]) =>
    ((part.oneOf ?? part.anyOf) as unknown[] | undefined)?.map((each, at) =>
      schemaAt(each, `${place}.${at + 1}`, way),
    );

  const fieldsOf = (schema: Json, place: string, way: readonly string[]): ApiField[] =>
    Object.entries((schema.properties as Json) ?? {})
      .filter(([name, each]) => schemaAt(each, `${place}.${name}`, way).part[leftOut] !== true)
      .map(([name, each]) =>
        fieldOf(
          name,
          each,
          `${place}.${name}`,
          way,
          ((schema.required as string[]) ?? []).includes(name),
        ),
      );

  const fieldOf = (
    name: string,
    raw: unknown,
    place: string,
    before: readonly string[],
    isRequired: boolean,
  ): ApiField => {
    const { part, way } = schemaAt(raw, place, before);
    const options = choicesOf(part, place, way) ?? [];
    const real = options.filter(({ part: each }) => each.type !== "null");
    // "This or null" is no choice between two things.
    if (real.length === 1 && real[0] && !part.properties) {
      const one = fieldOf(
        name,
        { ...real[0].part, ...(part.description ? { description: part.description } : {}) },
        place,
        real[0].way,
        isRequired,
      );
      return options.length > 1 ? { ...one, type: `${one.type}${words.or}null` } : one;
    }
    const types: unknown[] = [
      part.type ??
        (part.properties || real.length > 0
          ? "object"
          : "enum" in part || "const" in part
            ? "string"
            : words.any),
    ].flat();
    // In 3.0 it stands beside the type.
    if (part.nullable === true) types.push("null");
    /** What a list holds, and what stands under a name of one's own, are read as fields are. */
    const entry = types.includes("array")
      ? fieldOf(name, part.items, `${place}[]`, way, true)
      : undefined;
    const free =
      typeof part.additionalProperties === "object"
        ? fieldOf(words.anyName, part.additionalProperties, `${place}.*`, way, false)
        : undefined;
    const inside = [
      ...(entry?.fields ?? fieldsOf(part, place, way)),
      // A plain one is told in the type.
      ...(free && (free.fields || free.choices || free.rule || free.values) ? [free] : []),
    ];
    const ownValues = (part.enum ?? ("const" in part ? [part.const] : undefined)) as
      | unknown[]
      | undefined;
    const values = entry?.values ?? ownValues;
    // A choice that only names fields says which of them it needs.
    const needs = real.every(({ part: each }) =>
      Object.keys(each).every((key) => key === "required"),
    )
      ? real.map(({ part: each }) =>
          ((each.required as string[]) ?? []).map((one) => `\`${one}\``).join(" + "),
        )
      : [];
    const choices =
      entry?.choices ??
      (real.length > 0 && needs.length === 0
        ? real.map(({ part: each, way: own }, at) => ({
            name: String(each.title ?? at + 1),
            fields: fieldsOf(each, `${place}.${at + 1}`, own),
          }))
        : undefined);
    const letters = rangeOf(part.minLength, part.maxLength);
    const entries = rangeOf(part.minItems, part.maxItems);
    const rule = [
      ...numbersOf(part),
      typeof part.multipleOf === "number" && words.stepsOf(part.multipleOf),
      letters && words.characters(letters),
      entries && words.entries(entries),
      part.uniqueItems === true && words.noneTwice,
      typeof part.pattern === "string" && words.pattern(part.pattern),
      entry?.rule && words.each(entry.rule),
      needs.length > 0 && words.needsOneOf(needs),
    ]
      .filter(Boolean)
      .join(". ");
    const example = part.example ?? (part.examples as unknown[] | undefined)?.[0];
    return {
      name,
      type: types
        .map((type) => {
          if (type === "array") return words.listOf(entry?.type ?? words.any);
          if (type === "object" && free) return words.mapOf(free.type);
          return type === "string" && part.format ? `string (${part.format})` : String(type);
        })
        .join(words.or),
      ...(isRequired && { isRequired }),
      ...(typeof part.description === "string" && { text: part.description }),
      ...(rule && { rule }),
      ...(part.default !== undefined && { fallback: String(part.default) }),
      ...(values && { values: values.map(String) }),
      ...(part.deprecated === true && { deprecated: true as const }),
      ...(example !== undefined && { example }),
      ...(inside.length > 0 && { fields: inside }),
      ...(choices && { choices }),
    };
  };

  /** `example` is one, and `examples` are a list in a field and have names elsewhere. */
  const shownIn = (part: Json, place: string): unknown => {
    const [first] = Object.values((part.examples as Json) ?? {});
    if (part.example !== undefined || first === undefined || Array.isArray(part.examples))
      return part.example ?? first;
    return follow(first, `${place}.examples`).part.value;
  };

  /** What a request or an answer has in it. */
  const contentOf = (
    raw: Json,
    place: string,
  ): {
    fields?: ApiField[];
    example?: unknown;
    rule?: string | undefined;
    kind?: string;
  } => {
    const content = raw.content as Json | undefined;
    if (!content || Object.keys(content).length === 0) return {};
    const name = Object.keys(content).find((each) => /[/+]json\b/.test(each));
    if (!name) return { kind: Object.keys(content).join(", ") };
    const media = content[name] as Json;
    const { part, way } = schemaAt(media.schema, place, []);
    const shown = shownIn(media, place) ?? shownIn(part, place);
    const whole = fieldOf(
      String(part.title ?? part.type ?? words.any),
      media.schema,
      place,
      [],
      true,
    );
    if (part.properties && !whole.choices)
      return {
        fields: fieldsOf(part, place, way),
        rule: whole.rule,
        ...(shown !== undefined && { example: shown }),
      };
    // A list or a word by itself is told as one field.
    return { fields: [whole], example: shown ?? codeValueOf(whole) };
  };

  const callOf = (path: string, method: (typeof methods)[number], item: Json): ApiCall => {
    const place = `paths.${path}.${method}`;
    const call = item[method] as Json;
    const shared = (item.parameters as unknown[]) ?? [];
    leftOut = "readOnly";
    const title = String(call.summary ?? `${method.toUpperCase()} ${path}`);
    const given = new Map<string, ApiField[]>();
    for (const [at, raw] of [...shared, ...((call.parameters as unknown[]) ?? [])].entries()) {
      const { part } = follow(raw, `${place}.parameters.${at}`);
      const { name, in: where, schema, required, description, deprecated } = part;
      const example = shownIn(part, `${place}.parameters.${name}`);
      if (where === "cookie") stop(`${place}.parameters.${at}`, "a cookie isn't read");
      const field = fieldOf(
        String(name),
        schema,
        `${place}.parameters.${name}`,
        [],
        required === true,
      );
      const others = (given.get(String(where)) ?? []).filter((each) => each.name !== name);
      given.set(String(where), [
        ...others,
        {
          ...field,
          ...(description ? { text: String(description) } : {}),
          ...(example !== undefined && { example }),
          ...(deprecated === true && { deprecated: true as const }),
        },
      ]);
    }
    const body = call.requestBody
      ? contentOf(follow(call.requestBody, place).part, `${place}.requestBody`)
      : undefined;
    // The code beside it would send JSON.
    if (body?.kind) stop(`${place}.requestBody`, `no JSON, but ${body.kind}`);
    leftOut = "writeOnly";
    const said = [call.description, body?.rule].filter(Boolean).join(" ");
    const rights = ((call.security ?? root.security ?? []) as Record<string, string[]>[]).flatMap(
      (each) => Object.values(each).flat(),
    );
    return {
      id: addressOf(String(call.operationId ?? `${method} ${path}`)),
      title,
      method: method.toUpperCase() as ApiMethod,
      path,
      ...(said && { text: said }),
      ...(rights.length > 0 && { right: rights.join(", ") }),
      ...(given.has("path") && { inPath: given.get("path") as ApiField[] }),
      ...(given.has("query") && { inQuery: given.get("query") as ApiField[] }),
      ...(given.has("header") && { inHeaders: given.get("header") as ApiField[] }),
      ...(body?.fields && { body: body.fields }),
      ...(body?.example !== undefined && { bodyExample: body.example }),
      ...(call.deprecated === true && { deprecated: true as const }),
      answers: Object.entries((call.responses as Json) ?? {}).map(([status, raw]): ApiAnswer => {
        const { part } = follow(raw, `${place}.responses.${status}`);
        const { fields, example, kind, rule } = contentOf(part, `${place}.responses.${status}`);
        return {
          // "default" and "4XX" stay as they are.
          status: /^\d+$/.test(status) ? Number(status) : status,
          text: [part.description, rule].filter(Boolean).join(" "),
          ...(kind && { kind }),
          ...(fields && { fields }),
          ...(example !== undefined && { example }),
        };
      }),
    };
  };

  const info = (root.info ?? {}) as Json;
  const resources = new Map<string, ApiResource & { calls: ApiCall[] }>();
  for (const tag of (root.tags as Json[]) ?? [])
    resources.set(String(tag.name), {
      id: addressOf(String(tag.name)),
      title: String(tag.name),
      ...(typeof tag.description === "string" && { text: tag.description }),
      calls: [],
    });
  for (const [path, raw] of Object.entries((root.paths as Json) ?? {})) {
    const item = follow(raw, `paths.${path}`).part;
    for (const method of methods) {
      const call = item[method] as Json | undefined;
      if (!call) continue;
      const name = String((call.tags as string[] | undefined)?.[0] ?? info.title ?? "API");
      const resource = resources.get(name) ?? { id: addressOf(name), title: name, calls: [] };
      resource.calls.push(callOf(path, method, item));
      resources.set(name, resource);
    }
  }
  const { url = "", variables = {} } = ((root.servers as Json[]) ?? [])[0] ?? {};
  return {
    title: String(info.title ?? "API"),
    lead: String(info.summary ?? info.description ?? ""),
    // Every path begins with a slash of its own.
    base: String(url)
      .replace(/\{(.+?)\}/g, (all, name: string) =>
        String(((variables as Json)[name] as Json | undefined)?.default ?? all),
      )
      .replace(/\/+$/, ""),
    resources: [...resources.values()].filter(({ calls }) => calls.length > 0),
  };
}
