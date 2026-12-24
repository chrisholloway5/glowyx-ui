import { PageDots, useAutoAdvance } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Timed() {
  const region = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const { progress } = useAutoAdvance({ ref: region, count: 3, value: at, onValueChange: setAt });
  return (
    <section ref={region}>
      <PageDots
        data-testid="timed"
        label="Timed"
        variant="line"
        count={3}
        value={at}
        onValueChange={setAt}
        panelId={(index) => `timed-${index}`}
        progress={progress}
      />
    </section>
  );
}

function Scene() {
  const [at, setAt] = useState(0);
  const [tab, setTab] = useState(0);
  return (
    <main style={{ padding: 16 }}>
      <PageDots data-testid="many" count={20} value={at} onValueChange={setAt} />
      <PageDots
        data-testid="tabs"
        label="Tabs"
        variant="pill"
        count={20}
        value={tab}
        onValueChange={setTab}
        panelId={(index) => `panel-${index}`}
      />
      <Timed />
      <button type="button">After</button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
