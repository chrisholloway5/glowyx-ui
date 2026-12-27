"use client";

import { DecisionBox } from "glowyx-ui";

export default function DecisionBoxBasic() {
  return (
    <DecisionBox
      className="max-w-md"
      subject="the holiday of Ana"
      onDecide={() => new Promise((done) => setTimeout(done, 800))}
    />
  );
}
