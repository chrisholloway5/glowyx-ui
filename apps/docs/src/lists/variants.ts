// Written by `npm run sync` from the pieces' own files. Don't edit it.

import type { ComponentType } from "react";

/** What draws one combination of a piece's variants, for each piece that has some. */
export const drawings = {
  accordion: () => import("../variants/accordion.tsx"),
  alert: () => import("../variants/alert.tsx"),
  avatar: () => import("../variants/avatar.tsx"),
  badge: () => import("../variants/badge.tsx"),
  "bar-chart": () => import("../variants/bar-chart.tsx"),
  button: () => import("../variants/button.tsx"),
  checkbox: () => import("../variants/checkbox.tsx"),
  collapsible: () => import("../variants/collapsible.tsx"),
  combobox: () => import("../variants/combobox.tsx"),
  "donut-chart": () => import("../variants/donut-chart.tsx"),
  field: () => import("../variants/field.tsx"),
  input: () => import("../variants/input.tsx"),
  "line-chart": () => import("../variants/line-chart.tsx"),
  "number-field": () => import("../variants/number-field.tsx"),
  pagination: () => import("../variants/pagination.tsx"),
  progress: () => import("../variants/progress.tsx"),
  "radio-group": () => import("../variants/radio-group.tsx"),
  select: () => import("../variants/select.tsx"),
  separator: () => import("../variants/separator.tsx"),
  slider: () => import("../variants/slider.tsx"),
  sparkline: () => import("../variants/sparkline.tsx"),
  switch: () => import("../variants/switch.tsx"),
  tabs: () => import("../variants/tabs.tsx"),
  textarea: () => import("../variants/textarea.tsx"),
  toggle: () => import("../variants/toggle.tsx"),
  "toggle-group": () => import("../variants/toggle-group.tsx"),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType<never> }>>>;
