import { type UseInViewOptions, useInView } from "glowyx-ui";
import { type CSSProperties, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const area: CSSProperties = { width: 200, height: 100, overflow: "auto" };

/** A box of 200 by 100 px with an element in it, 150 px down. `calls` counts what it was told. */
function Watched({
  name,
  height,
  width,
  ...options
}: UseInViewOptions & { name: string; height: number; width?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [calls, setCalls] = useState("");
  const inView = useInView(ref, {
    ...options,
    root,
    onInViewChange: (inView, entry) =>
      setCalls(`${calls} ${inView}${entry?.target === ref.current ? "" : "?"}`),
  });
  return (
    <>
      <div ref={root} data-testid={name} style={area}>
        <div style={{ height: 150 }} />
        <div ref={ref} style={{ height, width }} />
        <div style={{ height: 150 }} />
      </div>
      <output data-testid={`${name}-says`}>{String(inView)}</output>
      <output data-testid={`${name}-calls`}>{calls}</output>
    </>
  );
}

/** As a page that shows a skeleton until its data is there. */
function LateSection() {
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

export function Boxes() {
  return (
    <>
      <LateSection />
      <Watched name="any" height={40} />
      <Watched name="near" height={40} rootMargin="30px 0px" />
      <Watched name="half" height={40} amount={0.5} />
      <Watched name="whole" height={40} amount={1} />
      <Watched name="tall" height={5000} amount={0.5} />
      <Watched name="wide" height={40} width={1000} amount={1} />
      <Watched name="once" height={40} once />
      <Watched name="end" height={0} amount={1} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Boxes />);
