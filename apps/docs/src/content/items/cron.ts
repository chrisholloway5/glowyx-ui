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
} as const satisfies Item;
