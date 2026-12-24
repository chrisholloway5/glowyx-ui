"use client";

import { Button, ConfirmDialog, Input, Label, type LeaveRouter, useLeaveGuard } from "glowyx-ui";
import { useMemo, useRef, useState } from "react";

type Ask = Parameters<NonNullable<LeaveRouter["block"]>>[0];

/** Stands in for your router: it knows three pages and can hold a navigation back. */
function useTinyRouter() {
  const [page, setPage] = useState("/address");
  const ask = useRef<Ask | null>(null);
  const router = useMemo<LeaveRouter>(
    () => ({
      push: (to) => {
        if (!ask.current?.(to)) setPage(to);
      },
      block(next) {
        ask.current = next;
        return () => {
          ask.current = null;
        };
      },
    }),
    [],
  );
  return { page, router };
}

export default function UseLeaveGuardRouter() {
  const { page, router } = useTinyRouter();
  const [street, setStreet] = useState("");
  const { blocked, proceed, stay } = useLeaveGuard(street !== "", {
    router,
    // The next step shows the same form, so nothing is lost on the way there.
    allow: (to) => to === "/address/check",
  });

  return (
    <div className="grid w-full max-w-sm gap-4">
      <p className="text-muted-foreground text-sm">
        You are at <code className="font-mono text-foreground">{page}</code>
      </p>
      <div className="grid gap-2">
        <Label htmlFor="leave-guard-street">Street</Label>
        <Input
          id="leave-guard-street"
          autoComplete="off"
          value={street}
          onChange={(event) => setStreet(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => router.push("/address/check")}>Next step</Button>
        <Button variant="outline" onClick={() => router.push("/basket")}>
          Back to the basket
        </Button>
      </div>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        title="Leave this form?"
        description="The address you typed isn't saved."
        action="Leave"
        cancel="Stay"
        onConfirm={() => {
          setStreet("");
          proceed();
        }}
      />
    </div>
  );
}
