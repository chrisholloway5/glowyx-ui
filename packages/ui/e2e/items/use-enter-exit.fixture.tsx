// One hint that fades by a transition and one by keyframes, both slow enough to look at.
import { useEnterExit } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Hint({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const { mounted, motionProps } = useEnterExit(open, ref, { onExited: () => setGone(gone + 1) });
  return (
    <section>
      <button type="button" onClick={() => setOpen(!open)}>
        {name}
      </button>
      <output data-testid={`${name}-gone`}>{gone}</output>
      {mounted && (
        <div ref={ref} {...motionProps} className={name} data-testid={name}>
          <button type="button">Inside {name}</button>
        </div>
      )}
    </section>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(
  <>
    <Hint name="fade" />
    <Hint name="frames" />
  </>,
);
