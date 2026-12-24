import { ResultMark } from "glowyx-ui";
import { useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

function Counted({ id, className }: { id: string; className?: string }) {
  const [drawn, setDrawn] = useState(0);
  const [result, setResult] = useState<"error" | "success">("error");
  return (
    <div data-testid={id}>
      <ResultMark
        result={result}
        className={className}
        onDrawn={() => setDrawn((times) => times + 1)}
      />
      <output>{drawn}</output>
      <button type="button" onClick={() => setResult("success")}>
        Try again
      </button>
    </div>
  );
}

function Scenes() {
  const [shown, setShown] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setShown(true)}>
        Show
      </button>
      {shown && (
        <>
          <Counted id="plain" />
          <Counted id="busy" className="busy" />
        </>
      )}
      <div data-testid="box" style={{ overflow: "auto", width: "7rem" }}>
        <ResultMark size="lg" variant="seal" style={{ display: "block" }} />
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scenes />);

/** As a server sends it, before the page's script. A press on "Take over" brings that. */
const late = document.createElement("div");
late.innerHTML = renderToString(<Counted id="late" />);
const takeOver = document.createElement("button");
takeOver.textContent = "Take over";
takeOver.onclick = () => hydrateRoot(late, <Counted id="late" />);
document.body.append(late, takeOver);
