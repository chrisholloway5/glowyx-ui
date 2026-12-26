import { site } from "@/content/site";

/** The line under the box one asks in: who answers, and what that is worth. */
export function StandInNote() {
  return (
    <p className="px-2 pt-2 text-center text-muted-foreground text-xs">
      {site.isPretend
        ? "A stand-in answers here, with texts that were written beforehand."
        : "Answers can be wrong. The papers they stand on are named beside them."}
    </p>
  );
}
