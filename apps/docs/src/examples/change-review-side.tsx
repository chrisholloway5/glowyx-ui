import { ChangeReview, ChangeReviewBar, ChangeReviewText } from "glowyx-ui";

const before = `The kitchen is open from 7:00 until 22:00.

Wash up what you have used straight away. There are fifteen of us, and two sinks.

Food without a name on it is thrown away on Mondays.`;
const after = `The kitchen is open from 6:30 until 23:00.

Wash up what you have used straight away. There are twenty of us, and two sinks.

Put your name and the date on your food. What has no name on it is thrown away on Mondays.`;

export default function ChangeReviewSide() {
  return (
    <ChangeReview before={before} after={after} defaultView="side" size="sm">
      <ChangeReviewText />
      <ChangeReviewBar views={["inline", "side", "result"]} />
    </ChangeReview>
  );
}
