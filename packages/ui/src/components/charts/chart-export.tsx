"use client";

import { cn } from "cn";
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  Image as ImageIcon,
  LoaderCircle,
  Printer,
  Shapes,
  Sheet,
  TriangleAlert,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ChartContext } from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePrint } from "../../hooks/use-print.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { chartToCsv } from "../../lib/chart-export-csv.js";
import { svgToPng } from "../../lib/chart-export-png.js";
import { type ChartToSvgOptions, chartName, chartToSvg } from "../../lib/chart-export-svg.js";
import { copyText } from "../../lib/copy-text.js";
import { downloadFile } from "../../lib/download-file.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type TableFileColumn, type TableFileValue, toCsv, toTsv } from "../../lib/table-file.js";
import { Button, type ButtonProps } from "../ui/button.js";
import { Menu, MenuContent, MenuItem, MenuShortcut, MenuTrigger } from "../ui/menu.js";

export { chartToCsv, chartToSvg };

/** What can be done with a chart. */
export type ChartExportFormat = "png" | "svg" | "csv" | "copy-image" | "copy-data" | "print";
/** Those of them that make a file. */
export type ChartExportFile = "png" | "svg" | "csv";

export interface UseChartExportOptions extends Omit<ChartToSvgOptions, "scale"> {
  /** The file's name without its ending. Default the chart's name, such as "revenue-by-month". */
  fileName?: string | undefined;
  /** How many pixels a PNG has for each on the page. Default 2. */
  scale?: number | undefined;
  /**
   * The rows behind the chart, for the files with data. Inside a chart they are known already. Without them a chart
   * around which this doesn't stand gives the texts of its hidden table, rounded as it shows them.
   */
  data?: readonly object[] | undefined;
  /** Which fields of `data` the file has, and what they are called. Default all that hold a text, a number or a date. */
  // biome-ignore lint/suspicious/noExplicitAny: the rows are the caller's, and `data` doesn't name their type
  columns?: readonly TableFileColumn<any>[] | undefined; // eslint-disable-line -- as said above
}

export interface UseChartExportReturn {
  /** The file itself, to send or to keep. It rejects when the chart isn't on the page. */
  toBlob: (format: ChartExportFile) => Promise<Blob>;
  /** Saves the file, and answers with the name it was given. */
  download: (format: ChartExportFile) => Promise<string>;
  /** Puts the picture or the rows on the clipboard. Call it in a press. It rejects when the browser refuses. */
  copy: (kind: "image" | "data") => Promise<void>;
  /** Whether one of them is being made. */
  pending: boolean;
}

/** All fields of the rows that a cell can hold. */
function plainColumns(rows: readonly object[]): TableFileColumn<object>[] {
  const holds = (value: unknown): value is TableFileValue =>
    value === null || typeof value !== "object" || value instanceof Date;
  return [...new Set(rows.flatMap((row) => Object.keys(row)))]
    .map((id) => ({
      id,
      value: (row: object) => (row as Record<string, TableFileValue>)[id],
    }))
    .filter(({ value }) => rows.every((row) => holds(value(row) ?? null)));
}

const fileNameOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "chart";

/** Whether this browser takes a picture. Only pages on https have a clipboard that does. */
const takesImages = () =>
  typeof navigator === "object" &&
  typeof navigator.clipboard?.write === "function" &&
  typeof ClipboardItem === "function" &&
  ClipboardItem.supports?.("image/png") !== false;

/**
 * Files of a chart for a button of your own. `ref` is on the chart, or on anything around it, such as a Chart Group. In
 * a part inside a chart leave it out.
 */
