import { getInputKind, useInputKind } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const kind = useInputKind();
  const [asked, setAsked] = useState("");
  return (
    <>
      <output data-testid="kind">{kind ?? "nothing"}</output>
      <output data-testid="asked">{asked}</output>
      <button type="button" onClick={() => setAsked(getInputKind() ?? "nothing")}>
        Press
      </button>
      <label>
        <input type="checkbox" /> Agree
      </label>
      <input aria-label="Name" />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
