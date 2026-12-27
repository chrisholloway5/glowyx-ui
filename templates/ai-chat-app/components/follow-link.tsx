"use client";

import type { ComponentProps } from "react";

interface FollowLinkProps extends Omit<ComponentProps<"a">, "href" | "onClick"> {
  href: string;
  /** Goes there within the page. */
  onFollow: () => void;
}

/** A link with a true address, which a press follows without leaving the page. With a key held it opens as any other. */
export function FollowLink({ href, onFollow, children, ...props }: FollowLinkProps) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onFollow();
      }}
    >
      {children}
    </a>
  );
}
