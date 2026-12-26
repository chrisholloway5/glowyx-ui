import type { RequestBuilderOwnProps, RequestValue } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<RequestBuilderOwnProps> = {
  value: { type: "RequestValue", description: "The request, when you keep it yourself." },
  defaultValue: {
    type: "RequestValue",
    default: "an empty GET",
    description: "What it starts with.",
  },
  onValueChange: {
    type: "(value: RequestValue) => void",
    description: "Called at each change with the whole request, its secrets included.",
  },
  onSend: {
    type: "(request, { signal, value }) => unknown",
    description:
      "Sends it. The request is ready for fetch, with its variables filled in. Return the promise, so that Stop can abort the signal and a failure is shown.",
  },
  onStop: {
    type: "() => void",
    description: "Called when somebody presses Stop. The signal is aborted by itself.",
  },
  methods: {
    type: "readonly string[]",
    default: "GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS",
    description: "The methods to choose from.",
  },
  variables: {
    type: "Record<string, string | { value, secret }>",
    description:
      "What {{name}} stands for in any field. One with secret is sent, and never shown or copied.",
  },
  tabs: {
    type: 'readonly ("query" | "auth" | "headers" | "body")[]',
    default: "all four",
    description: "Which tabs there are, in their order.",
  },
  bodyKinds: {
    type: 'readonly ("json" | "form" | "text" | "file")[]',
    default: "all four",
    description: "The kinds of body to choose from.",
  },
  copyAs: {
    type: 'readonly ("curl" | "fetch")[]',
    default: "both",
    description: "What the request can be copied as. An empty list takes the buttons away.",
  },
  pending: {
    type: "boolean",
    description: "Whether an answer is on its way, when onSend returns no promise.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong, in a sentence. Without it, a failure of onSend is shown.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields: 32 or 40 pixels.",
  },
  labels: {
    type: "Partial<RequestBuilderLabels>",
    description: "The words, for another language.",
  },
};

const value: PropDocs<RequestValue> = {
  method: { type: "string", required: true, description: "Such as GET." },
  url: {
    type: "string",
    required: true,
    description: "The address. Parameters in it become rows as well.",
  },
  query: {
    type: "readonly RequestPair[]",
    description: "The parameters: id, key and value, with off for one that isn't sent.",
  },
  headers: {
    type: "readonly RequestPair[]",
    description: "The same for headers. With secret you say yourself whether a value is one.",
  },
  auth: {
    type: "RequestAuth",
    description:
      '{ type: "none" }, { type: "bearer", token }, { type: "basic", username, password } or { type: "key", name, value }.',
  },
  body: {
    type: "RequestBody",
    description:
      '{ kind: "json" | "text", text }, { kind: "form", pairs } or { kind: "file", file }.',
  },
};

export default {
  kind: "component",
  id: "request-builder",
  title: "Request Builder",
  description:
    "Puts an API call together: method, address, parameters, headers and body, then sends it.",
  category: "forms",
  keywords: ["api client", "http client", "rest", "endpoint", "try it out", "curl", "webhook test"],
  imports: ["RequestBuilder"],
  usage:
    '<RequestBuilder\n  defaultValue={{ method: "GET", url: "https://api.example.com/v1/orders" }}\n  onSend={async ({ url, ...request }, { signal }) => {\n    const response = await fetch(url, { ...request, signal });\n    console.log(await response.text());\n  }}\n/>',
  clientUsage: true,
  examples: ["request-builder-basic", "request-builder-body", "request-builder-variables"],
  exampleTitles: {
    "request-builder-body": "With a body",
    "request-builder-variables": "Variables and secrets",
  },
  notes: [
    {
      id: "address",
      title: "The address and its parameters",
      text: "They are one thing seen twice: what you type after the “?” becomes rows, and a change in the rows is written into the address. A row that is switched off leaves the address and stays in the list. A name may be there more than once.",
    },
    {
      id: "secrets",
      title: "Secrets",
      text: "Tokens and passwords are covered, and so are headers and fields of a form whose names say that they hold one, such as `Authorization`, `Cookie` or `api_key`. The lock beside a row changes that. Copied text has `<secret>` in their place and names what is missing; a second button copies all of it. A secret in the address gets a warning, since servers and browsers write addresses down. It goes by names alone, also in JSON and in lines such as `password: …` or `TOKEN=…`. A secret under another name, in the path of an address or in the middle of a sentence is copied as it is, so read a copy before you share it: after one with a body of plain text, or of JSON that is wrong, a line says so. A value that is covered stays so when its name is changed. Nothing is stored. `onValueChange` hands you the secrets as they are, so keep them out of an address and out of `localStorage`.",
    },
    {
      id: "variables",
      title: "Variables",
      text: "`{{host}}` stands for `variables.host` in every field. One without a value is named below the address and sent as it is written. A variable with `secret` is filled in only when the request is sent. So is one whose own name says that it holds one, such as `apiKey`, and any other where a secret belongs, such as a token.",
    },
    {
      id: "sending",
      title: "Sending",
      text: "It sends nothing by itself. `onSend` gets the method, the address, the headers and the body as `fetch` takes them. A body with GET or HEAD is left out, as no browser sends one, and a line says so. Wrong JSON is marked and can be sent, as that may be what you want to try. A page can't reach every API: servers have to allow it, so send through your own server where they don't, and check there which addresses are allowed. When `onSend` fails, the message of its error is shown, without the secrets of the request: some browsers write the whole address into theirs. A request that is on its way when the builder goes from the page isn't stopped.",
    },
    {
      id: "text",
      title: "As text elsewhere",
      text: "`requestToText(value, kind)` writes the same command or code without the builder, also on a server. The command is for shells such as bash and zsh.",
      code: 'requestToText({ method: "GET", url: "https://api.example.com/v1/orders" }, "curl");',
    },
  ],
  props: [
    {
      component: "RequestBuilder",
      rows,
      inherits: { ...renderNote("div"), text: "Also takes any form attribute. More on render in" },
    },
    { component: "RequestValue", rows: value },
  ],
  size: {
    limit: 5_600,
    why: "Four panels with their own fields, an address that is read and written, variables and copies are one form, and so is the care for secrets: covered, kept with their rows, and left out of copies and errors.",
  },
  variants: {
    axes: {
      size: ["sm", "md"],
      tabs: ["all", "query and headers"],
      state: ["ready", "pending", "error"],
    },
  },
  keyboard: [
    { keys: "Enter", action: "In the address, sends the request. In a row it sends nothing." },
    { keys: "Ctrl+Enter or Cmd+Enter", action: "Sends it from any field, also from the body." },
    { keys: "Arrow keys", action: "Go from tab to tab." },
  ],
  accessibility:
    "It is a form, and the button's name says what it does: “Send GET /v1/orders”. The number behind a tab is read with its name. What is wrong with the address is read with its field, and a failure is spoken. What a copy has left out, and that a body should be read again, is spoken as well. An address and its code run from left to right in every language.",
} as const satisfies Item;
