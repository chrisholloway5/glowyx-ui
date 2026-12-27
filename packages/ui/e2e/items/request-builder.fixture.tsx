import { type ReadyRequest, RequestBuilder, type RequestValue } from "glowyx-ui";
import { useRef, useState } from "react";

const start: RequestValue = {
  method: "POST",
  url: "https://api.example.com/v1/orders",
  query: [
    { id: "status", key: "status", value: "open" },
    { id: "page", key: "page", value: "2", off: true },
  ],
  headers: [
    { id: "accept", key: "Accept", value: "application/json" },
    { id: "key", key: "X-Api-Key", value: "hush-1" },
  ],
  auth: { type: "bearer", token: "hush-2" },
  body: { kind: "json", text: '{\n  "table": 4\n}' },
};

/** Says what was sent, and waits for an answer until somebody presses "Answer" or Stop. */
export function Whole() {
  const [sent, setSent] = useState<ReadyRequest[]>([]);
  const answer = useRef(() => {});
  return (
    <>
      <RequestBuilder
        defaultValue={start}
        onSend={(request, { signal }) => {
          setSent((all) => [...all, request]);
          return new Promise<void>((done, fail) => {
            answer.current = done;
            signal.addEventListener("abort", () => fail(signal.reason));
          });
        }}
      />
      <button type="button" onClick={() => answer.current()}>
        Answer
      </button>
      <output id="sent">{JSON.stringify(sent)}</output>
    </>
  );
}

/** Sends with the browser's own fetch, which refuses both of them and says why in words of its own. */
export function Refused() {
  const variables = { password: { value: "hush-4", secret: true } } as const;
  const send = async ({ method, url, headers }: ReadyRequest) => {
    await fetch(url, { method, headers });
  };
  return (
    <>
      <RequestBuilder
        aria-label="Password"
        variables={variables}
        defaultValue={{ method: "GET", url: "https://ada:{{password}}@api.example.com/a" }}
        onSend={send}
      />
      <RequestBuilder
        aria-label="Token"
        defaultValue={{
          method: "GET",
          url: "https://api.example.com/b",
          auth: { type: "bearer", token: "hush-5\u2013" },
        }}
        onSend={send}
      />
    </>
  );
}

const long = "a-name-that-is-much-longer-than-a-phone-is-wide-and-has-no-place-to-break";

/** All that can stand below the address, and long words in all of it. */
export function Hard() {
  return (
    <RequestBuilder
      error={`No answer came from ${long}.${long}.example.com`}
      variables={{ host: `https://${long}.example.com` }}
      defaultValue={{
        method: "OPTIONS",
        url: `{{host}}/${long}/{{customer}}`,
        query: [{ id: "a", key: `${long}_token`, value: long }],
        headers: [{ id: "b", key: long, value: long }],
        auth: { type: "key", name: long, value: long },
        body: { kind: "form", pairs: [{ id: "c", key: long, value: long }] },
      }}
    />
  );
}
