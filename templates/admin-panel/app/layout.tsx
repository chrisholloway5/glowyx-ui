import { ThemeProvider, ThemeScript, type ThemeScriptOptions, themeClasses } from "glowyx-ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LightOnPaper } from "@/components/light-on-paper";
import { RouterLinks } from "@/components/router-links";
import { Shell } from "@/components/shell";
import { look } from "@/content/look";
import { site } from "@/content/site";
import { preloadFonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  // The inside of a house is nobody's search result.
  robots: { index: false, follow: false },
};

const theme = { defaultSettings: look } satisfies ThemeScriptOptions;

export default function RootLayout({ children }: { children: ReactNode }) {
  preloadFonts();
  return (
    // The script sets day or night before the first paint, so React finds another class than it wrote.
    <html lang="en" className={themeClasses(look)} suppressHydrationWarning>
      <head>
        <ThemeScript {...theme} />
      </head>
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider {...theme} themeColor>
          <Shell>
            <noscript>
              <p className="border-border border-b px-4 py-3 text-sm lg:px-6">
                The panel asks its server by JavaScript, which is switched off here. So nothing but
                the titles can be seen.
              </p>
            </noscript>
            {children}
          </Shell>
          <RouterLinks />
          <LightOnPaper />
        </ThemeProvider>
      </body>
    </html>
  );
}
