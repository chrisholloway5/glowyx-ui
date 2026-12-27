/**
 * What a LogViewer tells its LogToolbar. Only client components import this, so it has no "use client"
 * of its own, and it isn't part of the package's index: a server component would run createContext.
 */
import { createContext } from "react";
import type { LogToolbarLabels } from "../components/ui/log-viewer-toolbar.js";
import type { LogEntry, LogLevel } from "./log-viewer-data.js";

export interface LogViewerState {
  lines: readonly LogEntry[];
  query: string;
  setQuery: (query: string) => void;
  /** How many hits there are, and which one is stood on, from 0, or -1. */
  total: number;
  current: number;
  step: (by: 1 | -1) => void;
  levels: readonly LogLevel[];
  setLevels: (levels: LogLevel[]) => void;
  wrap: boolean;
  setWrap: (wrap: boolean) => void;
  follow: boolean;
  setFollow: (follow: boolean) => void;
  levelName: (level: LogLevel) => string;
  number: Intl.NumberFormat;
  labels: LogToolbarLabels;
}

export const LogViewerContext = createContext<LogViewerState | null>(null);

export const logLevels: readonly LogLevel[] = ["debug", "info", "warn", "error"];