export function useChartExport(
  ref?: RefObject<Element | null>,
  { fileName, scale = 2, data, columns, ...look }: UseChartExportOptions = {},
): UseChartExportReturn {
  const frame = useContext(ChartContext);
  const [running, setRunning] = useState(0);

  const element = (): Element => {
    const found = ref ? ref.current : frame?.plotRef.current?.closest("figure");
    if (found) return found;
    throw new Error("Glowyx UI: there is no chart to export. Put the ref on one that is shown.");
  };
  const rowsAs = (format: "csv" | "tsv"): string => {
    if (data) return (format === "csv" ? toCsv : toTsv)(data, columns ?? plainColumns(data));
    // The chart's table knows what its rows are called.
    if (frame && !ref) {
      const indexLabel = element().querySelector("table th")?.textContent ?? undefined;
      return chartToCsv(frame, { format, indexLabel });
    }
    return chartToCsv(element(), { format });
  };
  const make = async (format: ChartExportFile): Promise<Blob> => {
    if (format === "csv") return new Blob([rowsAs("csv")], { type: "text/csv;charset=utf-8" });
    if (format === "svg") return new Blob([chartToSvg(element(), look)], { type: "image/svg+xml" });
    return svgToPng(chartToSvg(element(), { ...look, scale }));
  };
  const during = async <T,>(work: () => Promise<T>): Promise<T> => {
    setRunning((count) => count + 1);
    try {
      return await work();
    } finally {
      setRunning((count) => count - 1);
    }
  };

  return {
    pending: running > 0,
    toBlob: (format) => during(() => make(format)),
    download: (format) =>
      during(async () => {
        const file = await make(format);
        const chart = data && format === "csv" && fileName ? null : element();
        const name = `${fileName ?? fileNameOf(look.title ?? (chart ? chartName(chart) : ""))}.${format}`;
        downloadFile(file, name);
        return name;
      }),
    copy: (kind) =>
      during(async () => {
        if (kind === "data") {
          if (await copyText(rowsAs("tsv"))) return;
          throw new Error("Glowyx UI: the browser refused to copy the data.");
        }
        if (!takesImages()) throw new Error("Glowyx UI: this browser can't copy a picture.");
        // Handed over in the press, before the picture is there: Safari refuses it later.
        const file = make("png");
        file.catch(() => {});
        await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      }),
  };
}

export interface ChartExportLabels {
  /** The name of the button and of its menu. */
  trigger: string;
  /** The word on the button with `trigger="text"`. */
  text: string;
  png: string;
  svg: string;
  csv: string;
  copyImage: string;
  copyData: string;
  print: string;
  /** What is said once a file is saved. */
  saved: (name: string) => string;
  copied: string;
  failed: string;
}

const english: ChartExportLabels = {
  trigger: "Export chart",
  text: "Export",
  png: "Download image",
  svg: "Download vector image",
  csv: "Download data",
  copyImage: "Copy image",
  copyData: "Copy data",
  print: "Print",
  saved: (name) => `Saved as ${name}`,
  copied: "Copied",
  failed: "The chart couldn't be exported. Try again.",
};

const items = {
  png: { label: "png", Icon: ImageIcon },
  svg: { label: "svg", Icon: Shapes },
  csv: { label: "csv", Icon: Sheet },
  "copy-image": { label: "copyImage", Icon: Copy },
  "copy-data": { label: "copyData", Icon: ClipboardList },
  print: { label: "print", Icon: Printer },
} as const satisfies Record<
  ChartExportFormat,
  { label: keyof Omit<ChartExportLabels, "saved">; Icon: typeof Check }
>;

export interface ChartExportOwnProps extends UseChartExportOptions {
  /**
   * The chart, or an element around several for one picture of all. Default the chart this stands in, or else the
   * nearest one beside it, as in the header of a card.
   */
  target?: RefObject<Element | null> | undefined;
  /** What the menu offers, in this order. Default the three files: PNG, SVG and CSV. */
  formats?: readonly ChartExportFormat[] | undefined;
  /** What the button shows: an icon, or a word beside it. Default "icon". */
  trigger?: "icon" | "text" | undefined;
  /** How much the button stands out. Default "ghost". */
  variant?: ButtonProps["variant"] | undefined;
  /** The height: 32 or 40px. Default "sm". */
  size?: "sm" | "md" | undefined;
  /**
   * For a button that is a child of the chart: the element to stand in, anywhere on the page, such as the header of a
   * card. Default above the plot's end.
   */
  container?: Element | RefObject<Element | null> | null | undefined;
  /** The words, in another language. */
  labels?: Partial<ChartExportLabels> | undefined;
  /** Called with the reason when something didn't work. The menu has said so already. */
  onExportError?: ((error: unknown, format: ChartExportFormat) => void) | undefined;
}

export type ChartExportProps = ChartExportOwnProps &
  Omit<ButtonProps, keyof ChartExportOwnProps | "children" | "loading">;

const usual: readonly ChartExportFormat[] = ["png", "svg", "csv"];

/** Of the figures of this library three aren't charts, and two charts are no figures. */
const charts =
  'figure[data-slot]:not([data-slot="figure"],[data-slot="code-block"],[data-slot="blockquote"]),[data-slot="linear-gauge"],[data-slot="liquid-gauge"]';

/** The first chart in the smallest part of the page that has one. */
function nearestChart(from: Element | null): Element | null {
  for (let around = from?.parentElement; around; around = around.parentElement) {
    const chart = around.querySelector(charts);
    if (chart) return chart;
  }
  return null;
}

