import { useEffect, useState } from "react";
import type { DeletionCheckLabels, DeletionReport } from "../components/ui/deletion-check.js";
import { useAnnounce } from "../hooks/use-announce.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { tabbableIn } from "./tabbable.js";

/** Where the focus goes for what is missing: into a kind's picker, if it has one by now, or to its choices. */
export function missingControl(form: HTMLElement | null, at: number): HTMLElement | null {
  const place = form?.querySelector(`[data-at="${at}"]`);
  const picker = place?.querySelector("[data-target]");
  const inPicker = picker ? tabbableIn(picker)[0] : undefined;
  return inPicker ?? place?.querySelector<HTMLElement>("[role=radio], [data-slot=input]") ?? null;
}

/**
 * The look of Deletion Check, asked at each opening, and what came of it said aloud. That it looks is
 * the dialog's description, read as it opens, and is said only when it looks again.
 */
export function useDeletionLook(
  check: (signal: AbortSignal) => Promise<DeletionReport> | DeletionReport,
  open: boolean,
  say: Pick<DeletionCheckLabels, "looking" | "lookFailed">,
  outcome: (report: DeletionReport) => string,
) {
  const [look, setLook] = useState<{ report?: DeletionReport; failed?: boolean }>({});
  const [attempt, setAttempt] = useState(0);
  const { announce, region } = useAnnounce({ delay: 100 });
  const run = useStableCallback(check);
  const sayLooking = useStableCallback(() => announce(say.looking));
  const sayOutcome = useStableCallback((report?: DeletionReport) =>
    announce(report ? outcome(report) : say.lookFailed),
  );

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    if (attempt > 0) sayLooking();
    const settle = (next: typeof look) => {
      if (controller.signal.aborted) return;
      setLook(next);
      sayOutcome(next.report);
    };
    Promise.resolve()
      .then(() => (controller.signal.aborted ? undefined : run(controller.signal)))
      .then(
        // No answer is no leave to delete.
        (report) => settle(report ? { report } : { failed: true }),
        () => settle({ failed: true }),
      );
    return () => controller.abort();
  }, [open, attempt, run, sayLooking, sayOutcome]);

  const again = () => {
    setLook({});
    setAttempt(attempt + 1);
  };
  return { report: look.report, failed: look.failed, again, region };
}
