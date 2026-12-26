import type { ReactNode } from "react";
import { Hall } from "@/components/hall";
import { SessionProvider } from "@/components/session";

/** Stands round every page behind the door, and stays while somebody goes from one to the next. */
export default function InsideLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <Hall>{children}</Hall>
    </SessionProvider>
  );
}
