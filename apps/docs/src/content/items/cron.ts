import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "cron",
  title: "Cron",
  description: "Checks a cron schedule, says it in words and lists its next runs in a time zone.",
  exports: [
    "CronSchedule",
    "CronPart",
    "ParsedCron",
    "CronLabels",
    "CronSentenceParts",
    "DescribeCronOptions",
    "NextCronRunsOptions",
    "parseCron",
    "formatCron",
    "describeCron",
    "nextCronRuns",
  ],
  size: {
    limit: 3500,
    why: "It reads a schedule, writes it, says it in words and finds its next runs, also where the clocks change.",
  },
} as const satisfies Item;
