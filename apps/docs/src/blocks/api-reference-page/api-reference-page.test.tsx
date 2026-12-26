// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ApiReferencePage } from "./api-reference-page";
import { exampleOf, languages, requestOf } from "./api-reference-page-code";
import * as data from "./api-reference-page-data";
import { fromOpenApi } from "./api-reference-page-openapi";

beforeEach(() => {
  installObserverMocks();
  // jsdom can't scroll.
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = "";
});

const { labels, resources } = data;
const calls = resources.flatMap((resource) => resource.calls);
const callOf = (id: string) => {
  const call = calls.find((each) => each.id === id);
  if (!call) throw new Error(id);
  return call;
};
const write = (name: string, id: string) =>
  languages
    .find((each) => each.name === name)
    ?.write(requestOf(callOf(id), data.base, data.credential)) ?? "";

/** The addresses that the page gives to calls and fields, and not those that React makes up. */
const addresses = [...renderToString(<ApiReferencePage />).matchAll(/ id="([^"]+)"/g)]
  .map(([, id]) => id ?? "")
  .filter((id) => !/^(base-ui|_R_|:)/.test(id));

const withCode = textsIn(data).filter((words) => words.includes("`"));

testSectionContract(ApiReferencePage, {
  landmark: "none",
  level: 1,
  looks: [{ only: "refunds" }, { inMain: true, credential: null }],
  optional: { lead: null, resources: [], basics: [], languages: [], foot: null, base: "" },
  data: { ...data, languages },
  addresses: [...addresses, "api-text"],
  later: [labels.close, labels.skipCalls, ...withCode],
});

describe("the page", () => {
  it("has all nine calls in the server's HTML, with each language and each answer", () => {
    const html = renderToString(<ApiReferencePage />);
    expect(calls).toHaveLength(9);
    const words = html
      .replace(/<[^>]+>/g, "")
      .replaceAll("&#x27;", "'")
      .replaceAll("&quot;", '"');
    for (const { path, title } of calls) {
      expect(words).toContain(path);
      expect(words).toContain(title);
    }
    expect(words).toContain("curl -X POST 'https://api.oskerry.example/v1/payments'");
    expect(words).toContain("requests.delete(");
    expect(words).toContain('"kind": "too_many_calls"');
    // Between backticks there is code, and the marks themselves are gone.
    expect(withCode.length).toBeGreaterThan(8);
    for (const line of withCode) expect(words).toContain(line.replaceAll("`", ""));
  });

  it("draws one resource alone, and leads to the pages of the others", () => {
    const paged = resources.map((each) => ({ ...each, href: `/api/${each.id}` }));
    render(<ApiReferencePage resources={paged} only="refunds" />);
    expect(screen.queryByRole("heading", { name: "Take a payment" })).toBeNull();
    const list = screen.getAllByRole("navigation", { name: labels.calls })[0] as HTMLElement;
    const link = (name: RegExp) => within(list).getByRole("link", { name }).getAttribute("href");
    expect(link(/^Take a payment/)).toBe("/api/payments#create-payment");
    expect(link(/^Give money back/)).toBe("#create-refund");
  });

  it("says of a call that is gone since when, and what to use", () => {
    render(<ApiReferencePage />);
    const call = screen.getByRole("region", { name: "Refund by payment" });
    expect(call.textContent).toContain(labels.gone("2026-04"));
    expect(within(call).getByRole("link", { name: "Give money back" }).getAttribute("href")).toBe(
      "#create-refund",
    );
    expect(within(call).queryByText(labels.request)).toBeNull();
  });

  it("has no address twice", () => {
    const { container } = render(<ApiReferencePage />);
    const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
  });
});

