import { NextLink, PreviousLink, PreviousNext } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const Scene = () => (
  <>
    <PreviousNext shortcuts>
      <PreviousLink href="#before" title="Installation" />
      <NextLink href="#after" title="A title that is long enough to take more than one line here" />
    </PreviousNext>
    <PreviousNext label="Only one">
      <NextLink href="#alone" title="Routes" />
    </PreviousNext>
    <input aria-label="Name" defaultValue="Robin" />
  </>
);

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
