import { BackToTop } from "glowyx-ui";
import { createRoot } from "react-dom/client";

// Every link has a tabIndex, because Safari's Tab leaves out those without one.
const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <main>
        <a tabIndex={0} href="#first">
          First link
        </a>
        <div style={{ height: 9000 }} />
        <a tabIndex={0} href="#last">
          Last link
        </a>
        <BackToTop />
      </main>
      <footer data-testid="footer" style={{ height: 300 }}>
        <a tabIndex={0} href="#foot">
          Foot
        </a>
      </footer>
    </>,
  );
}
