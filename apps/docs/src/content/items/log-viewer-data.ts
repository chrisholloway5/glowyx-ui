import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-data",
  title: "Log Viewer Data",
  description: "Reads one line of a log, and holds the lines of a live one.",
  exports: [
    "LogEntry",
    "LogLevel",
    "UseLogBufferOptions",
    "UseLogBufferReturn",
    "parseLogLine",
    "useLogBuffer",
  ],
} as const satisfies Item;
