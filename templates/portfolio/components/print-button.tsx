"use client";

import { Button, usePrint } from "glowyx-ui";
import { PrinterIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";

export interface PrintButtonProps {
  /** The `id` of what is printed. All else on the page stays off the paper. */
  area: string;
  /** What the browser offers as the file's name. */
  title: string;
  children: ReactNode;
}

/** Prints one part of a page alone, in the light colours, on the paper that people have. */
export function PrintButton({ area, title, children }: PrintButtonProps) {
  const paper = useRef<HTMLElement>(null);
  const { print, printing } = usePrint(paper, { title, margin: "15mm" });
  return (
    <Button
      variant="outline"
      className="noscript:hidden"
      loading={printing}
      onClick={() => {
        paper.current = document.getElementById(area);
        return print();
      }}
    >
      <PrinterIcon aria-hidden="true" />
      {children}
    </Button>
  );
}
