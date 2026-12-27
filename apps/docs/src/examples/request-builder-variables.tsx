"use client";

import { RequestBuilder } from "glowyx-ui";

export default function RequestBuilderVariables() {
  return (
    <RequestBuilder
      className="max-w-2xl"
      variables={{
        host: "https://staging.example.com",
        token: { value: "stg_4f81c2", secret: true },
      }}
      tabs={["auth", "query", "headers"]}
      defaultValue={{
        method: "GET",
        url: "{{host}}/v1/customers/{{customer}}",
        auth: { type: "bearer", token: "{{token}}" },
      }}
      onSend={() => {
        throw new Error("404 Not Found");
      }}
    />
  );
}
