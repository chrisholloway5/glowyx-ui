import {
  SkipLink,
  ThemeProvider,
  ThemeScript,
  type ThemeScriptOptions,
  themeClasses,
} from "glowyx-ui";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LightOnPaper } from "@/components/light-on-paper";
import { RouterLinks } from "@/components/router-links";
import { feeds } from "@/content/feeds";
import { look } from "@/content/look";
import { site } from "@/content/site";
import { preloadFonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
};

export const viewport: Viewport = { themeColor: site.colour };

const theme = { defaultSettings: look } satisfies ThemeScriptOptions;

export default function RootLayout({ children }: { children: ReactNode }) {
  preloadFonts();
  return (
    // The script sets day or night before the first paint, so React finds another class than it wrote.
    <html lang={site.locale} className={themeClasses(look)} suppressHydrationWarning>
      <head>
        <ThemeScript {...theme} />
        <link rel="alternate" type="application/atom+xml" title={site.name} href={feeds.all} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <ThemeProvider {...theme}>
          <SkipLink />
          {children}
          <RouterLinks />
          <LightOnPaper />
        </ThemeProvider>
      </body>
    </html>
  );
}
