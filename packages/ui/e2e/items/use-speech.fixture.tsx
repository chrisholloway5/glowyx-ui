import { useSpeech } from "glowyx-ui";
import { useState } from "react";

const text = "One two three. ".repeat(20);

/** Two that share the voice of the page, and one that speaks without the hook. */
export function Page() {
  return (
    <>
      <Reader name="First" />
      <Reader name="Second" />
      <button
        type="button"
        onClick={() => {
          speechSynthesis.cancel();
          speechSynthesis.speak(new SpeechSynthesisUtterance("A sample of this voice."));
        }}
      >
        Sample
      </button>
    </>
  );
}

function Reader({ name }: { name: string }) {
  const [ends, setEnds] = useState(0);
  const { status, word, speak, pause, resume, stop } = useSpeech({
    rate: 5,
    onEnd: () => setEnds((ends) => ends + 1),
  });
  return (
    <fieldset aria-label={name}>
      <button type="button" onClick={() => speak(text)}>
        Long
      </button>
      <button type="button" onClick={() => speak("One two.")}>
        Short
      </button>
      <button type="button" onClick={pause}>
        Pause
      </button>
      <button type="button" onClick={resume}>
        Go on
      </button>
      <button type="button" onClick={stop}>
        Stop
      </button>
      <output>{`${status}, ended ${ends}`}</output>
      <mark>{word && text.slice(word.start, word.end)}</mark>
    </fieldset>
  );
}