/** A button with a menu that saves a chart as a picture or as data, copies it or prints it. */
export const ChartExport = forwardRef<HTMLButtonElement, ChartExportProps>(function ChartExport(
  {
    target,
    formats = usual,
    fileName,
    scale,
    background,
    include,
    source,
    title,
    data,
    columns,
    trigger = "icon",
    variant = "ghost",
    size = "sm",
    container,
    labels,
    onExportError,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLButtonElement>,
) {
  const text = { ...english, ...labels } as ChartExportLabels;
  const frame = useContext(ChartContext);
  const inChart = frame !== null;
  const button = useRef<HTMLButtonElement>(null);
  const merged = useMergedRefs(ref, button);
  // It looks for the chart when it is asked for one, since the chart may come later than the button.
  const [nearest] = useState<RefObject<Element | null>>(() => ({
    get current() {
      return nearestChart(button.current);
    },
  }));
  const chart = target ?? (inChart ? undefined : nearest);
  const work = useChartExport(chart, {
    fileName,
    scale,
    background,
    include,
    source,
    title,
    data,
    columns,
  });
  const printed = useRef<HTMLElement | null>(null);
  const { print } = usePrint(printed, { title: fileName });

  const { announce, region } = useAnnounce({ delay: 100 });
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"done" | "failed" | null>(null);
  const spins = useSteadyPending(work.pending);
  useEffect(() => {
    if (state !== "done") return;
    const timer = setTimeout(() => setState(null), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const run = async (format: ChartExportFormat) => {
    // The second press of two makes no second file.
    if (work.pending) return;
    setState(null);
    try {
      if (format === "print") {
        const found = chart ? chart.current : frame?.plotRef.current?.closest("figure");
        if (!found) throw new Error("Glowyx UI: there is no chart to print.");
        printed.current = found as HTMLElement;
        setOpen(false);
        await print();
        return;
      }
      let said = text.copied;
      if (format === "copy-image") await work.copy("image");
      else if (format === "copy-data") await work.copy("data");
      else said = text.saved(await work.download(format));
      setOpen(false);
      setState("done");
      announce(said);
    } catch (error) {
      setState("failed");
      announce(text.failed);
      onExportError?.(error, format);
    }
  };

  const [place, setPlace] = useState<Element | null>(null);
  useEffect(() => {
    // eslint-disable-next-line -- a ref is only filled when the page is there
    setPlace(container && "current" in container ? container.current : (container ?? null));
  }, [container]);

  // The open menu says it in words.
  const failed = state === "failed" && !open;
  const Icon = spins ? LoaderCircle : failed ? TriangleAlert : state === "done" ? Check : Download;
  const whole = (
    <>
      <Menu
        // The page stays as it is: a screen reader hears from it what became of the file.
        modal={false}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          // Not when it opens: what failed while it was closed is still to be read.
          if (!next) setState(null);
        }}
      >
        <MenuTrigger
          render={
            <Button
              {...props}
              ref={merged}
              data-slot="chart-export"
              variant={variant}
              size={trigger === "text" ? size : size === "sm" ? "icon-sm" : "icon"}
              aria-label={text.trigger}
              aria-busy={work.pending || undefined}
              className={mergeClassName(
                cn(
                  "print:hidden",
                  // A row of its own before the first: what else charts have above their plot covers it in theirs.
                  inChart && !container && "col-start-1 justify-self-end [grid-row:-4]",
                ),
                className,
              )}
            >
              <Icon
                aria-hidden="true"
                data-slot="chart-export-icon"
                className={cn(
                  spins && "animate-spin motion-reduce:animate-none",
                  state === "done" && !spins && "text-success forced-colors:text-inherit",
                  failed && !spins && "text-destructive forced-colors:text-inherit",
                )}
              />
              {trigger === "text" ? <span>{text.text}</span> : null}
            </Button>
          }
        />
        <MenuContent align="end" data-slot="chart-export-menu" className="max-w-72">
          {formats
            .filter((format) => format !== "copy-image" || takesImages())
            .map((format) => {
              const { label, Icon: Picture } = items[format];
              return (
                <MenuItem
                  key={format}
                  // It stays open until the file is there, to say so if it can't be made.
                  closeOnClick={false}
                  onClick={() => void run(format)}
                >
                  <Picture aria-hidden="true" data-slot="chart-export-item-icon" />
                  {text[label]}
                  {usual.includes(format) ? (
                    <MenuShortcut>{format.toUpperCase()}</MenuShortcut>
                  ) : null}
                </MenuItem>
              );
            })}
          {state === "failed" ? (
            <div
              data-slot="chart-export-error"
              className="wrap-break-word border-border border-t px-2 pt-2 pb-1 text-destructive text-sm"
            >
              {text.failed}
            </div>
          ) : null}
        </MenuContent>
      </Menu>
      {/* It takes no part in the row the button stands in. */}
      <span data-slot="chart-export-status" style={{ position: "fixed" }}>
        {region}
      </span>
    </>
  );
  if (container === undefined) return whole;
  return place ? createPortal(whole, place) : null;
});
