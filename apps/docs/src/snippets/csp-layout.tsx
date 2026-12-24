import { CSPProvider } from "@base-ui/react/csp-provider";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

// For cacheComponents in next.config.ts, which a new app has. Without it, leave this line out.
export const instant = false;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en">
      <body>
        <CSPProvider nonce={nonce}>{children}</CSPProvider>
      </body>
    </html>
  );
}
