import { cn } from "cn";
import { Children, Fragment, type ReactNode } from "react";
import { SiteLink, type SiteLinkProps } from "./site-link";

/** Page title and the sentence that says what the page is for. */
export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="flex max-w-3xl flex-col gap-3">
      <h1 className="wrap-anywhere font-extrabold font-stretch-expanded text-[min(2.25rem,11.5vw)] leading-[1.11] tracking-tight">
        {/* The name of a hook is one long word: on a phone it breaks before a capital. */}
        {title.split(/(?<=[a-z])(?=[A-Z])/).map((part, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed text, never reordered
          <Fragment key={i}>
            {i > 0 ? <wbr /> : null}
            {part}
          </Fragment>
        ))}
      </h1>
      <p className="max-w-[40rem] text-pretty text-lg text-muted-foreground">{children}</p>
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

export function SubHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="wrap-break-word pt-2 font-semibold text-lg">
      {children}
    </h3>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p className="max-w-[36rem] text-pretty leading-7">{children}</p>;
}

/** How long it is, for text alone. */
function lengthOf(children: ReactNode): number {
  const parts = Children.toArray(children);
  return parts.every((part) => typeof part === "string" || typeof part === "number")
    ? parts.join("").length
    : Number.POSITIVE_INFINITY;
}

/**
 * Short code moves to the next line whole, so that `--primary` never breaks after its dashes. It stays a
 * part of its line: as a box of its own it would part from the full stop behind it. On a phone with
 * large text only the shortest has room to be whole.
 */
export function InlineCode({ children }: { children: ReactNode }) {
  const length = lengthOf(children);
  return (
    <code
      // Code runs from left to right in every language.
      dir="ltr"
      className={cn(
        "box-decoration-clone wrap-break-word rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[0.875em]",
        length <= 24 && (length <= 13 ? "whitespace-nowrap" : "sm:whitespace-nowrap"),
      )}
    >
      {children}
    </code>
  );
}

/** Running text from the content files. What it has between backticks is shown as code. */
export function TextWithCode({ children }: { children: string }) {
  return children.split("`").map((part, i) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed text, never reordered
    i % 2 === 1 ? <InlineCode key={i}>{part}</InlineCode> : <Fragment key={i}>{part}</Fragment>,
  );
}

const textLinkClasses =
  "rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";

/** A link in running text. */
export function TextLink({ className, ...props }: SiteLinkProps) {
  return <SiteLink className={cn(textLinkClasses, className)} {...props} />;
}

/** A link to a part of the same page. The browser follows it, so Tab goes on from that part. */
export function PartLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={`#${to}`} className={textLinkClasses}>
      {children}
    </a>
  );
}
