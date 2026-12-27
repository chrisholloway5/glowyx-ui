import type { UseSpeechOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSpeechOptions> = {
  lang: {
    type: "string",
    description: 'The language of the text, such as `"en-GB"`. Without it, that of the page.',
  },
  voice: {
    type: "string",
    description:
      "The `voiceURI` of a voice, as `VoicePicker` gives it. Without it, the browser's own for `lang`.",
  },
  rate: {
    type: "number",
    default: "1",
    description: "How fast, from 0.1 to 10. It counts from the next piece of the text on.",
  },
  onEnd: {
    type: "() => void",
    description: "Called when all has been said, and not after `stop` or a failure.",
  },
};

export default {
  kind: "hook",
  id: "use-speech",
  title: "useSpeech",
  description: "Reads a text aloud with a voice of the device, and tells which word is spoken.",
  category: "hooks",
  keywords: [
    "text to speech",
    "tts",
    "speech synthesis",
    "read aloud",
    "voice",
    "listen to article",
    "SpeechSynthesis",
  ],
  imports: ["Button", "useSpeech"],
  usage: `export function Listen({ text }: { text: string }) {
  const { status, speak, stop } = useSpeech({ lang: "en-GB" });

  const isOn = status === "speaking";

  if (status === "unavailable") return null;
  return <Button onClick={() => (isOn ? stop() : speak(text))}>{isOn ? "Stop" : "Listen"}</Button>;
}`,
  clientUsage: true,
  examples: ["use-speech-basic", "use-speech-words"],
  exampleTitles: {
    "use-speech-basic": "Reads a paragraph, with pause and stop",
    "use-speech-words": "Marks the word that is spoken",
  },
  notes: [
    {
      id: "press",
      title: "Only after a press",
      text: "Call `speak` in a press. Browsers refuse to speak before anybody has touched the page, and nobody wants a page that begins to talk.",
    },
    {
      id: "one",
      title: "A page has one voice",
      text: "`speak` ends what another component says, whose status then goes back to idle. A sample of `VoicePicker` does the same. All falls silent when the component goes or somebody leaves the page.",
    },
    {
      id: "failed",
      title: "When nothing is heard",
      text: "`failed` comes when the browser refuses or the voice breaks off, and when none has begun after ten seconds, as on a Linux computer without a voice. Whether the sound is turned off, a page can't know.",
    },
    {
      id: "word",
      title: "Not every voice tells the word",
      text: "`word` stays null with those that don't, mostly voices that speak over the network. Keep the text readable without the mark.",
    },
    {
      id: "voices",
      title: "The voices are those of the device",
      text: "Each device has others, and some speak a language badly or not at all. `VoicePicker` with `useBrowserVoices` lets people choose. For the same voice everywhere, record the text or make the sound on your server.",
    },
  ],
  signature: "useSpeech(options?: UseSpeechOptions): UseSpeechReturn",
  parameters: {
    "options.lang": options.lang,
    "options.voice": options.voice,
    "options.rate": options.rate,
    "options.onEnd": options.onEnd,
  },
  returns: {
    type: "UseSpeechReturn",
    description: "How it is, and what you can do. The functions stay the same.",
    rows: {
      status: {
        type: '"idle" | "speaking" | "paused" | "unavailable" | "failed"',
        description: '"unavailable" in a browser that can\'t speak, and "idle" on a server.',
      },
      word: {
        type: "{ start: number; end: number } | null",
        description:
          "Where the word that is spoken stands in the text. null with a voice that doesn't tell.",
      },
      speak: {
        type: "(text: string) => void",
        description: "Reads a text aloud, and ends what is spoken now. An empty text only ends it.",
      },
      pause: { type: "() => void", description: "Rests." },
      resume: {
        type: "() => void",
        description: "Goes on. On Android it begins the last sentences again.",
      },
      stop: { type: "() => void", description: "Ends it, without `onEnd`." },
    },
  },
  accessibility:
    "It doesn't take the place of a screen reader, whose users would hear both at once: never begin by yourself, and keep a way to stop in reach. Mark the word with more than a colour.",
} as const satisfies Item;
