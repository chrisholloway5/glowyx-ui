export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Something that is sent or comes back. All of it is plain data, so a build can write it into a file. */
export interface ApiField {
  name: string;
  /** In words: "string", "integer", "object", "array of objects". */
  type: string;
  /** What it is. Words between backticks are set as code. */
  text?: string;
  isRequired?: boolean;
  /** What it takes, such as "3 to 40 characters". */
  rule?: string;
  /** What it is when nobody sends it. */
  fallback?: string;
  /** The words that it takes. */
  values?: readonly string[];
  /** `true`, or what to use instead. */
  deprecated?: string | true;
  /** The code beside the call is written from these. A field without one is left out unless it is required. */
  example?: unknown;
  /** The fields in it, or in each entry of a list. */
  fields?: readonly ApiField[];
  /** Where it is one of several things. The code takes the first. */
  choices?: readonly { name: string; fields: readonly ApiField[] }[];
}

export interface ApiAnswer {
  /** Such as 200, or a word for all others. */
  status: number | string;
  text: string;
  fields?: readonly ApiField[];
  /** What the code shows. Left out, it is written from the examples of `fields`. */
  example?: unknown;
  /** What it is where it isn't JSON, such as "image/png". */
  kind?: string;
}

export interface ApiCall {
  /** Its address on the page. */
  id: string;
  title: string;
  method: ApiMethod;
  /** With its places in curly brackets: "/payments/{id}". */
  path: string;
  text?: string;
  /** What the key must be allowed to do. */
  right?: string;
  inPath?: readonly ApiField[];
  inQuery?: readonly ApiField[];
  inHeaders?: readonly ApiField[];
  body?: readonly ApiField[];
  /** What the code sends. Left out, it is written from the examples of `body`. */
  bodyExample?: unknown;
  answers: readonly ApiAnswer[];
  /** `true`, or what to use instead. */
  deprecated?: string | true;
  /** A call that no longer answers. It keeps its place for those who still look for it. */
  gone?: { since: string; use?: { label: string; href: string } };
}

export interface ApiResource {
  id: string;
  title: string;
  text?: string;
  /** The page it is on, where each resource has one of its own. */
  href?: string;
  calls: readonly ApiCall[];
}

export interface ApiBasic {
  id: string;
  title: string;
  text: string;
}

export const text = {
  title: "Payments API",
  lead: "Take a payment, give money back, and hear about both. Oskerry answers in JSON, over HTTPS alone.",
};

/** Before every path. */
export const base = "https://api.oskerry.example/v1";

/** The header that signs a call. A key that begins with `test_` moves no money. */
export const credential = { name: "Authorization", value: "Bearer test_4f9b2c7d" };

export const basics: ApiBasic[] = [
  {
    id: "keys",
    title: "Sign in with a key",
    text: "Send it as `Authorization: Bearer`. Keys that begin with `test_` move no money. Keep the others on your server.",
  },
  {
    id: "errors",
    title: "When a call fails",
    text: "The status says what kind of mistake it was, `error.kind` says which, and `error.field` where.",
  },
  {
    id: "limits",
    title: "How often you may call",
    text: "100 times in ten seconds for each key. After that you get 429, and `Retry-After` says how long to wait.",
  },
];

const errorOf = (kind: string, words: string, field?: string): readonly ApiField[] => [
  {
    name: "error",
    type: "object",
    isRequired: true,
    fields: [
      {
        name: "kind",
        type: "string",
        isRequired: true,
        text: "Stays the same, for your code.",
        example: kind,
      },
      ...(field
        ? [
            {
              name: "field",
              type: "string",
              text: "The way to the field that is wrong.",
              example: field,
            },
          ]
        : []),
      {
        name: "text",
        type: "string",
        isRequired: true,
        text: "For people. It may change.",
        example: words,
      },
    ],
  },
];
const wrong = (field: string, words: string): ApiAnswer => ({
  status: 400,
  text: "Something in the call is missing or wrong.",
  fields: errorOf("field_wrong", words, field),
});
const notFound = (what: string): ApiAnswer => ({
  status: 404,
  text: `There is no such ${what}, or it belongs to another account.`,
  fields: errorOf("not_found", `No ${what} has this id.`),
});
const tooMany: ApiAnswer = {
  status: 429,
  text: "Too many calls. Wait as many seconds as `Retry-After` says.",
  fields: errorOf("too_many_calls", "Try again in 4 seconds."),
};

const paymentId: ApiField = {
  name: "id",
  type: "string",
  isRequired: true,
  text: "The payment’s id. It begins with `pay_`.",
  example: "pay_8Kq2mZ",
};
const amount: ApiField = {
  name: "amount",
  type: "integer",
  isRequired: true,
  text: "In the smallest unit of the currency: 4800 is 48 euros.",
  rule: "From 1 to 99999999",
  example: 4800,
};
const currency: ApiField = {
  name: "currency",
  type: "string",
  isRequired: true,
  text: "Three letters, as in ISO 4217.",
  rule: "3 characters",
  example: "EUR",
};
const status: ApiField = {
  name: "status",
  type: "string",
  isRequired: true,
  values: ["waiting", "held", "paid", "failed"],
  example: "paid",
};
const payment: readonly ApiField[] = [
  paymentId,
  status,
  amount,
  currency,
  { name: "reference", type: "string", text: "Your own number.", example: "Order 1093" },
  {
    name: "created",
    type: "string",
    isRequired: true,
    text: "The moment, in UTC.",
    example: "2026-12-18T09:24:11Z",
  },
];
const again: ApiField = {
  name: "Idempotency-Key",
  type: "string",
  text: "Any text of your own. A second call with the same one gets the first answer again, and no money moves twice.",
  rule: "At most 64 characters",
  example: "order-1093",
};

