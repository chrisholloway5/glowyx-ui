"use client";

import { Button, buttonVariants } from "glowyx-ui";
import { useState } from "react";
import { inside } from "@/content/site";
import { askDesk } from "./ask-desk";

const back = `${inside.billing.href}#card`;

/** It has no fields on purpose: somebody would type the number of a true card into them. */
export function CardPage() {
  const [isBusy, setIsBusy] = useState(false);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="font-bold text-2xl">Here is the page of your payment service</h1>
      <p className="text-pretty text-muted-foreground">
        It takes the number of the card on its own site, so that none ever comes through yours. Then
        it leads back.
      </p>
      <Button
        loading={isBusy}
        onClick={async () => {
          setIsBusy(true);
          await askDesk("card", { last4: "1881" });
          window.location.replace(back);
        }}
      >
        Give a sample card that ends in 1881
      </Button>
      <a href={back} className={buttonVariants({ variant: "outline" })}>
        Go back without one
      </a>
    </main>
  );
}
