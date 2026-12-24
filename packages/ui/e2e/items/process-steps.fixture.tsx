import {
  ProcessStep,
  ProcessStepContent,
  ProcessStepMeta,
  ProcessSteps,
  ProcessStepTitle,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Ordered", "Packed", "On its way", "At your door"];

function Order() {
  return (
    <ProcessSteps orientation="horizontal" label="Your order">
      {names.map((name, i) => (
        <ProcessStep key={name} status={i < 2 ? "done" : i === 2 ? "running" : "pending"}>
          <ProcessStepTitle>{name}</ProcessStepTitle>
          <ProcessStepMeta>Monday</ProcessStepMeta>
        </ProcessStep>
      ))}
    </ProcessSteps>
  );
}

function Deploy() {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <>
      <ProcessSteps label="Deploy">
        <ProcessStep status={hasFailed ? "error" : "running"}>
          <ProcessStepTitle>Build</ProcessStepTitle>
          <ProcessStepContent>
            <p>The log of the build</p>
          </ProcessStepContent>
        </ProcessStep>
        <ProcessStep>
          <ProcessStepTitle>Publish</ProcessStepTitle>
        </ProcessStep>
      </ProcessSteps>
      <button type="button" onClick={() => setHasFailed(true)}>
        Let it fail
      </button>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <div id="order">
      <Order />
    </div>
    <Deploy />
  </>,
);
