import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");

/**
 * Types that TypeScript has by itself, but not yet in 5.0, the oldest that Base UI's types work with. We
 * build with the newest, which knows them all. An app's type check reads our types too, unless it sets
 * `skipLibCheck`, and a name that its own version lacks is an error there.
 */
const newer = [
  // Since 5.4, 5.8 and 6.0.
  "NoInfer",
  "PublicKeyCredentialCreationOptionsJSON",
  "PublicKeyCredentialDescriptorJSON",
  "PublicKeyCredentialRequestOptionsJSON",
  "AuthenticationResponseJSON",
  "RegistrationResponseJSON",
  "AsyncDisposable",
  "Base64URLString",
  "CaretPosition",
  "CommandEvent",
  "Disposable",
  "IteratorObject",
  "ToggleEvent",
  "ViewTransition",
];

/** Those that a source uses without a declaration or an import of its own. */
function borrowed(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "").replace(/"[^"\n]*"/g, '""');
  const own = Array.from(
    code.matchAll(/\b(?:type|interface) (\w+)|\bimport\b([^;]*?)\bfrom\b/g),
    ([, declared, imported]) => declared ?? imported?.match(/\w+/g) ?? [],
  ).flat();
  return newer.filter((name) => new RegExp(`\\b${name}\\b`).test(code) && !own.includes(name));
}

describe("types that an older TypeScript lacks", () => {
  it("are found, unless the file has its own", () => {
    const use = "export function pick<T>(all: T[], first: NoInfer<T>): T;";
    expect(borrowed(use)).toEqual(["NoInfer"]);
    expect(borrowed(`type NoInfer<T> = [T][0];\n${use}`)).toEqual([]);
    expect(borrowed(`import { type NoInfer, x } from "./x.js";\n${use}`)).toEqual([]);
    expect(borrowed('// NoInfer\nconst name = "NoInfer";')).toEqual([]);
  });

  it("are in none of our types", () => {
    const found = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .flatMap((name) =>
        borrowed(readFileSync(join(src, name), "utf8")).map(
          (type) => `${name.replaceAll("\\", "/")}: ${type}`,
        ),
      );
    expect(found).toEqual([]);
  });
});
