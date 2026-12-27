"use client";

import {
  AuthDescription,
  AuthHeader,
  AuthPage,
  AuthPanel,
  AuthTitle,
  Button,
  buttonVariants,
  Skeleton,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef } from "react";

/** A button as wide as the door, whose words may be many: a name, a day, another language. */
export const wide = "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center";

interface AtTheDoorProps {
  title: string;
  children?: ReactNode;
  /** One way on, or none. */
  action?: { label: string; href: string } | undefined;
  below?: ReactNode;
}

/** A few words in a doorway where there is no form: something is over, missing or done. */
export function AtTheDoor({ title, children, action, below }: AtTheDoorProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const last = useRef(title);
  useEffect(() => {
    if (last.current === title) return;
    last.current = title;
    // The pressed button has gone with the words before, and nobody should have to start at the top of the page.
    const { activeElement, body } = document;
    if (!activeElement || activeElement === body) heading.current?.focus();
  }, [title]);
  return (
    <AuthPage words="start" render={<section />}>
      <AuthPanel>
        <AuthHeader>
          <AuthTitle ref={heading} tabIndex={-1} render={<h1>{title}</h1>} />
          <AuthDescription render={<div />}>{children}</AuthDescription>
        </AuthHeader>
        {action && (
          <a href={action.href} className={buttonVariants({ className: wide })}>
            {action.label}
          </a>
        )}
        {below}
      </AuthPanel>
    </AuthPage>
  );
}

interface WaitingProps {
  title: string;
  /** Why it doesn't go on, and the way to try again. */
  problem?: string | undefined;
  onAgain?: () => void;
}

/** What stands there while the server says how far somebody has got. */
export function Waiting({ title, problem, onAgain }: WaitingProps) {
  return (
    <AuthPage words="start" render={<section />}>
      <AuthPanel>
        <AuthHeader>
          <AuthTitle render={<h1>{title}</h1>} />
          <AuthDescription render={<div />}>
            {problem ? (
              <p role="alert">{problem}</p>
            ) : (
              <>
                <p className="noscript:hidden">One moment.</p>
                <p className="hidden noscript:block">
                  This page needs JavaScript. Switch it on and load the page again.
                </p>
              </>
            )}
          </AuthDescription>
        </AuthHeader>
        {problem ? (
          <Button onClick={onAgain} className={wide}>
            Try again
          </Button>
        ) : (
          <div aria-hidden="true" className="flex flex-col gap-4 noscript:hidden">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
      </AuthPanel>
    </AuthPage>
  );
}
