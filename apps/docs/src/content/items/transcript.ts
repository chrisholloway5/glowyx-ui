import type {
  TranscriptCueOwnProps,
  TranscriptOwnProps,
  TranscriptSearchOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const transcript: PropDocs<TranscriptOwnProps> = {
  cues: {
    type: "{ id: string; start: number; end: number; text: string; speaker?: string }[]",
    description:
      "The lines, with their times in seconds. parseVtt makes them from a caption file. Required.",
  },
  store: {
    type: "MediaStore",
    description:
      "The store from createMediaStore that you gave to a MediaPlayer. Without it, and without onSeek, it is a plain text.",
  },
  value: {
    type: "number",
    description: "Where another player is, in seconds, in place of store.",
  },
  onSeek: {
    type: "(time: number) => void",
    description:
      "Called with the seconds of a line that somebody pressed, to send another player there.",
  },
  follow: {
    type: "boolean",
    default: "true",
    description:
      "Keeps the line that is being said in view, until the reader scrolls, selects or moves the focus into the text.",
  },
  grouping: {
    type: '"cue" | "speaker" | "paragraph"',
    default: '"cue"',
    description:
      "Each caption on a line of its own, all that somebody says in one, or paragraphs that end with a sentence, a pause or a new speaker.",
  },
  variant: {
    type: '"outline" | "plain"',
    default: '"outline"',
    description: "A frame like a Card's, or only the text.",
  },
  showTimes: {
    type: "boolean",
    default: "true",
    description: "Shows the times in a column of their own.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "How high the text may grow before it scrolls, as CSS or in pixels. A height by className does too.",
  },
  label: { type: "string", default: '"Transcript"', description: "Its name." },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    description: "Makes the names of the speakers headings of this level.",
  },
  actions: {
    type: "ReactNode",
    description: "Stands above the text: TranscriptSearch, a button to copy or to download.",
  },
  renderCue: {
    type: "(cue, { current, text }) => ReactNode",
    description:
      "Draws the words of a cue. text is what would stand there, with the matches of a search marked.",
  },
  labels: {
    type: "Partial<TranscriptLabels>",
    description: "Your words in place of the English ones.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of times that are read aloud. Default the reader's own.",
  },
  children: {
    type: "ReactNode",
    description: "An arrangement of your own, of a TranscriptCue for each cue.",
  },
};

const search: PropDocs<TranscriptSearchOwnProps> = {
  value: { type: "string", description: "What is searched for, when you hold it." },
  defaultValue: { type: "string", default: '""', description: "What it begins with." },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with what somebody typed.",
  },
  placeholder: {
    type: "string",
    default: '"Search the transcript"',
    description: "Default the word search of the transcript's labels, which also names the field.",
  },
};

const cue: PropDocs<TranscriptCueOwnProps> = {
  cue: { type: "MediaCue", description: "One of the transcript's cues. Required." },
  showSpeaker: {
    type: "boolean",
    default: "true",
    description: "Whether the name of who speaks stands above it.",
  },
};

