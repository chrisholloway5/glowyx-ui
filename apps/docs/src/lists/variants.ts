// Written by `npm run sync` from the pieces' own files. Don't edit it.

import type { ComponentType } from "react";

export const drawings = {
  button: () => import("../variants/button.tsx"),
  "line-chart": () => import("../variants/line-chart.tsx"),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType<never> }>>>;
