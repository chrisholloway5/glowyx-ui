import type { UsePlayInViewOptions, UsePlayInViewReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePlayInViewOptions> = {
  amount: {
    type: "number",
    default: "0.5",
    description:
      "How much of the video must be seen before it plays, from 0 to 1. For a video larger than the window, how much of the window it must fill.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "`false` leaves the video alone, as it is.",
  },
  rewind: {
    type: "boolean",
    default: "false",
    description:
      "Goes back to the start when it leaves the view, though not when only the page is hidden.",
  },
};

const returned: PropDocs<UsePlayInViewReturn> = {
  playing: { type: "boolean", description: "Whether the video is playing." },
  resting: {
    type: '"person" | "motion" | "data" | "blocked" | null',
    description:
      "Why it doesn't play by itself: somebody paused it, motion is reduced or paused, the browser saves data, or the browser refused, such as a phone that saves its battery. `null` while it plays, and while it only waits to be seen.",
  },
  play: {
    type: "() => void",
    description: "Plays it whatever holds it back, for a button.",
  },
  pause: {
    type: "() => void",
    description: "Pauses it until somebody plays it again, for the same button.",
  },
};

export default {
  kind: "hook",
  id: "use-play-in-view",
  title: "usePlayInView",
  description: "Plays a silent video while it is in view, and lets people have the last word.",
  category: "hooks",
  keywords: [
    "autoplay video on scroll",
    "pause video off screen",
    "video in viewport",
    "muted autoplay",
    "lazy video",
    "video feed",
    "save data",
  ],
  imports: ["Button", "usePlayInView"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Clip() {
  const video = useRef<HTMLVideoElement>(null);
  const { playing, play, pause } = usePlayInView(video);

  return (
    <>
      <video
        ref={video}
        src="/workshop.mp4"
        tabIndex={-1}
        muted
        loop
        playsInline
        aria-label="In the workshop"
      />
      <Button onClick={playing ? pause : play}>{playing ? "Pause" : "Play"}</Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-play-in-view-basic", "use-play-in-view-list"],
  exampleTitles: {
    "use-play-in-view-basic": "A film with a button",
    "use-play-in-view-list": "Only the clip in view plays",
  },
  notes: [
    {
      id: "muted",
      title: "What the video needs",
      text: "Give it `muted` and `playsInline`: browsers let only a silent film begin by itself, and an iPhone opens others in full screen. Leave `autoPlay` out: on a page from a server the film begins with it before the hook is there to look at the view, at the motion or at the data. After that the hook takes it away.",
    },
    {
      id: "people",
      title: "People have the last word",
      text: "Paused with your button, the browser's own controls or a key of the keyboard, it stays paused when it comes back into view. Played by somebody it goes on doing so each time it is seen, also with reduced motion. In a picture-in-picture window, or in the full screen of an iPhone, it goes on when its place on the page is out of view.",
    },
    {
      id: "end",
      title: "At the end",
      text: "A film without `loop` stops at its end, and begins again the next time it comes into view.",
    },
  ],
  signature:
    "usePlayInView(ref: RefObject<HTMLVideoElement | null>, options?: UsePlayInViewOptions): UsePlayInViewReturn",
  parameters: {
    ref: { type: "RefObject<HTMLVideoElement | null>", description: "The video." },
    ...options,
  },
  returns: {
    type: "UsePlayInViewReturn",
    description: "The functions are the same in every render.",
    rows: returned,
  },
  accessibility:
    "Whatever moves by itself for longer than five seconds needs a way to stop it: a button with `play` and `pause`, or the browser's `controls`. Name the video, and say in words what it shows if that matters. Firefox stops at every video with Tab, so give one without `controls` a `tabIndex` of -1.",
  motion:
    "With reduced motion, and in a `MotionScope` that is paused, it doesn't begin by itself. Switched off while it plays, it stops. The Play button works all the same.",
} as const satisfies Item;
