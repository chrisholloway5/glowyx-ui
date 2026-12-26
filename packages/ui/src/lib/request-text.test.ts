import { describe, expect, it } from "vitest";
import {
  isSecretName,
  joinAddress,
  pathInAddress,
  type RequestValue,
  readyRequest,
  requestToText,
  secretsInAddress,
  secretsOf,
  splitAddress,
  unknownVariables,
} from "./request-text.js";

const pair = (key: string, value: string, more: object = {}) => ({ id: key, key, value, ...more });
const get = (more: Partial<RequestValue> = {}): RequestValue => ({
  method: "GET",
  url: "https://api.example.com/v1/orders",
  ...more,
});

describe("an address and its parameters", () => {
  it.each([
    [
      "https://a.example/x?q=a+b&tag=1&tag=2",
      [
        ["q", "a b"],
        ["tag", "1"],
        ["tag", "2"],
      ],
    ],
    [
      "/x?q=%C3%A9&sum=1%2B1",
      [
        ["q", "é"],
        ["sum", "1+1"],
      ],
    ],
    ["/x?off=100%", [["off", "100%"]]],
    ["/x?next=a=b", [["next", "a=b"]]],
    ["/x?&&debug", [["debug", ""]]],
    ["/x?a=1#top?b=2", [["a", "1"]]],
    ["/x", []],
  ])("reads %s", (address, pairs) => {
    expect(splitAddress(address).pairs.map(({ key, value }) => [key, value])).toEqual(pairs);
  });

  it("gives back what it was given, whatever signs are in it", () => {
    const hard = "a&b=c#d+e%20 f\n?é{{name}}";
    const address = joinAddress("/x", [pair(hard, hard)]);
    expect(address).not.toMatch(/[\s#]/);
    expect(splitAddress(address).pairs).toEqual([{ key: hard, value: hard }]);
  });

  it("leaves out what is switched off, and empty rows", () => {
    const query = [pair("a", "1"), pair("b", "2", { off: true }), pair("", "")];
    expect(joinAddress("/x", query)).toBe("/x?a=1");
    expect(joinAddress("/x?z=0", query)).toBe("/x?z=0&a=1");
  });

  it("names the path", () => {
    expect(pathInAddress("https://api.example.com/v1/orders?x=1")).toBe("/v1/orders");
    expect(pathInAddress("{{host}}/v1")).toBe("/v1");
    expect(pathInAddress("https://api.example.com")).toBe("/");
  });
});

describe("variables", () => {
  const request = get({
    url: "{{host}}/orders/{{ id }}",
    headers: [pair("X-Stage", "{{constructor}}"), pair("X-Off", "{{gone}}", { off: true })],
  });

  it("fills in what is known and leaves the rest as it is", () => {
    const ready = readyRequest(request, { host: "https://a.example", id: "7" });
    expect(ready.url).toBe("https://a.example/orders/7");
    expect(ready.headers).toEqual([["X-Stage", "{{constructor}}"]]);
  });

  it("names those without a value, once, and none that is switched off", () => {
    expect(unknownVariables(request, { id: "7" })).toEqual(["host", "constructor"]);
  });
});

describe("readyRequest", () => {
  it("sends the text in UTF-8 as basic authorization", () => {
    const { headers } = readyRequest(
      get({ auth: { type: "basic", username: "zoë", password: "pa:ss" } }),
    );
    expect(headers).toEqual([["Authorization", `Basic ${btoa("zo\u00c3\u00ab:pa:ss")}`]]);
  });

  it("lets a header that was written by hand win over the authorization", () => {
    const { headers } = readyRequest(
      get({ auth: { type: "bearer", token: "a" }, headers: [pair("authorization", "Bearer b")] }),
    );
    expect(headers).toEqual([["authorization", "Bearer b"]]);
  });

  it("sends no body with GET, and says what kind the others are", () => {
    const body = { kind: "json", text: "{}" } as const;
    expect(readyRequest(get({ body })).body).toBeUndefined();
    const post = readyRequest(get({ method: "POST", body }));
    expect(post.body).toBe("{}");
    expect(post.headers).toEqual([["Content-Type", "application/json"]]);
    const own = [pair("content-type", "application/vnd.api+json")];
    expect(readyRequest(get({ method: "POST", body, headers: own })).headers).toHaveLength(1);
  });

  it("writes the fields of a form", () => {
    const body = {
      kind: "form",
      pairs: [pair("a b", "1&2"), pair("c", "3", { off: true })],
    } as const;
    expect(readyRequest(get({ method: "POST", body })).body).toBe("a+b=1%262");
  });
});

describe("secrets", () => {
  it.each([
    "Authorization",
    "Cookie",
    "X-Api-Key",
    "apiKey",
    "access_token",
    "client_secret",
    "password",
    "X-Session-Token",
    "key",
  ])("knows %s", (name) => expect(isSecretName(name)).toBe(true));
  it.each([
    "Accept",
    "Idempotency-Key",
    "sort_key",
    "monkey",
    "author",
    "tokens_used",
    "publicKey",
  ])("lets %s be", (name) => expect(isSecretName(name)).toBe(false));

  const request = get({
    method: "POST",
    url: "https://ada:pw-1@api.example.com/v1?api_key=pw-2",
    query: [pair("token", "pw-3"), pair("page", "2")],
    headers: [
      pair("Authorization", "Bearer pw-4"),
      pair("X-Plain", "pw-5", { secret: true }),
      pair("X-Var", "{{token}}"),
    ],
    body: { kind: "json", text: '{"user": "ada", "password": "pw-\\"6", "note": "{{token}}"}' },
  });
  const variables = { token: { value: "pw-7", secret: true } } as const;

  it.each(["curl", "fetch"] as const)("are in no %s unless somebody asks", (kind) => {
    const text = requestToText(request, kind, { variables });
    expect(text).not.toContain("pw-");
    expect(text).toContain("Bearer <secret>");
    expect(text).toContain("{{token}}");
    expect(text).toContain("page=2");
    const all = requestToText(request, kind, { variables, secrets: true });
    for (const n of [1, 2, 3, 4, 5, 7]) expect(all).toContain(`pw-${n}`);
  });

  it("are named, so that people know what is missing", () => {
    expect(secretsOf(request, variables).sort()).toEqual(
      ["Authorization", "X-Plain", "api_key", "password", "token"].sort(),
    );
  });

  it.each([
    { type: "bearer", token: "pw-1" },
    { type: "basic", username: "ada", password: "pw-1" },
    { type: "key", name: "X-Mine", value: "pw-1" },
  ] as const)("of the kind $type stay out of the text", (auth) => {
    const text = requestToText(get({ auth }), "curl");
    expect(text).toContain("<secret>");
    expect(text).not.toContain("pw-1");
    expect(text).not.toContain(btoa("ada:pw-1"));
  });

  // Nobody has said of these variables that they hold a secret.
  const plain = { token: "pw-1", host: "https://api.example.com" };
  it.each<[string, Partial<RequestValue>]>([
    ["the authorization", { auth: { type: "bearer", token: "{{token}}" } }],
    ["a header", { headers: [pair("Authorization", "Bearer {{token}}")] }],
    ["a parameter", { query: [pair("api_key", "{{token}}")] }],
    [
      "a form",
      { method: "POST", body: { kind: "form", pairs: [pair("password", "{{ token }}")] } },
    ],
    [
      "a text in JSON",
      {
        method: "POST",
        body: { kind: "json", text: '{"at": "{{host}}", "password": "{{token}}"}' },
      },
    ],
  ])("in a variable stay out of %s", (_, part) => {
    const request = get({ url: "{{host}}/v1", ...part });
    const text = requestToText(request, "curl", { variables: plain });
    expect(text).not.toContain("pw-1");
    expect(text).toContain("https://api.example.com/v1");
    expect(text).not.toContain("{{host}}");
    expect(text).toMatch(/\{\{ ?token ?\}\}/);
    expect(secretsOf(request, plain)).toEqual(["token"]);
    expect(requestToText(request, "curl", { variables: plain, secrets: true })).toContain("pw-1");
  });

  it.each([
    ["https://pw-1@api.example.com/v1", "https://<secret>@api.example.com/v1", "user"],
    ["https://pw-1:@api.example.com/v1", "https://<secret>@api.example.com/v1", "user"],
    ["https://ada:pw-1@pw-2@api.example.com", "https://ada:<secret>@api.example.com", "password"],
  ])("before the server's name stay out of the text: %s", (url, written, name) => {
    expect(requestToText(get({ url }), "curl")).toContain(`'${written}'`);
    expect(secretsInAddress(get({ url }))).toEqual([name]);
    expect(secretsOf(get({ url }))).toEqual([name]);
    expect(readyRequest(get({ url })).url).toBe(url);
  });
  it("in a form leave a sign that can be read", () => {
    const body = {
      kind: "form",
      pairs: [pair("pass word", "pw-1"), pair("token", "pw 1")],
    } as const;
    const request = get({ method: "POST", body });
    expect(requestToText(request, "curl")).toContain("'pass+word=pw-1&token=<secret>'");
    expect(readyRequest(request).body).toBe("pass+word=pw-1&token=pw+1");
  });
  it("aren't seen in an @ of a path or a parameter", () => {
    const url = "https://api.example.com/@ada:x/a@b?mail=a:b@c";
    expect(requestToText(get({ url }), "curl")).toContain(url);
    expect(secretsInAddress(get({ url }))).toEqual([]);
  });

  it("in the address are named", () => {
    expect(secretsInAddress(request)).toEqual(["password", "api_key", "token"]);
    expect(secretsInAddress(get({ query: [pair("token", "x", { off: true })] }))).toEqual([]);
  });

  it("aren't hidden where somebody has said that they are none", () => {
    const headers = [pair("X-Api-Key", "public-1", { secret: false })];
    expect(requestToText(get({ headers }), "curl")).toContain("public-1");
  });
});

describe("requestToText", () => {
  it("writes a command that a shell takes as it is", () => {
    const text = requestToText(
      get({
        method: "PATCH",
        url: "/a?filter[x]=1",
        headers: [pair("X-Note", "it's $HOME `ls`"), pair("X-Empty", "")],
        body: { kind: "text", text: "@/etc/passwd" },
      }),
      "curl",
    );
    expect(text).toBe(
      [
        "curl --globoff --request 'PATCH' --url '/a?filter[x]=1'",
        "--header 'Content-Type: text/plain;charset=UTF-8'",
        "--header 'X-Note: it'\\''s $HOME `ls`'",
        "--header 'X-Empty;'",
        "--data-raw '@/etc/passwd'",
      ].join(" \\\n  "),
    );
  });

  it("writes code that runs", () => {
    // What would mean something in a template of its own.
    const body = `a "b"\n\`$${"{c}"}\``;
    const text = requestToText(
      get({ method: "POST", body: { kind: "text", text: body } }),
      "fetch",
    );
    const calls: unknown[][] = [];
    new Function("fetch", `return (async () => { ${text} })()`)((...all: unknown[]) =>
      calls.push(all),
    );
    expect(calls[0]?.[0]).toBe("https://api.example.com/v1/orders");
    expect(calls[0]?.[1]).toMatchObject({ method: "POST", body });
  });

  it("is short for a plain request", () => {
    expect(requestToText(get(), "curl")).toBe("curl --url 'https://api.example.com/v1/orders'");
    expect(requestToText(get(), "fetch")).toBe(
      'const response = await fetch("https://api.example.com/v1/orders");',
    );
  });
});
