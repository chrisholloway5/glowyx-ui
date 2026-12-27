import { IntervalTimer, type IntervalTimerProps } from "glowyx-ui";
import { useState } from "react";

const phases = [
  { id: "work", label: "Work", seconds: 40, tone: "brand" },
  { id: "rest", label: "Rest", seconds: 20 },
] as const;

const Made = ({ width = 384, ...props }: Partial<IntervalTimerProps> & { width?: number }) => (
  <div style={{ width }}>
    <IntervalTimer aria-label="Intervals" locale="en-GB" phases={phases} rounds={2} {...props} />
  </div>
);

export const Basic = () => <Made />;

export function Short() {
  const [seen, setSeen] = useState<string[]>([]);
  return (
    <>
      <Made
        countIn={0}
        rounds={1}
        phases={[
          { id: "a", label: "On", seconds: 2 },
          { id: "b", label: "Off", seconds: 1 },
        ]}
        onPhaseChange={(phase) => setSeen([...seen, phase?.id ?? "ready"])}
        onEnd={() => setSeen([...seen, "end"])}
      />
      <output>{seen.join(" ")}</output>
    </>
  );
}

export const Narrow = () => (
  <Made
    width={220}
    rounds={30}
    phases={[
      { id: "a", label: "Donaudampfschifffahrtsgesellschaft", seconds: 700 },
      { id: "b", label: "Rest", seconds: 20 },
    ]}
    defaultState={{ startedAt: null, elapsed: 6 }}
  />
);

export const Full = () => (
  <div style={{ width: 640, height: 300, overflow: "auto" }}>
    <Made width={640} size="full" />
  </div>
);
