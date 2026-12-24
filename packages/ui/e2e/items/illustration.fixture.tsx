import { Illustration } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const shapes = (
  <>
    <path data-draw="" pathLength={1} d="M60 60h80" />
    <circle data-pop="" cx="140" cy="100" r="16" fill="var(--glowyx-art-accent)" stroke="none" />
    <path data-detail="" d="M20 20h8" />
  </>
);

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <div style={{ width: 80 }}>
        <Illustration data-testid="narrow" size="lg">
          {shapes}
        </Illustration>
      </div>
      <Illustration data-testid="small" size="sm">
        {shapes}
      </Illustration>
      <Illustration data-testid="moving" animated>
        {shapes}
      </Illustration>
    </div>,
  );
}
