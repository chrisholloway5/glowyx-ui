import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "request-text",
  title: "Request Text",
  description:
    "Fills variables into an API request, finds its secrets, and writes it as cURL or as code.",
  exports: [
    "readyRequest",
    "ReadyRequest",
    "RequestAuth",
    "RequestBody",
    "RequestPair",
    "RequestToTextOptions",
    "RequestValue",
    "RequestVariable",
    "RequestVariables",
    "requestToText",
    "secretsOf",
  ],
  size: {
    limit: 2_800,
    why: "One request as three things: ready for fetch, as a command and as code, with one rule for secrets in all of them.",
  },
} as const satisfies Item;
