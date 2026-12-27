import type { PermissionPromptOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const promptProps: PropDocs<PermissionPromptOwnProps> = {
  permission: {
    type: '"notifications" | "geolocation" | "camera" | "microphone" | "camera-and-microphone" | "clipboard-read"',
    description: "Required. What is asked for.",
  },
  title: { type: "ReactNode", description: "Required. What people get out of it." },
  description: {
    type: "ReactNode",
    description: "Why it is needed, and what it isn't used for.",
  },
  onGranted: {
    type: "(result) => void",
    description:
      'Called after a yes, with the stream of a camera or microphone, the position, the text of the clipboard, or "granted" for notifications. The stream is yours: stop it when you are done.',
  },
  onDenied: { type: "() => void", description: "Called after a no." },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called when there was no no, but nothing came, such as from a camera that another app uses.",
  },
  constraints: {
    type: "MediaStreamConstraints",
    description: "Which camera or microphone, as getUserMedia takes it. Default: any.",
  },
  variant: {
    type: '"card" | "inline" | "dialog"',
    default: '"card"',
    description: "A card, a row without a surface of its own, or a dialog that you open.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the text and the icon." },
  open: { type: "boolean", description: "Whether it is there, when you decide that." },
  defaultOpen: {
    type: "boolean",
    default: "true, false for a dialog",
    description: "Whether it is there from the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details: PermissionPromptDetails) => void",
    description:
      'Called when somebody puts it off or closes it. details.reason is "later-press", "close-press", "dismiss" or, for a dialog after a yes, "granted".',
  },
  rememberAs: {
    type: "string",
    description:
      "The key under which this browser remembers that it was put off. Without it, the next page asks again.",
  },
  askAgainAfter: {
    type: "number",
    default: "14",
    description: "For how many days it is put off.",
  },
  state: {
    type: '"unknown" | "prompt" | "asking" | "granted" | "denied" | "unsupported"',
    description:
      "Shows one state, whatever the browser says: for a test, or a page that shows all of them.",
  },
  obstacle: {
    type: '"insecure" | "frame" | "home-screen" | "browser"',
    default: '"browser"',
    description: 'The reason that goes with state="unsupported".',
  },
  labels: {
    type: "Partial<PermissionPromptLabels>",
    description:
      "The words, for another language: allow, later, close and unanswered are texts, granted, denied, steps, unsupported and failed are functions of the permission.",
  },
  children: {
    type: "ReactNode | ((context: PermissionPromptContext) => ReactNode)",
    description:
      "What stands there once it is granted. A function gets { state, obstacle, request, later } and draws all of it itself.",
  },
};

export default {
  kind: "component",
  id: "permission-prompt",
  title: "Permission Prompt",
  description: "Explains why before the browser asks for camera, place or notifications.",
  category: "feedback",
  keywords: [
    "notification permission",
    "camera access",
    "microphone access",
    "geolocation",
    "push opt-in",
    "pre-permission",
    "getUserMedia",
  ],
  imports: ["PermissionPrompt"],
  usage:
    'export function OrderNotifications() {\n  return (\n    <PermissionPrompt\n      permission="notifications"\n      title="Know when your order leaves"\n      description="One message when it is on its way, and one when it is at your door."\n      rememberAs="order-notifications"\n    />\n  );\n}',
  examples: [
    "permission-prompt-notifications",
    "permission-prompt-camera",
    "permission-prompt-inline",
    "permission-prompt-denied",
    "permission-prompt-states",
  ],
  picture: { example: "permission-prompt-inline" },
  exampleTitles: {
    "permission-prompt-camera": "A camera for a call, in a dialog",
    "permission-prompt-inline": "In a row of settings",
    "permission-prompt-denied": "How to switch it on again",
    "permission-prompt-states": "All states",
  },
  notes: [
    {
      id: "why-first",
      title: "Why there is a question before the question",
      text: "A browser takes a no for good: after that no page can ask again, and only the browser's settings change it. So the reason comes first, and the browser asks only after a press on Allow. Not now costs nothing. Show it where the thing is wanted, not on the first page somebody opens.",
    },
    {
      id: "already-granted",
      title: "Once it is granted",
      text: "Then it draws its `children`, or nothing. `onGranted` is called after a yes to this question only. At the next visit, call `request` from a press: the browser hands over the stream or the position without asking.",
      code: '{({ state, request }) => (\n  <Button onClick={async () => setStream((await request()).result ?? null)}>\n    {state === "granted" ? "Start the camera" : "Allow the camera"}\n  </Button>\n)}',
    },
    {
      id: "use-permission",
      title: "usePermission",
      text: "The hook behind it, for what you draw yourself. `usePermission(name)` gives `state`, `obstacle`, `known`, `pending` and `request`. `request` never rejects: it gives the new `state`, with a `result` after a yes, or an `error` when nothing came without a no. When the component is gone before a camera starts, the stream is stopped.",
      code: 'const { state, request } = usePermission("geolocation");',
    },
    {
      id: "browsers",
      title: "What browsers don't tell",
      text: "Some browsers know the state of a camera only once they were asked: `state` is then `unknown`, and the prompt shows. In such a browser a question that was closed can't always be told from a no. The browser itself still asks again where it may.",
    },
  ],
  props: [
    {
      component: "PermissionPrompt",
      rows: promptProps,
      inherits: {
        text: "Also takes any attribute of a section, or as a dialog those of",
        label: "DialogContent",
        href: "/docs/components/dialog/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["card", "inline"],
      state: ["prompt", "asking", "granted", "denied", "unsupported"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { state: ["granted"], variant: ["inline"] },
        why: "Then only its children are there, which are the same in both.",
      },
      { when: { state: ["granted"], size: ["sm"] }, why: "Its children have a size of their own." },
    ],
  },
  size: {
    limit: 5200,
    why: "The prompt with its three looks, the hook that asks six kinds of browser questions, and the help for each browser in words.",
  },
  accessibility:
    "A region named by its title, or a dialog. The browser's own question takes the focus, and afterwards it is back here: on Allow, or on the help. The outcome is said politely. The steps after a no are an ordered list. The icon is decorative.",
  variables: [
    {
      name: "--glowyx-permission-prompt-pad",
      default: "1.25rem",
      description: "The space inside the frame.",
    },
  ],
} as const satisfies Item;
