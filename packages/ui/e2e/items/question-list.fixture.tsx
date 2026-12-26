import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { QuestionList } from "../../src/components/ui/question-list.js";
import type { Question } from "../../src/lib/question-list-text.js";

const questions: readonly Question[] = [
  {
    id: "delivery",
    question: "How long does delivery take?",
    answer: <p style={{ height: 900 }}>Two working days.</p>,
  },
  { id: "refunds", question: "How do refunds work?", answer: "Within a week, to the same card." },
  { id: "repairs", question: "Do you repair lids?", answer: "Yes. Send us a photo first." },
];

/** A header that sticks, and the list far below it. */
function Help({ children }: { children: ReactNode }) {
  return (
    <div style={{ "--glowyx-sticky-top": "60px" } as CSSProperties}>
      <header style={{ position: "sticky", top: 0, zIndex: 1, height: 60, background: "gold" }}>
        <a href="#refunds">Refunds</a> <a href="#terms">Terms</a>{" "}
        <button type="button" onClick={() => history.pushState(null, "", "#repairs")}>
          Repairs, by a router
        </button>{" "}
        <input aria-label="Name" />
      </header>
      <div style={{ height: 2000 }} />
      {children}
      <div style={{ height: 2000 }} />
      <h2 id="terms">The terms</h2>
      <div style={{ height: 2000 }} />
    </div>
  );
}

export function Page() {
  return (
    <Help>
      <QuestionList questions={questions} />
    </Help>
  );
}

/** One answer shows at a time, and a long one shows at first. */
export function OneAtATime() {
  return (
    <Help>
      <QuestionList questions={questions} multiple={false} defaultValue={["delivery"]} />
    </Help>
  );
}

/** An answer of every sort of text, as an app writes it. */
export function Text() {
  const answer = (
    <>
      <p>Send us both.</p>
      <p>In one parcel:</p>
      <ul>
        <li>The lid</li>
        <li>The receipt</li>
      </ul>
    </>
  );
  return (
    <QuestionList
      questions={[{ id: "returns", question: "How do I return a lid?", answer }]}
      defaultValue={["returns"]}
    />
  );
}

/** A list that no server has drawn. */
export function Late() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <Help>{ready && <QuestionList questions={questions} />}</Help>;
}

/** Words that no column is wide enough for, in a narrow one. */
export function Narrow() {
  const wide: readonly Question[] = [
    {
      id: "long",
      question: "Was kostet die Donaudampfschifffahrtsgesellschaftskapitänsmütze?",
      answer: "https://shop.example/rechtsschutzversicherungsgesellschaften/angestellte/2026",
      updated: "2026-03-14",
    },
    { id: "short", question: "Und ohne Schirm?", answer: "Weniger." },
  ];
  return (
    <div data-testid="narrow" style={{ width: 220 }}>
      <QuestionList questions={wide} layout="cards" defaultValue={["long"]} />
      <QuestionList
        questions={wide.map((each) => ({ ...each, id: `open-${each.id}` }))}
        layout="open"
        linkable
      />
    </div>
  );
}
