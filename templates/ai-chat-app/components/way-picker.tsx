"use client";

import { ModelPicker } from "glowyx-ui";
import { Lightbulb, Zap } from "lucide-react";
import { isWay, ways } from "@/content/ways";
import { set, useSettings } from "@/lib/settings";

const marks = { quick: <Zap />, thorough: <Lightbulb /> };
const models = ways.map((way) => ({ ...way, mark: marks[way.id] }));

/** How the next question is answered. For the models of a provider it can have groups, prices and a search as well. */
export function WayPicker({ disabled }: { disabled: boolean }) {
  const { way } = useSettings();
  return (
    <ModelPicker
      models={models}
      value={way}
      onValueChange={(id) => isWay(id) && set({ way: id })}
      disabled={disabled}
      labels={{
        title: "How to answer",
        trigger: (name) => `How to answer: ${name}`,
        placeholder: "How to answer",
      }}
    />
  );
}
