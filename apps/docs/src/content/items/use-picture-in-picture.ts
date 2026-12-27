import type { UsePictureInPictureReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UsePictureInPictureReturn> = {
  supported: {
    type: "boolean",
    description:
      "Whether the browser can do this with the video. `false` on a server, in the first render and for a video with `disablePictureInPicture`, so show the button only when it is `true`.",
  },
  active: {
    type: "boolean",
    description: "Whether the video is in the small window now, however it came there.",
  },
  enter: {
    type: "() => Promise<boolean>",
    description:
      "Puts the video in the small window. Resolves with whether it is there. When the browser refuses, that is `false`; it never rejects.",
  },
  leave: {
    type: "() => Promise<void>",
    description:
      "Takes the video back to the page. Another video that is in the small window stays there.",
  },
  toggle: { type: "() => Promise<void>", description: "One or the other, for a button." },
};

export default {
  kind: "hook",
  id: "use-picture-in-picture",
  title: "usePictureInPicture",
  description: "Shows a video in the small window that stays above all others.",
  category: "hooks",
  keywords: [
    "picture-in-picture",
    "pip",
    "floating video",
    "mini player",
    "requestPictureInPicture",
    "always on top",
  ],
  imports: ["Button", "usePictureInPicture"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Talk() {
  const video = useRef<HTMLVideoElement>(null);
  const { supported, active, toggle } = usePictureInPicture(video);

  return (
    <div>
      <video ref={video} src="/talk.mp4" controls />
      {supported && (
        <Button onClick={toggle}>{active ? "Back to the page" : "Keep it above other windows"}</Button>
      )}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-picture-in-picture-basic"],
  exampleTitles: { "use-picture-in-picture-basic": "A timer to keep in sight" },
  notes: [
    {
      id: "a-press",
      title: "A press is needed",
      text: "Browsers open the small window only while they handle a press or a key, and only once the video has something to show. Called while the page scrolls or from a timer, `enter()` gives `false`.",
    },
    {
      id: "browsers",
      title: "Browsers without it",
      text: '`supported` stays `false` where a page has no say in it. A page in a frame of another site has it only when the frame allows it: `allow="picture-in-picture"`.',
    },
    {
      id: "one",
      title: "One at a time",
      text: "A browser has one such window. When another video takes it, or somebody closes it, `active` becomes `false` by itself. When the component goes or shows another video, this one is taken out of the window.",
    },
    {
      id: "only-video",
      title: "Only the picture",
      text: "The window shows the video and the browser's own buttons, nothing of your page: no chat, and none of the buttons you have drawn over it. A canvas can be shown too, by way of `captureStream()`, as the example does. MediaPlayer has a button for this already.",
    },
  ],
  signature:
    "usePictureInPicture(ref: RefObject<HTMLVideoElement | null>): UsePictureInPictureReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLVideoElement | null>",
      description: "The video. It may come later, and it may be replaced.",
    },
  },
  returns: {
    type: "UsePictureInPictureReturn",
    description: "What is so, and three functions that stay the same on every render.",
    rows,
  },
  accessibility:
    "The focus stays on the button, so let its name change with `active`, or keep one name and set `aria-pressed`. Captions that you draw over the video yourself aren't seen in the small window; those of a `<track>` are up to the browser.",
} as const satisfies Item;
