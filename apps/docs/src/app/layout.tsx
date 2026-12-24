import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SITE_URL } from "../content/site.ts";
import { FocusOnNavigate } from "../site/focus-on-navigate";
import { NoScriptStyle } from "../site/no-script-style";
import { SiteHeader } from "../site/site-header";
import { SiteToaster } from "../site/site-toaster";
import { ThemeScript } from "../site/theme-script";
import "./globals.css";

/** The Latin letters of Archivo, which Google Fonts would serve too. Here, no build waits for it. */
const archivo = localFont({
  src: "../fonts/archivo.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
  display: "swap",
});

/**
 * The pages draw it themselves. Named here, its code is in the root layout's file, which all of them
 * have. Every page also gets the code of not-found.tsx, which has a header too, and would bring it twice.
 */
void SiteHeader;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
      <body className="min-h-dvh font-sans antialiased">
        <a
          href="#content"
          className="fixed start-3 top-3 z-50 -translate-y-24 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm focus-visible:outline-hidden focus-visible:translate-y-0 focus-visible:ring-[3px] focus-visible:ring-ring motion-safe:transition-transform print:hidden"
        >
          Skip to content
        </a>
        <FocusOnNavigate />
        {children}
        <SiteToaster />
      </body>
    </html>
  );
}
