import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type CopySource, copyText } from "../../lib/copy-text.js";
import type { ReadyRequest, RequestValue } from "../../lib/request-text.js";
import { RequestBuilder } from "./request-builder.js";

vi.mock("../../lib/copy-text.js", () => ({ copyText: vi.fn() }));

const url = "https://api.example.com/v1/orders";
const get = (more: Partial<RequestValue> = {}): RequestValue => ({ method: "GET", url, ...more });
const pair = (key: string, value: string, more = {}) => ({ id: key + value, key, value, ...more });

const address = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Address" });
const send = () => screen.getByRole("button", { name: /^Send / });
const open = (name: RegExp) => userEvent.click(screen.getByRole("tab", { name }));
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const rows = () =>
  screen
    .getAllByRole<HTMLInputElement>("textbox", { name: /^Name, row/ })
    .map(({ value }) => value);

let clipboard = "";
beforeEach(() => {
  clipboard = "";
  vi.mocked(copyText).mockImplementation(async (source: CopySource) => {
    const found = typeof source === "function" ? await source() : source;
    clipboard = typeof found === "string" ? found : found.text;
    return true;
  });
});
afterEach(() => vi.restoreAllMocks());

/** What `onSend` got, once it was asked. */
const sender = () => {
  const onSend = vi.fn();
  return { onSend, sent: () => onSend.mock.lastCall?.[0] as ReadyRequest };
};

function Held({ onChange }: { onChange: (value: RequestValue) => void }) {
  const [value, setValue] = useState(get());
  return (
    <RequestBuilder
      value={value}
      onValueChange={(next) => {
        onChange(next);
        // As it comes back from a store.
        setValue(structuredClone(next));
      }}
    />
  );
}

/** Shows another request when the app says so, and keeps what is changed in it. */
function Followed({ value: given }: { value: RequestValue }) {
  const [value, setValue] = useState(given);
  const [last, setLast] = useState(given);
  if (given !== last) {
    setLast(given);
    setValue(given);
  }
  return <RequestBuilder tabs={["auth"]} value={value} onValueChange={setValue} />;
}

describe("the address and its rows", () => {
  it("makes rows of what is typed, and leaves the text as it was typed", async () => {
    const { onSend, sent } = sender();
    render(<RequestBuilder defaultValue={get()} onSend={onSend} />);
    await userEvent.type(address(), "?tag=a&tag=b&");
    expect(address()).toHaveValue(`${url}?tag=a&tag=b&`);
    expect(rows()).toEqual(["tag", "tag", ""]);
    expect(screen.queryByText("tag is there twice")).toBeNull();
    await userEvent.click(send());
    expect(sent().url).toBe(`${url}?tag=a&tag=b`);
  });

  it("writes the rows into the address, but for one that is off", async () => {
    render(<RequestBuilder defaultValue={get({ query: [pair("a", "1"), pair("b", "2")] })} />);
    expect(address()).toHaveValue(`${url}?a=1&b=2`);
    await userEvent.type(field("Value of b"), " &");
    expect(address()).toHaveValue(`${url}?a=1&b=2%20%26`);
    await userEvent.click(screen.getByRole("checkbox", { name: "Use a" }));
    expect(address()).toHaveValue(`${url}?b=2%20%26`);
    expect(rows()).toEqual(["a", "b", ""]);
    // It stays in its place while somebody writes in the address.
    await userEvent.type(address(), "&c=3");
    expect(rows()).toEqual(["a", "b", "c", ""]);
    expect(field("Value of a")).toHaveValue("1");
  });

  it("takes an address that comes with parameters, once", () => {
    render(<RequestBuilder defaultValue={get({ url: `${url}?a=1`, query: [pair("b", "2")] })} />);
    expect(address()).toHaveValue(`${url}?a=1&b=2`);
    expect(rows()).toEqual(["a", "b", ""]);
  });

  it("works the same when you hold the request", async () => {
    const seen: RequestValue[] = [];
    render(<Held onChange={(next) => seen.push(next)} />);
    await userEvent.type(address(), "?a=1&b");
    expect(address()).toHaveValue(`${url}?a=1&b`);
    expect(seen.at(-1)).toMatchObject({
      url,
      query: [
        { key: "a", value: "1" },
        { key: "b", value: "" },
      ],
    });
  });
});

