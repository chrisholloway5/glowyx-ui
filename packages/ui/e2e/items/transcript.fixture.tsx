// A transcript higher than its box, on a page higher than the window.
import { createMediaStore, type MediaStore, Transcript, TranscriptSearch } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cues = Array.from({ length: 300 }, (_, i) => ({
  id: String(i),
  start: i * 2,
  end: i * 2 + 2,
  text: i === 250 ? "The lighthouse was dark." : `This is what was said in line ${i}.`,
}));

/** Stands where the test puts it, without a file. */
const store: MediaStore = createMediaStore();
let state = store.getState();
const listeners = new Set<() => void>();
const goTo = (time: number) => {
  state = { ...state, time };
  for (const listener of [...listeners]) listener();
};
const player: MediaStore = {
  ...store,
  getState: () => state,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  actions: { ...store.actions, seek: goTo },
};
Object.assign(window, { goTo });

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(
  <div style={{ paddingTop: 500, paddingBottom: 1500, width: 400 }}>
    <Transcript cues={cues} store={player} maxHeight={240} actions={<TranscriptSearch />} />
  </div>,
);
