import { Orbit, OrbitItem, type OrbitProps, OrbitRing, type OrbitRingProps } from "glowyx-ui";
import { useState } from "react";

const names = ["Halden", "Fernmoor", "Quillet", "Ostrava"];

function Page({
  ring = {},
  size = 300,
  ...props
}: OrbitProps & { ring?: OrbitRingProps; size?: number }) {
  const [paused, setPaused] = useState(false);
  const [more, setMore] = useState(false);
  const [fast, setFast] = useState(false);
  const [turned, setTurned] = useState(false);
  const [deep, setDeep] = useState(props.depth ?? false);
  return (
    <main>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <button type="button" onClick={() => setMore(!more)}>
        {more ? "Fewer" : "More"}
      </button>
      <button type="button" onClick={() => setTurned(!turned)}>
        Turn round
      </button>
      <button type="button" onClick={() => setDeep(!deep)}>
        {deep ? "Flat" : "Deep"}
      </button>
      <button type="button" onClick={() => setFast(!fast)}>
        {fast ? "Slower" : "Faster"}
      </button>
      <div style={{ width: size, maxWidth: "100%" }}>
        <Orbit {...props} depth={deep} speed={fast ? 3 : 1} paused={paused}>
          <p style={{ margin: 0, color: "var(--muted-foreground)" }}>Glowyx</p>
          <OrbitRing aria-label="Teams" {...ring} reverse={turned !== (ring.reverse ?? false)}>
            {(more ? [...names, "Pikework"] : names).map((name) => (
              <OrbitItem key={name} render={<button type="button" />}>
                {name.slice(0, 2)}
              </OrbitItem>
            ))}
          </OrbitRing>
        </Orbit>
      </div>
    </main>
  );
}

export const Round = () => <Page />;
export const Fan = () => <Page ring={{ start: -90, arc: 180 }} />;
export const Deep = () => <Page depth ring={{ reverse: true }} />;
export const Wide = () => <Page size={900} ring={{ itemSize: 200 }} />;
