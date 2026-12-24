import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { useObjectUrl } from "../../src/hooks/use-object-url.js";

const picture = (colour: string) =>
  new File(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="${colour}"/></svg>`,
    ],
    `${colour}.svg`,
    { type: "image/svg+xml" },
  );

declare global {
  interface Window {
    /** What each picture said. */
    said: string[];
  }
}
window.said = [];

function Pictures() {
  const [file, setFile] = useState<File | null>(null);
  const url = useObjectUrl(file);
  return (
    <div>
      <button type="button" onClick={() => setFile(picture("red"))}>
        Red
      </button>
      <button type="button" onClick={() => setFile(picture("blue"))}>
        Blue
      </button>
      <button type="button" onClick={() => setFile(null)}>
        None
      </button>
      {file &&
        (url ? (
          <img
            src={url}
            alt={file.name}
            onLoad={() => window.said.push("loaded")}
            onError={() => window.said.push("broken")}
          />
        ) : (
          <p>Loading</p>
        ))}
    </div>
  );
}

function Download({ onDone }: { onDone: () => void }) {
  const [file] = useState(() => new Blob(["Oat milk"], { type: "text/plain" }));
  return (
    <a href={useObjectUrl(file)} download="list.txt" onClick={onDone}>
      Save
    </a>
  );
}

function App() {
  const [open, setOpen] = useState(true);
  return (
    <main>
      <Pictures />
      {open ? <Download onDone={() => setOpen(false)} /> : <p>Closed</p>}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
