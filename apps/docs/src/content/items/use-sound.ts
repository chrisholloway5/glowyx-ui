import type { UseSoundReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseSoundReturn> = {
  play: {
    type: "() => Promise<boolean>",
    description:
      "Plays it. The answer says whether it could be heard: `false` before the first press, while `enabled` is off or `volume` is 0, within `gap`, for a file that can't be read, and when it would come more than a second late.",
  },
  stop: { type: "() => void", description: "Ends what sounds, and what is about to." },
};

export default {
  kind: "hook",
  id: "use-sound",
  title: "useSound",
  description: "Plays a short sound for an event, once people have allowed it with a press.",
  category: "hooks",
  keywords: [
    "audio",
    "sound effect",
    "notification sound",
    "chime",
    "beep",
    "web audio",
    "autoplay",
  ],
  imports: ["Button", "useSound"],
  usage: `export function Till() {
  const { play } = useSound("/sounds/paid.mp3");
  return <Button onClick={() => void play()}>Take the payment</Button>;
}`,
  clientUsage: true,
  examples: ["use-sound-basic", "use-sound-timer", "use-sound-volume"],
  exampleTitles: {
    "use-sound-basic": "A chime for a new message",
    "use-sound-timer": "The end of a timer",
    "use-sound-volume": "Three sounds and a volume",
  },
  notes: [
    {
      id: "first-press",
      title: "Silent until somebody presses",
      text: "Browsers keep a page silent until its visitor has clicked, tapped or typed. A `play()` before that gives `false` and is dropped. It isn't saved up, or ten chimes would come at the first click.",
    },
    {
      id: "setting",
      title: "Let people turn it off",
      text: "Keep their choice with `useRemembered` and pass it as `enabled`. While it is off no file is loaded, and turning it off ends what sounds.",
      code: 'const [sound, setSound] = useRemembered("sound", true);\nconst { play } = useSound("/sounds/message.mp3", { enabled: sound });',
    },
    {
      id: "many",
      title: "Many at once",
      text: "Twenty messages in a moment make one sound: the same file starts at most once in `gap`, also when each message is a component with a hook of its own. After that, a second one from the same component cuts its first off, unless `overlap` is on.",
    },
    {
      id: "files",
      title: "The files",
      text: "MP3 plays everywhere. For another form, pass a list: the first that can be read is taken. Each file is loaded once for the page, when the browser has nothing better to do. A file from another site needs that site's permission to be read (CORS). The console says so in development when one can't be.",
      code: 'useSound(["/sounds/paid.webm", "/sounds/paid.mp3"]);',
    },
    {
      id: "music",
      title: "Not for music or speech",
      text: "The whole file is held in memory, and there is nothing to pause or to seek. Use Media Player for anything longer than a few seconds.",
    },
  ],
  signature: "useSound(src: string | readonly string[], options?: UseSoundOptions): UseSoundReturn",
  parameters: {
    src: {
      type: "string | readonly string[]",
      description:
        "The address of a short file, or several forms of the same one. An empty text plays nothing.",
    },
    "options.volume": {
      type: "number",
      default: "0.5",
      description: "How loud, from 0 to 1. It also changes what sounds already.",
    },
    "options.enabled": {
      type: "boolean",
      default: "true",
      description: "For a setting that people control. Off, nothing is loaded and nothing sounds.",
    },
    "options.overlap": {
      type: "boolean",
      default: "false",
      description: "Lets a second one start while the first still sounds. Otherwise it is cut off.",
    },
    "options.gap": {
      type: "number",
      default: "100",
      description: "The least time between two starts of the same sound on the page, in ms.",
    },
  },
  returns: {
    type: "UseSoundReturn",
    description:
      "The same object and functions in every render. When the component goes, a sound with less than a second left ends by itself, and a longer one is cut off.",
    rows,
  },
  accessibility:
    "A sound is never the only sign: show the same thing in words. It covers the voice of a screen reader, so keep it under a second and put a switch for it near what makes it. Anything over three seconds needs a button that stops it.",
  size: {
    limit: 1900,
    why: "It waits for the first press, wakes a context that a phone has put to sleep, shares files between hooks and drops what comes too late.",
  },
} as const satisfies Item;
