import { ChangeReview } from "glowyx-ui";

const before = `Dear Ms Okafor,

I am writing to complain about the heating in flat 12. It has been broken for two weeks and nobody has come. This is unacceptable. The windows are fine.

Tom Reed`;
const after = `Dear Ms Okafor,

I am writing about the heating in flat 12. It hasn't worked for two weeks, and I don't know when somebody will come. Could you give me a date this week? The windows are fine.

Kind regards,
Tom Reed`;

export default function ChangeReviewBySentence() {
  return (
    <ChangeReview
      before={before}
      after={after}
      granularity="sentence"
      size="sm"
      className="max-w-prose"
    />
  );
}
