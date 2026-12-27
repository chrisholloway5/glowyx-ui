"use client";

import { Prose, ThemeToggle } from "glowyx-ui";
import { useState } from "react";
import {
  SiteHeaderDocs,
  type SiteHeaderDocsProps,
} from "../blocks/site-header-docs/site-header-docs";

/** The header with the page below it that its address names, and a switch that changes this preview. */
export default function Header(props: SiteHeaderDocsProps) {
  const [mode, setMode] = useState<"light" | "dark">();
  return (
    <div className={mode && `${mode} bg-background text-foreground`}>
      <SiteHeaderDocs
        path="/docs/write-together"
        results="/search"
        tools={<ThemeToggle className="noscript:hidden" onValueChange={setMode} />}
        {...props}
      />
      <Prose className="mx-auto max-w-3xl px-4 py-12">
        <h1>Write together</h1>
        <p>
          Several people in one document at the same time, each with a name and a colour. Two lines
          in your editor and one on your server are enough.
        </p>
        <h2>Show who is there</h2>
        <p>
          Give each person a name. Everybody then sees where the others write, and who has the
          document open without writing.
        </p>
        <h2>When the connection breaks off</h2>
        <p>
          People go on writing. What they wrote is kept on their device and is sent as soon as there
          is a network again.
        </p>
      </Prose>
    </div>
  );
}
