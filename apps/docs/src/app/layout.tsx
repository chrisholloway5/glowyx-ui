import { Toaster } from "glowyx-ui";
import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { codeColorVars } from "../site/code-colors";
import { NoScriptStyle } from "../site/no-script-style";
import { SiteHeader } from "../site/site-header";
import { ThemeScript } from "../site/theme-script";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Glowyx UI", template: "%s | Glowyx UI" },
  description:
    "Free, accessible React components, charts and animated effects. Install the package or copy the source.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script sets the class before React hydrates.
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        <ThemeScript />
        <NoScriptStyle />
      </head>
      <body className="min-h-dvh font-sans antialiased" style={codeColorVars}>
        <a
          href="#content"
          className="fixed start-3 top-3 z-50 -translate-y-24 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm focus-visible:outline-hidden focus-visible:translate-y-0 focus-visible:ring-[3px] focus-visible:ring-ring motion-safe:transition-transform print:hidden"
        >
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