describe("sending", () => {
  it("names what it does, and gives a request that fetch takes", async () => {
    const { onSend, sent } = sender();
    render(
      <RequestBuilder
        onSend={onSend}
        variables={{ id: "7" }}
        defaultValue={{
          method: "PUT",
          url: `${url}/{{id}}`,
          headers: [pair("X-Trace", "t-{{id}}"), pair("X-Off", "1", { off: true })],
          auth: { type: "bearer", token: "abc" },
          body: { kind: "json", text: '{"id": {{id}}}' },
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send PUT /v1/orders/{{id}}" }));
    expect(sent()).toEqual({
      method: "PUT",
      url: `${url}/7`,
      headers: [
        ["Content-Type", "application/json"],
        ["X-Trace", "t-7"],
        ["Authorization", "Bearer abc"],
      ],
      body: '{"id": 7}',
    });
    expect(() => new Request(sent().url, sent() as RequestInit)).not.toThrow();
  });

  it("goes by Enter in the address and by Ctrl+Enter anywhere, but not by Enter in a row", async () => {
    const { onSend } = sender();
    render(<RequestBuilder defaultValue={get({ query: [pair("a", "1")] })} onSend={onSend} />);
    await userEvent.type(field("Value of a"), "2{Enter}");
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.type(field("Value of a"), "{Control>}{Enter}{/Control}");
    expect(onSend).toHaveBeenCalledTimes(1);
    await userEvent.type(address(), "{Enter}");
    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it("asks for an address and goes to it", async () => {
    const { onSend } = sender();
    render(<RequestBuilder onSend={onSend} />);
    await userEvent.click(send());
    expect(onSend).not.toHaveBeenCalled();
    expect(address()).toHaveFocus();
    expect(address()).toBeInvalid();
    expect(address()).toHaveAccessibleDescription("Enter an address");
    await userEvent.type(address(), "/a");
    expect(screen.queryByText("Enter an address")).toBeNull();
  });

  it("stops, and says nothing of a failure then", async () => {
    let signal: AbortSignal | undefined;
    const onStop = vi.fn();
    render(
      <RequestBuilder
        defaultValue={get()}
        onStop={onStop}
        onSend={(_, details) => {
          signal = details.signal;
          return new Promise((_done, fail) => {
            details.signal.addEventListener("abort", () => fail(details.signal.reason));
          });
        }}
      />,
    );
    await userEvent.click(send());
    // Enter would else send it a second time.
    await userEvent.type(address(), "{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Stop GET /v1/orders" }));
    expect(signal?.aborted).toBe(true);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(send()).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("leaves a request alone that is on its way when the builder goes, and says nothing of its answer", async () => {
    const faults = vi.spyOn(console, "error");
    let signal: AbortSignal | undefined;
    let answer = () => {};
    const { unmount } = render(
      <RequestBuilder
        defaultValue={get()}
        onSend={(_, details) => {
          signal = details.signal;
          return new Promise<void>((done) => {
            answer = done;
          });
        }}
      />,
    );
    await userEvent.click(send());
    unmount();
    expect(signal?.aborted).toBe(false);
    await act(async () => answer());
    expect(faults).not.toHaveBeenCalled();
  });

  it("takes no late answer of a request that was stopped for one of the next", async () => {
    const fails: ((why: Error) => void)[] = [];
    render(
      <RequestBuilder
        defaultValue={get()}
        onSend={() => new Promise((_, fail) => fails.push(fail))}
      />,
    );
    const stop = () => screen.queryByRole("button", { name: /^Stop / });
    await userEvent.click(send());
    await userEvent.click(stop() as HTMLElement);
    await userEvent.click(send());
    await act(async () => fails[0]?.(new Error("too late")));
    expect(stop()).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
    await act(async () => fails[1]?.(new Error("in time")));
    expect(screen.getByRole("alert")).toHaveTextContent("in time");
  });

  it("says why no answer came, until the next one is asked for", async () => {
    let fails = true;
    render(
      <RequestBuilder
        defaultValue={get()}
        onSend={async () => {
          if (fails) throw new TypeError("Failed to fetch");
        }}
      />,
    );
    await userEvent.click(send());
    expect(await screen.findByRole("alert")).toHaveTextContent("No answer came. Failed to fetch");
    fails = false;
    await userEvent.click(send());
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("sends wrong JSON too, which may be what somebody wants to try", async () => {
    const { onSend, sent } = sender();
    render(
      <RequestBuilder
        tabs={["body"]}
        onSend={onSend}
        defaultValue={{ method: "POST", url, body: { kind: "json", text: '{"a": }' } }}
      />,
    );
    await userEvent.click(send());
    expect(sent().body).toBe('{"a": }');
  });

  it("leaves a body out that the method can't have, and says so", async () => {
    const { onSend, sent } = sender();
    render(
      <RequestBuilder
        tabs={["body"]}
        onSend={onSend}
        defaultValue={get({ body: { kind: "text", text: "hello" } })}
      />,
    );
    expect(screen.getByText(/^A GET request has no body/)).toBeVisible();
    await userEvent.click(send());
    expect(sent().body).toBeUndefined();
    expect(sent().headers).toEqual([]);
  });
});

describe("secrets", () => {
  const request = get({
    headers: [pair("X-Api-Key", "hush-1"), pair("Accept", "text/html")],
    auth: { type: "bearer", token: "hush-2" },
  });

  it("are covered, by their names or by the kind of authorization", async () => {
    render(<RequestBuilder defaultValue={request} />);
    await open(/^Authorization/);
    expect(field("Token")).toHaveAttribute("type", "password");
    await open(/^Headers/);
    expect(field("Value of X-Api-Key")).toHaveAttribute("type", "password");
    expect(field("Value of Accept")).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Keep X-Api-Key secret" }));
    expect(field("Value of X-Api-Key")).toHaveAttribute("type", "text");
  });

  it("stay out of what is copied, unless somebody asks for them", async () => {
    render(<RequestBuilder defaultValue={request} />);
    await userEvent.click(screen.getByRole("button", { name: "Copy as cURL" }));
    expect(clipboard).toContain("curl --url");
    expect(clipboard).not.toContain("hush");
    expect(await screen.findByText("Copied without X-Api-Key and Authorization.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Copy with secrets" }));
    expect(clipboard).toContain("hush-1");
    expect(clipboard).toContain("Bearer hush-2");
    // It was about that request, and not about another one.
    await userEvent.type(address(), "/7");
    expect(screen.queryByRole("button", { name: "Copy with secrets" })).toBeNull();
  });

  it("that a variable holds stand nowhere in the page, and are sent", async () => {
    const { onSend, sent } = sender();
    const { container } = render(
      <RequestBuilder
        onSend={onSend}
        variables={{ host: "https://a.example", key: { value: "hush-3", secret: true } }}
        defaultValue={get({ url: "{{host}}/{{key}}/{{who}}" })}
      />,
    );
    expect(container).toHaveTextContent("Goes to https://a.example/{{key}}/{{who}}");
    expect(container).toHaveTextContent("{{who}} has no value.");
    expect(container.innerHTML).not.toContain("hush");
    await userEvent.click(send());
    expect(sent().url).toBe("https://a.example/hush-3/{{who}}");
  });

  it("stay out of the reason for a failure, where a browser writes the whole address", async () => {
    const fail = (request: ReadyRequest) => {
      // As Chromium and Firefox say it.
      throw new TypeError(
        `Request cannot be constructed from a URL that includes credentials: ${request.url}`,
      );
    };
    const { container } = render(
      <RequestBuilder
        onSend={fail}
        variables={{ pass: { value: "hush-1", secret: true } }}
        defaultValue={get({
          url: "https://ada:{{pass}}@a.example/v1",
          query: [pair("api_key", "hush-2")],
        })}
      />,
    );
    await userEvent.click(send());
    const said = await screen.findByRole("alert");
    expect(said).toHaveTextContent("https://ada:<secret>@a.example/v1?api_key=<secret>");
    expect(container).not.toHaveTextContent("hush");
    // It is about the request that was sent, also when this one is another by now.
    await userEvent.clear(address());
    expect(container).not.toHaveTextContent("hush");
  });

  it("stay covered when somebody changes the name, and follow a name that is typed", async () => {
    render(
      <RequestBuilder
        tabs={["headers"]}
        defaultValue={get({ headers: [pair("X-Api-Key", "hush"), pair("X-Us", "ada")] })}
      />,
    );
    await userEvent.type(field("Name, row 1"), "{Backspace}{Backspace}{Backspace}Mine");
    expect(field("Value of X-Api-Mine")).toHaveAttribute("type", "password");
    // Out of the list of names, which hides the page behind it.
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Copy as cURL" }));
    expect(clipboard).toContain("X-Api-Mine: <secret>");
    // "auth" on the way to "author" covers nothing for good.
    await userEvent.clear(field("Name, row 2"));
    await userEvent.type(field("Name, row 2"), "auth");
    expect(field("Value of auth")).toHaveAttribute("type", "password");
    await userEvent.type(field("Name, row 2"), "or");
    expect(field("Value of author")).toHaveAttribute("type", "text");
    // The lock still counts for more.
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Keep X-Api-Mine secret" }));
    expect(field("Value of X-Api-Mine")).toHaveAttribute("type", "text");
  });

  it("stay secrets when another parameter is typed before them", async () => {
    const query = [pair("who", "hush", { secret: true })];
    render(<RequestBuilder defaultValue={get({ query })} />);
    await userEvent.type(address(), "page=2&", { initialSelectionStart: `${url}?`.length });
    expect(address()).toHaveValue(`${url}?page=2&who=hush`);
    await userEvent.click(screen.getByRole("button", { name: "Copy as cURL" }));
    expect(clipboard).toContain("page=2&who=<secret>");
  });

  it("of one request aren't offered to the next", async () => {
    const auth = { type: "bearer", token: "hush" } as const;
    const { rerender } = render(<Followed value={get({ auth })} />);
    const kind = () => screen.getByRole("combobox", { name: "Kind" });
    await userEvent.selectOptions(kind(), "basic");
    rerender(<Followed value={get({ url: "https://b.example" })} />);
    await userEvent.selectOptions(kind(), "bearer");
    expect(field("Token")).toHaveValue("");
  });

  it("in a plain text can't all be found, and a copy says so", async () => {
    const body = { kind: "text", text: "<password>hush</password>" } as const;
    render(<RequestBuilder defaultValue={{ method: "POST", url, body }} />);
    const said = () =>
      document.querySelector("[data-slot=request-builder-left-out]") as HTMLElement;
    expect(said()).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole("button", { name: "Copy as cURL" }));
    await waitFor(() =>
      expect(said()).toHaveTextContent(/^Look through the body before you share it/),
    );
    expect(screen.queryByRole("button", { name: "Copy with secrets" })).toBeNull();
    await open(/^Body/);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Kind" }), "json");
    await userEvent.clear(field("JSON"));
    await userEvent.type(field("JSON"), '{{"a": 1}');
    await userEvent.click(screen.getByRole("button", { name: "Copy as fetch" }));
    await waitFor(() => expect(clipboard).toContain("a"));
    expect(said()).toBeEmptyDOMElement();
  });

  it("in the address get a warning, also those that a variable brings", async () => {
    render(
      <RequestBuilder
        variables={{ bot: { value: "hush", secret: true } }}
        defaultValue={get({ url: "https://a.example/{{bot}}/send" })}
      />,
    );
    expect(address()).toHaveAccessibleDescription(/bot stands in the address/);
  });

  it("in the address get a warning", async () => {
    render(<RequestBuilder defaultValue={get()} />);
    await userEvent.type(address(), "?access_token=hush");
    expect(address()).toHaveAccessibleDescription(/^access_token stands in the address/);
  });

  it("are written into no store", async () => {
    const store = vi.spyOn(Storage.prototype, "setItem");
    render(<RequestBuilder defaultValue={request} onSend={() => {}} />);
    await userEvent.click(send());
    await userEvent.click(screen.getByRole("button", { name: "Copy as fetch" }));
    expect(store).not.toHaveBeenCalled();
    expect(document.cookie).toBe("");
    expect(location.href).not.toContain("hush");
  });
});

describe("the other tabs", () => {
  it("keep what was typed when somebody looks at another kind", async () => {
    render(<RequestBuilder tabs={["auth", "body"]} defaultValue={{ method: "POST", url }} />);
    const kind = () => screen.getByRole("combobox", { name: "Kind" });
    await userEvent.selectOptions(kind(), "bearer");
    await userEvent.type(field("Token"), "abc");
    await userEvent.selectOptions(kind(), "basic");
    await userEvent.type(field("Name"), "ada");
    await userEvent.selectOptions(kind(), "bearer");
    expect(field("Token")).toHaveValue("abc");
    await userEvent.selectOptions(kind(), "basic");
    expect(field("Name")).toHaveValue("ada");
  });

  it("says which of two is sent when a header says it as well", async () => {
    render(
      <RequestBuilder
        tabs={["auth"]}
        defaultValue={get({
          auth: { type: "bearer", token: "a" },
          headers: [pair("authorization", "Bearer b")],
        })}
      />,
    );
    expect(screen.getByText(/^authorization is among the headers as well/)).toBeVisible();
  });

  it("count what is sent", () => {
    render(
      <RequestBuilder
        defaultValue={get({
          query: [pair("a", "1"), pair("b", "2", { off: true })],
          headers: [pair("Accept", "a"), pair("Origin", "b")],
          auth: { type: "bearer", token: "x" },
        })}
      />,
    );
    expect(screen.getAllByRole("tab").map((each) => each.textContent)).toEqual([
      "Parameters1",
      "Authorizationin use",
      "Headers2",
      "Body",
    ]);
  });

  it("sends a file as it is", async () => {
    const { onSend, sent } = sender();
    render(
      <RequestBuilder
        tabs={["body"]}
        onSend={onSend}
        defaultValue={{ method: "POST", url, body: { kind: "file", file: null } }}
      />,
    );
    const file = new File(["a,b"], "orders.csv", { type: "text/csv" });
    await userEvent.upload(field("File"), file);
    await userEvent.click(send());
    expect(sent().body).toBe(file);
    expect(sent().headers).toEqual([["Content-Type", "text/csv"]]);
    await userEvent.click(screen.getByRole("button", { name: "Remove the file" }));
    expect(field("File")).toHaveFocus();
    await userEvent.click(send());
    expect(sent().body).toBeUndefined();
  });
});

const full = (
  <RequestBuilder
    variables={{ host: "https://a.example" }}
    error="The server didn't answer."
    defaultValue={get({
      url: "{{host}}/{{who}}",
      query: [pair("token", "x"), pair("page", "2", { off: true })],
    })}
  />
);

it("has no faults that axe finds", async () => {
  const { container } = render(full);
  await expectNoA11yViolations(container);
  for (const name of [/^Authorization/, /^Headers/, /^Body/]) {
    await open(name);
    await expectNoA11yViolations(container);
  }
});

it("draws on the server what the browser draws, and doesn't load the page again without a script", async () => {
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = renderToString(full);
  expect(box.querySelector("form")).toHaveAttribute("method", "dialog");
  const faults = vi.spyOn(console, "error").mockImplementation(() => {});
  const recovered = vi.fn();
  const root = await act(async () => hydrateRoot(box, full, { onRecoverableError: recovered }));
  expect(recovered).not.toHaveBeenCalled();
  expect(faults.mock.calls.map((call) => String(call[0]))).toEqual([]);
  act(() => root.unmount());
  box.remove();
});
