import type { UsageActions } from "./settings-usage";
import { type UsageMonth, usage } from "./settings-usage-data";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

/** What was used on the days of the two months before. */
const before: Record<string, readonly number[]> = {
  "2026-05": [
    402, 58, 33, 395, 418, 441, 427, 389, 61, 47, 436, 452, 470, 448, 401, 39, 52, 463, 481, 474,
    459, 430, 66, 35, 71, 497, 512, 488, 476, 44, 47,
  ],
  "2026-04": [
    211, 248, 73, 28, 31, 62, 296, 322, 341, 318, 45, 38, 352, 366, 371, 349, 333, 41, 29, 358, 377,
    390, 384, 347, 52, 36, 399, 408, 415, 385,
  ],
};

const monthOf = (month: string, days: readonly number[]): UsageMonth => {
  const used = days.reduce((sum, one) => sum + one, 0);
  return {
    month,
    countedUntil: null,
    metered: {
      ...usage.metered,
      used,
      days,
      forecast: null,
      startsAgain: null,
      by: usage.metered.by.map((list) => ({
        ...list,
        // The same people and plans, each with as large a share as this month.
        rows: list.rows.map((row) => ({
          ...row,
          used: Math.round((row.used / usage.metered.used) * used),
        })),
      })),
    },
    others: [],
  };
};

/** It saves nothing. For a stop at 13 no answer comes. */
export const pretend: UsageActions = {
  loadMonth: async (month) => {
    await answer();
    const days = before[month];
    return days ? monthOf(month, days) : null;
  },
  saveLimits: async ({ stopAt }) => {
    await answer();
    if (stopAt !== null && Number(stopAt) === 13) throw new Error("No answer");
  },
};
