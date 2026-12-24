import { codeFiles, readCode } from "../../../site/code-files";
import { codePage } from "../../../site/code-page";
import { type CodeLang, highlight } from "../../../site/highlighter";

export const dynamic = "force-static";
export const dynamicParams = false;

/** The code of every file that the docs show (site/code-file.tsx). */
export function generateStaticParams() {
  return [...codeFiles().keys()].map((path) => ({ path: `${path}.html`.split("/") }));
}

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/").replace(/\.html$/, "");
  const lang = path.slice(path.lastIndexOf(".") + 1) as CodeLang;
  return new Response(codePage(path, await highlight(readCode(path), lang)), {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
