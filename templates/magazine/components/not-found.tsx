"use client";

import dynamic from "next/dynamic";
import { type ComponentProps, useEffect, useState } from "react";
import type { NotFoundPageProps } from "@/components/not-found-page/not-found-page";
import { addressOf } from "@/content/paper";

/**
 * The page for a wrong address. Next sends it along with every other page, for a link that leads nowhere. So they
 * only get to know where it is, and it loads when somebody needs it.
 */
const Page = dynamic(async () => {
  const { NotFoundPage } = await import("@/components/not-found-page/not-found-page");
  return NotFoundPage;
});

/** It asks for the names of all pages, and says which one was probably meant. */
export function NotFound(props: ComponentProps<typeof Page>) {
  const [pages, setPages] = useState<NotFoundPageProps["pages"]>();
  useEffect(() => {
    let isHere = true;
    fetch(addressOf("/pages.json"))
      .then((answer) => (answer.ok ? answer.json() : []))
      .then((all) => {
        if (isHere) setPages(all);
      })
      // Without them the page is as good as one without a guess.
      .catch(() => {});
    return () => {
      isHere = false;
    };
  }, []);
  return <Page {...props} {...(pages && { pages })} />;
}
