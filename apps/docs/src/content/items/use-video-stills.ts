import type { UseVideoStillsOptions, UseVideoStillsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseVideoStillsOptions> = {
  count: {
    type: "number",
    default: "8",
    description:
      "How many, each from the middle of an equal part of the film, so that none is its black beginning.",
  },
  times: {
    type: "readonly number[]",
    description: "The seconds you want, instead of count. One past the end shows the end.",
  },
  width: {
    type: "number",
    default: "160",
    description:
      "How wide each is, in pixels. The height follows, and none is wider than the film. Take twice the width at which you show it, for sharp screens.",
  },
};

const rows: PropDocs<UseVideoStillsReturn> = {
  stills: {
    type: "VideoStill[]",
    description:
      "The pictures so far, each as { time, url, blob }: the second it shows, an address for an img, and the JPEG itself.",
  },
  status: {
    type: '"idle" | "loading" | "done" | "error"',
    description:
      "idle: there is no film. error: the browser can't play it or may not read it. The pictures that were made before stay.",
  },
  duration: {
    type: "number | null",
    description: "How long the film is, in seconds. null until the browser knows it.",
  },
};

export default {
  kind: "hook",
  id: "use-video-stills",
  title: "useVideoStills",
  description: "Takes pictures out of a film in the browser, to choose a cover from.",
  category: "hooks",
  keywords: [
    "video thumbnail",
    "frame grab",
    "video preview strip",
    "cover image from video",
    "capture frame",
    "video snapshot",
  ],
  imports: ["useVideoStills"],
  usage: `export function FilmStrip({ film }: { film: File }) {
  const { stills, status } = useVideoStills(film, { count: 6 });

  if (status === "error") return <p>There are no pictures of this film.</p>;
  return (
    <div className="flex gap-1">
      {stills.map(({ time, url }) => (
        <img key={time} src={url} alt="" className="h-12" />
      ))}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-video-stills-basic", "use-video-stills-file"],
  exampleTitles: {
    "use-video-stills-basic": "A cover to choose",
    "use-video-stills-file": "A strip of your own film",
  },
  notes: [
    {
      id: "one-film",
      title: "Keep the film in state",
      text: "A Blob that is made while rendering is another film each time, and the pictures begin anew each time. A file from an input or from `useFilePicker` stays the same one. `times` may be written in the call: the numbers are compared, not the list.",
    },
    {
      id: "another-site",
      title: "A film from another site",
      text: "The other site has to send `Access-Control-Allow-Origin`, as for a font. Without it the browser may play the film and not hand out its pictures, and the status is `error`. The film is read in parts, so its server should answer range requests: otherwise the browser loads all of it.",
    },
    {
      id: "keep-a-picture",
      title: "Keep a picture for later",
      text: "The addresses end when the film changes and when the component goes. Keep the `blob` of the one that is chosen, and show it with `useObjectUrl`.",
    },
    {
      id: "just-recorded",
      title: "A film that was just recorded",
      text: "What a `MediaRecorder` makes has no index of its pictures. Chrome jumps about in it all the same. Firefox can't in a film that it has recorded itself, and gives the first picture again and again: save the file on your server and let that write an index, or take the pictures while it records.",
    },
    {
      id: "how-long",
      title: "How long it takes",
      text: "Each picture is a jump in the film and a drawing, one after the other: mostly 50 to 200 ms, and more for a film of 4K. Show the pictures as they come, or ask for fewer. A film of which nothing comes for 30 seconds is given up, but not in a tab that nobody sees.",
    },
  ],
  signature:
    "useVideoStills(source: Blob | string | null | undefined, options?: UseVideoStillsOptions): UseVideoStillsReturn",
  parameters: {
    source: {
      type: "Blob | string | null | undefined",
      description: "The film, as a file or an address. Without one it is idle.",
    },
    "options.count": options.count,
    "options.times": options.times,
    "options.width": options.width,
  },
  returns: {
    type: "UseVideoStillsReturn",
    description: "The pictures, how far it is, and how long the film is.",
    rows,
  },
  accessibility:
    'Nothing is rendered. When people choose among the pictures, name each by its time, such as "0:12". A strip that only decorates a timeline takes alt="".',
} as const satisfies Item;
