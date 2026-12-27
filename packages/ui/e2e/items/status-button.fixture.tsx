import { StatusButton, type StatusButtonStatus } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const statuses = ["idle", "pending", "success", "error"] as const;

function Page() {
  const [status, setStatus] = useState<StatusButtonStatus>("idle");
  const [sent, setSent] = useState(0);
  return (
    <>
      <div id="row" style={{ display: "flex", gap: 40, width: "max-content" }}>
        <StatusButton
          status={status}
          resetAfter={Number.POSITIVE_INFINITY}
          delay={0}
          minimum={0}
          pendingLabel="Saving"
          successLabel="Saved"
          errorLabel="Not saved, try again"
        >
          Save
        </StatusButton>
        <i id="next">next</i>
      </div>
      {statuses.map((one) => (
        <button key={one} type="button" onClick={() => setStatus(one)}>
          {one}
        </button>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent((times) => times + 1);
        }}
      >
        <input aria-label="Town" />
        <StatusButton type="submit" status={sent ? "pending" : "idle"} pendingLabel="Sending">
          Send
        </StatusButton>
        <output>{sent}</output>
      </form>
      <div style={{ width: 160 }}>
        <StatusButton errorLabel="That could not be delivered to anybody">Deliver</StatusButton>
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
