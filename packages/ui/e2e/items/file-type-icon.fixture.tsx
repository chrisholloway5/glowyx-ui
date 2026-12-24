import { FileTypeIcon } from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** The widest endings that files have. */
const names = ["a.md", "a.mp4", "a.docx", "a.webm", "a.mpeg", "a.woff"];

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      {names.map((name) => (
        <span key={name}>
          <FileTypeIcon name={name} size="lg" />
          <FileTypeIcon name={name} size="lg" variant="tile" />
        </span>
      ))}
    </div>,
  );
}
