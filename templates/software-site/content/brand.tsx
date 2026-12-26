import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";
import { site } from "./site";

/** The logo in the header and in the footer. An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name={site.name} mark={12} />;
