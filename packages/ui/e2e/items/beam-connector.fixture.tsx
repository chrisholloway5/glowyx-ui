import { BeamConnector, BeamConnectorLine, BeamConnectorNode } from "glowyx-ui";
import { useState } from "react";

const box = { border: "1px solid var(--border)", background: "var(--card)", padding: 12 };

export function Tools() {
  const [paused, setPaused] = useState(false);
  const [wide, setWide] = useState(false);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <button type="button" onClick={() => setWide(!wide)}>
        Grow
      </button>
      <BeamConnector
        label="Tools"
        paused={paused}
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 60,
          border: "4px solid var(--border)",
          padding: 20,
        }}
      >
        <BeamConnectorNode id="mail" style={{ ...box, width: wide ? 220 : 90 }}>
          Mail
        </BeamConnectorNode>
        <BeamConnectorNode id="hub" style={box} render={<a href="#hub">Hub</a>} />
        <BeamConnectorNode id="files" style={{ ...box, marginTop: 80 }}>
          <style>{".sheet { color: inherit }"}</style>
          Files
        </BeamConnectorNode>
        <BeamConnectorLine from="mail" to="hub" shape="straight" />
        <BeamConnectorLine from="files" to="hub" arrow="end" dashed shape="step" />
      </BeamConnector>
    </main>
  );
}
