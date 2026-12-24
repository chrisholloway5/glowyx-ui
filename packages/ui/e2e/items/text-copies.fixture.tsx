import { createRoot } from "react-dom/client";
import { textCopies } from "../../src/lib/text-copies.js";

const text = "Night train";

function App() {
  return (
    <h1 style={{ position: "relative" }}>
      {textCopies({
        text,
        piece: "wave",
        ltr: true,
        children: text.split(" ").flatMap((word, i) => [
          i > 0 && " ",
          <span key={word} style={{ display: "inline-block" }}>
            {word}
          </span>,
        ]),
      })}
    </h1>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
