"use client";

import { Button, ModelMark, ResponseComparison, ResponseComparisonItem } from "glowyx-ui";
import { useState } from "react";

const answers = [
  {
    model: "Atlas Mini",
    meta: "0.8 s",
    text: "Dear Mr Okafor, the parcel with your lamp left us on Monday, and it is still on its way. I have asked the carrier where it is and will write to you tomorrow before noon, with a date or with your money back.",
  },
  {
    model: "Nova 3",
    meta: "3.1 s",
    text: "Hello Mr Okafor, we are sorry to hear that your order has not arrived. Delays can happen for many reasons. Please allow a few more days, and contact us again if there is no change.",
  },
];

export default function ResponseComparisonBlind() {
  const [choice, setChoice] = useState<string | null>(null);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-3">
      <ResponseComparison blind value={choice} onValueChange={setChoice}>
        {answers.map(({ model, meta, text }) => (
          <ResponseComparisonItem
            key={model}
            value={model}
            label={model}
            mark={<ModelMark name={model} size="sm" />}
            meta={meta}
          >
            {text}
          </ResponseComparisonItem>
        ))}
      </ResponseComparison>
      <Button variant="ghost" size="sm" disabled={choice === null} onClick={() => setChoice(null)}>
        Begin again
      </Button>
    </div>
  );
}
