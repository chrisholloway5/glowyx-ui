"use client";

import { Label, LinkPreview, type LinkPreviewProps, Textarea } from "glowyx-ui";
import { useEffect, useId, useRef, useState } from "react";

type Page = Pick<LinkPreviewProps, "title" | "description" | "site">;

// Stands in for your server, which reads the page and sends back what it found.
const pages: Record<string, Page> = {
  "https://harbour.example/tides": {
    title: "Tide tables for March",
    description: "High and low water at the north quay for every day of the month.",
    site: "Harbour Office",
  },
};
const readPage = (href: string) =>
  new Promise<Page>((resolve, reject) => {
    setTimeout(() => (pages[href] ? resolve(pages[href]) : reject(new Error("No page"))), 900);
  });

export default function LinkPreviewWriting() {
  const [text, setText] = useState("Shall we sail on Saturday? https://harbour.example/tides");
  const [found, setFound] = useState<{ href: string; page: Page | null }>();
  const [removed, setRemoved] = useState<string>();
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const href = /https?:\/\/\S+/.exec(text)?.[0];

  useEffect(() => {
    if (!href) return;
    let current = true;
    const show = (page: Page | null) => current && setFound({ href, page });
    // Not for every letter of an address that somebody is typing.
    const wait = setTimeout(() => readPage(href).then(show, () => show(null)), 400);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [href]);

  const page = found?.href === href ? found?.page : undefined;
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <Label htmlFor={id}>Message</Label>
      <Textarea
        ref={field}
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {href && href !== removed && (
        <LinkPreview
          {...page}
          href={href}
          size="sm"
          status={page === undefined ? "loading" : page ? "ready" : "error"}
          onRemove={() => {
            setRemoved(href);
            field.current?.focus();
          }}
        />
      )}
    </div>
  );
}
