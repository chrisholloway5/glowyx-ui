"use client";

import { CodeBlock, type ReadyRequest, RequestBuilder } from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: 1042, customer: "Miller Bikes", status: "open", total: 86.5 },
  { id: 1041, customer: "Harbour Baths", status: "open", total: 1240 },
  { id: 1040, customer: "Northlight Radio", status: "paid", total: 312.75 },
];

/** Stands in for a server, which would get `fetch(url, { method, headers, body, signal })`. */
async function answer({ url }: ReadyRequest, signal: AbortSignal) {
  await new Promise((done) => setTimeout(done, 700));
  signal.throwIfAborted();
  const { searchParams } = new URL(url);
  const status = searchParams.get("status");
  const limit = Number(searchParams.get("limit") ?? 10);
  return orders.filter((order) => !status || order.status === status).slice(0, limit);
}

export default function RequestBuilderBasic() {
  const [response, setResponse] = useState("");

  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-4">
      <RequestBuilder
        defaultValue={{
          method: "GET",
          url: "https://api.example.com/v1/orders",
          query: [
            { id: "status", key: "status", value: "open" },
            { id: "limit", key: "limit", value: "1", off: true },
          ],
          headers: [{ id: "accept", key: "Accept", value: "application/json" }],
        }}
        onSend={async (request, { signal }) =>
          setResponse(JSON.stringify(await answer(request, signal), null, 2))
        }
      />
      {response && <CodeBlock code={response} language="json" title="200 OK" />}
    </div>
  );
}
