import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";
import { site } from "./site";

/**
 * The logo in the header and in the footer. An `img` with the name as its `alt` does as well. A long name, or
 * one in large letters, takes a second line: here it is never cut off.
 */
export const brand: ReactNode = (
  <SampleLogo
    name={site.name}
    mark={12}
    className="[&_[data-slot=sample-logo-name]]:whitespace-normal [&_[data-slot=sample-logo-name]]:wrap-anywhere"
  />
);
