import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const source = join(import.meta.dirname, "../../packages/ui/src");

/** What the Tailwind CLI makes of build.css, before scope-css.ts: all rules of ours, without a build. */
export async function compileStyles(): Promise<string> {
  const base = join(source, "styles");
  const input = readFileSync(join(base, "build.css"), "utf8");
  const compiler = await compile(input, { base, onDependency: () => {} });
  const css = compiler.build(new Scanner({ sources: compiler.sources }).scan());
  return optimize(css, { minify: true }).code;
}

/** Finds the sources that write a class, or build.css for a rule without one. */
export function writersOf(): (utility: string | undefined) => string[] {
  const texts = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => [file.replaceAll("\\", "/"), readFileSync(join(source, file), "utf8")] as const);
  return (utility) => {
    const from = texts.filter(([, text]) => utility && text.includes(utility));
    return from.length > 0 ? from.map(([file]) => file) : ["styles/build.css"];
  };
}