export const resources: ApiResource[] = [
  {
    id: "payments",
    title: "Payments",
    text: "A payment is one amount that one customer pays once.",
    calls: [
      {
        id: "create-payment",
        title: "Take a payment",
        method: "POST",
        path: "/payments",
        text: "Charges a card or a bank account. The answer comes when the bank has answered, mostly within two seconds.",
        right: "payments.write",
        inHeaders: [again],
        body: [
          amount,
          currency,
          {
            name: "source",
            type: "object",
            isRequired: true,
            text: "Where the money comes from.",
            choices: [
              {
                name: "card",
                fields: [
                  {
                    name: "card_token",
                    type: "string",
                    isRequired: true,
                    text: "From the card field on your page. A card number itself is refused.",
                    example: "tok_visa_ok",
                  },
                  {
                    name: "keep",
                    type: "boolean",
                    text: "Keeps the card for the next time.",
                    fallback: "false",
                  },
                ],
              },
              {
                name: "bank account",
                fields: [
                  {
                    name: "iban",
                    type: "string",
                    isRequired: true,
                    example: "DE02120300000000202051",
                  },
                  {
                    name: "holder",
                    type: "string",
                    isRequired: true,
                    text: "The name on the account.",
                    example: "Ada Marsh",
                  },
                ],
              },
            ],
          },
          {
            name: "customer",
            type: "object",
            text: "Who pays. Banks refuse less often when they know.",
            fields: [
              {
                name: "name",
                type: "string",
                rule: "At most 120 characters",
                example: "Ada Marsh",
              },
              {
                name: "email",
                type: "string",
                text: "Gets the receipt.",
                example: "ada@example.com",
              },
              {
                name: "address",
                type: "object",
                fields: [
                  { name: "line1", type: "string", text: "Street and number." },
                  { name: "line2", type: "string" },
                  { name: "city", type: "string" },
                  {
                    name: "postcode",
                    type: "string",
                    text: "As people write it there, with its spaces.",
                  },
                  {
                    name: "country",
                    type: "string",
                    isRequired: true,
                    text: "Two letters, as in ISO 3166.",
                    rule: "2 characters",
                    example: "IE",
                  },
                ],
              },
            ],
          },
          {
            name: "capture",
            type: "string",
            text: "`later` only holds the money. You take it within seven days.",
            values: ["now", "later"],
            fallback: "now",
          },
          {
            name: "reference",
            type: "string",
            text: "Your own number. Customers see it on their statement.",
            rule: "3 to 40 characters",
            example: "Order 1093",
          },
          { name: "note", type: "string", deprecated: "reference" },
        ],
        answers: [
          { status: 200, text: "The money is on its way, or held.", fields: payment },
          wrong("customer.address.country", "Two letters are needed, such as IE."),
          {
            status: 402,
            text: "The bank said no. Ask for another card, and don’t try this one again.",
            fields: errorOf("refused", "The bank refused this card."),
          },
          tooMany,
        ],
      },
      {
        id: "get-payment",
        title: "Read a payment",
        method: "GET",
        path: "/payments/{id}",
        right: "payments.read",
        inPath: [paymentId],
        answers: [
          { status: 200, text: "The payment as it is now.", fields: payment },
          notFound("payment"),
          tooMany,
        ],
      },
      {
        id: "list-payments",
        title: "List payments",
        method: "GET",
        path: "/payments",
        text: "The newest first.",
        right: "payments.read",
        inQuery: [
          { ...status, isRequired: false, text: "Only those that are in this state." },
          { name: "limit", type: "integer", rule: "From 1 to 100", fallback: "20", example: 50 },
          { name: "after", type: "string", text: "`next` of the page before." },
        ],
        answers: [
          {
            status: 200,
            text: "One page of payments.",
            fields: [
              { name: "payments", type: "array of objects", isRequired: true, fields: payment },
              {
                name: "next",
                type: "string or null",
                isRequired: true,
                text: "For `after`. `null` on the last page.",
                example: null,
              },
            ],
          },
          wrong("limit", "100 is the most."),
          tooMany,
        ],
      },
      {
        id: "take-held-payment",
        title: "Take held money",
        method: "POST",
        path: "/payments/{id}/capture",
        text: "Takes what `capture: later` has held, or a part of it. The rest goes back at once.",
        right: "payments.write",
        inPath: [paymentId],
        body: [{ ...amount, isRequired: false, text: "Left out, all of it." }],
        answers: [
          { status: 200, text: "The money is on its way.", fields: payment },
          wrong("amount", "Only 4800 are held."),
          notFound("payment"),
          tooMany,
        ],
      },
    ],
  },
  {
    id: "refunds",
    title: "Refunds",
    text: "Money that goes back the way it came. It takes the bank up to five days.",
    calls: [
      {
        id: "create-refund",
        title: "Give money back",
        method: "POST",
        path: "/refunds",
        right: "refunds.write",
        inHeaders: [again],
        body: [
          { ...paymentId, name: "payment" },
          { ...amount, isRequired: false, text: "Left out, all that hasn’t gone back yet." },
          { name: "reason", type: "string", values: ["wish", "twice", "fraud"], example: "wish" },
        ],
        answers: [
          {
            status: 200,
            text: "The refund is on its way.",
            fields: [
              { name: "id", type: "string", isRequired: true, example: "ref_3Tn7wB" },
              { ...paymentId, name: "payment" },
              amount,
            ],
          },
          wrong("amount", "Only 1200 are left to give back."),
          notFound("payment"),
          tooMany,
        ],
      },
      {
        id: "get-refund",
        title: "Read a refund",
        method: "GET",
        path: "/refunds/{id}",
        right: "refunds.read",
        inPath: [{ name: "id", type: "string", isRequired: true, example: "ref_3Tn7wB" }],
        answers: [
          {
            status: 200,
            text: "The refund as it is now.",
            fields: [
              { name: "id", type: "string", isRequired: true, example: "ref_3Tn7wB" },
              { ...paymentId, name: "payment" },
              amount,
              { name: "arrived", type: "boolean", isRequired: true, example: false },
            ],
          },
          notFound("refund"),
          tooMany,
        ],
      },
      {
        id: "refund-payment",
        title: "Refund by payment",
        method: "POST",
        path: "/payments/{id}/refund",
        answers: [],
        gone: { since: "2026-04", use: { label: "Give money back", href: "#create-refund" } },
      },
    ],
  },
  {
    id: "listeners",
    title: "Listeners",
    text: "Addresses of yours that Oskerry calls when something has happened.",
    calls: [
      {
        id: "create-listener",
        title: "Add a listener",
        method: "POST",
        path: "/listeners",
        right: "listeners.write",
        body: [
          {
            name: "url",
            type: "string",
            isRequired: true,
            text: "Over HTTPS, and open to the world.",
            example: "https://shop.example/oskerry",
          },
          {
            name: "events",
            type: "array of strings",
            isRequired: true,
            values: ["payment.paid", "payment.failed", "refund.arrived"],
            example: ["payment.paid", "refund.arrived"],
          },
        ],
        answers: [
          {
            status: 200,
            text: "It is called from now on.",
            fields: [
              { name: "id", type: "string", isRequired: true, example: "lis_9Vd4cR" },
              {
                name: "secret",
                type: "string",
                isRequired: true,
                text: "Signs each call. It is shown this once.",
                example: "test_whs_71c0",
              },
            ],
          },
          wrong("url", "It must begin with https."),
          tooMany,
        ],
      },
      {
        id: "delete-listener",
        title: "Take a listener away",
        method: "DELETE",
        path: "/listeners/{id}",
        right: "listeners.write",
        inPath: [{ name: "id", type: "string", isRequired: true, example: "lis_9Vd4cR" }],
        answers: [
          { status: 204, text: "It is gone, and nothing comes back." },
          notFound("listener"),
          tooMany,
        ],
      },
    ],
  },
];

