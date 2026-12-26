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
import { SiteEnd } from "@/components/site-end";
import { SiteHeader } from "@/components/site-header";
import { look } from "@/content/look";
import { outlineOf, pages, site } from "@/content/site";
import { language } from "@/content/words";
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
    <html lang={language} className={themeClasses(look)} suppressHydrationWarning>
      <head>
        <ThemeScript {...theme} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <ThemeProvider {...theme}>
          <SkipLink />
          <SiteHeader home={pages.home.href} news={pages.news} outline={outlineOf()} />
          {children}
          <SiteEnd />
          <RouterLinks />
          <LightOnPaper />
        </ThemeProvider>
      </body>
    </html>
  );
}