describe("the fields", () => {
  it("open round the one that an address leads to, three deep", () => {
    render(<ApiReferencePage />);
    const id = "create-payment.body.customer.address.country";
    const folds = () => {
      const all: boolean[] = [];
      for (
        let at = document.getElementById(id)?.closest("details");
        at;
        at = at.parentElement?.closest("details")
      )
        all.push(at.open);
      return all;
    };
    expect(folds()).toEqual([false, false]);
    window.location.hash = id;
    act(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(folds()).toEqual([true, true]);
  });

  it("are all open on paper, and as they were after it", () => {
    const { container } = render(<ApiReferencePage />);
    const shut = () => container.querySelectorAll("details:not([open])").length;
    const before = shut();
    window.dispatchEvent(new Event("beforeprint"));
    expect(shut()).toBe(0);
    window.dispatchEvent(new Event("afterprint"));
    expect(shut()).toBe(before);
  });
});

describe("the code", () => {
  it("is written from the examples, without what is optional or deprecated", () => {
    expect(exampleOf(callOf("create-payment").body ?? [])).toEqual({
      amount: 4800,
      currency: "EUR",
      source: { card_token: "tok_visa_ok" },
      customer: { name: "Ada Marsh", email: "ada@example.com", address: { country: "IE" } },
      reference: "Order 1093",
    });
    expect(
      exampleOf([
        { name: "a", type: "integer", isRequired: true },
        { name: "b", type: "string" },
        {
          name: "c",
          type: "array of objects",
          fields: [{ name: "d", type: "string", example: "e" }],
        },
      ]),
    ).toEqual({ a: 1, c: [{ d: "e" }] });
  });

  it("puts the examples into the path and the query", () => {
    expect(write("cURL", "get-payment")).toBe(
      "curl 'https://api.oskerry.example/v1/payments/pay_8Kq2mZ' \\\n  -H 'Authorization: Bearer test_4f9b2c7d'",
    );
    expect(write("JavaScript", "list-payments")).toContain("/payments?status=paid&limit=50");
  });

  it("writes each language's own words and marks", () => {
    const body = { on: true, off: false, none: null, words: 'it\'s \\ "so"', list: [1] };
    const request = { method: "POST", url: "https://a.example", headers: [], body };
    const [curl, script, python, php] = languages.map((each) => each.write(request));
    expect(curl).toContain("it'\\''s");
    expect(script).toContain("    on: true,\n");
    expect(python).toContain('"on": True,');
    expect(python).toContain('"none": None,');
    expect(php).toContain("'words' => 'it\\'s \\\\ \"so\"',");
  });

  it("leaves a place in the path to be seen that has no example", () => {
    const inPath: data.ApiField[] = [
      { name: "owner", type: "string", isRequired: true },
      { name: "number", type: "integer", isRequired: true, example: 7 },
    ];
    const call = { ...callOf("get-payment"), path: "/{owner}/{number}", inPath };
    expect(requestOf(call, "", null).url).toBe("/{owner}/7");
  });

  it("repeats the name of a list in the query, and sends the body that a call names", () => {
    const { url, body } = requestOf(
      {
        ...callOf("create-payment"),
        inQuery: [{ name: "expand", type: "array of strings", example: ["customer", "a b"] }],
        bodyExample: [1, 2],
      },
      "",
      null,
    );
    expect(url).toBe("/payments?expand=customer&expand=a+b");
    expect(body).toEqual([1, 2]);
  });

  it("keeps an empty object one in PHP, where the same marks are a list", () => {
    const request = { method: "POST", url: "/", headers: [], body: { options: {}, tags: [] } };
    const php = languages.find(({ name }) => name === "PHP")?.write(request);
    expect(php).toContain("'options' => new stdClass(),");
    expect(php).toContain("'tags' => [],");
  });

  it("changes its language in every call at once", async () => {
    render(<ApiReferencePage />);
    const [first] = screen.getAllByRole("tab", { name: "Python" });
    if (first) fireEvent.click(first);
    await waitFor(() => {
      for (const tab of screen.getAllByRole("tab", { name: "Python" }))
        expect(tab.getAttribute("aria-selected")).toBe("true");
    });
    expect(screen.getAllByRole("tab", { name: "Python" })).toHaveLength(8);
  });
});

describe("fromOpenApi", () => {
  const schemas = {
    Base: {
      type: "object",
      required: ["id"],
      properties: { id: { type: "string", examples: ["a1"] } },
    },
    Pet: {
      allOf: [
        { $ref: "#/components/schemas/Base" },
        {
          properties: {
            name: { type: "string", minLength: 3, maxLength: 40, description: "Its name." },
            parent: { $ref: "#/components/schemas/Pet" },
            home: {
              anyOf: [
                { type: "object", properties: { town: { type: "string" } } },
                { type: "null" },
              ],
            },
            food: {
              oneOf: [
                { title: "dry", properties: { grams: { type: "integer", minimum: 1 } } },
                { $ref: "#/components/schemas/Base" },
              ],
            },
            tags: { type: "array", items: { type: "string", enum: ["x", "y"] }, maxItems: 3 },
            born: { type: "string", format: "date" },
            marks: { type: "object", additionalProperties: { type: "string" } },
          },
        },
      ],
    },
  };
  const json = (schema: object) => ({ content: { "application/json": { schema } } });
  const fileWith = (schema: object = { $ref: "#/components/schemas/Pet" }) => ({
    openapi: "3.1.0",
    info: { title: "Pets", summary: "All of them." },
    servers: [{ url: "https://pets.example" }],
    tags: [{ name: "Pets", description: "Animals." }, { name: "Empty" }],
    paths: {
      "/pets/{id}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, example: "a1" },
        ],
        put: {
          operationId: "changePet",
          summary: "Change a pet",
          tags: ["Pets"],
          deprecated: true,
          security: [{ key: ["pets.write"] }],
          requestBody: json(schema),
          responses: {
            200: { description: "Changed.", ...json({ type: "array", items: schema }) },
            204: { description: "Nothing." },
            default: { description: "Else." },
          },
        },
      },
    },
    components: { schemas },
  });

  it("follows references, makes one of allOf, and takes oneOf as a choice", () => {
    const { title, base, resources: found } = fromOpenApi(fileWith());
    expect([title, base]).toEqual(["Pets", "https://pets.example"]);
    // A tag without calls is left out.
    expect(found.map(({ id }) => id)).toEqual(["pets"]);
    const call = found[0]?.calls[0];
    expect(call).toMatchObject({
      id: "change-pet",
      method: "PUT",
      right: "pets.write",
      deprecated: true,
      inPath: [{ name: "id", type: "string", isRequired: true, example: "a1" }],
      answers: [
        { status: 200 },
        { status: 204, text: "Nothing." },
        { status: "default", text: "Else." },
      ],
    });
    expect(call?.body).toEqual([
      { name: "id", type: "string", isRequired: true, example: "a1" },
      {
        name: "name",
        type: "string",
        text: "Its name.",
        rule: "3 to 40 characters".replace("3", "From 3"),
      },
      // It holds itself, and ends there.
      { name: "parent", type: "object" },
      { name: "home", type: "object or null", fields: [{ name: "town", type: "string" }] },
      {
        name: "food",
        type: "object",
        choices: [
          { name: "dry", fields: [{ name: "grams", type: "integer", rule: "At least 1" }] },
          {
            name: "Base",
            fields: [{ name: "id", type: "string", isRequired: true, example: "a1" }],
          },
        ],
      },
      { name: "tags", type: "array of strings", rule: "At most 3 entries", values: ["x", "y"] },
      { name: "born", type: "string (date)" },
      { name: "marks", type: "object of strings, each under a name of your own" },
    ]);
    render(<ApiReferencePage resources={found} />);
    expect(screen.getByRole("region", { name: "Change a pet" })).toBeDefined();
  });

  it("names the place of what it doesn't read", () => {
    const strange = { type: "object", properties: { age: { type: "integer", not: { const: 3 } } } };
    expect(() => fromOpenApi(fileWith(strange))).toThrow(
      'fromOpenApi: "not" isn\'t read at paths./pets/{id}.put.requestBody.age',
    );
    expect(() => fromOpenApi(fileWith({ $ref: "#/components/schemas/None" }))).toThrow(
      '"#/components/schemas/None" leads nowhere at paths./pets/{id}.put.requestBody',
    );
    expect(() => fromOpenApi(fileWith({ $ref: "other.json" }))).toThrow("is in another file");
    expect(() => fromOpenApi({ swagger: "2.0" })).toThrow("version 2.0 isn't read at openapi");
    const upload = { content: { "image/png": {} } };
    const file = { openapi: "3.1.0", paths: { "/a": { post: { requestBody: upload } } } };
    expect(() => fromOpenApi(file)).toThrow("no JSON, but image/png at paths./a.post.requestBody");
  });

  const bodyOf = (schema: object, more: object = {}) =>
    fromOpenApi({ ...fileWith(schema), ...more }).resources[0]?.calls[0]?.body;
  const fieldWith = (schema: object, more?: object) =>
    bodyOf({ type: "object", properties: { it: schema } }, more)?.[0];

  it("tells the choices, the fields and the rules of what a list or a map holds", () => {
    const [cat, dog] = ["cat", "dog"].map((title) => ({
      title,
      type: "object",
      properties: { [title]: { type: "string" } },
    }));
    expect(fieldWith({ type: "array", items: { oneOf: [cat, dog] } })).toEqual({
      name: "it",
      type: "array of objects",
      choices: [
        { name: "cat", fields: [{ name: "cat", type: "string" }] },
        { name: "dog", fields: [{ name: "dog", type: "string" }] },
      ],
    });
    expect(fieldWith({ type: "array", items: { type: "string", maxLength: 5 } })?.rule).toBe(
      "Each entry: At most 5 characters",
    );
    const dates = { type: "array", items: { type: "string", format: "date" } };
    expect(fieldWith({ type: "array", items: dates })?.type).toBe(
      "array of arrays of strings (date)",
    );
    expect(fieldWith({ type: "object", additionalProperties: dates.items })?.type).toBe(
      "object of strings (date), each under a name of your own",
    );
    expect(fieldWith({ type: "object", additionalProperties: cat })?.fields).toEqual([
      { name: "a-name-of-yours", type: "object", fields: [{ name: "cat", type: "string" }] },
    ]);
  });

  it("tells every rule for a number, in 3.0 as in 3.1", () => {
    expect(fieldWith({ type: "number", exclusiveMinimum: 0, maximum: 9, multipleOf: 3 })).toEqual({
      name: "it",
      type: "number",
      rule: "More than 0. At most 9. In steps of 3",
    });
    const old = { type: "integer", minimum: 0, exclusiveMinimum: true, nullable: true };
    expect(fieldWith(old, { openapi: "3.0.4" })).toEqual({
      name: "it",
      type: "integer or null",
      rule: "More than 0",
    });
    expect(fieldWith({})?.type).toBe("anything");
  });

  it("says which of its fields a body needs, and leaves out what only an answer has", () => {
    const properties = {
      id: { type: "string", readOnly: true },
      mail: { type: "string" },
      phone: { type: "string", writeOnly: true },
    };
    const needs = [{ required: ["mail"] }, { required: ["phone"] }];
    const file = fileWith({ type: "object", properties, anyOf: needs });
    const call = fromOpenApi(file).resources[0]?.calls[0];
    expect(call?.text).toBe("It needs `mail` or `phone`.");
    expect(call?.body?.map(({ name }) => name)).toEqual(["mail", "phone"]);
    const back = call?.answers.find(({ status }) => status === 200)?.fields?.[0]?.fields;
    expect(back?.map(({ name }) => name)).toEqual(["id", "mail"]);
  });

  it("takes a list as a body, and the file's own example before one put together", () => {
    const schema = { type: "array", items: { type: "string" } };
    const own = {
      content: { "application/json": { schema, examples: { one: { value: ["x"] } } } },
    };
    const file = { openapi: "3.1.0", paths: { "/a": { post: { requestBody: own } } } };
    const call = fromOpenApi(file).resources[0]?.calls[0];
    expect(call?.body?.[0]?.type).toBe("array of strings");
    expect(call && requestOf(call, "", null).body).toEqual(["x"]);
  });

  it("says what an answer is that isn't JSON", () => {
    const answers = { 200: { description: "The code.", content: { "image/png": {} } } };
    const file = { openapi: "3.1.0", paths: { "/qr": { get: { responses: answers } } } };
    const { resources: found } = fromOpenApi(file);
    expect(found[0]?.calls[0]?.answers).toEqual([
      { status: 200, text: "The code.", kind: "image/png" },
    ]);
    render(<ApiReferencePage resources={found} />);
    expect(screen.getByText(labels.kind("image/png"))).toBeDefined();
    expect(screen.queryByText(labels.empty)).toBeNull();
  });

  it("gives everything an address of its own, in any script, and joins the paths to the base", () => {
    const get = (tag: string, operationId: string) => ({ tags: [tag], operationId });
    const { base, resources: found } = fromOpenApi({
      openapi: "3.1.0",
      servers: [{ url: "https://{zone}.example/v1/", variables: { zone: { default: "eu" } } }],
      paths: {
        "/a": { get: get("支払い", "refunds") },
        "/b": { get: get("Refunds", "main") },
        "/c": { get: get("Prüfung", "refunds") },
      },
    });
    expect(base).toBe("https://eu.example/v1");
    const ids = found.flatMap(({ id, calls: own }) => [id, ...own.map((call) => call.id)]);
    expect(ids).toEqual(["支払い", "refunds", "refunds-2", "main-2", "prüfung", "refunds-3"]);
  });
});
