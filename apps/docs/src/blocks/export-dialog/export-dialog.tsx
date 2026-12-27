"use client";

import { cn } from "cn";
import { Button, InlineMessage, useSteadyPending } from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { Refused } from "./export-dialog-answer";
import {
  columns as ourColumns,
  fileName as ourFileName,
  forms as ourForms,
  labels as ourLabels,
  locale as ourLocale,
  scopes as ourScopes,
  start as ourStart,
  timeZone as ourTimeZone,
  type Row,
  type SavedForm,
  text,
} from "./export-dialog-data";
import type { ExportPanel } from "./export-dialog-panel";

export interface GetRowsOptions {
  /** How many are wanted, from the first on. */
  limit: number;
  /** Stops the request: somebody has pressed Stop, or chosen other rows. */
  signal: AbortSignal;
  /** Tells how many have arrived. */
  onProgress?: (done: number) => void;
}

export interface ExportRequest extends Omit<SavedForm, "name"> {
  scope: string;
}

export interface ExportDialogProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  /** The dialog's title. */
  title?: ReactNode;
  /** Beside the button: what there is to export. */
  summary?: ReactNode;
  /** Which rows can be exported, and how many each of them are. The second is chosen at the start. */
  scopes?: typeof ourScopes;
  columns?: typeof ourColumns;
  /** What people have kept under a name. */
  forms?: typeof ourForms;
  /** The columns and the form of the file that the dialog begins with. */
  start?: SavedForm;
  /** What the file is called, before the day and the ending. */
  fileName?: string;
  /** Gives the rows, the first five for the look and all of them for the file. */
  getRows?: (scope: string, options: GetRowsOptions) => Promise<readonly Row[] | Refused>;
  /**
   * Keeps a form of the file under a name. If the promise that it returns fails, or comes back with
   * `{ ok: false, message }`, the field stays and says so. Without it there is no button.
   */
  onRemember?: ((form: SavedForm) => unknown) | null;
  /**
   * Has a file made on your server, when it has more than `atOnce` rows. It says no as `onRemember` does.
   * Without it all are made here.
   */
  onAsk?: (request: ExportRequest) => Promise<unknown>;
  /** The most rows that are made in the browser when there is `onAsk`. */
  atOnce?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  /** The language of the page. A file for spreadsheets has the numbers and dates of its region. */
  locale?: string;
  /** Whose clock the times in a file for spreadsheets are written by. */
  timeZone?: string;
}

/** The question before an export: which rows, which columns, what kind of file, and a look at it. */
export function ExportDialog({
  title = text.title,
  summary = text.summary,
  scopes = ourScopes,
  columns = ourColumns,
  forms = ourForms,
  start = ourStart,
  fileName = ourFileName,
  getRows,
  onRemember,
  onAsk,
  atOnce = 5000,
  open: givenOpen,
  onOpenChange,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: ExportDialogProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [ownOpen, setOwnOpen] = useState(false);
  const [isLost, setLost] = useState(false);
  const open = givenOpen ?? ownOpen;
  const late = useLateDialog(open, () => {
    setLost(true);
    change(false);
  });

  function change(next: boolean) {
    if (next) setLost(false);
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  return (
    <div
      {...props}
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 text-foreground in-data-[slot=dashboard]:p-0",
        className,
      )}
    >
      {summary && <p className="wrap-anywhere min-w-0 text-muted-foreground text-sm">{summary}</p>}
      <Button
        variant="outline"
        loading={late.isSlow}
        aria-haspopup="dialog"
        onPointerEnter={late.fetch}
        onFocus={late.fetch}
        onClick={(event) => {
          // Safari doesn't focus what is pressed, and the dialog gives the focus back to what had it.
          event.currentTarget.focus();
          change(true);
        }}
      >
        <DownloadIcon aria-hidden="true" />
        {labels.open}
      </Button>
      <InlineMessage tone="error" live="polite" className="basis-full">
        {isLost && !late.Dialog && labels.lost}
      </InlineMessage>
      {late.Dialog && (
        <late.Dialog
          {...{
            title,
            scopes,
            columns,
            forms,
            start,
            fileName,
            getRows,
            onRemember,
            onAsk,
            atOnce,
          }}
          {...{ labels, locale, timeZone }}
          open={open && late.isReady}
          onOpenChange={change}
        />
      )}
    </div>
  );
}

/**
 * Most visits end without the dialog, so it is fetched when somebody is about to open it. It stays there once it
 * has come, and so does what was chosen in it.
 */
function useLateDialog(isWanted: boolean, onLost: () => void) {
  const [Dialog, setDialog] = useState<typeof ExportPanel | null>(null);
  const [isReady, setReady] = useState(false);
  const isSlow = useSteadyPending(isWanted && !Dialog);
  const fetched = useRef<Promise<typeof import("./export-dialog-panel")>>(undefined);
  const fetch = useCallback(() => {
    if (!fetched.current) {
      fetched.current = import("./export-dialog-panel");
      // As without a network. The next press tries again.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, []);

  const lost = useRef(onLost);
  useEffect(() => {
    lost.current = onLost;
  });
  useEffect(() => {
    if (!isWanted || Dialog) return;
    let isGone = false;
    fetch().then(
      (loaded) => {
        if (isGone) return;
        // It is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setDialog(() => loaded.ExportPanel));
        setReady(true);
      },
      () => {
        if (!isGone) lost.current();
      },
    );
    return () => {
      isGone = true;
    };
  }, [isWanted, Dialog, fetch]);
  return { Dialog, isReady, isSlow, fetch };
}
