import type { UseScreenShareReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseScreenShareReturn> = {
  status: {
    type: "ScreenShareStatus",
    description:
      'Where the sharing stands: `"idle"`, `"asking"` while the browser\'s dialog is open, `"sharing"`, `"refused"`, `"unavailable"` or `"failed"`. It follows the browser, not the calls.',
  },
  stream: {
    type: "MediaStream | null",
    description:
      "The stream, for a video's `srcObject` or for a call. `null` when nothing is shared.",
  },
  start: {
    type: "() => Promise<MediaStream | null>",
    description:
      "Asks for a screen, a window or a tab. Browsers say yes only while they handle a press. A second call while the dialog is open gives the promise that is there and opens no second dialog.",
  },
  stop: {
    type: "() => void",
    description:
      "Ends the sharing and stops every track. It cannot close the browser's dialog: a stream that comes later is stopped at once and `start()` gives `null`.",
  },
};

export default {
  kind: "hook",
  id: "use-screen-share",
  title: "useScreenShare",
  description: "Shares a screen, a window or a tab, and says when the browser's bar ends it.",
  category: "hooks",
  keywords: [
    "screen share",
    "getDisplayMedia",
    "share screen",
    "present",
    "presentation",
    "webinar",
    "demo",
    "mediaDevices",
  ],
  imports: ["Button", "useScreenShare"],
  usageImports: [{ from: "react", names: ["useEffect", "useRef"] }],
  usage:
    'export function Present() {\n  const film = useRef<HTMLVideoElement>(null);\n  const { status, stream, start, stop } = useScreenShare();\n\n  useEffect(() => {\n    if (film.current) film.current.srcObject = stream;\n  }, [stream]);\n\n  return (\n    <div className="bg-background">\n      <video ref={film} aria-label="Your screen" autoPlay muted playsInline />\n      <Button\n        onClick={() => {\n          if (status === "sharing") stop();\n          else void start();\n        }}\n      >\n        {status === "sharing" ? "Stop sharing" : "Share your screen"}\n      </Button>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-screen-share-basic", "use-screen-share-call"],
  exampleTitles: {
    "use-screen-share-basic": "Share, see it small, and stop",
    "use-screen-share-call": "In a call",
  },
  notes: [
    {
      id: "the-browsers-bar",
      title: "The browser's own stop button",
      text: 'While a screen is shared the browser shows a bar with a stop button. After it `stream` is `null`, `status` is `"idle"` and `onEnd` is called. After `stop()` it is not.',
      code: "const { start, stop } = useScreenShare({ onEnd: () => setEnded(true) });",
    },
    {
      id: "sound",
      title: "Sound",
      text: "With `audio` the browser offers the sound as well, where it can. People may still leave it out, so look at `stream.getAudioTracks()`.",
      code: "useScreenShare({ audio: true });",
    },
    {
      id: "in-a-frame",
      title: "In an iframe",
      text: 'The page around it has to allow it, with `allow="display-capture"` on the iframe. Otherwise the status is `"refused"` at once, without a dialog.',
    },
    {
      id: "phones",
      title: "On a phone",
      text: 'Browsers on phones cannot share a screen. `status` is then `"unavailable"` as soon as the page stands, so that you can leave the button out.',
    },
  ],
  signature: "useScreenShare(options?: UseScreenShareOptions): UseScreenShareReturn",
  parameters: {
    "options.audio": {
      type: "boolean",
      default: "false",
      description: "Also asks for sound. The person may still pick a screen that has none.",
    },
    "options.onEnd": {
      type: "() => void",
      description:
        "Called when the sharing ends in the browser's own bar, and not after `stop()`. A new function at every render is no reason to begin anew.",
    },
  },
  returns: {
    type: "UseScreenShareReturn",
    description:
      "Where the sharing stands, the stream, and the two calls. `start` and `stop` stay the same on every render and use the options of the last one. When the component goes, every track is stopped and nothing listens any more.",
    rows,
  },
  accessibility:
    "Say in a status region that the sharing has begun and that it has ended: the bar of the browser is outside of your page. Keep the button that ends it in reach. The video of the own screen needs a name or `aria-hidden`.",
} as const satisfies Item;
