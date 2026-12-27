import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "error-report",
  title: "Error Report",
  description: "Writes what was thrown as plain text, without what is private.",
  exports: ["ErrorReportLabels", "ErrorReportOptions", "errorReport", "hideSecrets"],
} as const satisfies Item;
