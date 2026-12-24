"use client";

import { Aurora, Button, buttonVariants, GradientText } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

/** The top of the home page, with a button that stops the light and the heading's gradient. */
export function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="relative isolate overflow-hidden border-border border-b">
      <Aurora paused={paused} />
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-4 py-24 sm:px-6 sm:py-36">
        <h1 className="max-w-4xl font-extrabold font-stretch-expanded text-5xl leading-none tracking-tight sm:text-7xl">
          Build something <GradientText paused={paused}>brilliant</GradientText>
        </h1>
        <p className="max-w-2xl text-foreground text-lg sm:text-xl">
          Accessible React components, charts and animated effects, free and MIT licensed. Install
          the package, or copy the source into your project with the shadcn CLI.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/docs/getting-started/" className={buttonVariants({ size: "lg" })}>
            Get started
          </Link>
          <Link
            href="/docs/components/"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Browse components
          </Link>
        </div>
      </div>
      {/* In the corner, under the header's theme switch. */}
      <div className="absolute inset-x-0 bottom-2 mx-auto flex max-w-7xl justify-end px-4 sm:bottom-4 sm:px-6">
        {/* Reduced motion holds both still already: there is nothing to pause. */}
        <Button
          variant="ghost"
          size="icon"
          className="motion-reduce:hidden"
          aria-label={paused ? "Resume motion" : "Pause motion"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </Button>
      </div>
    </section>
  );
}
