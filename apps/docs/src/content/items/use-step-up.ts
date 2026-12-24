import type { ConfirmIdentityProps, StepUpProviderProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const provider: PropDocs<StepUpProviderProps> = {
  methods: {
    type: 'readonly ("password" | "passkey" | "code" | "provider")[]',
    description: "The ways this account has to confirm it, the one to offer first at the start.",
  },
  verify: {
    type: "(method, value?: string) => Promise<FormResult>",
    description:
      "Asks your server whether the password, the code or the passkey's answer is right.",
  },
  account: {
    type: "{ name?: string; email?: string; image?: string }",
    description: "Who is signed in, for the dialog to show.",
  },
  dialog: {
    type: "ComponentType<ConfirmIdentityProps>",
    description: "The dialog that asks. One made with lazy is loaded when it is needed.",
  },
  refusedMessage: {
    type: "string",
    default:
      '"The server still wants to know that it\'s you. Nothing was changed. Try again in a moment."',
    description: "The message when the server refuses again right after a confirmation.",
  },
  children: { type: "ReactNode", description: "What may use useStepUp." },
};

const dialog: PropDocs<ConfirmIdentityProps> = {
  open: { type: "boolean", description: "Whether it is open." },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Closing it calls the action off.",
  },
  action: {
    type: "string | undefined",
    description: 'What happens next, in words that follow "to": "delete the key Backup script".',
  },
  methods: { type: "readonly StepUpMethod[]", description: "The provider's methods." },
  account: { type: "StepUpAccount | undefined", description: "The provider's account." },
  verify: {
    type: "(method, value?: string) => Promise<FormResult>",
    description:
      "Sends the proof. After a success the dialog closes by itself and the action goes on; anything else is for the dialog to show.",
  },
};

const named = <T extends object>(name: string, rows: T) =>
  Object.fromEntries(Object.entries(rows).map(([key, row]) => [`${name}.${key}`, row]));

export default {
  kind: "hook",
  id: "use-step-up",
  title: "useStepUp",
  description:
    "Runs a sensitive action, asks who you are if the server wants it, then runs it again.",
  category: "hooks",
  keywords: [
    "confirm password",
    "re-authenticate",
    "sudo mode",
    "sensitive action",
    "confirm identity",
    "two-factor",
  ],
  imports: ["Button", "useFormSubmit", "useStepUp"],
  usageImports: [{ from: "./api", names: ["deleteKey"] }],
  usage:
    'export function DeleteKey({ id, name }: { id: string; name: string }) {\n  const protect = useStepUp();\n  const { submit, pending, message } = useFormSubmit(() =>\n    protect(() => deleteKey(id), { action: "delete the key " + name }),\n  );\n\n  return (\n    <>\n      <Button loading={pending} onClick={() => submit({})}>Delete</Button>\n      <p role="alert">{message}</p>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-step-up-delete-a-key"],
  exampleTitles: { "use-step-up-delete-a-key": "Asks once, then works for a minute" },
  notes: [
    {
      id: "provider",
      title: "The provider and its dialog",
      text: "Put one `StepUpProvider` around your settings, or around the app. It brings no dialog: give it a component that takes `ConfirmIdentityProps`, as the example does. Each question gets a new one, so nothing typed for the last is left in it.",
      code: '<StepUpProvider\n  methods={["passkey", "password"]}\n  account={{ email: user.email }}\n  verify={(method, value) => confirmIdentity(method, value)}\n  dialog={ConfirmDialog}\n>\n  <Settings />\n</StepUpProvider>',
    },
    {
      id: "server",
      title: "The server decides",
      text: "Nothing here protects anything. Your server knows when somebody last confirmed who they are, and answers `{ ok: false, stepUp: true }` before it does something sensitive without it. So the action has to be safe to run twice: the first time it was refused and changed nothing. How long a confirmation holds is the server's business too.",
    },
    {
      id: "answers",
      title: "What protect gives back",
      text: "The answer of the action. Without a confirmation it is `{ ok: false, canceled: true }`, which `useFormSubmit` takes for nothing at all. Two actions at once share one dialog. If the server refuses again right after a confirmation, nobody is asked twice: the answer has the `refusedMessage`. Every other refusal, such as a session that has ended, is passed on as it is, and an error too.",
    },
  ],
  signature:
    "useStepUp(): <Data>(run: () => Promise<FormResult<Data> | void>, options?: { action?: string }) => Promise<FormResult<Data>>",
  parameters: {
    ...named("StepUpProvider", provider),
    ...named("dialog", dialog),
  },
  returns: {
    type: "Protect",
    description:
      'protect(run, { action }), which runs the action and asks if it has to. action is what it does, in words that follow "to".',
  },
  accessibility:
    "When the dialog closes, the focus goes back to the control that started the action, or to the trigger of the menu it stood in. If the action removed that control, move the focus to what comes next. Say in the dialog what it is for: people learn to give a password to anyone if one is asked for out of nowhere.",
} as const satisfies Item;
