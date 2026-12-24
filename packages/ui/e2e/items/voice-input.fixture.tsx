import {
  PromptInput,
  PromptInputTextarea,
  PromptInputToolbar,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
  type VoiceInputState,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [state, setState] = useState<VoiceInputState>("idle");
  const [ended, setEnded] = useState("");
  const to = (next: VoiceInputState, how = "") => {
    setState(next);
    setEnded(how);
  };
  const voice = {
    state,
    onStart: () => to("recording"),
    onStop: () => to("idle", "kept"),
    onCancel: () => to("idle", "thrown away"),
  };
  return (
    <main style={{ maxWidth: 480, padding: 40 }}>
      <PromptInput defaultValue="Dear Ada, goodbye">
        <VoiceInput {...voice}>
          <VoiceInputBar>
            <PromptInputTextarea />
          </VoiceInputBar>
          <PromptInputToolbar>
            <VoiceInputButton />
          </PromptInputToolbar>
        </VoiceInput>
      </PromptInput>
      {/* Here the bar takes room when it comes, and pushes the button down. */}
      <VoiceInput {...voice} labels={{ start: "Talk", stop: "Stop talking" }}>
        <VoiceInputBar />
        <VoiceInputButton mode="hold" />
      </VoiceInput>
      <output>{ended}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
