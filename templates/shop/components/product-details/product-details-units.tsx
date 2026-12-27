"use client";

import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { createContext, type ReactNode, useContext, useState } from "react";

type System = "metric" | "imperial";

const UnitsContext = createContext<readonly [System, (system: System) => void]>([
  "metric",
  () => {},
]);

/** Holds the system of measures for all that stands in it. */
export function Units({ initial, children }: { initial: System; children: ReactNode }) {
  return <UnitsContext.Provider value={useState(initial)}>{children}</UnitsContext.Provider>;
}

/** Nothing without a script: the measures then stay in the system that they begin with. */
export function UnitSwitch({
  label,
  metric,
  imperial,
}: {
  label: string;
  metric: string;
  imperial: string;
}) {
  const [system, setSystem] = useContext(UnitsContext);
  return (
    <SegmentedControl<System>
      aria-label={label}
      size="sm"
      value={system}
      onValueChange={setSystem}
      className="noscript:hidden"
    >
      <SegmentedControlItem value="metric">{metric}</SegmentedControlItem>
      <SegmentedControlItem value="imperial">{imperial}</SegmentedControlItem>
    </SegmentedControl>
  );
}

/** A piece of its own, so that "104 cm" keeps its order in a page that runs from right to left. */
export function Measure(measures: { metric: string; imperial: string }) {
  return <bdi>{measures[useContext(UnitsContext)[0]]}</bdi>;
}
