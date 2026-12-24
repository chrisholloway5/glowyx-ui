import { useInView } from "glowyx-ui";
import { useRef, useState } from "react";

/** As a page that shows a skeleton until its data is there. */
export function LateSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setLoaded(!loaded)}>
        Load
      </button>
      <output data-testid="late">{String(inView)}</output>
      {loaded ? <section ref={ref}>Here it is</section> : <p>Loading</p>}
    </>
  );
}
