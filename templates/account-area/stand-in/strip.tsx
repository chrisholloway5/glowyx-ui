"use client";

import { Button, useStableCallback } from "glowyx-ui";
import { MailIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { front } from "@/content/site";
import { askDesk, onAsked, staged } from "./ask-desk";

const PostBox = dynamic(() => import("./post-box").then((all) => all.PostBox));

/**
 * Stands on top of each page as long as nothing behind it is real: it says so, and it has the mails that a mail
 * service would have sent. It goes with the folder stand-in.
 */
export function SampleStrip() {
  const [count, setCount] = useState(0);
  const [said, setSaid] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  const newest = useRef<string>(undefined);

  const look = useStableCallback(async () => {
    await staged();
    const { mails } = await askDesk("look", null);
    const [first] = mails;
    if (newest.current !== undefined && first && first.id !== newest.current) {
      setSaid(`A mail to ${first.to} has come`);
    }
    newest.current = first?.id ?? "";
    setCount(mails.length);
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = onAsked(() => {
      clearTimeout(timer);
      timer = setTimeout(() => void look().catch(() => {}), 150);
    });
    void look().catch(() => {});
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [look]);

  return (
    <aside
      aria-label="About this sample"
      className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-ink px-4 py-1 text-paper text-sm print:hidden"
    >
      <p className="me-auto min-w-0 py-1">
        A sample<span className="max-sm:sr-only">: nobody here is real</span>.{" "}
        <a
          href={front.sample.href}
          className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-paper focus-visible:outline-offset-2"
        >
          See every state
        </a>
      </p>
      <p role="status" className="min-w-0 max-w-full truncate empty:hidden">
        {said}
      </p>
      <Button
        size="sm"
        variant="outline"
        className="border-paper/50 bg-transparent text-paper hover:bg-paper/15 focus-visible:outline-paper noscript:hidden"
        onClick={() => {
          setSaid("");
          setWasOpen(true);
          setIsOpen(true);
        }}
      >
        <MailIcon /> Post{count > 0 && ` (${count})`}
      </Button>
      {wasOpen && <PostBox open={isOpen} onOpenChange={setIsOpen} />}
    </aside>
  );
}
