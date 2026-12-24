import { VoiceOrb } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ padding: 60 }}>
      <VoiceOrb label="Quiet" state="speaking" level={0} size="lg" />
      <VoiceOrb label="Loud" state="speaking" level={1} size="lg" />
      <VoiceOrb label="Points" state="thinking" variant="dots" />
      <VoiceOrb label="Muted" state="muted" />
      <VoiceOrb aria-label="Interrupt" state="speaking" render={<button type="button" />} />
      <div style={{ height: 3000 }} />
      <VoiceOrb label="Far below" state="thinking" />
    </div>,
  );