export const labels = {
  /** The name of the list of all calls. */
  calls: "Calls",
  /** The first group in that list. */
  basics: "Before you begin",
  skipCalls: "Skip the list of calls",
  close: "Close",
  copyBase: "Copy the address",
  copied: "Copied",
  notCopied: "Not copied",
  copyLink: "Copy link to this call",
  copyCode: "Copy code",
  right: "The key needs",
  inPath: "In the path",
  inQuery: "In the query",
  inHeaders: "Headers",
  body: "Body",
  answers: "What comes back",
  required: "Required",
  fallback: "Default",
  values: "One of",
  deprecated: "Deprecated",
  instead: "Use",
  gone: (since: string) => `Gone since version ${since}.`,
  /** The same in the list of calls, in place of the method. */
  isGone: "Gone",
  /** Unfolds what is in a field. */
  fieldsOf: (count: number, name: string) =>
    count === 1 ? `1 field of ${name}` : `${count} fields of ${name}`,
  /** The same for one of several things that a field may be. */
  choice: (name: string, count: number) =>
    `${name}: ${count === 1 ? "1 field" : `${count} fields`}`,
  choices: "One of these",
  answerName: (status: number | string) => `answer ${status}`,
  request: "Request",
  answer: "Answer",
  languages: "Language",
  statuses: "Status",
  /** The name of the box with the code of a call, while it is higher than the window. */
  codeOf: (call: string) => `Code: ${call}`,
  empty: "Nothing comes back but the status.",
  /** In place of the code of an answer that isn't JSON. */
  kind: (kind: string) => `Comes as ${kind}.`,
};
