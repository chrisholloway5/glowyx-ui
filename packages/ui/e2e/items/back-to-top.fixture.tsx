import { BackToTop } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <main>
        <a href="#first">First link</a>
        <div style={{ height: 9000 }} />
        <a href="#last">Last link</a>
        <BackToTop />
      </main>
      <footer data-testid="footer" style={{ height: 300 }}>
        <a href="#foot">Foot</a>
      </footer>
    </>,
  );
}
