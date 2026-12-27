"use client";

import { Button, usePrint } from "glowyx-ui";
import { PrinterIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";

export interface LegalPagePrintProps {
  /** The `id` of what is printed. The bars above and below the page stay off the paper. */
  area: string;
  /** What the browser offers as the file's name. */
  title?: string | undefined;
  children: ReactNode;
}

/** Prints the text alone, on the paper that people have. */
export function LegalPagePrint({ area, title, children }: LegalPagePrintProps) {
  const paper = useRef<HTMLElement>(null);
  const { print, printing } = usePrint(paper, { title, margin: "18mm" });
  return (
    <Button
      variant="outline"
      className="print:hidden noscript:hidden"
      loading={printing}
      onClick={() => {
        paper.current = document.getElementById(area);
        return print();
      }}
    >
      <PrinterIcon aria-hidden />
      {children}
    </Button>
  );
}
