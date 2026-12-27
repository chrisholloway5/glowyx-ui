import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Hall } from "@/components/hall";
import { SessionProvider } from "@/components/session";

/** Whoever comes from a search engine would only be led to the door. */
export const metadata: Metadata = { robots: { index: false } };

/** Stands round every page behind the door, and stays while somebody goes from one to the next. */
export default function InsideLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <Hall>{children}</Hall>
    </SessionProvider>
  );
}
