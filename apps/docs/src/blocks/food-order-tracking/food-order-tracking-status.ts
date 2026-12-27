/** Where a meal is. `lost` is on the way, and doesn't find the door. */
export type FoodStage =
  "waiting" | "refused" | "cooking" | "ready" | "riding" | "lost" | "door" | "here";

export interface FoodRider {
  /** The first name is enough. */
  name: string;
  /** How somebody comes, in words: "Comes by bicycle". */
  by?: string;
  /** The address of a picture. Without one there is the first letter. */
  picture?: string;
  /** `tel:` and `sms:`, best through a number that only holds for this order. */
  ring?: string;
  write?: string;
}

/** What your server knows of the order. All of it can be sent as JSON. */
export interface FoodStatus {
  stage: FoodStage;
  /** When the kitchen or the rider was heard last. The page says so once it is three minutes ago. */
  heardAt: string;
  /** When it is there, as exactly as you know it. The page makes steps of five minutes of it. */
  at?: string;
  /** Set it once it gets later than was promised. */
  late?: {
    /** What was promised. */
    was: string;
    reason?: string;
  };
  rider?: FoodRider;
  /** How many others get theirs before. */
  stops?: number;
  /** How much of the way is done, from 0 to 1, for the drawn map. */
  along?: number;
  /** Why the kitchen can't cook it, and what becomes of the money. */
  refusal?: { reason?: string; refund?: string };
}

export const MINUTE = 60_000;
export const FIVE = 5 * MINUTE;
/** So long without news, and the page says when it last heard. */
const QUIET = 3 * MINUTE;

/**
 * The five minutes in which something comes. What was said before stands as long as it is off by no more than two
 * minutes: a time that jumps to and fro tells nothing.
 */
export function steadyTime(said: number | null, at: number): number {
  if (said !== null && at > said - FIVE - 2 * MINUTE && at <= said + 2 * MINUTE) return said;
  return Math.ceil(at / FIVE) * FIVE;
}

export const isOver = (stage: FoodStage) => stage === "here" || stage === "refused";

export const isQuiet = ({ stage, heardAt }: FoodStatus, now: number) =>
  !isOver(stage) && now - Date.parse(heardAt) > QUIET;

/** The newer of two, and of the same moment the second. An answer that was long on its way doesn't turn the order back. */
export const newer = (one: FoodStatus, other: FoodStatus | null) =>
  other && !(Date.parse(one.heardAt) > Date.parse(other.heardAt)) ? other : one;
