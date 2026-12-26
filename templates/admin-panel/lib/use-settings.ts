"use client";

import { getSettings } from "./server";
import type { Settings } from "./types";
import { useAnswer } from "./use-answer";

/** What counts until the server has said what is set. */
export const usual: Settings = { goOn: true, letters: true, rows: 50, low: 20 };

export const useSettings = (): Settings => useAnswer("settings", getSettings).data ?? usual;
