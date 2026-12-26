import type { AgentScreenOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const screen: PropDocs<AgentScreenOwnProps> = {
  status: {
    type: "RunStatus",
    default: '"running"',
    description:
      'Where the run is: "pending", "running", "waiting", "done", "error" or "stopped". "waiting" asks a person for help. Another word counts as pending.',
  },
  src: {
    type: "string | null",
    description:
      "The address of the latest picture, also a data: or blob: URL. The one before stays until the new one can be drawn.",
  },
  alt: {
    type: "string",
    default: '""',
    description: "What is on the screen now, in words. Only you can know.",
  },
  takenAt: {
    type: "InstantLike | null",
    description:
      "When the picture was taken. Without it, when it arrived. One that is more than five seconds old says so. null never does, for a service that sends a picture only when something has changed.",
  },
  width: {
    type: "number",
    default: "1280",
    description: "The width of the remote screen in its own pixels.",
  },
  height: { type: "number", default: "800", description: "Its height." },
  pointer: {
    type: "{ x: number; y: number; pressed?: boolean } | null",
    description: "Where the agent's pointer is, in the pixels of the remote screen.",
  },
  address: {
    type: "string",
    description:
      "The address of the page the agent is on. Without it the bar shows the label, as for a desktop.",
  },
  actions: {
    type: "readonly AgentScreenAction[]",
    description:
      "What the agent has done, the oldest first: { id, label, time?, src? }. One with a src can be looked at.",
  },
  value: {
    type: "string | null",
    description: "The id of the action that people look at, or null for the live screen.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The one at the start.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "Runs when somebody looks at an earlier action or goes back to the live screen.",
  },
  control: {
    type: '"agent" | "person"',
    default: '"agent"',
    description: "Who is in control. Change it when your service has handed it over.",
  },
  onControlChange: {
    type: '(control: "agent" | "person") => unknown',
    description:
      "Shows the button to take over, and asks you to hand over control. The button waits until control has changed. A promise that is rejected means no.",
  },
  onInput: {
    type: "(input: AgentScreenInput) => void",
    description:
      "What a person does on the screen while they are in control. Pass it on and don't log it: it may be a password.",
  },
  request: {
    type: "ReactNode",
    description:
      'What the agent needs, shown while status is "waiting". A text is said aloud as well.',
  },
  onStop: {
    type: "() => unknown",
    description:
      "Shows a button in the bar that ends the run. It is busy until a promise that you return settles.",
  },
  variant: {
    type: '"framed" | "plain" | "thumbnail"',
    default: '"framed"',
    description:
      "A window with a bar, the same parts without a box around them, or a small button for a chat.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the bar and the buttons. A thumbnail is 12, 16 or 20rem wide.",
  },
  label: { type: "string", default: '"The agent’s screen"', description: "Names the whole." },
  labels: {
    type: "Partial<AgentScreenLabels>",
    description:
      "The words: screen, address, connecting, working, waiting, paused, done, failed, stopped, firstPicture, noPicture, age, agentControls, personControls, nobodyControls, request, wayOut, takeOver, takingOver, handBack, handingBack, past, backToLive, backToEnd, stop, keyboard and actions. address, age, past and actions are functions.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of times. Without it that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description:
      'The zone of times, such as "Europe/Berlin". Without it that of DateSettingsProvider, else the visitor\'s.',
  },
  children: {
    type: "ReactNode",
    description:
      "The parts in your own order. Without them the bar, the view, and the log if there are actions.",
  },
};

export default {
  id: "agent-screen",
  title: "Agent Screen",
  description: "Watches an agent use a browser or a computer, and lets people take over.",
  kind: "component",
  category: "ai",
  keywords: [
    "computer use",
    "browser agent",
    "live view",
    "take over",
    "human in the loop",
    "remote desktop",
    "screen sharing",
    "session replay",
  ],
  imports: ["AgentScreen"],
  usage:
    '<AgentScreen\n  src="/runs/81/latest.png"\n  alt="A form to book a table"\n  width={1280}\n  height={800}\n  pointer={{ x: 640, y: 420 }}\n  address="quince-thyme.example/book"\n/>',
  examples: [
    "agent-screen-basic",
    "agent-screen-take-over",
    "agent-screen-history",
    "agent-screen-in-a-chat",
    "agent-screen-phone",
  ],
  exampleTitles: {
    "agent-screen-basic": "Watching an agent fill in a form",
    "agent-screen-take-over": "Signing in for the agent",
    "agent-screen-history": "Looking at what it did",
    "agent-screen-in-a-chat": "Small in a chat",
    "agent-screen-phone": "A phone, without a frame",
  },
  notes: [
    {
      id: "connection",
      title: "The connection is yours",
      text: "Agent Screen draws what you give it and opens no connection. Set `src` to each new picture, as fast as they come: one is decoded before it takes the place of the last, and one that arrives late is left out.",
      code: "<AgentScreen\n  status={run.status}\n  src={run.picture}\n  alt={run.description}\n  pointer={run.pointer}\n  actions={run.actions}\n/>",
    },
    {
      id: "video",
      title: "A video instead of pictures",
      text: "Put a `video`, or the frame of your service, into `AgentScreenView`. It stays in the page while people look at an earlier action, so that the stream needn't connect again.",
      code: '<AgentScreen actions={actions}>\n  <AgentScreenBar />\n  <AgentScreenView>\n    <video ref={stream} autoPlay muted playsInline aria-label="The agent\'s browser" className="size-full" />\n  </AgentScreenView>\n  <AgentScreenLog />\n</AgentScreen>',
    },
    {
      id: "control",
      title: "Handing over control",
      text: "`Take over` calls `onControlChange` and waits. Stop the agent first, then set `control`. Only from then on do presses and keys reach `onInput`, so that two never work at the same time. When control goes back, whatever was held down is let go.",
      code: 'const [control, setControl] = useState("agent");\n\n<AgentScreen\n  control={control}\n  onControlChange={async (next) => {\n    await run.setControl(next);\n    setControl(next);\n  }}\n  onInput={(input) => run.send(input)}\n/>',
    },
    {
      id: "input",
      title: "What onInput gets",
      text: "Places are pixels of the remote screen, whatever size it is drawn at: `pointerdown`, `pointermove`, `pointerup` and `wheel`. Keys come as `keydown` and `keyup` with the browser's `key` and `code`. What has no keys comes as `text`: what is pasted, input methods and most phone keyboards, whose Enter and Backspace are keys all the same. Ctrl+V pastes from the person's own clipboard, not from the one over there. The browser keeps a few shortcuts for itself, such as the one that closes a tab.",
      code: 'function send(input: AgentScreenInput) {\n  if (input.type === "text") return insertText(input.text);\n  if (input.type === "keydown") return pressKey(input.key, input.code);\n  if (input.type === "pointerdown") return pressAt(input.x, input.y);\n}',
    },
    {
      id: "private",
      title: "What people type stays private",
      text: "People often take over to enter a password. Nothing they do is written into the log or kept in the page. Do the same on your server: don't record `onInput`, and leave out the pictures of that time.",
    },
    {
      id: "thumbnail",
      title: "The small one",
      text: '`variant="thumbnail"` is a button without a bar or a log. Give it to `DialogTrigger` as its `render`, with the large one in the dialog, or give it an `onClick`. It says nothing aloud by itself, since it stands in a chat that does.',
    },
  ],
  props: [
    {
      component: "AgentScreen",
      rows: screen,
      inherits: {
        text: "Every other prop goes to the element around it. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "AgentScreenView",
      rows: {
        children: {
          type: "ReactNode",
          description:
            "Takes the place of the picture while it is live: a video, or the frame of your service.",
        },
      },
    },
    {
      component: "AgentScreenBar",
      rows: {
        actions: {
          type: "ReactNode",
          description: "Buttons of your own, before Stop. The other props are Browser Frame's.",
        },
      },
    },
    {
      component: "AgentScreenLog",
      rows: {
        defaultOpen: {
          type: "boolean",
          default: "false",
          description: "Whether the list is open at the start. The other props are Collapsible's.",
        },
      },
    },
  ],
  variants: {
    axes: {
      variant: ["framed", "plain", "thumbnail"],
      state: ["agent", "connecting", "waiting", "person", "past", "ended"],
      size: ["md", "sm", "lg"],
    },
  },
  keyboard: [
    { keys: "Enter, Space", action: "On Take over, asks for control and then goes to the screen." },
    {
      keys: "Ctrl + Alt + Escape, Ctrl + Shift + Escape",
      action:
        "Leaves the remote screen for the button that hands control back. Some Linux desktops keep the first for themselves, and Windows the second.",
    },
    {
      keys: "Any other key",
      action: "Goes to the remote screen while it has the focus, Tab and Escape too.",
    },
  ],
  accessibility:
    "alt is what is on the screen, and the log is the same run as an ordered list in words. Who is in control, that the agent needs somebody, and how it ended are said once, each when it changes. In control, the screen is a field called Remote screen, whose description names the way out. If the run ends while the focus is in it, the focus stays with the component. The line around the picture shows who is in control, and the words below it say so.",
  motion:
    "The agent's pointer glides to its next place in 300ms, and a press sends out one ring. With reduced motion it is there at once, and the ring stands still for a moment.",
  size: {
    limit: 8400,
    why: "The live picture, the pointer, the keys and presses of a person, also from a phone, the log and the thumbnail are one piece of work.",
  },
  variables: [
    {
      name: "--glowyx-agent-screen-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the screen, and of the small picture of it.",
      part: ["agent-screen", "dialog-trigger"],
    },
    {
      name: "--glowyx-agent-screen-thumb-width",
      default: "16rem",
      description: "How wide the small picture is.",
      part: "dialog-trigger",
    },
    {
      name: "--glowyx-agent-screen-list-height",
      default: "14rem",
      description: "The most height of the list of steps before it scrolls.",
      part: "scroll-box",
    },
  ],
} as const satisfies Item;
