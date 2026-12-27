"use client";

import {
  Button,
  type ConfirmIdentityProps,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "glowyx-ui";
import { wordsOf } from "@/lib/words";
import { isWay, ProofForm } from "./proof-form";

/** Asks "is it still you?" before what can't be taken back. The server decides when. */
export function ConfirmIdentity({
  open,
  onOpenChange,
  action = "go on",
  methods,
  account,
  verify,
}: ConfirmIdentityProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <ProofForm
          email={account?.email ?? ""}
          ways={methods.filter(isWay)}
          onCheck={async (way, value) => {
            const answer = await verify(way, value);
            return answer.ok ? undefined : wordsOf(answer, way);
          }}
          actions={(submit) => (
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button {...submit}>Go on</Button>
            </DialogFooter>
          )}
        >
          <DialogHeader>
            <DialogTitle>Is it still you?</DialogTitle>
            <DialogDescription>
              Show it once more to {action}. You aren’t asked again for ten minutes.
            </DialogDescription>
          </DialogHeader>
        </ProofForm>
      </DialogContent>
    </Dialog>
  );
}
