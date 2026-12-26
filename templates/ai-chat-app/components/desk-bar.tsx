import { Heading, SidebarTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

interface DeskBarProps {
  title: ReactNode;
  /** A line below the title. */
  children?: ReactNode;
  /** Buttons at the end. */
  actions?: ReactNode;
  /** The bar over a conversation is one line high, that of any other page has a large title. */
  size?: "line" | "page";
}

/** What stands on the desk above a sheet: the button for the list of conversations, the title, and what can be done. */
export function DeskBar({ title, children, actions, size = "page" }: DeskBarProps) {
  const isLine = size === "line";
  return (
    <header
      className={
        isLine
          ? "flex min-h-14 flex-wrap items-center gap-x-2 px-2 lg:px-1"
          : "flex flex-wrap items-start gap-x-2 px-2 pt-2 pb-5 sm:pb-6 lg:px-1 lg:pt-6"
      }
    >
      <SidebarTrigger label="Conversations and pages" className="noscript:hidden print:hidden" />
      {/* With large letters on a narrow screen it takes a line of its own. */}
      <div className={`min-w-0 flex-1 ${isLine ? "basis-24" : "basis-56"}`}>
        <Heading
          level={1}
          className={
            isLine
              ? "font-extrabold text-lg"
              : "wrap-break-word pt-0.5 font-extrabold text-[min(1.875rem,12vw)] leading-tight tracking-tight sm:text-4xl"
          }
        >
          {isLine && typeof title === "string" ? (
            <span className="block truncate">{title}</span>
          ) : (
            title
          )}
        </Heading>
        {children}
      </div>
      {actions}
    </header>
  );
}
