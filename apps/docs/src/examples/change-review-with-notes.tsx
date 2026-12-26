import { ChangeReview } from "glowyx-ui";

const before =
  "The bridge was build in 1932. It is 480 metres long, and it's arch stands 50 metres above the river. Around 12,000 cars cross it on a normal day.";

const place = (part: string) => ({ before: part, start: before.indexOf(part) });
const changes = [
  { id: "tense", ...place("build"), after: "built", note: "The past of build is built." },
  {
    id: "its",
    ...place("it's"),
    after: "its",
    note: "Without an apostrophe it means “of it”. With one it is short for “it is”.",
  },
  {
    id: "cars",
    ...place("12,000 cars"),
    after: "9,400 cars",
    note: "The city counted 9,400 in 2025. The larger number is from before the second bridge.",
  },
];

export default function ChangeReviewWithNotes() {
  return <ChangeReview before={before} changes={changes} className="max-w-prose" />;
}
