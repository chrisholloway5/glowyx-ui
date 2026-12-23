import { Aurora, GradientText, useInView } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

/** As a page that shows a skeleton until its data is there. */
function LateSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setLoaded(!loaded)}>
        Load
      </button>
      <output data-testid="late">{String(inView)}</output>
      {loaded ? <section ref={ref}>Here it is</section> : <p>Loading</p>}
    </>
  );
}

function App() {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ paddingTop: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        Pause
      </button>
      {/* The parent as Aurora's page shows it, without Tailwind. */}
      <section
        data-testid="hero"
        style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}
      >
        <Aurora data-testid="aurora" paused={paused} />
        <h1>
          Build something{" "}
          <GradientText data-testid="gradient" duration={8} paused={paused}>
            brilliant
          </GradientText>
        </h1>
      </section>
      <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>
        <Aurora data-testid="still" speed={0} />
        <p>Still light</p>
      </section>
      <LateSection />
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("No #root in the page");
createRoot(root).render(<App />);
