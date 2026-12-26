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
    expect(() => fromOpenApi(fileWith({ type: "string" }))).toThrow("a body without named fields");
  });
});
