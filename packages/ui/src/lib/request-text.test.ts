import { describe, expect, it } from "vitest";
import {
  hideSecrets,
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
    "password_confirmation",
    "passwordConfirm",
    "password2",
    "dbpassword",
    "pass",
    "passcode",
    "pin",
    "otp",
    "cvc",
    "session_id",
    "sessionId",
    "JSESSIONID",
    "appsecret",
    "csrfToken",
    "api_keys",
  ])("knows %s", (name) => expect(isSecretName(name)).toBe(true));
  it.each([
    "Accept",
    "Idempotency-Key",
    "sort_key",
    "monkey",
    "author",
    "tokens_used",
    "max_tokens",
    "pageToken",
    "publicKey",
    "passenger",
    "compass",
    "spin",
    "passwordless",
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

  it.each([
    ["a number", '{"pin": 1234, "table": 4}', '{"pin": "<secret>", "table": 4}'],
    [
      "a list",
      '{"api_keys": ["pw-1", 7], "n": [8]}',
      '{"api_keys": ["<secret>", "<secret>"], "n": [8]}',
    ],
    [
      "an object",
      '{"credentials": {"user": "ada", "on": true}, "user": "bob"}',
      '{"credentials": {"user": "<secret>", "on": true}, "user": "bob"}',
    ],
    ["a list of objects", '[{"token": "pw-1"}, {"a": 1}]', '[{"token": "<secret>"}, {"a": 1}]'],
    ["a variable without quotes", '{"token": {{t}}, "id": {{id}}}', '{"token": {{t}}, "id": 7}'],
    ["JSON that isn't done", '{"password": "pw-1', '{"password": "<secret>"'],
    ["a name without quotes", "{password: 'pw-1', a: 2}", '{password: "<secret>", a: 2}'],
    [
      "an address",
      '{"to": "https://a.example/?sig=pw-1&n=2"}',
      '{"to": "https://a.example/?sig=<secret>&n=2"}',
    ],
  ])("are found in JSON as %s", (_, text, written) => {
    const request = get({ method: "POST", body: { kind: "json", text } });
    const variables = { t: "pw-9", id: "7" };
    expect(readyRequest(request, variables, { secrets: false }).body).toBe(written);
    expect(readyRequest(request, variables).body).toBe(
      text.replace("{{t}}", "pw-9").replace("{{id}}", "7"),
    );
  });

  it.each([
    [
      "grant_type=refresh_token&client_secret=pw-1&n=2",
      "grant_type=refresh_token&client_secret=<secret>&n=2",
    ],
    ["API_KEY=pw-1\nPORT=80", "API_KEY=<secret>\nPORT=80"],
    ["user: ada\npassword: pw-1\nport: 80", 'user: ada\npassword: "<secret>"\nport: 80'],
    ["Hello, the table by the window at 7:30?", "Hello, the table by the window at 7:30?"],
  ])("are found by their names in a plain text: %s", (text, written) => {
    const request = get({ method: "POST", body: { kind: "text", text } });
    expect(readyRequest(request, {}, { secrets: false }).body).toBe(written);
    expect(readyRequest(request).body).toBe(text);
  });

  it("don't take long to look for in a long body", () => {
    const long = "A".repeat(200_000);
    for (const text of [
      long,
      `x=1;${long}`,
      '"\\'.repeat(50_000),
      " ".repeat(200_000),
      "a ".repeat(99_999),
    ]) {
      const from = performance.now();
      requestToText(get({ method: "POST", body: { kind: "json", text } }), "curl");
      expect(performance.now() - from).toBeLessThan(1500);
    }
  });

  it("are known by the name that a variable has or gives", () => {
    const variables = { botToken: "pw-1", field: "api_key", host: "https://a.example" };
    const request = get({
      url: "{{host}}/bot{{botToken}}/send",
      query: [pair("{{field}}", "pw-2")],
    });
    expect(requestToText(request, "curl", { variables })).toBe(
      "curl --globoff --url 'https://a.example/bot{{botToken}}/send?api_key=<secret>'",
    );
    expect(secretsOf(request, variables)).toEqual(["botToken", "api_key"]);
  });

  it("in the address are found in a variable, too", () => {
    const variables = {
      base: "https://ada:pw-1@a.example",
      id: { value: "pw-2", secret: true },
    } as const;
    expect(secretsInAddress(get({ url: "{{base}}/v1/{{id}}" }), variables).sort()).toEqual([
      "id",
      "password",
    ]);
    expect(secretsInAddress(get({ url: "https://ada:{{id}}@a.example" }), variables)).toEqual([
      "id",
    ]);
  });

  it.each([
    "ada:pw-1@api.example.com/v1",
    "//ada:pw-1@api.example.com/v1",
    "https:/ada:pw-1@a.example",
  ])("before the server's name are found in %s, which a browser takes as well", (url) => {
    expect(requestToText(get({ url }), "curl")).not.toContain("pw-1");
    expect(secretsInAddress(get({ url }))).toHaveLength(1);
    expect(pathInAddress(url)).not.toContain("pw-1");
  });

  it("are taken out of a message, however the address has written them", () => {
    const variables = { key: { value: "pw 1/ü", secret: true } } as const;
    const request = get({
      url: "https://ada:p@ss%22@a.example/{{key}}",
      query: [pair("token", "{{key}}")],
      headers: [pair("Authorization", "Bearer pw-3")],
    });
    const { href } = new URL(readyRequest(request, variables).url);
    const hidden = (text: string) => hideSecrets(text, request, variables);
    expect(hidden(`Not a URL: ${href}`)).toBe(
      "Not a URL: https://ada:<secret>@a.example/<secret>?token=<secret>",
    );
    expect(hidden("Bearer pw-3 is no value")).not.toContain("pw-3");
    expect(hidden("Failed to fetch")).toBe("Failed to fetch");
  });

  it("without a name of their own are told of all the same", () => {
    const body = { kind: "form", pairs: [pair("", "pw-1", { secret: true })] } as const;
    expect(secretsOf(get({ method: "POST", body }))).toEqual(["<secret>"]);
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
