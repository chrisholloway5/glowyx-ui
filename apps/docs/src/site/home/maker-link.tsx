"use client";

import type { ReactNode } from "react";
import { toQuery } from "../../theme/settings";
import { TextLink } from "../prose";
import { useHomeSettings } from "./home-theme";

/** A link to the theme maker that takes the colour, the corners and the start along. */
export function MakerLink({ children }: { children: ReactNode }) {
  const settings = useHomeSettings();
  return (
    <TextLink
      href={`/theme/${toQuery(settings)}`}
      className="font-medium decoration-1 hover:decoration-2"
    >
      {children}
    </TextLink>
  );
}
