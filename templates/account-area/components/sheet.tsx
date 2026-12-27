import type { ReactNode } from "react";
import type { Page } from "@/content/site";

interface SheetProps {
  page: Page;
  /** In place of the description. */
  lead?: ReactNode;
  children: ReactNode;
}

/** A page to read, as it would hang behind glass beside the door. */
export function Sheet({ page: { title, description }, lead = description, children }: SheetProps) {
  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-16">
      <h1 className="wrap-anywhere text-balance font-extrabold text-4xl leading-tight tracking-tight">
        {title}
      </h1>
      <p className="mt-3 text-pretty text-lg text-muted-foreground">{lead}</p>
      <div className="mt-8 flex flex-col gap-8">{children}</div>
    </article>
  );
}

/** A part of it. `id` lets a mail and another page lead right there. */
export function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-stone-edge border-t-2 pt-5">
      <h2 id={id} className="wrap-anywhere scroll-mt-6 font-bold text-xl">
        {title}
      </h2>
      <div className="mt-2 flex flex-col items-start gap-3 text-pretty leading-7 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_li]:mt-1 [&_ul]:list-disc [&_ul]:ps-5">
        {children}
      </div>
    </section>
  );
}
