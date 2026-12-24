import type { UsePasskeyOptions, UsePasskeyReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePasskeyOptions> = {
  getSignInOptions: {
    type: "(signal: AbortSignal) => Promise<PublicKeyCredentialRequestOptionsJSON>",
    description:
      "Gets the options for signing in from your server, with a fresh challenge. signIn and suggest need it.",
  },
  getCreateOptions: {
    type: "(signal: AbortSignal) => Promise<PublicKeyCredentialCreationOptionsJSON>",
    description:
      "Gets the options for a new passkey from your server, with a fresh challenge. create needs it.",
  },
  onCredential: {
    type: '(credential, action: "sign-in" | "create") => Promise<FormResult | void>',
    description:
      "Required. Sends the passkey's answer, as JSON, to your server, which has to check it. Nothing in return counts as a success.",
  },
  suggest: {
    type: "boolean",
    default: "false",
    description:
      'Also offers passkeys among the suggestions of the address field, which needs autoComplete="username webauthn".',
  },
  rpId: {
    type: "string",
    description:
      "The domain your passkeys are for, for forget. Default: the one in the last options, else the page's own.",
  },
  labels: {
    type: "Partial<PasskeyLabels>",
    description:
      "Other sentences for the failures, by their kind. A function gets the action and returns the sentence.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called with an error that isn't the person's doing: no network, a wrong domain, a mistake in the code. Without it, the error goes to the console.",
  },
};

const rows: PropDocs<UsePasskeyReturn> = {
  support: {
    type: '"unknown" | "none" | "basic" | "platform" | "suggestions"',
    description:
      "What this browser can do. unknown on a server and until it has been asked, basic: passkeys on a phone or a security key, platform: also on this device, suggestions: also in the address field.",
  },
  signIn: {
    type: "() => void",
    description:
      "Opens the browser's window to sign in. Call it in a press. Does nothing while pending.",
  },
  create: {
    type: "() => void",
    description:
      "Opens the browser's window to make a passkey. Call it in a press. Does nothing while pending.",
  },
  forget: {
    type: "(credentialId: string) => Promise<boolean>",
    description:
      "Tells the browser that your server doesn't know this passkey any more. Resolves with false where the browser can't be told.",
  },
  pending: {
    type: "boolean",
    description: "true from the press until your server has answered. For Button's loading.",
  },
  failure: {
    type: "{ kind, message } | null",
    description: "Why the last try led to nothing. null without one, and while pending.",
  },
};

export default {
  kind: "hook",
  id: "use-passkey",
  title: "usePasskey",
  description: "Signs in with a passkey or makes one, and turns failures into plain reasons.",
  category: "hooks",
  keywords: [
    "webauthn",
    "passwordless",
    "sign in",
    "fingerprint",
    "face",
    "security key",
    "conditional ui",
  ],
  imports: ["Button", "usePasskey"],
  usage:
    'const post = (path: string, body?: unknown) =>\n  fetch(path, { method: "POST", body: JSON.stringify(body) }).then((reply) => reply.json());\n\nexport function PasskeyButton() {\n  const { support, signIn, pending, failure } = usePasskey({\n    getSignInOptions: () => post("/api/passkey/options"),\n    onCredential: (credential) => post("/api/passkey/verify", credential),\n  });\n\n  if (support === "none") return null;\n  return (\n    <>\n      <Button loading={pending} onClick={signIn}>Use a passkey</Button>\n      <p role="status">{failure?.message}</p>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-passkey-sign-in", "use-passkey-create"],
  exampleTitles: {
    "use-passkey-sign-in": "A button, and suggestions in the field",
    "use-passkey-create": "Passkeys in the security settings",
  },
  notes: [
    {
      id: "server",
      title: "Your server does the checking",
      text: "This hook checks nothing. Your server makes a fresh challenge for each request, and then verifies the challenge, the origin and the signature. Take a WebAuthn library for that: most speak the JSON that the browser's own functions use, and so does this hook. `onCredential` answers with a `FormResult`, as in useFormSubmit.",
      code: "type FormResult =\n  | { ok: true }\n  | { ok: false; message?: string; canceled?: boolean };",
    },
    {
      id: "failures",
      title: "What went wrong",
      text: "Browsers give the same error for a closed window and for a device without a passkey, so that no page can find out which. Both are `canceled`, and the sentence says that no passkey was used. Show that calmly and keep the other ways to sign in on the page. The other kinds are `timeout`, `exists`, `unsupported`, `insecure`, `refused` (your server said no) and `unknown`.",
    },
    {
      id: "suggestions",
      title: "Suggestions in the address field",
      text: "With `suggest`, a quiet request waits until somebody picks a passkey in the field. A page may have only one request open, so the hook closes the quiet one when a button is pressed, or when a dialog on top brings its own, and opens it again afterwards. Its challenge waits as long as the page is open: let it last for some minutes on your server. After a refusal, the next try has a new one.",
    },
    {
      id: "safari",
      title: "Safari",
      text: "Safari opens the window only soon after a press. Answer the request for the options quickly, and don't ask anything in between. With `suggest`, the options are there before the press.",
    },
    {
      id: "forget",
      title: "Passkeys that are gone",
      text: "When somebody removes a passkey from the account, or your server refuses one that it doesn't know, call `forget` with its id. Browsers that can will stop offering it. Give the hook an `rpId` if your passkeys are for a parent domain, such as example.com on app.example.com.",
    },
    {
      id: "address",
      title: "Where it works",
      text: "Passkeys need https and a domain. On your own computer open localhost: at 127.0.0.1 `support` is `none`. In a frame from another website the page around it has to allow them.",
      code: '<iframe allow="publickey-credentials-get; publickey-credentials-create" />',
    },
  ],
  signature: "usePasskey(options: UsePasskeyOptions): UsePasskeyReturn",
  parameters: {
    "options.getSignInOptions": options.getSignInOptions,
    "options.getCreateOptions": options.getCreateOptions,
    "options.onCredential": options.onCredential,
    "options.suggest": options.suggest,
    "options.rpId": options.rpId,
    "options.labels": options.labels,
    "options.onError": options.onError,
  },
  returns: {
    type: "UsePasskeyReturn",
    description:
      "Two functions for buttons and what to show beside them. passkeySupport() answers the question about support outside a component.",
    rows,
  },
  accessibility:
    "The browser's window takes the focus and gives it back to the button, so don't disable the button meanwhile: use Button's `loading`. Put `failure.message` into an element with `role=\"status\"` that is in the page from the start. Never make a passkey the only way in.",
  size: {
    limit: 2700,
    why: "It keeps the page's requests out of each other's way, the quiet ones too, and brings a sentence for each of seven failures.",
  },
} as const satisfies Item;
