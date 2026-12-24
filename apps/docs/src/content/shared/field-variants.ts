import type { PropRow } from "../types.ts";

/** The row of `variant` of every control a person types or picks in. */
export const fieldVariantRow: PropRow = {
  type: '"outline" | "soft" | "plain"',
  default: '"outline"',
  description:
    'The look at rest: a border, a quiet fill with a line below, or neither until it has the focus. Use "plain" only where a label or a table\'s lines show where to type. A FieldVariantProvider sets it for every field inside.',
};
