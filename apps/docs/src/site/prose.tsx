import { cn } from "cn";
import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

/** Page title and the sentence that says what the page is for. */
export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="flex max-w-3xl flex-col gap-3">
      <h1 className="font-extrabold font-stretch-expanded text-4xl tracking-tight">{title}</h1>
      <p className="text-lg text-muted-foreground">{children}</p>
    </header>
  );
}

/** A titled section with an anchor, so each part of a page can be linked to. */
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex max-w-3xl flex-col gap-4">
      <h2 id={id} className="font-bold text-2xl tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 font-semibold text-lg">{children}</h3>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="leading-7">{children}</p>;
}

export function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[0.875em]">{children}</code>
  );
}

const textLinkClasses =
  "rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";

/** A link in running text. */
export function TextLink({ className, ...props }: ComponentPropsWithoutRef<typeof Link>) {
  return <Link className={cn(textLinkClasses, className)} {...props} />;
}

/** A link to a part of the same page. The browser follows it, so Tab goes on from that part. */
export function PartLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={`#${to}`} className={textLinkClasses}>
      {children}
    </a>
  );
}
