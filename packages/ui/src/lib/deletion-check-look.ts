"use client";

import { useEffect, useState } from "react";
import type { DeletionCheckLabels, DeletionReport } from "../components/ui/deletion-check.js";
import { useAnnounce } from "../hooks/use-announce.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";

/** The look of Deletion Check: asked at each opening, said aloud, and what came of it too. */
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: each attempt looks anew
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    sayLooking();
    const settle = (next: typeof look) => {
      if (controller.signal.aborted) return;
      setLook(next);
      sayOutcome(next.report);
    };
    Promise.resolve()
      .then(() => (controller.signal.aborted ? undefined : run(controller.signal)))
      .then(
        (report) => report && settle({ report }),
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
