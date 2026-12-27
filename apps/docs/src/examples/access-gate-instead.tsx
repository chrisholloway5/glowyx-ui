"use client";

import { AccessGate, AccessProvider } from "glowyx-ui";

export default function AccessGateInstead() {
  return (
    <AccessProvider check={() => "Salaries are for the people who run payroll"}>
      <AccessGate
        can="salary.see"
        refused="replace"
        onAsk={() => new Promise((done) => setTimeout(done, 800))}
      >
        <p>Salaries of your team</p>
      </AccessGate>
    </AccessProvider>
  );
}