export default {
  kind: "component",
  id: "transcript",
  title: "Transcript",
  description: "The words of a video or recording, marked as they are said and pressed to jump.",
  category: "media",
  keywords: [
    "captions",
    "subtitles",
    "podcast",
    "lyrics",
    "interactive transcript",
    "meeting notes",
    "webvtt",
  ],
  imports: ["createMediaStore", "MediaElement", "MediaPlayer", "Transcript"],
  usageImports: [
    { from: "glowyx-ui", names: ["type MediaCue"] },
    { from: "react", names: ["useState"] },
  ],
  clientUsage: true,
  usage: `export function Lesson({ cues }: { cues: readonly MediaCue[] }) {
  const [store] = useState(createMediaStore);

  return (
    <>
      <MediaPlayer label="The harbour in winter" store={store}>
        <MediaElement src="/harbour.mp4" />
      </MediaPlayer>
      <Transcript cues={cues} store={store} maxHeight="20rem" />
    </>
  );
}`,
  examples: ["transcript-beside-a-video", "transcript-podcast", "transcript-plain"],
  exampleTitles: {
    "transcript-podcast": "By speaker, with a search",
    "transcript-plain": "Only the text",
  },
  notes: [
    {
      id: "caption-file",
      title: "From a caption file",
      text: "`parseVtt` turns the text of a WebVTT or SRT file into cues. Do it on the server: then all words are in the page from the start, where search engines and the browser's own search find them.",
      code: 'const file = await readFile("public/harbour.en.vtt", "utf8");\nconst cues = parseVtt(file);',
    },
    {
      id: "following",
      title: "Following",
      text: "While it plays, the text scrolls along in its own box and never moves the page. So it needs a height: `maxHeight`, or a class. It stops as soon as the reader scrolls, selects some text, goes to a match of the search or moves into it with the keyboard, and a button leads back to now. A press on a line goes there and follows again. It doesn't start a recording that is paused.",
    },
    {
      id: "another-player",
      title: "With another player",
      text: "For a player that isn't ours, hand on where it is and send it where somebody pressed.",
      code: "<Transcript cues={cues} value={seconds} onSeek={(time) => player.seekTo(time)} />",
    },
    {
      id: "chapters",
      title: "Under headings of your own",
      text: "With children you arrange the lines yourself, each as a TranscriptCue. `cues` stays the whole list, for the search and for what is being said.",
      code: "<Transcript cues={cues} store={store}>\n  {parts.map((part) => (\n    <section key={part.title}>\n      <h3>{part.title}</h3>\n      {part.cues.map((cue) => (\n        <TranscriptCue key={cue.id} cue={cue} />\n      ))}\n    </section>\n  ))}\n</Transcript>",
    },
  ],
  props: [
    {
      component: "Transcript",
      rows: transcript,
      inherits: {
        text: "Every other prop goes to the section. Its attributes are in",
        label: "MDN's page on section",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/section",
      },
    },
    {
      component: "TranscriptSearch",
      rows: search,
      inherits: {
        text: "It also takes the props of",
        label: "Input Group",
        href: "/docs/components/input-group/",
      },
    },
    { component: "TranscriptCue", rows: cue },
  ],
  variants: {
    axes: {
      state: ["plain", "playing", "searching", "empty"],
      grouping: ["cue", "speaker", "paragraph"],
      variant: ["outline", "plain"],
      showTimes: ["times", "no times"],
    },
    except: [
      {
        when: { state: ["searching", "empty"], grouping: ["speaker", "paragraph"] },
        why: "A search looks the same in each, and nothing can't be grouped.",
      },
      {
        when: { state: ["searching", "empty"], showTimes: ["no times"] },
        why: "The times have nothing to do with a search, and without a line there is none.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the times, also when they are hidden." },
    { keys: "Enter or Space on a time", action: "Goes there in the recording." },
    { keys: "Enter in the search", action: "Goes to the next match." },
    { keys: "Shift + Enter in the search", action: "Goes to the one before." },
    { keys: "Escape in the search", action: "Clears it." },
  ],
  accessibility:
    "It is a region with your label. Each time is a button, “Go to 1 minute 5 seconds, 1:05”, and the words stay text that can be read and selected. The line that is being said has `aria-current` and isn't announced, as that would talk over the recording. The number of matches is said once the typing rests. A press on the words is a shortcut for the pointer. With the keyboard one goes to the beginning of a line, so with `grouping` to the beginning of a paragraph. For a podcast a transcript is what WCAG asks for; a video needs captions beside it.",
  motion:
    "The text glides to the present line when that leaves the upper three quarters of the box. With reduced motion it is there at once.",
  size: {
    limit: 5700,
    why: "It follows, searches and groups, and each of the three has to know the lines.",
  },
  variables: [
    {
      name: "--glowyx-transcript-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of the frame.",
    },
    {
      name: "--glowyx-transcript-fill",
      type: "color",
      default: "var(--primary)",
      description: "What is being said: the line beside it and its ground.",
      part: "transcript-cue",
    },
  ],
} as const satisfies Item;
