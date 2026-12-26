"use client";

import { Printer } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { usePrint } from "../../hooks/use-print.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";

/** A sheet by its name. `receipt-80mm` is a roll: the sheet is as long as what is on it. */
export type PrintPaper = "a4" | "letter" | "label-a6" | "receipt-80mm";

export interface PrintAreaOwnProps {
  /** The name by which a PrintButton finds it. */
  id: string;
  /** The sheet it is printed on. Default `"a4"`. */
  paper?: PrintPaper | undefined;
  /**
   * The margin of the sheet, as CSS has it: `"10mm"`. Default `15mm` on A4, `0.6in` on Letter, `6mm`
   * on a label and `4mm` on a receipt.
   */
  margin?: string | undefined;
  /** The name of the file for those who save a PDF: `"Invoice 2041"`. Default the page's title. */
  title?: string | undefined;
  /**
   * Leaves Ctrl+P to the browser, which prints the whole page. By default the keys print the area, if
   * it is the only one that the page shows. The browser's own menu always prints the page. Default
   * `false`.
   */
  whole?: boolean | undefined;
  /**
   * Called when the dialog is closed. No browser says whether something was printed. Safari doesn't
   * even say that it is closed, so there it comes with the next key or press.
   */
  onAfterPrint?: (() => void) | undefined;
}

export type PrintAreaProps = Omit<PartProps<"div">, keyof PrintAreaOwnProps> & PrintAreaOwnProps;

const papers: Record<PrintPaper, { page: string; margin: string }> = {
  a4: { page: "A4", margin: "15mm" },
  letter: { page: "letter", margin: "0.6in" },
  // CSS has no name for A6.
  "label-a6": { page: "105mm 148mm", margin: "6mm" },
  // Such a printer can't reach the outer 4 mm of its roll.
  "receipt-80mm": { page: "80mm auto", margin: "4mm" },
};

/**
 * A head comes again on each sheet, and a sum at the foot only once, at the end. A link is its words:
 * many a reset for paper writes the address behind them.
 */
const onPaper =
  "print:[&_thead]:table-header-group print:[&_tfoot]:table-row-group print:[&_tr]:break-inside-avoid print:[&_:is(img,svg,figure)]:break-inside-avoid print:[&_:is(h1,h2,h3,h4)]:break-after-avoid print:[&_[data-slot=table-container]]:overflow-visible print:[&_a]:text-inherit! print:[&_a]:no-underline! print:[&_a]:after:content-none! print:**:shadow-none";

/**
 * Printed by itself, which usePrint marks, the sheet is its frame, and its text is black. Not when the
 * whole page is printed: that is left as it looks.
 */
const alone =
  "print:data-[glowyx-print=area]:w-auto print:data-[glowyx-print=area]:max-w-none print:data-[glowyx-print=area]:rounded-none print:data-[glowyx-print=area]:border-0 print:data-[glowyx-print=area]:bg-transparent print:data-[glowyx-print=area]:p-0 print:data-[glowyx-print=area]:text-black print:data-[glowyx-print=area]:shadow-none print:data-[glowyx-print=area]:[--card-foreground:#000] print:data-[glowyx-print=area]:[--foreground:#000]";

/** A printer for labels and receipts has black and nothing else: it makes dots of every grey. */
const oneInk =
  "print:data-[glowyx-print=area]:[--border:#000] print:data-[glowyx-print=area]:[--muted-foreground:#000] print:data-[glowyx-print=area]:[--primary:#000]";
const greys =
  "print:data-[glowyx-print=area]:[--border:#bbb] print:data-[glowyx-print=area]:[--muted-foreground:#444]";

interface Area {
  readonly element: HTMLElement | null;
  whole: boolean;
  print: () => Promise<void>;
}

/** All that are mounted. */
const areas = new Set<Area>();

