"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DialogHost,
  openDialog,
} from "glowyx-ui";
import { useState } from "react";

type Answer = "accepted" | "declined";

const incomingCall = (caller: string, signal: AbortSignal) =>
  openDialog<Answer>(
    ({ close, ...dialog }) => (
      <AlertDialog {...dialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{caller} is calling</AlertDialogTitle>
            <AlertDialogDescription>They hang up after six seconds.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => close("declined")}>
              Decline
            </Button>
            <Button onClick={() => close("accepted")}>Accept</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    { signal, id: "incoming-call" },
  );

export default function DialogHostAborted() {
  const [result, setResult] = useState("No calls yet.");

  async function ring() {
    // Your app aborts it when the other side hangs up.
    const answer = await incomingCall("Grace Hopper", AbortSignal.timeout(6000));
    setResult(answer ? `You ${answer} the call.` : "You missed a call.");
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="outline" onClick={ring}>
        Ring
      </Button>
      <output className="text-muted-foreground text-sm">{result}</output>
      <DialogHost />
    </div>
  );
}
