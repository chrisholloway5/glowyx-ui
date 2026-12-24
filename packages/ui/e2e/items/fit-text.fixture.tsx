// Texts that fill their place, in an app without Tailwind, for fit-text.spec.ts.
import { FitText } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "A title of many words that has to wrap because nobody could read it on one line";

function Page() {
  return (
    <main style={{ width: "min(600px, 90vw)", fontSize: 20 }}>
      <FitText data-testid="line">Garden Fair</FitText>
      <p data-testid="below">Below it.</p>
      <FitText data-testid="long" min={24}>
        {long}
      </FitText>
      <FitText data-testid="poster" eachLine>
        {"Harbour\nnight swim"}
      </FitText>
      <FitText data-testid="most" max={40}>
        Go
      </FitText>
      <div style={{ width: 200 }}>
        <FitText data-testid="shrunk" grow={false}>
          Maximiliane Oberhuber
        </FitText>
        <FitText data-testid="kept" grow={false}>
          Jo Li
        </FitText>
      </div>
      <div style={{ width: 200, height: 100 }}>
        <FitText data-testid="number" by="box">
          61,408
        </FitText>
      </div>
      <div style={{ width: 300, height: 120 }}>
        <FitText data-testid="box" by="box">
          Platform 3 in twelve minutes
        </FitText>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
