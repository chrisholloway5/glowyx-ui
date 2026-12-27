"use client";

import { AccessExplainer } from "glowyx-ui";

export default function AccessExplainerAsk() {
  return (
    <AccessExplainer
      person={{ id: "sam", name: "Sam Ortiz" }}
      thing={{ id: "f81", name: "a folder you can't see" }}
      right="open"
      result="denied"
      steps={[
        {
          id: "none",
          text: "No group of yours has a right on it",
          source: { kind: "above", label: "Company folders" },
          effect: "deny",
          decides: true,
        },
      ]}
      onAsk={() => new Promise((done) => setTimeout(done, 800))}
    />
  );
}
