import { createRequire } from "node:module";
import { join } from "node:path";
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import { prerender } from "react-dom/static";
import { vi } from "vitest";
import type { GuideSlug } from "../content/guides";
import type { Guide } from "../guides/types";
import { GuidePage } from "./pages/guide-page";

// The first guide that a file draws loads the whole library, which takes its time on a busy machine.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

/** For tests alone, in a file with `// @vitest-environment jsdom`. */
export interface DrawnGuide {
  html: string;
  page: Document;
  /** What it says, with one space between words. */
  text: string;
  /** The text of every code box. */
  snippets: string[];
  /** The one snippet that holds `text`. */
  snippetWith(text: string): string;
}

const squeezed = (text: string) => text.replace(/\s+/g, " ");

export async function drawnGuide(slug: GuideSlug): Promise<DrawnGuide> {
  const { guide }: { guide: Guide } = await import(`../guides/${slug}.tsx`);
  const { prelude } = await prerender(
    <AppRouterContext value={{} as AppRouterInstance}>
      <GuidePage slug={slug} guide={guide} />
    </AppRouterContext>,
  );
  const html = await new Response(prelude).text();
  // A browser ends the paragraph before such a list, and React then draws the whole page anew.
  if (/<p\b(?:(?!<\/p>).)*<details/s.test(html)) {
    throw new Error(`A paragraph of ${slug} holds a list that opens: make it a <div>`);
  }
  const page = new DOMParser().parseFromString(html, "text/html");
  const snippets = [...page.querySelectorAll("pre")].map((pre) => pre.textContent);
  return {
    html,
    page,
    text: squeezed(page.body.textContent),
    snippets,
    snippetWith(text) {
      const found = snippets.filter((snippet) => snippet.includes(text));
      if (found.length !== 1) throw new Error(`${found.length} snippets of ${slug} hold "${text}"`);
      return found[0] ?? "";
    },
  };
}

const styles = join(import.meta.dirname, "../../../../packages/ui/src/styles");

/**
 * Builds a stylesheet the way Next.js does, without what it takes from glowyx-ui: the package's
 * stylesheets aren't built when tests run.
 */
export async function throughPostcss(css: string): Promise<string> {
  const plugin = createRequire(import.meta.url).resolve("@tailwindcss/postcss");
  const postcss = createRequire(plugin)("postcss");
  const { default: tailwind } = await import("@tailwindcss/postcss");
  const own = css.replace(/@(import|source|source not) "[^"]*glowyx-ui[^;]*;/g, "");
  const result = await postcss([tailwind({ base: styles, optimize: false })]).process(own, {
    from: join(import.meta.dirname, "app.css"),
  });
  return result.css;
}
