import type { ReactNode } from "react";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script>
          const saved =
            localStorage.getItem(`theme`);
          const system = matchMedia(
            `(prefers-color-scheme: dark)`,
          );
          const dark = saved
            ? saved === `dark`
            : system.matches;
          document.documentElement
            .classList.toggle(`dark`, dark);
        </script>
      </head>
      <body>{children}</body>
    </html>
  );
}
