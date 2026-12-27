import { ChangeReview, ChangeReviewBar, type ChangeReviewProps, ChangeReviewText } from "glowyx-ui";
import { useState } from "react";

const font = { fontFamily: "Arial, sans-serif", padding: 40, boxSizing: "content-box" } as const;

const before =
  "The gate is going to be locked from the first of November. If you need a key, please get in touch with Marta before the end of October.";
const after =
  "The gate will be locked from 1 November. If you need a key, please tell Marta before the end of October.";

/** A review that writes below it which text it has handed on. */
function Review(props: Partial<ChangeReviewProps>) {
  const [text, setText] = useState("");
  return (
    <>
      <ChangeReview before={before} after={after} onFinish={setText} {...props} />
      <output data-testid="text">{text}</output>
      <button type="button">After</button>
    </>
  );
}

export const Short = () => (
  <div style={{ ...font, width: 480 }}>
    <Review />
  </div>
);

const lines = (word: string, other: string) =>
  Array.from(
    { length: 60 },
    (_, at) => `Line ${at + 1}. The boat to the island leaves at ${at % 10 === 9 ? other : word}.`,
  ).join("\n\n");
export const Long = () => (
  <div style={{ ...font, width: 480 }}>
    <Review before={lines("nine", "eight")} after={lines("nine", "ten")} />
  </div>
);

export const Narrow = () => (
  <div style={{ ...font, width: 220, padding: 10 }}>
    <Review
      before="Bring your Donaudampfschifffahrtsgesellschaftskapitänsmütze."
      after="Bring your Donaudampfschifffahrtselektrizitätenhauptbetriebswerk along."
    />
  </div>
);

export const Arabic = () => (
  <div style={{ ...font, width: 480 }}>
    <Review
      before="يغادر القارب في الساعة التاسعة من الميناء القديم."
      after="يغادر القارب في الساعة العاشرة من الميناء القديم."
      locale="ar"
    />
  </div>
);

const paragraphs = {
  before: "The kitchen is open until ten.\n\nThere are fifteen of us, and two sinks.\n\nGoodbye.",
  after: "The kitchen is open until nine.\n\nThere are twenty of us, and two sinks.\n\nGoodbye.",
};
export const Side = ({ width = 800 }) => (
  <div style={{ ...font, width }}>
    <ChangeReview {...paragraphs} defaultView="side">
      <ChangeReviewText data-testid="words" />
      <ChangeReviewBar views={["inline", "side", "result"]} />
    </ChangeReview>
  </div>
);
export const SideInLittleRoom = () => <Side width={400} />;

const bridge =
  "The bridge was opened in 1931. Around 9,400 cars cross it every day, and nobody pays for it. From here one can see the whole valley, and on a clear day the sea. It stands 50 metres above the rivver.";
/** The reason of the last change has no room below it. */
export const Reasons = () => (
  <div style={{ ...font, width: 300 }}>
    <Review
      before={bridge}
      changes={[
        { id: "a", start: bridge.indexOf("1931"), before: "1931", after: "1932" },
        {
          id: "b",
          start: bridge.indexOf("rivver"),
          before: "rivver",
          after: "river",
          note: "One v is enough. The word comes from the Latin for the bank of a river, and has had a single v ever since.",
        },
      ]}
    />
  </div>
);
