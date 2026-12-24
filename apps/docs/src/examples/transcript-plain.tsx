import { Transcript } from "glowyx-ui";

const cues = [
  { id: "1", start: 0, end: 5, text: "Put the kettle on before you begin," },
  { id: "2", start: 5, end: 9, text: "because the glue has to be warm." },
  { id: "3", start: 9, end: 15, text: "Then lay the planks side by side, with the grain" },
  { id: "4", start: 15, end: 19, text: "running the same way in all of them." },
  { id: "5", start: 23, end: 28, text: "Now comes the part that everybody rushes." },
  {
    id: "6",
    start: 28,
    end: 34,
    text: "Brush the glue on thinly, wait until it no longer shines,",
  },
  { id: "7", start: 34, end: 38, text: "and only then press the boards together." },
];

export default function TranscriptPlain() {
  return (
    <Transcript
      cues={cues}
      grouping="paragraph"
      variant="plain"
      showTimes={false}
      className="max-w-prose text-base"
    />
  );
}