/** Whether what stands around it is open. It may itself be only for paper, and hidden on the screen. */
function isShown({ element }: Area): boolean {
  if (!element) return false;
  for (let el = element.parentElement; el; el = el.parentElement) {
    if (getComputedStyle(el).display === "none") return false;
  }
  return true;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnAbout(id: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: PrintButton found no PrintArea with id="${id}", so it prints nothing.`);
}

/**
 * A part of the page that is printed alone, on paper of its own, by a PrintButton or by Ctrl+P. On the
 * screen it adds nothing. Several areas on a page don't get in each other's way.
 *
 * Draw a frame for the screen around it rather than on it, above all with `receipt-80mm`, whose sheet
 * would be longer by its padding. What is only for the screen is `print:hidden` inside it.
 *
 * For one more step before printing, such as loading the rest, take usePrint.
 */
export const PrintArea = forwardRef<HTMLElement, PrintAreaProps>(function PrintArea(
  { paper = "a4", margin, title, whole = false, onAfterPrint, ...props },
  ref,
) {
  const element = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(element, ref);
  const sheet = papers[paper];
  const { print, printing } = usePrint(element, {
    title,
    page: sheet.page,
    margin: margin ?? sheet.margin,
  });

  const [opened, setOpened] = useState(false);
  const running = useRef<Promise<void> | null>(null);
  const focused = useRef<Element | null>(null);

  const start = useStableCallback(() => {
    running.current ??= (async () => {
      try {
        focused.current = element.current?.ownerDocument.activeElement ?? null;
        await print();
        setOpened(true);
      } finally {
        running.current = null;
      }
    })();
    return running.current;
  });

  const end = useStableCallback(() => {
    const page = element.current?.ownerDocument;
    // On paper the button was gone, and a browser takes the focus from what is gone.
    if (page && (page.activeElement ?? page.body) === page.body) {
      (focused.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    }
    focused.current = null;
    onAfterPrint?.();
  });

  useEffect(() => {
    if (!opened || printing) return;
    setOpened(false);
    end();
  }, [opened, printing, end]);

  const area = useMemo<Area>(
    () => ({
      get element() {
        return element.current;
      },
      whole: false,
      print: start,
    }),
    [start],
  );
  useEffect(() => {
    area.whole = whole;
  }, [area, whole]);
  useEffect(() => {
    areas.add(area);
    return () => {
      areas.delete(area);
    };
  }, [area]);

  // The one of several that hears the keys speaks for all: whether they are the browser's is known
  // only when they are pressed.
  useHotkey(
    "mod+p",
    (event) => {
      const [only, another] = [...areas].filter(isShown);
      if (!only || another || only.whole) return;
      event.preventDefault();
      if (!event.repeat) void only.print();
    },
    { enabled: !whole, inDialogs: true, preventDefault: false, repeat: true },
  );

  const small = paper === "label-a6" || paper === "receipt-80mm";
  return usePart(
    "div",
    "print-area",
    `${onPaper} ${alone} ${small ? oneInk : greys}`,
    props,
    merged as unknown as ForwardedRef<HTMLElement>,
    { "data-paper": paper },
  );
});

export interface PrintButtonOwnProps {
  /** The `id` of the PrintArea it prints. */
  for: string;
  /** The icon before the words. `null` for none. Default a printer. */
  icon?: ReactNode | undefined;
  /** Say what is printed: "Print the return label". Default `"Print"`. */
  children?: ReactNode | undefined;
}

export type PrintButtonProps = Omit<ButtonProps, keyof PrintButtonOwnProps> & PrintButtonOwnProps;

/**
 * Prints a PrintArea, wherever on the page both stand. It is busy while pictures are on their way.
 * Without a printer the dialog still saves a PDF, which is worth a sentence beside the button.
 */
export const PrintButton = forwardRef<HTMLElement, PrintButtonProps>(function PrintButton(
  {
    for: id,
    icon = <Printer aria-hidden="true" />,
    children = "Print",
    loading,
    onClick,
    className,
    ...props
  },
  ref,
) {
  const [busy, setBusy] = useState(false);

  async function printArea() {
    const area = [...areas].find(({ element }) => element?.id === id);
    if (!area) {
      warnAbout(id);
      return;
    }
    setBusy(true);
    try {
      await area.print();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      ref={ref}
      data-slot="print-button"
      loading={loading || busy}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void printArea();
      }}
      // For a button inside the area, or on a page that is printed whole.
      className={mergeClassName("print:hidden", className)}
      {...props}
    >
      {icon}
      {children}
    </Button>
  );
});
