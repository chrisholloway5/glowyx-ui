"use client";

import { Heading, RouteAnnouncer, Link as TextLink } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const pages: Record<string, { title: string; text: string; next: string; more: string }> = {
  "/boat": {
    title: "The boat",
    text: "Eleven metres of oak, built in 1962. She sleeps six.",
    next: "/boat/crew",
    more: "Who sails her",
  },
  "/boat/crew": {
    title: "The crew",
    text: "Two people know every rope. The others learn it on the first day.",
    next: "/boat/log",
    more: "Read the logbook",
  },
  "/boat/log": {
    title: "The logbook",
    text: "Nineteen harbours last summer, and one night at anchor.",
    next: "/boat",
    more: "Back to the boat",
  },
};

/** Stands for your router's link, such as the one from next/link. */
function Link({
  href = "",
  onFollow,
  ...props
}: ComponentProps<"a"> & { onFollow: (href: string) => void }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onFollow(href);
      }}
    />
  );
}

export default function RouteAnnouncerBasic() {
  const [path, setPath] = useState("/boat");
  const [focus, setFocus] = useState("nowhere yet");
  const page = pages[path];
  if (!page) return null;
  return (
    <section
      aria-label="An app"
      className="w-full max-w-md overflow-hidden rounded-lg border border-border"
      onFocus={({ target }) =>
        setFocus(`${target.matches("h1") ? "heading" : "link"} “${target.textContent}”`)
      }
    >
      <RouteAnnouncer path={path} />
      {/* The new page takes the link away that was pressed, and with it the focus. */}
      <article key={path} className="grid gap-3 p-5">
        <Heading level={1} size="title-md">
          {page.title}
        </Heading>
        <p>{page.text}</p>
        <TextLink
          standalone
          href={page.next}
          className="justify-self-start"
          render={<Link onFollow={setPath} />}
        >
          {page.more}
        </TextLink>
      </article>
      <p className="border-border border-t bg-muted px-5 py-2 font-mono text-muted-foreground text-xs">
        Focus: {focus}
      </p>
    </section>
  );
}
