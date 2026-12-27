"use client";

import { cn } from "cn";
import { ChevronDownIcon, ChevronUpIcon, DownloadIcon, PauseIcon, PlayIcon } from "lucide-react";
import { createContext, forwardRef, type HTMLAttributes, useContext } from "react";
import { Button } from "../components/ui/button.js";
import { ChoiceChip, ChoiceChips } from "../components/ui/choice-chips.js";
import { Input } from "../components/ui/input.js";
import type { LogEntry, LogLevel } from "./log-viewer-data.js";
import { lineText } from "./log-viewer-line.js";
import { downloadText } from "./table-file.js";

/*
 * The toolbar of a Log Viewer: search with steps from hit to hit, levels, wrapping, pausing and the
 * download. It stands inside the viewer, which tells it what it needs.
 */

export interface LogToolbarLabels {
  /** Names the search field, and is shown in it. Default "Search the log". */
  search: string;
  /** Default "3 of 12". */
  hits: (current: string, total: string) => string;
  /** Default "No hits". */
  noHits: string;
  /** Default "Previous hit". */
  previousHit: string;
  /** Default "Next hit". */
  nextHit: string;
  /** Names the levels. Default "Levels". */
  levels: string;
  /** Default "Wrap lines". */
  wrap: string;
  /** Default "Pause". */
  pause: string;
  /** Default "Follow". */
  follow: string;
  /** Default "Download". */
  download: string;
}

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

export interface LogToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** The name of the downloaded file, or `false` for no button. Default `"log.txt"`. */
  fileName?: string | false | undefined;
}

/** The log as plain text, as it is downloaded: each line with its time, level and source. */
function asText(lines: readonly LogEntry[]): string {
  return lines
    .map((line) => {
      const date = line.time === undefined ? undefined : new Date(line.time);
      const time = date && !Number.isNaN(date.getTime()) ? date.toISOString() : "";
      return [
        time,
        line.level?.toUpperCase(),
        line.source && `[${line.source}]`,
        lineText(line).plain,
      ]
        .filter(Boolean)
        .join(" ");
    })
    .join("\n");
}

export const LogToolbar = forwardRef<HTMLDivElement, LogToolbarProps>(function LogToolbar(
  { fileName = "log.txt", className, ...props },
  ref,
) {
  const log = useContext(LogViewerContext);
  if (!log) throw new Error("Glowyx UI: LogToolbar has to stand inside a LogViewer.");
  const { labels, query, total, current, follow, wrap, number } = log;
  const Toggle = follow ? PauseIcon : PlayIcon;

  return (
    <div
      ref={ref}
      data-slot="log-viewer-toolbar"
      className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
      {...props}
    >
      <div className="flex min-w-0 flex-[1_1_14rem] flex-wrap items-center gap-1">
        <Input
          type="search"
          size="sm"
          dir="auto"
          aria-label={labels.search}
          placeholder={labels.search}
          className="min-w-0 flex-[1_1_8rem]"
          value={query}
          onChange={(event) => log.setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            log.step(event.shiftKey ? -1 : 1);
          }}
        />
        {query !== "" && (
          <>
            <span
              data-slot="log-viewer-hits"
              className="text-muted-foreground text-xs tabular-nums"
            >
              {total === 0
                ? labels.noHits
                : labels.hits(number.format(current + 1), number.format(total))}
            </span>
            {([-1, 1] as const).map((by) => (
              <Button
                key={by}
                variant="ghost"
                size="icon-sm"
                aria-label={by < 0 ? labels.previousHit : labels.nextHit}
                disabled={total === 0}
                focusableWhenDisabled
                onClick={() => log.step(by)}
              >
                {by < 0 ? (
                  <ChevronUpIcon aria-hidden="true" />
                ) : (
                  <ChevronDownIcon aria-hidden="true" />
                )}
              </Button>
            ))}
          </>
        )}
      </div>
      <ChoiceChips
        multiple
        size="sm"
        aria-label={labels.levels}
        value={log.levels}
        onValueChange={(next) => log.setLevels(next as LogLevel[])}
      >
        {logLevels.map((level) => (
          <ChoiceChip key={level} value={level}>
            {log.levelName(level)}
          </ChoiceChip>
        ))}
      </ChoiceChips>
      <Button
        variant={wrap ? "secondary" : "outline"}
        size="sm"
        aria-pressed={wrap}
        className={wrap ? "forced-colors:underline" : undefined}
        onClick={() => log.setWrap(!wrap)}
      >
        {labels.wrap}
      </Button>
      <Button variant="outline" size="sm" onClick={() => log.setFollow(!follow)}>
        <Toggle aria-hidden="true" />
        {follow ? labels.pause : labels.follow}
      </Button>
      {fileName !== false && (
        <Button
          variant="outline"
          size="sm"
          disabled={log.lines.length === 0}
          focusableWhenDisabled
          onClick={() => downloadText(asText(log.lines), fileName, "text/plain;charset=utf-8")}
        >
          <DownloadIcon aria-hidden="true" />
          {labels.download}
        </Button>
      )}
    </div>
  );
});
