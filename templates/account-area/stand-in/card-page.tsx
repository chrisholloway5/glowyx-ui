"use client";

import { Button, buttonVariants } from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { front, goOnTo, inside } from "@/content/site";
import { askDesk } from "./ask-desk";

/** It has no fields on purpose: somebody would type the number of a true card into them. */
export function CardPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="wrap-anywhere font-bold text-2xl">{front.sampleCard.title}</h1>
      <p className="text-pretty text-muted-foreground">
        It takes the number of the card on its own site, so that none ever comes through yours. Then
        it leads back.
      </p>
      {/* The address says where to, and a page that was made before knows no address. */}
      <Suspense>
        <Ways />
      </Suspense>
    </main>
  );
}

function Ways() {
  const [isBusy, setIsBusy] = useState(false);
  const asked = useSearchParams().get("back");
  const back = asked ? goOnTo(asked) : inside.billing.href;
  return (
    <>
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
    </>
  );
}
